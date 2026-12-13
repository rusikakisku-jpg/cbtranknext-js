/**
 * /api/assets (setup.cbtrank.com) — R2 media library for the admin (admin session required).
 *   GET                                   → list assets (newest first)
 *   POST multipart  file=<File>           → upload
 *   POST JSON {action:'import', url}      → import from a URL
 *   POST JSON {action:'rename', oldKey, newKey}
 *   POST JSON {action:'delete', key}
 */
import { NextResponse } from 'next/server';
import { guard, errMsg } from '../../_lib/http';
import { listAssets, putFile, importFromUrl, renameAsset, deleteAsset, R2NotConnectedError, getR2, publicBase } from '../../_lib/r2';

export const runtime = 'edge';

const fail = (e: unknown) => NextResponse.json(
  { error: errMsg(e), r2Connected: !(e instanceof R2NotConnectedError) },
  { status: e instanceof R2NotConnectedError ? 503 : 400 }
);

export async function GET(req: Request) {
  const denied = await guard(req); if (denied) return denied;
  if (!getR2()) return NextResponse.json({ r2Connected: false, assets: [], domain: publicBase() });
  try {
    const { assets, truncated } = await listAssets(250);
    return NextResponse.json({ r2Connected: true, assets, truncated, domain: publicBase() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  const denied = await guard(req); if (denied) return denied;
  try {
    const ct = req.headers.get('content-type') || '';
    if (ct.includes('multipart/form-data')) {
      const fd = await req.formData();
      const file = fd.get('file') || fd.get('image');
      if (!file || typeof file === 'string') throw new Error("No file found in the 'file' field.");
      const f = file as File;
      const out = await putFile(await f.arrayBuffer(), f.name || 'file', f.type || 'application/octet-stream');
      // `location` lets the TinyMCE image uploader use the response directly
      return NextResponse.json({ ok: true, ...out, location: out.url }, { status: 201 });
    }
    const body = (await req.json().catch(() => ({}))) as Record<string, string>;
    if (body.action === 'import') return NextResponse.json({ ok: true, ...(await importFromUrl(String(body.url || ''), String(body.filename || ''))) }, { status: 201 });
    if (body.action === 'rename') return NextResponse.json({ ok: true, ...(await renameAsset(String(body.oldKey || ''), String(body.newKey || ''))) });
    if (body.action === 'delete') { await deleteAsset(String(body.key || '')); return NextResponse.json({ ok: true }); }
    throw new Error('Unknown action.');
  } catch (e) { return fail(e); }
}
