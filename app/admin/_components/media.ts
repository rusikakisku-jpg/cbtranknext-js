'use client';
/** Browser helpers for the admin media library (ported from the blogs worker portal). */

/** Convert jpg/png/bmp… to WebP (max 1600px wide, quality 0.82). SVG/GIF and non-images are untouched. */
export async function toWebpIfImage(file: File, maxWidth = 1600, quality = 0.82): Promise<File> {
  if (!file || !file.type || !file.type.startsWith('image/')) return file;
  if (file.type === 'image/svg+xml' || file.type === 'image/gif' || file.type === 'image/webp') return file;
  return new Promise(resolve => {
    try {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        if (w > maxWidth) { h = Math.round((h * maxWidth) / w); w = maxWidth; }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(file);
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(blob => {
          if (!blob) return resolve(file);
          const base = (file.name || 'image').replace(/\.[^/.]+$/, '');
          resolve(new File([blob], `${base}.webp`, { type: 'image/webp' }));
        }, 'image/webp', quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    } catch { resolve(file); }
  });
}

export interface AssetItem { key: string; url: string; size: number; uploaded: string; contentType: string; type: 'image' | 'pdf' | 'document' | 'archive' | 'other' }

async function readJson(res: Response) {
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && json.redirect) { window.location.href = json.redirect; throw new Error('Session expired'); }
  if (!res.ok || json.error) throw new Error(json.error || `Request failed (HTTP ${res.status})`);
  return json;
}

export function assetsApi(base: string) {
  const ep = `${base}/api/assets`;
  return {
    list: async (): Promise<{ r2Connected: boolean; assets: AssetItem[] }> =>
      readJson(await fetch(ep, { headers: { Accept: 'application/json' }, cache: 'no-store', credentials: 'same-origin' })),
    upload: async (file: File): Promise<{ url: string; filename: string }> => {
      const fd = new FormData();
      fd.append('file', await toWebpIfImage(file));
      return readJson(await fetch(ep, { method: 'POST', body: fd, headers: { Accept: 'application/json' }, credentials: 'same-origin' }));
    },
    action: async (body: Record<string, string>) =>
      readJson(await fetch(ep, { method: 'POST', body: JSON.stringify(body), headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, credentials: 'same-origin' })),
  };
}

export function formatSize(bytes: number): string {
  if (!bytes) return '0 B';
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function escapeHtml(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

/** HTML inserted into an article for an asset (same markup as the worker). */
export function assetInsertHtml(a: { url: string; key: string; type: string }): string {
  const u = escapeHtml(a.url), n = escapeHtml(a.key);
  if (a.type === 'image') return `<p><img src="${u}" alt="${n}" style="max-width:100%; height:auto; border-radius:10px; margin:16px 0;" /></p>`;
  if (a.type === 'pdf') return `<p><a href="${u}" target="_blank" rel="noopener noreferrer" class="btn-pdf-download" style="display:inline-flex; align-items:center; gap:8px; padding:10px 18px; background:#ef4444; color:#fff; border-radius:8px; text-decoration:none; font-weight:700; margin:12px 0;">📄 Download Official PDF Notice (${n}) ↗</a></p>`;
  return `<p><a href="${u}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8; font-weight:600; text-decoration:underline;">📥 Download ${n} ↗</a></p>`;
}
