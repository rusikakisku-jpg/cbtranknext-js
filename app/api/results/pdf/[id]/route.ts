export const runtime = 'edge';

/**
 * Same-origin, range-capable copy of a published result PDF for the public highlight viewer.
 * pdf.js asks for byte ranges, so a visitor downloads only the few hundred KB needed for the
 * one page that contains their row — not the whole 20 MB file.
 * Only PDFs of PUBLISHED exams that are stored in our own R2 bucket are served.
 */
import { getRequestContext } from '@cloudflare/next-on-pages';
import { ensureResultsSchema, getResultsD1, pickResultsEnv } from '../../../../results/_lib/db';

interface R2Range { offset: number; length?: number }
interface R2Body {
  size: number;
  httpEtag?: string;
  body?: ReadableStream;
  arrayBuffer: () => Promise<ArrayBuffer>;
}
interface R2Like {
  get: (key: string, opts?: { range?: R2Range | { suffix: number } }) => Promise<R2Body | null>;
  head: (key: string) => Promise<{ size: number; httpEtag?: string } | null>;
}

function getBucket(): R2Like | null {
  try {
    const env = getRequestContext().env as unknown as Record<string, unknown>;
    for (const k of ['R2', 'BUCKET', 'UPLOAD_BUCKET']) {
      const b = env[k] as R2Like | undefined;
      if (b && typeof b.get === 'function' && typeof b.head === 'function') return b;
    }
  } catch { /* not on Cloudflare */ }
  return null;
}

const notFound = () =>
  new Response('PDF not available', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=60' } });

async function locate(id: number): Promise<string | null> {
  const db = getResultsD1();
  if (!db) return null;
  await ensureResultsSchema(db);
  const res = await db
    .prepare(
      `SELECT p.file_name, p.stored_pdf_url
       FROM result_pdfs p JOIN result_exams e ON e.id = p.result_exam_id
       WHERE p.id = ? AND e.status = 'published' LIMIT 1`
    )
    .bind(id)
    .all();
  const row = res.results?.[0];
  if (!row) return null;
  const base = (pickResultsEnv('R2_PUBLIC_DOMAIN') || 'https://upload.cbtrank.com').replace(/\/+$/, '');
  const stored = String(row.stored_pdf_url || '');
  const key = String(row.file_name || '') || (stored.startsWith(base) ? stored.slice(base.length).replace(/^\/+/, '') : '');
  return key && /\.pdf$/i.test(key) ? key : null;
}

async function handle(req: Request, params: Promise<{ id: string }>, headOnly: boolean) {
  const { id: idRaw } = await params;
  const id = parseInt(idRaw, 10);
  if (!Number.isFinite(id) || id <= 0) return notFound();
  const bucket = getBucket();
  if (!bucket) return notFound();
  let key: string | null = null;
  try {
    key = await locate(id);
  } catch {
    key = null;
  }
  if (!key) return notFound();

  const meta = await bucket.head(key);
  if (!meta) return notFound();
  const size = meta.size;
  const baseHeaders: Record<string, string> = {
    'Content-Type': 'application/pdf',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  };
  if (meta.httpEtag) baseHeaders.ETag = meta.httpEtag;

  if (headOnly) {
    return new Response(null, { status: 200, headers: { ...baseHeaders, 'Content-Length': String(size) } });
  }

  const range = req.headers.get('range');
  const m = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
  if (m && (m[1] || m[2])) {
    let start: number;
    let end: number;
    if (m[1]) {
      start = parseInt(m[1], 10);
      end = m[2] ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
    } else {
      const suffix = parseInt(m[2], 10);
      start = Math.max(0, size - suffix);
      end = size - 1;
    }
    if (start >= size || start > end) {
      return new Response(null, { status: 416, headers: { ...baseHeaders, 'Content-Range': `bytes */${size}` } });
    }
    const obj = await bucket.get(key, { range: { offset: start, length: end - start + 1 } });
    if (!obj) return notFound();
    return new Response(obj.body ?? (await obj.arrayBuffer()), {
      status: 206,
      headers: { ...baseHeaders, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) },
    });
  }

  const obj = await bucket.get(key);
  if (!obj) return notFound();
  return new Response(obj.body ?? (await obj.arrayBuffer()), {
    status: 200,
    headers: { ...baseHeaders, 'Content-Length': String(size) },
  });
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(req, ctx.params, false);
}

export async function HEAD(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(req, ctx.params, true);
}
