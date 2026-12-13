'use client';
/**
 * Exams list — same behaviour as the live exams worker portal:
 * stats, 8 filter tabs (All/Upcoming/Active/Completed/Visible/Hidden/Top/Latest), search,
 * instant Visible/Top/Latest toggles with the worker's rules, Latest serial order
 * (▲ ▼ buttons + drag & drop), Run Cron, notes preview, links, delete.
 * Plain <form> posts still work if JavaScript is unavailable.
 */
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAdminPost } from './useAdminPost';

export interface ExamListItem {
  id: number; title: string; slug: string; subtitle: string;
  location: string; locationType: string; marks: string;
  is_visible: number; is_latest: number; set_on_top: number;
  status: string; sequence: number; last_exam_date: string; answerkey_publish_date: string;
  external_exam_id: string; key_link: string; youtube: string; has_desc: boolean; custom_count: number;
}
type Flag = 'is_visible' | 'is_latest' | 'set_on_top';
type Filter = 'all' | 'upcoming' | 'active' | 'completed' | 'visible' | 'hidden' | 'top' | 'latest';

function parseDate(s: string): number | null {
  const t = (s || '').trim(); if (!t) return null;
  if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/.test(t)) { const [y, m, d] = t.split(/[-/.]/).map(Number); return Date.UTC(y, m - 1, d); }
  if (/^\d{1,2}[-/.]\d{1,2}[-/.]\d{4}$/.test(t)) { const [d, m, y] = t.split(/[-/.]/).map(Number); return Date.UTC(y, m - 1, d); }
  const p = Date.parse(t); return isNaN(p) ? null : p;
}
function hideStatus(last: string): string {
  const ist = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10).split('-').map(Number);
  const ts = parseDate(last);
  return ts !== null && ts < Date.UTC(ist[0], ist[1] - 1, ist[2]) ? 'completed' : 'upcoming';
}
const bySeq = (a: ExamListItem, b: ExamListItem) => ((a.sequence > 0 ? a.sequence : 999999) - (b.sequence > 0 ? b.sequence : 999999)) || (b.id - a.id);

/** Optimistic copy of the server rules (server answer always wins afterwards). */
function applyRules(list: ExamListItem[], id: number, field: Flag): ExamListItem[] {
  const t = list.find(e => e.id === id); if (!t) return list;
  const on = !t[field];
  const maxSeq = Math.max(0, ...list.filter(e => e.is_latest).map(e => e.sequence || 0));
  return list.map(e => {
    if (e.id !== id) return field === 'set_on_top' && on ? { ...e, set_on_top: 0 } : e;
    if (field === 'set_on_top') return on ? { ...e, set_on_top: 1, is_visible: 1, is_latest: 1, status: 'active', sequence: e.sequence > 0 ? e.sequence : maxSeq + 1 } : { ...e, set_on_top: 0 };
    if (field === 'is_latest') return on ? { ...e, is_latest: 1, is_visible: 1, status: 'active', sequence: maxSeq + 1 } : { ...e, is_latest: 0, sequence: 0 };
    return on ? { ...e, is_visible: 1, status: 'active' } : { ...e, is_visible: 0, is_latest: 0, sequence: 0, status: hideStatus(e.last_exam_date) };
  });
}

const STATUS_STYLE: Record<string, { bg: string; fg: string; label: string }> = {
  active: { bg: '#ecfdf5', fg: '#059669', label: '● Active' },
  completed: { bg: '#f1f5f9', fg: '#64748b', label: '● Completed' },
  upcoming: { bg: '#fffbeb', fg: '#b45309', label: '● Upcoming' },
};

export default function ExamsTable({ initial, initialQuery, base, pub }: { initial: ExamListItem[]; initialQuery: string; base: string; pub: string }) {
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState(initialQuery);
  const [filter, setFilter] = useState<Filter>('all');
  const [busy, setBusy] = useState<Record<number, boolean>>({});
  const [dragId, setDragId] = useState<number | null>(null);
  const [notes, setNotes] = useState<{ title: string; html: string } | null>(null);
  const [cronBusy, setCronBusy] = useState(false);
  const { post, show, Toast } = useAdminPost(`${base}/api/exams`);
  // real candidate submissions per exam (user_ranks.exam_id = slug or id) — loaded after the list renders
  const [cand, setCand] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`${base}/api/submissions?kind=exam_counts`, { headers: { Accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store' })
      .then(r => r.json()).then(j => { if (alive && j && j.counts) setCand(j.counts); }).catch(() => { /* optional info */ });
    return () => { alive = false; };
  }, [base]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: rows.length, upcoming: 0, active: 0, completed: 0, visible: 0, hidden: 0, top: 0, latest: 0 };
    rows.forEach(e => {
      const st = (e.status || 'upcoming') as 'upcoming' | 'active' | 'completed';
      c[(['active', 'completed'] as string[]).includes(st) ? st : 'upcoming']++;
      if (e.is_visible) c.visible++; else c.hidden++;
      if (e.set_on_top) c.top++;
      if (e.is_latest) c.latest++;
    });
    return c;
  }, [rows]);

  const visible = useMemo(() => {
    const t = q.trim().toLowerCase();
    const out = rows.filter(e => {
      const st = e.status || 'upcoming';
      if (filter === 'upcoming' && st !== 'upcoming') return false;
      if (filter === 'active' && st !== 'active') return false;
      if (filter === 'completed' && st !== 'completed') return false;
      if (filter === 'visible' && !e.is_visible) return false;
      if (filter === 'hidden' && e.is_visible) return false;
      if (filter === 'top' && !e.set_on_top) return false;
      if (filter === 'latest' && !e.is_latest) return false;
      return !t || e.title.toLowerCase().includes(t) || e.slug.toLowerCase().includes(t)
        || e.external_exam_id.toLowerCase().includes(t) || String(e.id) === t;
    });
    if (filter === 'upcoming') {
      out.sort((a, b) => {
        const da = parseDate(a.last_exam_date), db = parseDate(b.last_exam_date);
        if (da !== null && db !== null && da !== db) return da - db;
        if (da !== null && db === null) return -1;
        if (da === null && db !== null) return 1;
        return (b.set_on_top - a.set_on_top) || (b.id - a.id);
      });
    } else if (filter === 'latest') out.sort(bySeq);
    return out;
  }, [rows, q, filter]);

  async function toggle(id: number, field: Flag) {
    if (busy[id]) return;
    const before = rows;
    setRows(r => applyRules(r, id, field));
    setBusy(b => ({ ...b, [id]: true }));
    try {
      const { flags } = await post({ _action: 'toggle', id, field });
      setRows(r => r.map(e => (e.id === id ? { ...e, ...flags } : (flags.set_on_top ? { ...e, set_on_top: 0 } : e))));
      show('ok', '✅ Saved — live on website within ~1 minute');
    } catch (e) {
      setRows(before);
      show('err', '⚠️ ' + (e instanceof Error ? e.message : 'Could not save'));
    }
    setBusy(b => ({ ...b, [id]: false }));
  }

  async function saveOrder(ordered: ExamListItem[]) {
    const before = rows;
    const seqOf = new Map(ordered.map((e, i) => [e.id, i + 1]));
    setRows(r => r.map(e => (seqOf.has(e.id) ? { ...e, sequence: seqOf.get(e.id)!, is_latest: 1, is_visible: 1 } : e)));
    try {
      await post({ _action: 'reorder', order: ordered.map(e => e.id).join(',') });
      show('ok', `✅ Serial order saved (#1 – #${ordered.length})`);
    } catch (e) {
      setRows(before);
      show('err', '⚠️ ' + (e instanceof Error ? e.message : 'Could not save order'));
    }
  }
  function move(id: number, dir: -1 | 1) {
    const latest = rows.filter(e => e.is_latest).sort(bySeq);
    const i = latest.findIndex(e => e.id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= latest.length) return;
    [latest[i], latest[j]] = [latest[j], latest[i]];
    saveOrder(latest);
  }
  function dropOn(targetId: number) {
    if (dragId === null || dragId === targetId) return;
    const latest = rows.filter(e => e.is_latest).sort(bySeq);
    const from = latest.findIndex(e => e.id === dragId), to = latest.findIndex(e => e.id === targetId);
    if (from < 0 || to < 0) return;
    const [m] = latest.splice(from, 1); latest.splice(to, 0, m);
    saveOrder(latest);
  }

  async function remove(id: number, title: string) {
    if (!window.confirm(`Permanently delete exam #${id} "${title}"? This cannot be undone.`)) return;
    setBusy(b => ({ ...b, [id]: true }));
    try {
      await post({ _action: 'delete', id });
      setRows(r => r.filter(e => e.id !== id));
      show('ok', '🗑️ Exam deleted');
    } catch (e) {
      show('err', '⚠️ ' + (e instanceof Error ? e.message : 'Could not delete'));
    }
    setBusy(b => ({ ...b, [id]: false }));
  }

  async function runCron() {
    setCronBusy(true);
    try {
      const r = await post({ _action: 'cron' });
      if (r.count > 0) { show('ok', `🎉 ${r.count} upcoming exam(s) moved to Active & Latest`); window.setTimeout(() => window.location.reload(), 1200); }
      else show('ok', 'Cron ran — no upcoming exams due today.');
    } catch (e) { show('err', '⚠️ ' + (e instanceof Error ? e.message : 'Cron failed')); }
    setCronBusy(false);
  }

  async function openNotes(e: ExamListItem) {
    try {
      const res = await fetch(`${base}/api/exams?id=${e.id}`, { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
      const j = await res.json();
      if (!res.ok || j.error) throw new Error(j.error || 'Could not load notes');
      setNotes({ title: e.title, html: j.description || '<p>No notes.</p>' });
    } catch (err) { show('err', '⚠️ ' + (err instanceof Error ? err.message : 'Could not load notes')); }
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `exams_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
  }

  const latestView = filter === 'latest';
  const Pill = ({ e, field, label }: { e: ExamListItem; field: Flag; label: string }) => {
    const on = Boolean(e[field]);
    return (
      <form action={`${base}/api/exams`} method="post" onSubmit={ev => { ev.preventDefault(); toggle(e.id, field); }}>
        <input type="hidden" name="_action" value="toggle" />
        <input type="hidden" name="id" value={e.id} />
        <input type="hidden" name="field" value={field} />
        <button type="submit" disabled={busy[e.id]} className={`cbt-toggle-pill ${on ? 'on' : 'off'} ${field === 'set_on_top' ? 'top' : ''}`} title={`Click to turn ${on ? 'OFF' : 'ON'}`}>
          {on ? '●' : '○'} {label}
        </button>
      </form>
    );
  };
  const tabs: [Filter, string][] = [['all', 'All'], ['upcoming', 'Upcoming'], ['active', 'Active'], ['completed', 'Completed'], ['visible', 'Visible'], ['hidden', 'Hidden'], ['top', 'Top'], ['latest', 'Latest']];

  return (
    <>
      <div className="stats-grid cbt-blog-stats">
        {([['Total Exams', counts.all, '📚', '#0284c7'], ['Visible / Active', counts.visible, '👁️', '#059669'], ['Pinned On Top', counts.top, '📌', '#d97706'], ['Latest Exams', counts.latest, '⚡', '#0b4f6c']] as const).map(([label, val, icon, color]) => (
          <div className="stat-card" key={label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div><h3>{label}</h3><div className="stat-val" style={{ color }}>{val}</div></div>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{icon}</div>
            </div>
          </div>
        ))}
      </div>

      <form method="GET" action={`${base}/exams`} onSubmit={ev => ev.preventDefault()} className="admin-filter-form" style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap', background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0', alignItems: 'center' }}>
        <input type="search" name="q" className="form-control" style={{ maxWidth: 320 }} placeholder="🔍 Search title, slug or exam ID…" value={q} onChange={ev => setQ(ev.target.value)} />
        <span style={{ fontSize: 12.5, color: '#64748b', fontWeight: 600 }}>{visible.length} of {rows.length} exams</span>
        <div className="cbt-btn-row" style={{ marginTop: 0, marginLeft: 'auto' }}>
          <button type="button" className="btn btn-secondary btn-sm" disabled={cronBusy} onClick={runCron} title="Move upcoming exams whose last date has passed to Active + Latest">{cronBusy ? '⏳ Running…' : '⚡ Run Cron'}</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportJson}>📥 Export JSON</button>
        </div>
      </form>

      <div className="cbt-pills" style={{ marginBottom: 14 }}>
        {tabs.map(([k, label]) => (
          <button key={k} type="button" className={`cbt-pill ${filter === k ? 'active' : ''}`} onClick={() => setFilter(k)}>{label} ({counts[k]})</button>
        ))}
      </div>
      {latestView && (
        <div className="cbt-note ok" style={{ marginBottom: 14 }}>⇅ <b>Latest serial order:</b> use ▲ / ▼ (or drag ☰ on desktop) to set the position — Serial #1, #2, #3… Non-latest exams are serial 0.</div>
      )}

      <div style={{ overflowX: 'auto' }}>
        <table className="admin-table cbt-mlist cbt-exams-table">
          <thead>
            <tr>
              <th style={{ width: 112, textAlign: 'center' }}>Seq #</th>
              <th style={{ width: 54 }}>ID</th>
              <th style={{ minWidth: 220 }}>Exam Title &amp; Slug</th>
              <th style={{ width: 90 }}>Marking</th>
              <th style={{ width: 120, whiteSpace: 'normal' }}>Location</th>
              <th style={{ width: 110, whiteSpace: 'normal' }}>Ext. ID / Dates</th>
              <th style={{ width: 100 }}>Show on Website</th>
              <th style={{ width: 160, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((e, idx) => {
              const st = STATUS_STYLE[e.status] || STATUS_STYLE.upcoming;
              return (
                <tr key={e.id} className={`${busy[e.id] ? 'cbt-row-busy' : ''} ${dragId === e.id ? 'cbt-dragging' : ''}`}
                  onDragOver={latestView ? ev => ev.preventDefault() : undefined}
                  onDrop={latestView ? ev => { ev.preventDefault(); dropOn(e.id); setDragId(null); } : undefined}>
                  <td className="m-order" style={{ textAlign: 'center' }}>
                    {latestView ? (
                      <div className="cbt-order-ctl">
                        <span className="cbt-drag" draggable onDragStart={() => setDragId(e.id)} onDragEnd={() => setDragId(null)} title="Drag to reorder">☰</span>
                        <span className="cbt-seq">#{idx + 1}</span>
                        <button type="button" className="cbt-mini" onClick={() => move(e.id, -1)} title="Move up">▲</button>
                        <button type="button" className="cbt-mini" onClick={() => move(e.id, 1)} title="Move down">▼</button>
                      </div>
                    ) : (e.is_latest && e.sequence > 0 ? <span className="cbt-seq">#{e.sequence}</span> : <span style={{ color: '#cbd5e1' }}>—</span>)}
                  </td>
                  <td className="m-id" style={{ fontWeight: 600, color: '#64748b' }}>#{e.id}</td>
                  <td className="m-title">
                    <a href={`${pub}/${e.slug}/answerkey`} target="_blank" rel="noopener" style={{ fontWeight: 600, color: '#0f172a', textDecoration: 'none' }}>
                      <span>{e.title}</span><span style={{ fontSize: 11, color: '#94a3b8' }}> ↗</span>
                    </a>
                    <span className="cbt-status" style={{ background: st.bg, color: st.fg }}>{st.label}</span>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                      /{e.slug}/answerkey{' '}
                      <button type="button" className="cbt-mini" title="Copy slug" onClick={() => { navigator.clipboard?.writeText(e.slug); show('ok', '📋 Slug copied'); }}>📋</button>
                    </div>
                    {e.subtitle ? <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{e.subtitle}</div> : null}
                  </td>
                  <td className="m-meta" data-label="✏️" style={{ fontSize: 12.5, color: '#475569' }}>{e.marks}</td>
                  <td className="m-meta" data-label="📍" style={{ fontSize: 12.5, color: '#475569' }} title={e.location}>
                    <b>{e.locationType}</b>{e.location ? ` · ${e.location.length > 40 ? e.location.slice(0, 40) + '…' : e.location}` : ''}
                  </td>
                  <td className="m-dates" style={{ fontSize: 12 }}>
                    {e.external_exam_id ? <div><code style={{ background: '#f1f5f9', padding: '1px 6px', borderRadius: 4 }}>{e.external_exam_id}</code></div> : null}
                    {e.last_exam_date ? <div style={{ color: '#0284c7' }}>📅 Exam: {e.last_exam_date}</div> : null}
                    {e.answerkey_publish_date ? <div style={{ color: '#059669' }}>🔑 Key: {e.answerkey_publish_date}</div> : null}
                    <div className="cbt-chips">
                      {cand ? <span className="cbt-chip cand" title="Candidates submitted (user_ranks)">👥 {((cand[e.slug] || 0) + (cand[String(e.id)] || 0)).toLocaleString('en-IN')}</span> : null}
                      {e.key_link ? <a className="cbt-chip" href={e.key_link} target="_blank" rel="noopener noreferrer">🔗 Key Link</a> : null}
                      {e.youtube ? <a className="cbt-chip red" href={e.youtube} target="_blank" rel="noopener noreferrer">▶️ Video</a> : null}
                      {e.has_desc ? <button type="button" className="cbt-chip" onClick={() => openNotes(e)}>📝 Notes</button> : null}
                      {e.custom_count ? <Link className="cbt-chip purple" href={`${base}/exams/${e.id}`}>🎯 {e.custom_count} Custom</Link> : null}
                    </div>
                  </td>
                  <td className="m-flags">
                    <div className="m-flag-row" style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      <Pill e={e} field="is_visible" label="Visible" />
                      <Pill e={e} field="set_on_top" label="Top" />
                      <Pill e={e} field="is_latest" label="Latest" />
                    </div>
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }} className="cbt-actions-cell m-actions">
                    <a href={`${pub}/${e.slug}/answerkey`} target="_blank" rel="noopener" className="btn btn-secondary btn-sm" style={{ marginRight: 3 }}>View</a>
                    <Link href={`${base}/exams/${e.id}`} className="btn btn-secondary btn-sm" style={{ marginRight: 3 }}>Edit</Link>
                    <form action={`${base}/api/exams`} method="post" onSubmit={ev => { ev.preventDefault(); remove(e.id, e.title); }}>
                      <input type="hidden" name="_action" value="delete" />
                      <input type="hidden" name="id" value={e.id} />
                      <button type="submit" className="btn btn-danger btn-sm" disabled={busy[e.id]}>Delete</button>
                    </form>
                  </td>
                </tr>
              );
            })}
            {!visible.length && (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: 35, color: '#64748b' }}>No exams match your filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {notes && (
        <div className="cbt-modal-overlay" role="dialog" aria-modal="true" aria-label="Exam notes" onMouseDown={ev => { if (ev.target === ev.currentTarget) setNotes(null); }}>
          <div className="cbt-modal-box">
            <div className="cbt-modal-head">
              <h3>📝 {notes.title} — Notes</h3>
              <button type="button" className="cbt-modal-x" onClick={() => setNotes(null)} aria-label="Close">✕</button>
            </div>
            <div className="cbt-modal-body cbt-article-preview" dangerouslySetInnerHTML={{ __html: notes.html }} />
          </div>
        </div>
      )}
      {Toast}
    </>
  );
}
