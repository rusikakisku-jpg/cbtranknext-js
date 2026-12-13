'use client';
/**
 * URL Submissions Explorer — same behaviour as the worker's /valid & /invalid app UI:
 * Valid / Invalid / TCS iON / CBExams tabs, Today / Yesterday / All Time / specific date,
 * keyword search, roll-number extraction, platform badge, View + Copy, 30 per page.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SubmissionPage, SubCategory } from '../_lib/submissions';

const istDate = (off = 0) => new Date(Date.now() + 5.5 * 3600 * 1000 + off * 86400 * 1000).toISOString().slice(0, 10);
const safeHref = (u: string) => (/^https?:\/\//i.test(u.trim()) ? u.trim() : undefined);

export function extractRoll(u: string, id: number): string {
  if (!u) return `Roll No: #${id}`;
  const q = u.match(/[?&](?:rollno|roll_no|roll|cand_id|candidate_id|regno|reg_no|user_id)=([0-9A-Za-z_-]{4,32})/i);
  if (q) return `Roll No: ${q[1]}`;
  const tcs = u.match(/\/([0-9A-Za-z]{6,32})_[0-9A-Za-z]+\.html/i);
  if (tcs) return `Roll No: ${tcs[1]}`;
  const h = u.match(/\/([0-9A-Za-z]{6,32})\.html/i);
  if (h && !/index|assessment|view/i.test(h[1])) return `Roll No: ${h[1]}`;
  const cb = u.match(/[?&]enckey=([0-9A-Za-z%_-]{4,40})/i);
  if (cb) {
    let k = cb[1]; try { k = decodeURIComponent(k); } catch { /* keep raw */ }
    k = k.trim().split(' ')[0]; if (k.length > 20) k = k.slice(0, 18) + '…';
    return `Roll Key: ${k}`;
  }
  return `Roll No: #${id}`;
}
export function platformOf(u: string): { name: string; icon: string; cls: string } {
  const l = u.toLowerCase();
  if (l.includes('digialm') || l.includes('tcsion') || l.includes('tcs')) return { name: 'TCS iON', icon: '⚡', cls: 'tcs' };
  if (l.includes('cbexam') || l.includes('cbe') || l.includes('sscexams')) return { name: 'CBExams', icon: '◈', cls: 'cbe' };
  return { name: 'Direct Portal', icon: '●', cls: 'portal' };
}
function fmtTime(s: string) {
  const [d, t] = (s || '').split(' ');
  const p = (d || '').split('-');
  return p.length === 3 && t ? `${p[2]}/${p[1]} ${t.slice(0, 5)}` : s;
}

const TABS: [SubCategory, string, string][] = [['VALID', '✓', 'Valid URLs'], ['INVALID', '✕', 'Invalid URLs'], ['TCS', '⚡', 'TCS iON'], ['CBEXAMS', '◈', 'CBExams']];

export default function SubmissionsExplorer({ base, initial, initialError }: { base: string; initial: SubmissionPage | null; initialError: string }) {
  const [cat, setCat] = useState<SubCategory>(initial?.category || 'VALID');
  const [date, setDate] = useState(initial ? initial.date : istDate(0));
  const [searchInput, setSearchInput] = useState(initial?.search || '');
  const [search, setSearch] = useState(initial?.search || '');
  const [page, setPage] = useState(initial?.page || 1);
  const [data, setData] = useState<SubmissionPage | null>(initial);
  const [err, setErr] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');
  const first = useRef(true);
  const reqId = useRef(0);

  const load = useCallback(async () => {
    const my = ++reqId.current;
    setLoading(true);
    try {
      const qs = new URLSearchParams({ kind: 'list', category: cat, date, search, page: String(page) });
      const res = await fetch(`${base}/api/submissions?${qs}`, { headers: { Accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store' });
      const j = await res.json();
      if (my !== reqId.current) return;
      if (!res.ok || j.error) { if (j.redirect) { window.location.href = j.redirect; return; } throw new Error(j.error || 'Could not load'); }
      setData(j); setErr('');
      const url = new URL(window.location.href);
      url.searchParams.set('cat', cat); url.searchParams.set('date', date || 'all');
      if (search) url.searchParams.set('search', search); else url.searchParams.delete('search');
      if (page > 1) url.searchParams.set('page', String(page)); else url.searchParams.delete('page');
      window.history.replaceState(null, '', url.toString());
    } catch (e) { if (my === reqId.current) setErr(e instanceof Error ? e.message : 'Could not load'); }
    if (my === reqId.current) setLoading(false);
  }, [base, cat, date, search, page]);

  useEffect(() => { if (first.current) { first.current = false; if (initial) return; } load(); }, [load, initial]);

  const today = istDate(0), yesterday = istDate(-1);
  const dateLabel = !date ? 'All Time' : date === today ? `Today (${today})` : date === yesterday ? `Yesterday (${yesterday})` : `Date: ${date}`;
  const copy = (u: string) => {
    const done = () => { setToast('📋 URL copied'); window.setTimeout(() => setToast(''), 1800); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(u).then(done, done);
    else { const ta = document.createElement('textarea'); ta.value = u; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); }
  };
  const setFilter = (fn: () => void) => { fn(); setPage(1); };
  const isInvalid = cat === 'INVALID';

  return (
    <div className="admin-card cbt-subs">
      <div className="admin-card-header">
        <div>
          <h2>🔗 {TABS.find(t => t[0] === cat)?.[2]} Submissions</h2>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
            <span className="cbt-live-dot" /> {data ? `${data.total.toLocaleString('en-IN')} records • ${dateLabel}` : dateLabel}
          </div>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={load} disabled={loading}>{loading ? '⏳ Loading…' : '↻ Refresh'}</button>
      </div>

      <div className="cbt-sub-tabs" role="tablist">
        {TABS.map(([k, icon, label]) => (
          <button key={k} type="button" role="tab" aria-selected={cat === k} className={`cbt-sub-tab ${cat === k ? 'active' : ''} ${k === 'INVALID' ? 'inv' : ''}`}
            onClick={() => setFilter(() => { setCat(k); setSearch(''); setSearchInput(''); })}>
            <span className="i">{icon}</span><span>{label}</span>
          </button>
        ))}
      </div>

      <div className="cbt-pills" style={{ marginBottom: 12 }}>
        <button type="button" className={`cbt-pill ${date === today ? 'active' : ''}`} onClick={() => setFilter(() => setDate(today))}>Today</button>
        <button type="button" className={`cbt-pill ${date === yesterday ? 'active' : ''}`} onClick={() => setFilter(() => setDate(yesterday))}>Yesterday</button>
        <button type="button" className={`cbt-pill ${!date ? 'active' : ''}`} onClick={() => setFilter(() => setDate(''))}>All Time</button>
        <label className={`cbt-pill cbt-date-pill ${date && date !== today && date !== yesterday ? 'active' : ''}`}>
          📅 <input type="date" aria-label="Specific date" value={date && date !== today && date !== yesterday ? date : ''} max={today}
            onChange={e => { const v = e.target.value; if (v) setFilter(() => setDate(v)); }} />
        </label>
      </div>

      <form className="cbt-sub-search" onSubmit={e => { e.preventDefault(); setFilter(() => setSearch(searchInput.trim())); }}>
        <span aria-hidden>🔍</span>
        <input type="search" className="form-control" placeholder="Search URL (digialm, cbexam, roll number…)" value={searchInput} onChange={e => setSearchInput(e.target.value)} />
        {searchInput && <button type="button" className="cbt-mini" aria-label="Clear search" onClick={() => { setSearchInput(''); setFilter(() => setSearch('')); }}>✕</button>}
        <button type="submit" className="btn btn-primary btn-sm">Search</button>
      </form>

      {err && <div className="cbt-note err" style={{ marginBottom: 12 }}>⚠️ {err}</div>}

      <div className={`cbt-sub-list ${loading ? 'is-loading' : ''}`}>
        {data?.rows.map(r => {
          const pf = platformOf(r.url); const href = safeHref(r.url);
          return (
            <div key={r.id} className={`cbt-sub-card ${isInvalid ? 'inv' : 'ok'}`}>
              <div className="cbt-sub-top">
                <span className={`cbt-plat ${pf.cls}`}>{pf.icon} {pf.name}</span>
                <span className="cbt-sub-meta">
                  <span className="t">{fmtTime(r.created_at)}</span>
                  <span className={`cbt-st ${isInvalid ? 'inv' : 'ok'}`}>{isInvalid ? '✕ Invalid' : '✓ 200 OK'}</span>
                </span>
              </div>
              <div className="cbt-sub-roll">
                <span className="r">👤 {extractRoll(r.url, r.id)}</span>
                <span className="id">#{r.id}</span>
              </div>
              <div className="cbt-sub-url">
                <span className="u" title={r.url}>{r.url}</span>
                <span className="b">
                  {href ? <a className="cbt-chip" href={href} target="_blank" rel="noopener noreferrer nofollow">↗ View</a> : null}
                  <button type="button" className="cbt-chip" onClick={() => copy(r.url)}>📋 Copy</button>
                </span>
              </div>
            </div>
          );
        })}
        {data && !data.rows.length && !err && (
          <div className="cbt-sub-empty">
            <div style={{ fontSize: 34 }}>📅</div>
            <b>No submissions for {dateLabel}</b>
            <span>No URLs match the current date &amp; search filters.</span>
            {date && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFilter(() => setDate(''))}>View All Time</button>}
          </div>
        )}
      </div>

      {data && data.totalPages > 1 && (
        <div className="cbt-sub-pager">
          <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1 || loading} onClick={() => { setPage(p => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>‹ Prev</button>
          <span>Page {data.page} of {data.totalPages.toLocaleString('en-IN')}</span>
          <button type="button" className="btn btn-secondary btn-sm" disabled={page >= data.totalPages || loading} onClick={() => { setPage(p => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Next ›</button>
        </div>
      )}
      {toast && <div className="cbt-toast ok" role="status">{toast}</div>}
    </div>
  );
}
