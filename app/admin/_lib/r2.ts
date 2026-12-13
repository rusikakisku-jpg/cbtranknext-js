/**
 * Cloudflare R2 media (upload.cbtrank.com) for the admin — same logic as the live blogs worker
 * (worker-blogs-crud): SEO-clean filenames, no silent overwrite (random suffix), URL import with
 * a 12s timeout and the same Indian-Govt firewall hint, list newest-first, rename (also rewrites
 * links inside D1 blogs) and delete.
 * Needs an R2 bucket binding on the Pages project (wrangler.toml [[r2_buckets]] binding = "R2").
 * Without it every call fails with a clear "R2 not connected" message — nothing else breaks.
 */
import { getRequestContext } from '@cloudflare/next-on-pages';
import { getAdminEnv } from './env';
import { d1Batch } from './db';

interface R2ObjectLike { key: string; size?: number; uploaded?: Date | string; httpEtag?: string; httpMetadata?: { contentType?: string; cacheControl?: string } ; customMetadata?: Record<string, string>; arrayBuffer?: () => Promise<ArrayBuffer> }
interface R2BucketLike {
  put: (key: string, value: ArrayBuffer, opts?: unknown) => Promise<unknown>;
  head: (key: string) => Promise<R2ObjectLike | null>;
  get: (key: string) => Promise<(R2ObjectLike & { arrayBuffer: () => Promise<ArrayBuffer> }) | null>;
  delete: (key: string) => Promise<void>;
  list: (opts?: { limit?: number; cursor?: string }) => Promise<{ objects: R2ObjectLike[]; truncated?: boolean; cursor?: string }>;
}

export class R2NotConnectedError extends Error {
  constructor() {
    super('Cloudflare R2 is not connected to the website yet (add the R2 bucket binding "R2" in wrangler.toml). You can still paste an image URL.');
  }
}

export function getR2(): R2BucketLike | null {
  let env: Record<string, unknown> = {};
  try { env = getRequestContext().env as unknown as Record<string, unknown>; } catch { return null; }
  const ok = (v: unknown): v is R2BucketLike => !!v && typeof (v as R2BucketLike).put === 'function' && typeof (v as R2BucketLike).head === 'function';
  for (const k of ['R2', 'BUCKET', 'UPLOAD_BUCKET', 'IMAGES_BUCKET', 'IMAGES']) if (ok(env[k])) return env[k] as R2BucketLike;
  return null;
}

function bucket(): R2BucketLike {
  const b = getR2();
  if (!b) throw new R2NotConnectedError();
  return b;
}

export const publicBase = () => getAdminEnv().r2PublicDomain;

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/svg+xml': '.svg',
  'application/pdf': '.pdf', 'application/zip': '.zip', 'text/plain': '.txt', 'text/csv': '.csv',
};
const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml',
  ico: 'image/x-icon', avif: 'image/avif', bmp: 'image/bmp', pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', txt: 'text/plain; charset=utf-8',
  csv: 'text/csv; charset=utf-8', zip: 'application/zip', rar: 'application/x-rar-compressed',
};

export type AssetType = 'image' | 'pdf' | 'document' | 'archive' | 'other';
export function assetType(name: string, contentType = ''): AssetType {
  const ext = (name.split('.').pop() || '').toLowerCase();
  const ct = contentType.toLowerCase();
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'ico', 'avif', 'bmp'].includes(ext) || ct.startsWith('image/')) return 'image';
  if (ext === 'pdf' || ct.includes('pdf')) return 'pdf';
  if (['doc', 'docx', 'xls', 'xlsx', 'txt', 'csv', 'ppt', 'pptx'].includes(ext)) return 'document';
  if (['zip', 'rar', 'tar', 'gz', '7z'].includes(ext)) return 'archive';
  return 'other';
}

function cleanSlug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export interface UploadResult { url: string; filename: string; size: number; contentType: string }

export async function putFile(data: ArrayBuffer, originalName: string, mimeType: string, allowOverwrite = false): Promise<UploadResult> {
  const b = bucket();
  if (!data || data.byteLength === 0) throw new Error('Uploaded file is empty (0 bytes).');
  if (data.byteLength > 25 * 1024 * 1024) throw new Error('File is larger than 25 MB.');
  const dot = originalName.lastIndexOf('.');
  const ext = dot !== -1 ? originalName.slice(dot).toLowerCase() : (EXT_BY_MIME[mimeType] || '.bin');
  const slug = cleanSlug(dot !== -1 ? originalName.slice(0, dot) : originalName) || `file-${Date.now()}`;
  let key = slug + ext;
  if (!allowOverwrite) {
    try { if (await b.head(key)) key = `${slug}-${Math.random().toString(36).slice(2, 7)}${ext}`; } catch { /* ignore */ }
  }
  await b.put(key, data, { httpMetadata: { contentType: mimeType || 'application/octet-stream', cacheControl: 'public, max-age=31536000, immutable' } });
  return { url: `${publicBase()}/${key}`, filename: key, size: data.byteLength, contentType: mimeType };
}

const GOV_RE = /(\.gov\.in|\.nic\.in|indianrailways|ssc\.nic\.in|upsc\.gov\.in)/i;

export async function importFromUrl(remoteUrl: string, filename = ''): Promise<UploadResult> {
  bucket();
  const url = remoteUrl.trim();
  if (!/^https?:\/\//i.test(url)) throw new Error('Invalid URL. It must begin with http:// or https://');
  if (url.startsWith(publicBase())) return { url, filename: url.split('/').pop() || '', size: 0, contentType: '' };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  let res: Response;
  try {
    res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'image/avif,image/webp,image/apng,*/*;q=0.8,application/pdf',
        Referer: url,
      },
    });
  } catch (e) {
    const timeout = e instanceof Error && e.name === 'AbortError';
    throw new Error((timeout ? 'The remote server took longer than 12s.' : 'Network error fetching the URL.')
      + (GOV_RE.test(url) ? ' Indian Govt sites (NIC/Railways/SSC) block cloud servers — open the file in your browser, download it, then use "Upload".' : ''));
  } finally { clearTimeout(t); }
  if (!res.ok) {
    throw new Error(`Failed to fetch the URL (${res.status}).` + (GOV_RE.test(url) || [403, 520, 521, 525].includes(res.status)
      ? ' This site blocks cloud servers — open the file in your browser, download it, then use "Upload".' : ''));
  }
  const data = await res.arrayBuffer();
  let mime = (res.headers.get('content-type') || 'application/octet-stream').split(';')[0].trim();
  let name = filename;
  if (!name) {
    try {
      const u = new URL(url);
      const parts = u.pathname.split('/').filter(Boolean);
      name = decodeURIComponent(parts.reverse().find(p => /\.[a-z0-9]{2,5}$/i.test(p)) || parts[0] || 'file');
    } catch { name = 'file'; }
  }
  if (!/\.[a-z0-9]{2,5}$/i.test(name) && EXT_BY_MIME[mime]) name += EXT_BY_MIME[mime];
  if (mime === 'application/octet-stream') mime = MIME_BY_EXT[(name.split('.').pop() || '').toLowerCase()] || mime;
  return putFile(data, name, mime);
}

export interface AssetItem { key: string; url: string; size: number; uploaded: string; contentType: string; type: AssetType }

export async function listAssets(limit = 250): Promise<{ assets: AssetItem[]; truncated: boolean }> {
  const b = bucket();
  const listed = await b.list({ limit: Math.min(Math.max(limit, 1), 500) });
  const objs = [...(listed.objects || [])].sort((a, z) => new Date(z.uploaded || 0).getTime() - new Date(a.uploaded || 0).getTime());
  return {
    truncated: Boolean(listed.truncated),
    assets: objs.map(o => ({
      key: o.key,
      url: `${publicBase()}/${o.key.replace(/^\/+/, '')}`,
      size: o.size || 0,
      uploaded: o.uploaded ? new Date(o.uploaded).toISOString() : '',
      contentType: o.httpMetadata?.contentType || '',
      type: assetType(o.key, o.httpMetadata?.contentType || ''),
    })),
  };
}

/** Rename = copy + delete, then rewrite references inside D1 blogs (exactly like the worker). */
export async function renameAsset(oldKeyRaw: string, newKeyRaw: string): Promise<{ newKey: string; newUrl: string }> {
  const b = bucket();
  const oldKey = oldKeyRaw.trim().replace(/^\/+/, '');
  let newKey = newKeyRaw.trim().replace(/^\/+/, '');
  if (!oldKey || !newKey) throw new Error('Old and new names are required.');
  const oldDot = oldKey.lastIndexOf('.');
  const oldExt = oldDot !== -1 ? oldKey.slice(oldDot).toLowerCase() : '';
  if (newKey.lastIndexOf('.') === -1 && oldExt) newKey += oldExt;
  const nd = newKey.lastIndexOf('.');
  const finalKey = (cleanSlug(nd !== -1 ? newKey.slice(0, nd) : newKey) || `file-${Date.now()}`) + (nd !== -1 ? newKey.slice(nd).toLowerCase() : '');
  if (finalKey === oldKey) throw new Error('New filename is the same as the current one.');
  const obj = await b.get(oldKey);
  if (!obj) throw new Error(`Asset '${oldKey}' not found.`);
  if (await b.head(finalKey)) throw new Error(`An asset named '${finalKey}' already exists.`);
  const ext = (finalKey.split('.').pop() || '').toLowerCase();
  await b.put(finalKey, await obj.arrayBuffer(), {
    httpMetadata: {
      contentType: obj.httpMetadata?.contentType || MIME_BY_EXT[ext] || 'application/octet-stream',
      cacheControl: obj.httpMetadata?.cacheControl || 'public, max-age=31536000, immutable',
    },
    customMetadata: obj.customMetadata || {},
  });
  await b.delete(oldKey);
  try {
    await d1Batch([
      { sql: 'UPDATE blogs SET cover_image = REPLACE(cover_image, ?, ?), image = REPLACE(image, ?, ?) WHERE cover_image LIKE ? OR image LIKE ?', params: [oldKey, finalKey, oldKey, finalKey, `%${oldKey}%`, `%${oldKey}%`] },
      { sql: 'UPDATE blogs SET content = REPLACE(content, ?, ?), description = REPLACE(description, ?, ?) WHERE content LIKE ? OR description LIKE ?', params: [oldKey, finalKey, oldKey, finalKey, `%${oldKey}%`, `%${oldKey}%`] },
    ]);
  } catch { /* blog link sync is best effort, same as the worker */ }
  return { newKey: finalKey, newUrl: `${publicBase()}/${finalKey}` };
}

export async function deleteAsset(key: string): Promise<void> {
  const k = key.trim().replace(/^\/+/, '');
  if (!k) throw new Error('Missing asset name.');
  await bucket().delete(k);
}
