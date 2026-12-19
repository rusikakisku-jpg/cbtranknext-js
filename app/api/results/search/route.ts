export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  ensureResultsSchema,
  getResultsD1,
  mapResultCandidate,
  mapResultPdf,
  normLookupKey,
} from '../../../results/_lib/db';

export async function POST(req: Request) {
  const db = getResultsD1();
  if (!db) {
    return NextResponse.json(
      { ok: false, error: 'Results database is currently unavailable.' },
      { status: 503 }
    );
  }

  let body: {
    examSlug?: string;
    rollNumber?: string;
  } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid search payload.' }, { status: 400 });
  }

  const examSlug = String(body.examSlug || '').trim();
  const rollRaw = String(body.rollNumber || '').trim();

  if (!examSlug) {
    return NextResponse.json({ ok: false, error: 'Exam slug is required.' }, { status: 400 });
  }
  if (!rollRaw) {
    return NextResponse.json({ ok: false, error: 'Please enter your Roll Number / Registration ID.' }, { status: 400 });
  }

  try {
    await ensureResultsSchema(db);
    const examRes = await db
      .prepare("SELECT id, title, slug, state_name, board_name, result_date, record_count, pdf_count FROM result_exams WHERE slug = ? AND status = 'published' LIMIT 1")
      .bind(examSlug)
      .all();
    const examRow = examRes.results?.[0];
    if (!examRow) {
      return NextResponse.json(
        {
          ok: true,
          connected: false,
          matches: [],
          pdfs: [],
          message: 'Result PDF data has not been published for this exam yet.',
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const resultExamId = Number(examRow.id || 0);
    const pdfsRes = await db
      .prepare('SELECT * FROM result_pdfs WHERE result_exam_id = ? ORDER BY id ASC')
      .bind(resultExamId)
      .all();
    const pdfs = (pdfsRes.results || []).map(mapResultPdf);

    if (Number(examRow.record_count || 0) === 0) {
      return NextResponse.json(
        {
          ok: true,
          connected: true,
          hasRecords: false,
          matches: [],
          pdfs,
          message: 'Official PDF(s) are linked below, and searchable extracted data is being processed.',
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const rollNorm = normLookupKey(rollRaw);
    const rowsRes = await db
      .prepare(
        `SELECT r.*, p.label AS pdf_label, p.official_pdf_url, p.stored_pdf_url
         FROM result_records r
         LEFT JOIN result_pdfs p ON p.id = r.result_pdf_id
         WHERE r.result_exam_id = ? AND r.roll_number_norm = ?
         ORDER BY r.page_number ASC, r.id ASC
         LIMIT 25`
      )
      .bind(resultExamId, rollNorm)
      .all();

    const matches = (rowsRes.results || []).map(r => {
      const rec = mapResultCandidate(r);
      const rawUrl = rec.officialPdfUrl || rec.storedPdfUrl || '';
      const pageHash = rec.pageNumber > 0 ? `#page=${rec.pageNumber}` : '';
      return {
        ...rec,
        pdfViewerUrl: rawUrl ? `${rawUrl}${rawUrl.includes('#') ? '' : pageHash}` : '',
        backupViewerUrl:
          rec.storedPdfUrl && rec.storedPdfUrl !== rec.officialPdfUrl
            ? `${rec.storedPdfUrl}${rec.storedPdfUrl.includes('#') ? '' : pageHash}`
            : '',
      };
    });

    return NextResponse.json(
      {
        ok: true,
        connected: true,
        hasRecords: true,
        matches,
        pdfs,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to search results.' },
      { status: 500 }
    );
  }
}
