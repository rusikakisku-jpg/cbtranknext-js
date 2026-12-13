'use client';
/**
 * Cloudflare R2 Media & Assets Library (same features as the blogs worker portal):
 * upload (auto WebP), import from URL, type filter tabs, search, use as cover,
 * insert into article, rename (also updates blog links), copy URL, delete.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { assetsApi, formatSize, type AssetItem } from './media';

export type AssetsMode = 'manage' | 'cover' | 'editor';
type Filter = 'all' | AssetItem['type'];

export default function AssetsModal({ base, mode, open, onClose, onPickCover, onInsert }: {
  base: string; mode: AssetsMode; open: boolean; onClose: () => void;
  onPickCover?: (url: string) => void; onInsert?: (a: AssetItem) => void;
}) {
  const api = useMemo(() => assetsApi(base), [base]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [connected, setConnected] = useState(true);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [importUrl, setImportUrl] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { const r = await api.list(); setConnected(r.r2Connected); setAssets(r.assets || []); }
    catch (e) { setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Could not load assets' }); }
    setLoading(false);
  }, [api]);

  useEffect(() => { if (open) { setFilter(mode === 'cover' ? 'image' : 'all'); load(); } }, [open, mode, load]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  const counts = useMemo(() => {
    const c = { all: assets.length, image: 0, pdf: 0, document: 0, archive: 0, other: 0 } as Record<Filter, number>;
    assets.forEach(a => { c[a.type]++; });
    return c;
  }, [assets]);
  const shown = useMemo(() => assets.filter(a => (filter === 'all' || a.type === filter)
    && (!q || a.key.toLowerCase().includes(q.toLowerCase()))), [assets, filter, q]);

  const say = (kind: 'ok' | 'err', text: string) => { setMsg({ kind, text }); window.setTimeout(() => setMsg(m => (m && m.text === text ? null : m)), 4000); };

  async function uploadFiles(files: FileList | null) {
    if (!files || !files.length) return;
    setBusy('upload'); let okN = 0, bad = 0, lastErr = '';
    for (const f of Array.from(files)) {
      try { await api.upload(f); okN++; } catch (e) { bad++; lastErr = e instanceof Error ? e.message : ''; }
    }
    setBusy(''); if (fileRef.current) fileRef.current.value = '';
    say(bad ? 'err' : 'ok', bad ? `${okN} uploaded, ${bad} failed: ${lastErr}` : `✅ ${okN} file(s) uploaded to R2 (images converted to WebP)`);
    load();
  }

  async function doImport() {
    if (!importUrl.trim()) return;
    setBusy('import');
    try { const r = await api.action({ action: 'import', url: importUrl.trim() }); setImportUrl(''); say('ok', `✅ Imported: ${r.filename}`); load(); }
    catch (e) { say('err', '⚠️ ' + (e instanceof Error ? e.message : 'Import failed')); }
    setBusy('');
  }

  async function rename(a: AssetItem) {
    const dot = a.key.lastIndexOf('.');
    const next = window.prompt('New name (letters, numbers, dashes):', dot > 0 ? a.key.slice(0, dot) : a.key);
    if (!next || !next.trim()) return;
    setBusy(a.key);
    try { const r = await api.action({ action: 'rename', oldKey: a.key, newKey: next.trim() }); say('ok', `✅ Renamed to ${r.newKey} (blog links updated)`); load(); }
    catch (e) { say('err', '⚠️ ' + (e instanceof Error ? e.message : 'Rename failed')); }
    setBusy('');
  }

  async function remove(a: AssetItem) {
    if (!window.confirm(`Permanently delete '${a.key}' from Cloudflare R2?\nAny article still using it will show a broken image.`)) return;
    setBusy(a.key);
    try { await api.action({ action: 'delete', key: a.key }); setAssets(list => list.filter(x => x.key !== a.key)); say('ok', '🗑️ Deleted'); }
    catch (e) { say('err', '⚠️ ' + (e instanceof Error ? e.message : 'Delete failed')); }
    setBusy('');
  }

  if (!open) return null;
  const tabs: [Filter, string][] = [['all', '📁 All'], ['image', '🖼️ Images'], ['pdf', '📄 PDFs'], ['document', '📝 Docs'], ['archive', '📦 Archives']];

  return (
    <div className="cbt-modal-overlay" role="dialog" aria-modal="true" aria-label="Assets library" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cbt-modal-box cbt-modal-wide">
        <div className="cbt-modal-head">
          <div>
            <h3>📁 Cloudflare R2 Media &amp; Assets</h3>
            <div className="cbt-modal-sub">
              {mode === 'cover' ? 'Pick an image → “Use as Cover”' : mode === 'editor' ? 'Pick a file → “Insert” into the article' : 'Upload, rename, copy or delete files on upload.cbtrank.com'}
            </div>
          </div>
          <button type="button" className="cbt-modal-x" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="cbt-modal-body">
          {!connected && (
            <div className="cbt-note warn">⚠️ Cloudflare R2 is not connected to the website yet, so uploads are off. You can still paste an image URL in the cover field.</div>
          )}
          {msg && <div className={`cbt-note ${msg.kind === 'ok' ? 'ok' : 'err'}`}>{msg.text}</div>}

          <div className="cbt-assets-bar">
            <button type="button" className="btn btn-primary" disabled={!connected || busy === 'upload'} onClick={() => fileRef.current?.click()}>
              {busy === 'upload' ? '⏳ Uploading…' : '📤 Upload Files'}
            </button>
            <input ref={fileRef} type="file" multiple hidden onChange={e => uploadFiles(e.target.files)} />
            <input type="search" className="form-control" placeholder="🔍 Search files…" value={q} onChange={e => setQ(e.target.value)} />
            <button type="button" className="btn btn-secondary" onClick={load} title="Reload">🔄</button>
          </div>

          <div className="cbt-assets-bar">
            <input type="url" className="form-control" placeholder="Paste an image / PDF URL to import into R2…" value={importUrl} onChange={e => setImportUrl(e.target.value)} />
            <button type="button" className="btn btn-secondary" disabled={!connected || !importUrl.trim() || busy === 'import'} onClick={doImport}>
              {busy === 'import' ? '⏳ Importing…' : '📥 Import URL'}
            </button>
          </div>
          {/(\.gov\.in|\.nic\.in|indianrailways)/i.test(importUrl) && (
            <div className="cbt-note warn">🏛️ Govt sites (NIC/Railways/SSC) often block cloud servers. If import fails: <a href={importUrl} target="_blank" rel="noopener noreferrer">open the file ↗</a>, download it, then use “Upload Files”.</div>
          )}

          <div className="cbt-pills">
            {tabs.map(([k, label]) => (
              <button key={k} type="button" className={`cbt-pill ${filter === k ? 'active' : ''}`} onClick={() => setFilter(k)}>{label} ({counts[k]})</button>
            ))}
          </div>

          {loading ? <div className="cbt-empty">⏳ Loading files from R2…</div>
            : !shown.length ? <div className="cbt-empty">🖼️ No files found.</div>
            : (
              <div className="cbt-assets-list">
                {shown.map(a => (
                  <div key={a.key} className={`cbt-asset ${busy === a.key ? 'busy' : ''}`}>
                    <a className="cbt-asset-thumb" href={a.url} target="_blank" rel="noopener noreferrer">
                      {a.type === 'image'
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={a.url} alt={a.key} loading="lazy" />
                        : <span className={`cbt-doc ${a.type}`}>{a.type === 'pdf' ? '📄 PDF' : a.type === 'document' ? '📝 DOC' : a.type === 'archive' ? '📦 ZIP' : '📁 FILE'}</span>}
                    </a>
                    <div className="cbt-asset-info">
                      <div className="cbt-asset-name" title={a.key}>{a.key}</div>
                      <div className="cbt-asset-meta">{formatSize(a.size)}{a.uploaded ? ` • ${a.uploaded.slice(0, 10)}` : ''}</div>
                    </div>
                    <div className="cbt-asset-actions">
                      {mode !== 'editor' && a.type === 'image' && onPickCover && (
                        <button type="button" className={`btn ${mode === 'cover' ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => { onPickCover(a.url); onClose(); }}>🖼️ {mode === 'cover' ? 'Use as Cover' : 'Cover'}</button>
                      )}
                      {mode !== 'cover' && onInsert && (
                        <button type="button" className={`btn ${mode === 'editor' ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => { onInsert(a); onClose(); }}>{a.type === 'image' ? '➕ Insert' : '🔗 Insert Link'}</button>
                      )}
                      <button type="button" className="btn btn-secondary btn-sm" title="Copy URL" onClick={() => { navigator.clipboard?.writeText(a.url); say('ok', '📋 URL copied'); }}>📋</button>
                      <button type="button" className="btn btn-secondary btn-sm" title="Rename" onClick={() => rename(a)}>✏️</button>
                      <button type="button" className="btn btn-danger btn-sm" title="Delete" onClick={() => remove(a)}>🗑️</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
