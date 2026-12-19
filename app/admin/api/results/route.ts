export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { guard, errMsg, refreshPublic } from '../../_lib/http';
import { getR2, publicBase, putFile } from '../../_lib/r2';
import {
  extractCandidatesFromPdfWithAi,
  isAiExtractorConfigured,
  parseBulkCandidateText,
  type ExtractedCandidateInput,
} from '../../_lib/results-ai';
import {
  ensureResultsSchema,
  getResultsD1,
  mapResultCandidate,
  mapResultExam,
  mapResultPdf,
  normDob,
  normLookupKey,
  recalcResultExamCounts,
  slugifyResultExam,
  type D1DatabaseLike,
} from '../../../results/_lib/db';
import { getStateByName, getStateBySlug } from '../../../results/_lib/states';

async function insertRecordsBatch(
  db: D1DatabaseLike,
  resultExamId: number,
  resultPdfId: number,
  records: ExtractedCandidateInput[]
): Promise<number> {
  if (records.length === 0) return 0;
  const now = new Date().toISOString();
  const CHUNK = 40;
  let inserted = 0;

  for (let i = 0; i < records.length; i += CHUNK) {
    const slice = records.slice(i, i + CHUNK);
    const stmts = slice.map(r => {
      const roll = String(r.roll_number || '').trim() || 'N/A';
      const dob = String(r.dob || '').trim();
      return db
        .prepare(
          `INSERT INTO result_records (
             result_exam_id, result_pdf_id, roll_number, roll_number_norm,
             candidate_name, dob, dob_norm, category, gender, rank_or_merit,
             marks, status_text, post_name, remarks, page_number,
             row_or_serial, source_line_snippet, extra_json, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          resultExamId,
          resultPdfId,
          roll,
          normLookupKey(roll),
          String(r.candidate_name || '').trim(),
          dob,
          normDob(dob),
          String(r.category || '').trim(),
          String(r.gender || '').trim(),
          String(r.rank_or_merit || '').trim(),
          String(r.marks || '').trim(),
          String(r.status_text || '').trim(),
          String(r.post_name || '').trim(),
          String(r.remarks || '').trim(),
          Math.max(0, Number(r.page_number || 0) || 0),
          String(r.row_or_serial || '').trim(),
          String(r.source_line_snippet || '').trim().slice(0, 500),
          JSON.stringify(r.extra || {}),
          now
        );
    });

    if (typeof db.batch === 'function') {
      await db.batch(stmts);
    } else {
      for (const st of stmts) await st.run();
    }
    inserted += slice.length;
  }

  return inserted;
}

async function fetchPdfBytesForExtraction(pdf: {
  officialPdfUrl: string;
  storedPdfUrl: string;
  fileName: string;
}): Promise<ArrayBuffer> {
  // 1. Prefer reading directly from R2 binding if stored there (fast, zero egress firewall issues)
  const r2 = getR2();
  const base = publicBase();
  const candidateKey =
    pdf.fileName ||
    (pdf.storedPdfUrl && pdf.storedPdfUrl.startsWith(base)
      ? pdf.storedPdfUrl.slice(base.length).replace(/^\/+/, '')
      : '');
  if (r2 && candidateKey) {
    const obj = await r2.get(candidateKey);
    if (obj && typeof obj.arrayBuffer === 'function') {
      return await obj.arrayBuffer();
    }
  }

  // 2. Fallback: fetch from storedPdfUrl or officialPdfUrl
  const url = pdf.storedPdfUrl || pdf.officialPdfUrl;
  if (!url || !/^https?:\/\//i.test(url)) {
    throw new Error('No valid PDF URL available to analyze.');
  }
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      Accept: 'application/pdf,*/*',
    },
  });
  if (!res.ok) {
    throw new Error(
      `Could not download PDF (HTTP ${res.status}). Some Govt servers block cloud downloads — please upload the PDF directly to R2 first.`
    );
  }
  return await res.arrayBuffer();
}

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;

  const db = getResultsD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Cloudflare D1 binding DB unavailable.' }, { status: 503 });
  }

  try {
    await ensureResultsSchema(db);
    const url = new URL(req.url);
    const examIdParam = parseInt(url.searchParams.get('examId') || '', 10);
    const ai = isAiExtractorConfigured();
    const r2Connected = Boolean(getR2());

    if (Number.isFinite(examIdParam) && examIdParam > 0) {
      const q = String(url.searchParams.get('q') || '').trim();
      const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
      const limit = 40;
      const offset = (page - 1) * limit;

      const [examRes, pdfsRes] = await Promise.all([
        db.prepare('SELECT * FROM result_exams WHERE id = ? LIMIT 1').bind(examIdParam).all(),
        db.prepare('SELECT * FROM result_pdfs WHERE result_exam_id = ? ORDER BY id DESC').bind(examIdParam).all(),
      ]);
      const examRow = examRes.results?.[0];
      if (!examRow) {
        return NextResponse.json({ ok: false, error: 'Result exam not found.' }, { status: 404 });
      }

      let countRes: { results?: Record<string, unknown>[] };
      let recsRes: { results?: Record<string, unknown>[] };
      if (q) {
        const like = `%${q}%`;
        const rollNorm = `%${normLookupKey(q)}%`;
        [countRes, recsRes] = await Promise.all([
          db
            .prepare(
              `SELECT COUNT(*) AS c FROM result_records
               WHERE result_exam_id = ? AND (roll_number_norm LIKE ? OR candidate_name LIKE ? OR source_line_snippet LIKE ?)`
            )
            .bind(examIdParam, rollNorm, like, like)
            .all(),
          db
            .prepare(
              `SELECT r.*, p.label AS pdf_label, p.official_pdf_url, p.stored_pdf_url
               FROM result_records r
               LEFT JOIN result_pdfs p ON p.id = r.result_pdf_id
               WHERE r.result_exam_id = ? AND (r.roll_number_norm LIKE ? OR r.candidate_name LIKE ? OR r.source_line_snippet LIKE ?)
               ORDER BY r.page_number ASC, r.id ASC
               LIMIT ? OFFSET ?`
            )
            .bind(examIdParam, rollNorm, like, like, limit, offset)
            .all(),
        ]);
      } else {
        [countRes, recsRes] = await Promise.all([
          db.prepare('SELECT COUNT(*) AS c FROM result_records WHERE result_exam_id = ?').bind(examIdParam).all(),
          db
            .prepare(
              `SELECT r.*, p.label AS pdf_label, p.official_pdf_url, p.stored_pdf_url
               FROM result_records r
               LEFT JOIN result_pdfs p ON p.id = r.result_pdf_id
               WHERE r.result_exam_id = ?
               ORDER BY r.page_number ASC, r.id ASC
               LIMIT ? OFFSET ?`
            )
            .bind(examIdParam, limit, offset)
            .all(),
        ]);
      }

      const totalRecords = Number(countRes.results?.[0]?.c || 0);
      return NextResponse.json(
        {
          ok: true,
          exam: mapResultExam(examRow),
          pdfs: (pdfsRes.results || []).map(mapResultPdf),
          records: (recsRes.results || []).map(mapResultCandidate),
          totalRecords,
          page,
          totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
          aiConfigured: ai.configured,
          aiProvider: ai.provider,
          r2Connected,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const examsRes = await db
      .prepare(
        `SELECT * FROM result_exams
         ORDER BY CASE WHEN sort_order > 0 THEN sort_order ELSE 999999 END ASC, is_latest DESC, id DESC`
      )
      .all();
    return NextResponse.json(
      {
        ok: true,
        exams: (examsRes.results || []).map(mapResultExam),
        aiConfigured: ai.configured,
        aiProvider: ai.provider,
        r2Connected,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    return NextResponse.json({ ok: false, error: errMsg(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;

  const db = getResultsD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Cloudflare D1 binding DB unavailable.' }, { status: 503 });
  }

  try {
    await ensureResultsSchema(db);
    const ct = req.headers.get('content-type') || '';

    // ── Multipart Upload: Single or Multiple PDFs -> Cloudflare R2 + result_pdfs ──
    if (ct.includes('multipart/form-data')) {
      const fd = await req.formData();
      const resultExamId = parseInt(String(fd.get('resultExamId') || ''), 10);
      if (!Number.isFinite(resultExamId) || resultExamId <= 0) {
        return NextResponse.json({ ok: false, error: 'Please select a valid exam first.' }, { status: 400 });
      }
      const examCheck = await db.prepare('SELECT id, slug, state_slug FROM result_exams WHERE id = ? LIMIT 1').bind(resultExamId).all();
      const examRow = examCheck.results?.[0];
      if (!examRow) {
        return NextResponse.json({ ok: false, error: 'Exam not found.' }, { status: 404 });
      }

      const rawOfficialUrl = String(fd.get('officialPdfUrl') || '').trim();
      const baseLabel = String(fd.get('label') || '').trim();
      const files = fd.getAll('files').filter((f): f is File => typeof f !== 'string' && f.size > 0);
      if (files.length === 0) {
        return NextResponse.json({ ok: false, error: 'Please choose at least one PDF file.' }, { status: 400 });
      }

      const uploaded: Record<string, unknown>[] = [];
      const now = new Date().toISOString();
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const safeName = (f.name || `result-${Date.now()}-${i + 1}.pdf`).trim();
        if (!safeName.toLowerCase().endsWith('.pdf') && !(f.type || '').includes('pdf')) {
          return NextResponse.json({ ok: false, error: `"${safeName}" is not a PDF file.` }, { status: 400 });
        }
        const putRes = await putFile(await f.arrayBuffer(), safeName, 'application/pdf');
        const label =
          files.length === 1 && baseLabel
            ? baseLabel
            : baseLabel
              ? `${baseLabel} (${i + 1})`
              : safeName.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ');
        const officialUrl =
          files.length === 1 && /^https?:\/\//i.test(rawOfficialUrl) ? rawOfficialUrl : putRes.url;

        await db
          .prepare(
            `INSERT INTO result_pdfs (
               result_exam_id, label, official_pdf_url, stored_pdf_url, file_name,
               file_size, extraction_status, extracted_count, extraction_note, ai_provider, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, 'pending', 0, '', '', ?, ?)`
          )
          .bind(resultExamId, label, officialUrl, putRes.url, putRes.filename, putRes.size, now, now)
          .run();
        uploaded.push({ label, url: putRes.url, filename: putRes.filename, size: putRes.size });
      }

      await recalcResultExamCounts(db, resultExamId);
      const slug = String(examRow.slug || '');
      const stateSlug = String(examRow.state_slug || 'all-india');
      refreshPublic(['/results', `/results/${stateSlug}`, `/results/${slug}`]);

      return NextResponse.json({ ok: true, uploadedCount: uploaded.length, uploaded }, { status: 201 });
    }

    // ── JSON Actions ──
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action || '').trim();
    const now = new Date().toISOString();

    if (action === 'create_exam' || action === 'update_exam') {
      const id = parseInt(String(body.id || ''), 10);
      const title = String(body.title || '').trim();
      const rawState = String(body.stateName || body.stateSlug || 'All India').trim();
      const stateObj = getStateBySlug(rawState) || getStateByName(rawState);
      if (!title) {
        return NextResponse.json({ ok: false, error: 'Exam title is required.' }, { status: 400 });
      }
      if (!stateObj) {
        return NextResponse.json({ ok: false, error: 'Please select a valid State / UT.' }, { status: 400 });
      }

      const rawSlug = slugifyResultExam(String(body.slug || '') || title);
      if (!rawSlug) {
        return NextResponse.json({ ok: false, error: 'Could not generate a valid slug.' }, { status: 400 });
      }
      const boardName = String(body.boardName || '').trim();
      const resultDate = String(body.resultDate || '').trim();
      const description = String(body.description || '').trim();
      const status = body.status === 'draft' ? 'draft' : 'published';
      const isLatest = body.isLatest === false || body.isLatest === 0 ? 0 : 1;
      const rawSortOrder = parseInt(String(body.sortOrder ?? ''), 10);
      const hasExplicitSort = Number.isFinite(rawSortOrder) && rawSortOrder > 0;

      if (action === 'update_exam' && Number.isFinite(id) && id > 0) {
        const sortOrderVal = hasExplicitSort ? rawSortOrder : 0;
        await db
          .prepare(
            `UPDATE result_exams
             SET title = ?, slug = ?, state_name = ?, state_slug = ?, board_name = ?,
                 result_date = ?, description = ?, status = ?, is_latest = ?, sort_order = ?, updated_at = ?
             WHERE id = ?`
          )
          .bind(title, rawSlug, stateObj.name, stateObj.slug, boardName, resultDate, description, status, isLatest, sortOrderVal, now, id)
          .run();
        refreshPublic(['/results', `/results/${stateObj.slug}`, `/results/${rawSlug}`]);
        return NextResponse.json({ ok: true, id, slug: rawSlug });
      }

      const existing = await db.prepare('SELECT id FROM result_exams WHERE slug = ? LIMIT 1').bind(rawSlug).all();
      const finalSlug = existing.results?.length ? `${rawSlug}-${Date.now().toString(36).slice(-4)}` : rawSlug;

      let nextSortOrder = hasExplicitSort ? rawSortOrder : 0;
      if (!hasExplicitSort) {
        const maxRes = await db
          .prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM result_exams WHERE state_slug = ?')
          .bind(stateObj.slug)
          .all();
        nextSortOrder = Number(maxRes.results?.[0]?.m || 0) + 1;
      }

      await db
        .prepare(
          `INSERT INTO result_exams (
             title, slug, state_name, state_slug, board_name, result_date, description,
             status, is_latest, sort_order, pdf_count, record_count, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`
        )
        .bind(title, finalSlug, stateObj.name, stateObj.slug, boardName, resultDate, description, status, isLatest, nextSortOrder, now, now)
        .run();
      const created = await db.prepare('SELECT * FROM result_exams WHERE slug = ? LIMIT 1').bind(finalSlug).all();
      refreshPublic(['/results', `/results/${stateObj.slug}`, `/results/${finalSlug}`]);
      return NextResponse.json({
        ok: true,
        exam: created.results?.[0] ? mapResultExam(created.results[0]) : null,
      }, { status: 201 });
    }

    if (action === 'reorder_exams') {
      const rawIds = Array.isArray(body.orderedIds) ? body.orderedIds : [];
      const orderedIds = Array.from(
        new Set(rawIds.map(v => parseInt(String(v), 10)).filter(n => Number.isFinite(n) && n > 0))
      );
      if (orderedIds.length === 0) {
        return NextResponse.json({ ok: false, error: 'No valid exam IDs provided to reorder.' }, { status: 400 });
      }

      const stmts = orderedIds.map((examId, idx) =>
        db
          .prepare('UPDATE result_exams SET sort_order = ?, updated_at = ? WHERE id = ?')
          .bind(idx + 1, now, examId)
      );
      if (typeof db.batch === 'function') {
        await db.batch(stmts);
      } else {
        for (const st of stmts) await st.run();
      }

      const stateRes = await db.prepare('SELECT DISTINCT state_slug FROM result_exams').all();
      const statePaths = (stateRes.results || [])
        .map(r => String(r.state_slug || '').trim())
        .filter(Boolean)
        .map(s => `/results/${s}`);
      refreshPublic(['/results', ...statePaths]);
      return NextResponse.json({ ok: true, count: orderedIds.length });
    }

    if (action === 'delete_exam') {
      const id = parseInt(String(body.id || ''), 10);
      if (!Number.isFinite(id) || id <= 0) {
        return NextResponse.json({ ok: false, error: 'Invalid exam ID.' }, { status: 400 });
      }
      const rowRes = await db.prepare('SELECT slug, state_slug FROM result_exams WHERE id = ? LIMIT 1').bind(id).all();
      const row = rowRes.results?.[0];
      await db.prepare('DELETE FROM result_records WHERE result_exam_id = ?').bind(id).run();
      await db.prepare('DELETE FROM result_pdfs WHERE result_exam_id = ?').bind(id).run();
      await db.prepare('DELETE FROM result_exams WHERE id = ?').bind(id).run();
      refreshPublic(['/results', ...(row ? [`/results/${String(row.state_slug)}`, `/results/${String(row.slug)}`] : [])]);
      return NextResponse.json({ ok: true });
    }

    if (action === 'add_pdf_url') {
      const resultExamId = parseInt(String(body.resultExamId || ''), 10);
      const rawUrls = String(body.urls || body.officialPdfUrl || '').trim();
      const baseLabel = String(body.label || '').trim();
      if (!Number.isFinite(resultExamId) || resultExamId <= 0) {
        return NextResponse.json({ ok: false, error: 'Invalid exam ID.' }, { status: 400 });
      }
      const urls = rawUrls
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(s => /^https?:\/\//i.test(s));
      if (urls.length === 0) {
        return NextResponse.json({ ok: false, error: 'Paste at least one valid https:// PDF URL.' }, { status: 400 });
      }
      for (let i = 0; i < urls.length; i++) {
        const u = urls[i];
        const filePart = (() => {
          try {
            return decodeURIComponent(new URL(u).pathname.split('/').pop() || '');
          } catch {
            return '';
          }
        })();
        const label =
          urls.length === 1 && baseLabel
            ? baseLabel
            : baseLabel
              ? `${baseLabel} (${i + 1})`
              : filePart.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ') || `Official Result PDF ${i + 1}`;
        await db
          .prepare(
            `INSERT INTO result_pdfs (
               result_exam_id, label, official_pdf_url, stored_pdf_url, file_name,
               file_size, extraction_status, extracted_count, extraction_note, ai_provider, created_at, updated_at
             ) VALUES (?, ?, ?, '', '', 0, 'pending', 0, '', '', ?, ?)`
          )
          .bind(resultExamId, label, u, now, now)
          .run();
      }
      await recalcResultExamCounts(db, resultExamId);
      return NextResponse.json({ ok: true, addedCount: urls.length }, { status: 201 });
    }

    if (action === 'delete_pdf') {
      const pdfId = parseInt(String(body.pdfId || ''), 10);
      if (!Number.isFinite(pdfId) || pdfId <= 0) {
        return NextResponse.json({ ok: false, error: 'Invalid PDF ID.' }, { status: 400 });
      }
      const pdfRes = await db.prepare('SELECT result_exam_id FROM result_pdfs WHERE id = ? LIMIT 1').bind(pdfId).all();
      const resultExamId = Number(pdfRes.results?.[0]?.result_exam_id || 0);
      await db.prepare('DELETE FROM result_records WHERE result_pdf_id = ?').bind(pdfId).run();
      await db.prepare('DELETE FROM result_pdfs WHERE id = ?').bind(pdfId).run();
      if (resultExamId > 0) await recalcResultExamCounts(db, resultExamId);
      return NextResponse.json({ ok: true });
    }

    if (action === 'extract_pdf_ai') {
      const pdfId = parseInt(String(body.pdfId || ''), 10);
      const replaceExisting = body.replaceExisting !== false;
      const pageHint = String(body.pageHint || '').trim();
      if (!Number.isFinite(pdfId) || pdfId <= 0) {
        return NextResponse.json({ ok: false, error: 'Invalid PDF ID.' }, { status: 400 });
      }
      const pdfRes = await db.prepare('SELECT * FROM result_pdfs WHERE id = ? LIMIT 1').bind(pdfId).all();
      const pdfRow = pdfRes.results?.[0];
      if (!pdfRow) {
        return NextResponse.json({ ok: false, error: 'PDF not found.' }, { status: 404 });
      }
      const pdf = mapResultPdf(pdfRow);
      const examRes = await db.prepare('SELECT title FROM result_exams WHERE id = ? LIMIT 1').bind(pdf.resultExamId).all();
      const examTitle = String(examRes.results?.[0]?.title || 'Exam Result');

      const aiCheck = isAiExtractorConfigured();
      if (!aiCheck.configured) {
        return NextResponse.json(
          {
            ok: false,
            error:
              'GEMINI_API_KEY is not configured in Cloudflare Pages Secrets yet. Add GEMINI_API_KEY to enable AI PDF extraction, or use Bulk CSV/JSON Import below.',
          },
          { status: 503 }
        );
      }

      const pdfBytes = await fetchPdfBytesForExtraction(pdf);
      const extract = await extractCandidatesFromPdfWithAi({
        pdfBuffer: pdfBytes,
        examTitle,
        pdfLabel: pdf.label,
        pageHint,
      });

      if (!extract.ok) {
        await db
          .prepare('UPDATE result_pdfs SET extraction_status = ?, extraction_note = ?, updated_at = ? WHERE id = ?')
          .bind('failed', extract.error || 'AI extraction failed', now, pdfId)
          .run();
        return NextResponse.json({ ok: false, error: extract.error || 'AI extraction failed.' }, { status: 502 });
      }

      if (replaceExisting) {
        await db.prepare('DELETE FROM result_records WHERE result_pdf_id = ?').bind(pdfId).run();
      }

      await insertRecordsBatch(db, pdf.resultExamId, pdfId, extract.records);
      const cntRes = await db.prepare('SELECT COUNT(*) AS c FROM result_records WHERE result_pdf_id = ?').bind(pdfId).all();
      const totalForPdf = Number(cntRes.results?.[0]?.c || 0);

      await db
        .prepare(
          `UPDATE result_pdfs
           SET extraction_status = 'extracted', extracted_count = ?, extraction_note = ?, ai_provider = ?, updated_at = ?
           WHERE id = ?`
        )
        .bind(totalForPdf, extract.note || '', extract.provider || 'gemini', now, pdfId)
        .run();

      await recalcResultExamCounts(db, pdf.resultExamId);
      return NextResponse.json({
        ok: true,
        inserted: extract.records.length,
        totalForPdf,
        provider: extract.provider,
        note: extract.note,
      });
    }

    if (action === 'import_records') {
      const pdfId = parseInt(String(body.pdfId || ''), 10);
      const rawText = String(body.rawText || '');
      const replaceExisting = body.replaceExisting === true;
      if (!Number.isFinite(pdfId) || pdfId <= 0) {
        return NextResponse.json({ ok: false, error: 'Please select a PDF to attach imported rows to.' }, { status: 400 });
      }
      const pdfRes = await db.prepare('SELECT result_exam_id FROM result_pdfs WHERE id = ? LIMIT 1').bind(pdfId).all();
      const resultExamId = Number(pdfRes.results?.[0]?.result_exam_id || 0);
      if (!resultExamId) {
        return NextResponse.json({ ok: false, error: 'PDF not found.' }, { status: 404 });
      }
      const parsed = parseBulkCandidateText(rawText);
      if (parsed.length === 0) {
        return NextResponse.json(
          { ok: false, error: 'No valid candidate rows found. Use CSV (with header roll_number,candidate_name,page_number,...) or JSON array.' },
          { status: 400 }
        );
      }
      if (replaceExisting) {
        await db.prepare('DELETE FROM result_records WHERE result_pdf_id = ?').bind(pdfId).run();
      }
      await insertRecordsBatch(db, resultExamId, pdfId, parsed);
      const cntRes = await db.prepare('SELECT COUNT(*) AS c FROM result_records WHERE result_pdf_id = ?').bind(pdfId).all();
      const totalForPdf = Number(cntRes.results?.[0]?.c || 0);
      await db
        .prepare(
          `UPDATE result_pdfs
           SET extraction_status = 'extracted', extracted_count = ?, extraction_note = ?, ai_provider = 'manual_import', updated_at = ?
           WHERE id = ?`
        )
        .bind(totalForPdf, `Imported ${parsed.length} rows manually/CSV.`, now, pdfId)
        .run();
      await recalcResultExamCounts(db, resultExamId);
      return NextResponse.json({ ok: true, inserted: parsed.length, totalForPdf });
    }

    if (action === 'save_record') {
      const recordId = parseInt(String(body.id || ''), 10);
      const resultExamId = parseInt(String(body.resultExamId || ''), 10);
      const resultPdfId = parseInt(String(body.resultPdfId || ''), 10);
      const roll = String(body.rollNumber || '').trim();
      const name = String(body.candidateName || '').trim();
      const dob = String(body.dob || '').trim();
      const category = String(body.category || '').trim();
      const gender = String(body.gender || '').trim();
      const rankOrMerit = String(body.rankOrMerit || '').trim();
      const marks = String(body.marks || '').trim();
      const statusText = String(body.statusText || '').trim();
      const postName = String(body.postName || '').trim();
      const remarks = String(body.remarks || '').trim();
      const pageNumber = Math.max(0, parseInt(String(body.pageNumber || 0), 10) || 0);
      const rowOrSerial = String(body.rowOrSerial || '').trim();
      const snippet = String(body.sourceLineSnippet || '').trim().slice(0, 500);

      if (!roll) {
        return NextResponse.json({ ok: false, error: 'Roll Number is required.' }, { status: 400 });
      }

      if (Number.isFinite(recordId) && recordId > 0) {
        await db
          .prepare(
            `UPDATE result_records
             SET roll_number = ?, roll_number_norm = ?, candidate_name = ?, dob = ?, dob_norm = ?,
                 category = ?, gender = ?, rank_or_merit = ?, marks = ?, status_text = ?,
                 post_name = ?, remarks = ?, page_number = ?, row_or_serial = ?, source_line_snippet = ?
             WHERE id = ?`
          )
          .bind(
            roll, normLookupKey(roll), name, dob, normDob(dob),
            category, gender, rankOrMerit, marks, statusText,
            postName, remarks, pageNumber, rowOrSerial, snippet, recordId
          )
          .run();
        return NextResponse.json({ ok: true, id: recordId });
      }

      if (!resultExamId || !resultPdfId) {
        return NextResponse.json({ ok: false, error: 'Exam and PDF selection required.' }, { status: 400 });
      }
      await insertRecordsBatch(db, resultExamId, resultPdfId, [
        {
          roll_number: roll,
          candidate_name: name,
          dob,
          category,
          gender,
          rank_or_merit: rankOrMerit,
          marks,
          status_text: statusText,
          post_name: postName,
          remarks,
          page_number: pageNumber,
          row_or_serial: rowOrSerial,
          source_line_snippet: snippet,
        },
      ]);
      const cntRes = await db.prepare('SELECT COUNT(*) AS c FROM result_records WHERE result_pdf_id = ?').bind(resultPdfId).all();
      await db
        .prepare('UPDATE result_pdfs SET extracted_count = ?, extraction_status = ?, updated_at = ? WHERE id = ?')
        .bind(Number(cntRes.results?.[0]?.c || 0), 'extracted', now, resultPdfId)
        .run();
      await recalcResultExamCounts(db, resultExamId);
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    if (action === 'delete_record') {
      const recordId = parseInt(String(body.id || ''), 10);
      if (!Number.isFinite(recordId) || recordId <= 0) {
        return NextResponse.json({ ok: false, error: 'Invalid record ID.' }, { status: 400 });
      }
      const rowRes = await db.prepare('SELECT result_exam_id, result_pdf_id FROM result_records WHERE id = ? LIMIT 1').bind(recordId).all();
      const row = rowRes.results?.[0];
      await db.prepare('DELETE FROM result_records WHERE id = ?').bind(recordId).run();
      if (row) {
        const pdfId = Number(row.result_pdf_id || 0);
        const examId = Number(row.result_exam_id || 0);
        if (pdfId > 0) {
          const cntRes = await db.prepare('SELECT COUNT(*) AS c FROM result_records WHERE result_pdf_id = ?').bind(pdfId).all();
          await db.prepare('UPDATE result_pdfs SET extracted_count = ?, updated_at = ? WHERE id = ?').bind(Number(cntRes.results?.[0]?.c || 0), now, pdfId).run();
        }
        if (examId > 0) await recalcResultExamCounts(db, examId);
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: 'Unknown action.' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ ok: false, error: errMsg(e) }, { status: 500 });
  }
}
