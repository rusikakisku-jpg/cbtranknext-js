export const runtime = 'edge';

/**
 * Admin API for the free pdf.js result parser (additive — the existing /admin/api/results
 * route is untouched).
 *   GET  ?pdfId=N                      → the PDF bytes (R2 first, else the official URL) so the
 *                                        admin's browser can parse it same-origin.
 *   POST {action:'import_parsed', …}   → insert one chunk of parsed rows (with row boxes).
 */
import { NextResponse } from 'next/server';
import { guard, errMsg, refreshPublic } from '../../_lib/http';
import { getR2, publicBase } from '../../_lib/r2';
import {
  ensureResultsSchema,
  getResultsD1,
  normDob,
  normLookupKey,
  recalcResultExamCounts,
  type D1DatabaseLike,
} from '../../../results/_lib/db';
import { ensureResultsGeoSchema, serializeRowBox } from '../../../results/_lib/geo';

const MAX_ROWS_PER_CHUNK = 2000;
const s = (v: unknown, max = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const db = getResultsD1();
  if (!db) return NextResponse.json({ ok: false, error: 'Cloudflare D1 binding DB unavailable.' }, { status: 503 });

  const pdfId = parseInt(new URL(req.url).searchParams.get('pdfId') || '', 10);
  if (!Number.isFinite(pdfId) || pdfId <= 0) {
    return NextResponse.json({ ok: false, error: 'Invalid PDF ID.' }, { status: 400 });
  }
  try {
    await ensureResultsSchema(db);
    const res = await db
      .prepare('SELECT file_name, stored_pdf_url, official_pdf_url FROM result_pdfs WHERE id = ? LIMIT 1')
      .bind(pdfId)
      .all();
    const row = res.results?.[0];
    if (!row) return NextResponse.json({ ok: false, error: 'PDF not found.' }, { status: 404 });

    const r2 = getR2();
    const base = publicBase();
    const stored = String(row.stored_pdf_url || '');
    const key = String(row.file_name || '') || (stored.startsWith(base) ? stored.slice(base.length).replace(/^\/+/, '') : '');
    if (r2 && key) {
      const obj = await r2.get(key);
      if (obj) {
        return new Response(await obj.arrayBuffer(), {
          headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' },
        });
      }
    }
    const url = stored || String(row.official_pdf_url || '');
    if (!/^https?:\/\//i.test(url)) {
      return NextResponse.json({ ok: false, error: 'This PDF has no file in R2 and no valid URL.' }, { status: 404 });
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 25000);
    try {
      const remote = await fetch(url, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', Accept: 'application/pdf,*/*' },
      });
      if (!remote.ok) {
        return NextResponse.json(
          { ok: false, error: `Could not download the PDF (HTTP ${remote.status}). Govt servers often block cloud downloads — upload the PDF file to R2 instead.` },
          { status: 502 }
        );
      }
      return new Response(await remote.arrayBuffer(), {
        headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' },
      });
    } finally {
      clearTimeout(t);
    }
  } catch (e) {
    return NextResponse.json({ ok: false, error: errMsg(e) }, { status: 500 });
  }
}

async function insertParsedChunk(
  db: D1DatabaseLike,
  resultExamId: number,
  resultPdfId: number,
  records: Record<string, unknown>[]
): Promise<number> {
  const now = new Date().toISOString();
  const stmts = [];
  for (const r of records) {
    const roll = s(r.roll_number, 64);
    if (!roll) continue;
    const extraIn = r.extra && typeof r.extra === 'object' && !Array.isArray(r.extra) ? (r.extra as Record<string, unknown>) : {};
    const extra: Record<string, string> = {};
    for (const [k, v] of Object.entries(extraIn).slice(0, 20)) {
      const kk = s(k, 60);
      const vv = s(v, 300);
      if (kk && vv) extra[kk] = vv;
    }
    const dob = s(r.dob, 40);
    const page = Math.max(0, Math.min(100000, Number(r.page_number) || 0));
    stmts.push(
      db
        .prepare(
          `INSERT INTO result_records (
             result_exam_id, result_pdf_id, roll_number, roll_number_norm,
             candidate_name, dob, dob_norm, category, gender, rank_or_merit,
             marks, status_text, post_name, remarks, page_number,
             row_or_serial, source_line_snippet, extra_json, created_at, bbox_json
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          resultExamId,
          resultPdfId,
          roll,
          normLookupKey(roll),
          s(r.candidate_name, 200),
          dob,
          normDob(dob),
          s(r.category, 60),
          s(r.gender, 30),
          s(r.rank_or_merit, 60),
          s(r.marks, 60),
          s(r.status_text, 120),
          s(r.post_name, 200),
          s(r.remarks, 300),
          page,
          s(r.row_or_serial, 30),
          s(r.source_line_snippet, 500),
          JSON.stringify(extra),
          now,
          serializeRowBox(r.bbox)
        )
    );
  }
  const BATCH = 100;
  for (let i = 0; i < stmts.length; i += BATCH) {
    const part = stmts.slice(i, i + BATCH);
    if (typeof db.batch === 'function') await db.batch(part);
    else for (const st of part) await st.run();
  }
  return stmts.length;
}

export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const db = getResultsD1();
  if (!db) return NextResponse.json({ ok: false, error: 'Cloudflare D1 binding DB unavailable.' }, { status: 503 });

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    if (String(body.action || '') !== 'import_parsed') {
      return NextResponse.json({ ok: false, error: 'Unknown action.' }, { status: 400 });
    }
    const pdfId = parseInt(String(body.pdfId || ''), 10);
    const records = Array.isArray(body.records) ? (body.records as Record<string, unknown>[]) : [];
    const replaceExisting = body.replaceExisting === true;
    const isFinal = body.final === true;
    if (!Number.isFinite(pdfId) || pdfId <= 0) {
      return NextResponse.json({ ok: false, error: 'Invalid PDF ID.' }, { status: 400 });
    }
    if (records.length > MAX_ROWS_PER_CHUNK) {
      return NextResponse.json({ ok: false, error: `Send at most ${MAX_ROWS_PER_CHUNK} rows per request.` }, { status: 413 });
    }

    await ensureResultsSchema(db);
    await ensureResultsGeoSchema(db);

    const pdfRes = await db
      .prepare(
        `SELECT p.result_exam_id, e.slug, e.state_slug
         FROM result_pdfs p JOIN result_exams e ON e.id = p.result_exam_id
         WHERE p.id = ? LIMIT 1`
      )
      .bind(pdfId)
      .all();
    const pdfRow = pdfRes.results?.[0];
    const resultExamId = Number(pdfRow?.result_exam_id || 0);
    if (!resultExamId) return NextResponse.json({ ok: false, error: 'PDF not found.' }, { status: 404 });

    if (replaceExisting) {
      await db.prepare('DELETE FROM result_records WHERE result_pdf_id = ?').bind(pdfId).run();
    }
    const inserted = await insertParsedChunk(db, resultExamId, pdfId, records);

    let totalForPdf = 0;
    if (isFinal) {
      const cnt = await db.prepare('SELECT COUNT(*) AS c FROM result_records WHERE result_pdf_id = ?').bind(pdfId).all();
      totalForPdf = Number(cnt.results?.[0]?.c || 0);
      const note = s(body.note, 400) || `Parsed ${totalForPdf} rows from the PDF text (pdf.js).`;
      await db
        .prepare(
          `UPDATE result_pdfs
           SET extraction_status = 'extracted', extracted_count = ?, extraction_note = ?, ai_provider = 'pdfjs_parser', updated_at = ?
           WHERE id = ?`
        )
        .bind(totalForPdf, note, new Date().toISOString(), pdfId)
        .run();
      await recalcResultExamCounts(db, resultExamId);
      const slug = String(pdfRow?.slug || '');
      const stateSlug = String(pdfRow?.state_slug || 'all-india');
      refreshPublic(['/results', `/results/${stateSlug}`, `/results/${slug}`]);
    }
    return NextResponse.json({ ok: true, inserted, totalForPdf });
  } catch (e) {
    return NextResponse.json({ ok: false, error: errMsg(e) }, { status: 500 });
  }
}
