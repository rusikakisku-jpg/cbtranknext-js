export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  ensureResultsSchema,
  getResultsD1,
  mapResultCandidate,
  mapResultPdf,
  normLookupKey,
} from '../../../results/_lib/db';
import { ensureResultsGeoSchema, parseRowBox } from '../../../results/_lib/geo';

/* ── Abuse protection: best-effort per-IP limit (per edge isolate). For a hard global limit
 *    also add a Cloudflare WAF rate-limiting rule on /api/results/search. ── */
const RATE_LIMIT = 30; // searches per IP per minute
const rateHits = new Map<string, { n: number; reset: number }>();
function rateLimited(req: Request): boolean {
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const now = Date.now();
  if (rateHits.size > 5000) {
    for (const [k, v] of rateHits) if (v.reset < now) rateHits.delete(k);
  }
  const hit = rateHits.get(ip);
  if (!hit || hit.reset < now) {
    rateHits.set(ip, { n: 1, reset: now + 60_000 });
    return false;
  }
  hit.n++;
  return hit.n > RATE_LIMIT;
}

/* ── Edge cache: identical lookups (result-day refreshes) never reach D1 twice in 2 minutes ── */
const CACHE_TTL = 120;
function edgeCache(): Cache | null {
  try {
    return (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default || null;
  } catch {
    return null;
  }
}
const cacheKeyFor = (req: Request, slug: string, roll: string) =>
  new Request(`${new URL(req.url).origin}/__results-search-cache/v1/${encodeURIComponent(slug)}/${encodeURIComponent(roll)}`);

/** Public columns only — DOB / normalised keys never leave the database. */
const PUBLIC_RECORD_COLUMNS = `r.id, r.result_exam_id, r.result_pdf_id, r.roll_number, r.candidate_name,
  r.category, r.gender, r.rank_or_merit, r.marks, r.status_text, r.post_name, r.remarks,
  r.page_number, r.row_or_serial, r.source_line_snippet, r.extra_json, r.bbox_json`;

export async function POST(req: Request) {
  if (rateLimited(req)) {
    return NextResponse.json(
      { ok: false, error: 'Too many searches from your network. Please wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' } }
    );
  }
  return searchResults(req);
}

async function searchResults(req: Request) {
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
    if (!rollNorm || rollNorm.length > 40) {
      return NextResponse.json({ ok: false, error: 'Please enter a valid Roll Number / Registration ID.' }, { status: 400 });
    }

    const cache = edgeCache();
    const cacheKey = cacheKeyFor(req, examSlug, rollNorm);
    if (cache) {
      try {
        const hit = await cache.match(cacheKey);
        if (hit) {
          return new Response(hit.body, { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Results-Cache': 'HIT' } });
        }
      } catch { /* cache is best effort */ }
    }

    await ensureResultsGeoSchema(db);
    const rowsRes = await db
      .prepare(
        `SELECT ${PUBLIC_RECORD_COLUMNS}, p.label AS pdf_label, p.official_pdf_url, p.stored_pdf_url, p.file_name AS pdf_file_name
         FROM result_records r
         LEFT JOIN result_pdfs p ON p.id = r.result_pdf_id
         WHERE r.result_exam_id = ? AND r.roll_number_norm = ?
         ORDER BY r.page_number ASC, r.id ASC
         LIMIT 25`
      )
      .bind(resultExamId, rollNorm)
      .all();

    const matches = (rowsRes.results || []).map(r => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { dob: _dob, ...rec } = mapResultCandidate(r);
      const rawUrl = rec.officialPdfUrl || rec.storedPdfUrl || '';
      const pageHash = rec.pageNumber > 0 ? `#page=${rec.pageNumber}` : '';
      const fileName = String(r.pdf_file_name || '');
      return {
        ...rec,
        pdfViewerUrl: rawUrl ? `${rawUrl}${rawUrl.includes('#') ? '' : pageHash}` : '',
        backupViewerUrl:
          rec.storedPdfUrl && rec.storedPdfUrl !== rec.officialPdfUrl
            ? `${rec.storedPdfUrl}${rec.storedPdfUrl.includes('#') ? '' : pageHash}`
            : '',
        rowBox: parseRowBox(r.bbox_json),
        highlightPdfUrl: fileName && /\.pdf$/i.test(fileName) && rec.pageNumber > 0 ? `/api/results/pdf/${rec.resultPdfId}` : '',
      };
    });

    const payload = JSON.stringify({
      ok: true,
      connected: true,
      hasRecords: true,
      matches,
      pdfs,
    });
    if (cache) {
      try {
        await cache.put(
          cacheKey,
          new Response(payload, { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${CACHE_TTL}` } })
        );
      } catch { /* cache is best effort */ }
    }
    return new Response(payload, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Results-Cache': 'MISS' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to search results.' },
      { status: 500 }
    );
  }
}
