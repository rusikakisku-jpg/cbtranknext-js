'use client';
/**
 * Exam Shifts & Answer Key URL Explorer (same behaviour as the shifts worker):
 * strict exam_id search (Enter works everywhere — plain GET form), KPI cards, shift table where a
 * language badge opens that shift's first answer-key URL in a new tab and filters the list,
 * multi-select language pills, serial-wise candidate URL list with Open ↗ + Copy.
 * User-submitted URLs are only linked when they are http(s).
 */
import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ShiftsData } from '../_lib/shifts';

const safeHref = (u: string) => (/^https?:\/\//i.test((u || '').trim()) ? u.trim() : undefined);
const PAGE = 300;

export default function ShiftsExplorer({ base, initial, initialExamId, initialError, exams }: {
  base: string; initial: ShiftsData | null; initialExamId: string; initialError: string; exams: { exam_id: string; candidates: number; title: string }[];
}) {
  const data = initial;
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [shown, setShown] = useState(PAGE);
  const [copied, setCopied] = useState('');
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const all = data?.candidate_urls || [];
    return selected.size === 0 ? all : all.filter(c => selected.has((c.paper_language || '').toLowerCase()));
  }, [data, selected]);

  const toggle = (lang: string) => { setSelected(s => { const n = new Set(s); const k = lang.toLowerCase(); if (n.has(k)) n.delete(k); else n.add(k); return n; }); setShown(PAGE); };
  const only = (lang: string) => { setSelected(new Set([lang.toLowerCase()])); setShown(PAGE); };
  const copy = (u: string) => {
    const done = () => { setCopied(u); window.setTimeout(() => setCopied(c => (c === u ? '' : c)), 1500); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(u).then(done, done);
    else { const ta = document.createElement('textarea'); ta.value = u; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); }
  };

  return (
    <div className="cbt-shifts">
      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h2>🗓️ Exam Shifts &amp; Answer Key Explorer</h2>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>Enter the exact <b>exam_id</b> to see shifts, dates, languages and candidate answer-key links from <code>user_ranks</code>.</div>
          </div>
        </div>
        <form method="GET" action={`${base}/shifts`} className="cbt-sub-search" onSubmit={() => setBusy(true)}>
          <span aria-hidden>🔍</span>
          <input className="form-control" name="exam_id" defaultValue={initialExamId} placeholder="Exact Exam ID (e.g. 100576, 33128…)" list="sh-exam-ids" required autoComplete="off" aria-label="Exam ID" />
          <datalist id="sh-exam-ids">{exams.map(e => <option key={e.exam_id} value={e.exam_id}>{e.title}</option>)}</datalist>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? '⏳ Searching…' : 'Search Exam'}</button>
        </form>
        {initialError && <div className="cbt-note err">⚠️ {initialError}</div>}
        {!data && !initialError && exams.length > 0 && (
          <>
            <div className="cbt-section-title">Exams with submissions</div>
            <div className="cbt-an-list">
              {exams.slice(0, 60).map(e => (
                <Link key={e.exam_id} href={`${base}/shifts?exam_id=${encodeURIComponent(e.exam_id)}`} className="cbt-an-item">
                  <span className="t">{e.title || e.exam_id}</span>
                  <span className="m"><code>{e.exam_id}</code><b>👥 {e.candidates.toLocaleString('en-IN')}</b></span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>

      {data && (
        <>
          <div className="cbt-note ok cbt-sh-notice">
            <span><b>Searched Exam ID:</b> <code>{data.exam_id}</code> · <b>Match:</b> Strict exact (=)</span>
            {data.total_shifts === 0 && <b style={{ color: '#b91c1c' }}>No candidate records found where exam_id exactly equals “{data.exam_id}”.</b>}
          </div>

          <div className="stats-grid cbt-sh-kpis">
            {([['Total Shifts', data.total_shifts, '📅'], ['Exam Dates', data.total_dates, '🗓️'], ['Paper Languages', data.total_languages, '🌐'], ['Candidate Links', data.total_candidate_urls, '🔗']] as const).map(([l, v, i]) => (
              <div className="stat-card" key={l}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div><h3>{l}</h3><div className="stat-val" style={{ color: '#0284c7' }}>{v.toLocaleString('en-IN')}</div></div>
                  <div className="cbt-act-icon" style={{ background: '#e0f2fe' }}>{i}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <h2>📅 Exam Shifts &amp; Languages</h2>
              <span className="cbt-form-hint" style={{ margin: 0 }}>💡 Tap a language to open that shift’s answer key in a new tab ↗ (also filters the list below)</span>
            </div>
            <div className="cbt-sh-scroll">
              <table className="admin-table cbt-sh-tbl">
                <thead><tr><th style={{ width: 50 }}>#</th><th>Exam Date</th><th>Exam Time (Shift)</th><th>Languages in this Shift</th></tr></thead>
                <tbody>
                  {data.shifts.map((s, i) => (
                    <tr key={`${s.exam_date}|${s.exam_time}`}>
                      <td data-label="#"><b className="cbt-seq">{i + 1}</b></td>
                      <td data-label="Date"><b>{s.exam_date}</b></td>
                      <td data-label="Shift">{s.exam_time}</td>
                      <td data-label="Languages" className="cbt-sh-langs">
                        {s.languages.length ? s.languages.map(l => {
                          const href = safeHref(s.first_url_by_lang[l] || '');
                          return href
                            ? <a key={l} href={href} target="_blank" rel="noopener noreferrer nofollow" className="cbt-sh-lang" onClick={() => only(l)} title="Open answer key in a new tab">{l} ↗</a>
                            : <button key={l} type="button" className="cbt-sh-lang off" onClick={() => only(l)} title="No valid link — filters the list">{l}</button>;
                        }) : <span style={{ color: '#94a3b8' }}>None</span>}
                      </td>
                    </tr>
                  ))}
                  {!data.shifts.length && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>No shifts found for exact exam_id <b>{data.exam_id}</b>.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <h2>🔗 Candidate Answer Key URLs (Serial-wise)</h2>
              <span className="cbt-chip">{filtered.length.toLocaleString('en-IN')} links showing</span>
            </div>
            <div className="cbt-pills" style={{ marginBottom: 12 }}>
              <span className="cbt-form-hint" style={{ margin: '0 4px 0 0', alignSelf: 'center' }}>Languages (multi-select):</span>
              <button type="button" className={`cbt-pill ${selected.size === 0 ? 'active' : ''}`} onClick={() => { setSelected(new Set()); setShown(PAGE); }}>All Languages</button>
              {data.all_languages.map(l => (
                <button key={l} type="button" className={`cbt-pill ${selected.has(l.toLowerCase()) ? 'active' : ''}`} onClick={() => toggle(l)} aria-pressed={selected.has(l.toLowerCase())}>
                  {selected.has(l.toLowerCase()) ? '✓ ' : ''}{l}
                </button>
              ))}
            </div>
            <div className="cbt-sh-scroll">
              <table className="admin-table cbt-sh-tbl cbt-sh-urls">
                <thead><tr><th style={{ width: 64 }}>S.No</th><th>Exam Date</th><th>Shift Time</th><th>Language</th><th>Candidate Roll</th><th>Answer Key URL</th><th style={{ textAlign: 'center' }}>Action</th></tr></thead>
                <tbody>
                  {filtered.slice(0, shown).map((c, i) => {
                    const href = safeHref(c.url);
                    return (
                      <tr key={c.url}>
                        <td data-label="S.No"><b className="cbt-seq">#{i + 1}</b></td>
                        <td data-label="Date"><b>{c.exam_date}</b></td>
                        <td data-label="Shift">{c.exam_time}</td>
                        <td data-label="Language"><span className="cbt-chip">{c.paper_language || 'N/A'}</span></td>
                        <td data-label="Roll"><code>{c.user_id || 'N/A'}</code></td>
                        <td data-label="URL"><span className="cbt-sh-url" title={c.url}>{c.url}</span></td>
                        <td data-label="Action" className="cbt-sh-act">
                          {href ? <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-primary btn-sm">Open ↗</a> : <span className="rc-b err" title="Not an http(s) link">Unsafe link</span>}
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => copy(c.url)}>{copied === c.url ? 'Copied ✅' : '📋 Copy'}</button>
                        </td>
                      </tr>
                    );
                  })}
                  {!filtered.length && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>No candidate answer key URLs for the selected filter.</td></tr>}
                </tbody>
              </table>
            </div>
            {filtered.length > shown && (
              <div style={{ textAlign: 'center', marginTop: 12 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShown(n => n + PAGE)}>Show more ({(filtered.length - shown).toLocaleString('en-IN')} left)</button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
