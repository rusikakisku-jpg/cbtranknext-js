'use client';
/**
 * Sequential Re-calculator & Subject Updater (user_ranks_clean) — same flow as the worker UI:
 * stats → filters (exam id, target, +/- marks, delay) → Fetch queue → Start / Pause → one row at a
 * time (calculate + update) with live progress and log. Extra safety: confirm before writing,
 * backup CSV of the current (old) values, result CSV.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RecalcRow } from '../_lib/recalc';

type St = 'pending' | 'running' | 'ok' | 'err';
interface Item extends RecalcRow { st: St; name?: string; newMarks?: number; newSubject?: string; err?: string; changed?: number }
interface Stats { total_candidates: number; missing_subject_count: number; with_subject_count: number; exams: { exam_id: string; cnt: number }[] }

function csv(rows: (string | number | null | undefined)[][]) {
  return rows.map(r => r.map(v => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n');
}
function download(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}

export default function RecalcRunner({ base }: { base: string }) {
  const api = `${base}/api/recalc`;
  const [stats, setStats] = useState<Stats | null>(null);
  const [statsErr, setStatsErr] = useState('');
  const [examId, setExamId] = useState('');
  const [filter, setFilter] = useState('missing_subject');
  const [mr, setMr] = useState('1');
  const [mw, setMw] = useState('0');
  const [delay, setDelay] = useState('350');
  const [queue, setQueue] = useState<Item[]>([]);
  const [loadingQ, setLoadingQ] = useState(false);
  const [running, setRunning] = useState(false);
  const [idx, setIdx] = useState(0);
  const [note, setNote] = useState<{ kind: 'ok' | 'err' | 'warn'; text: string } | null>(null);
  const runRef = useRef(false);
  const loopRef = useRef(false); // true while a step() chain is alive (prevents two loops after a quick Pause → Resume)
  const idxRef = useRef(0);
  const queueRef = useRef<Item[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  const loadStats = useCallback(async () => {
    try {
      const r = await fetch(`${api}?kind=stats`, { headers: { Accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store' });
      const j = await r.json();
      if (!r.ok || !j.success) { if (j.redirect) { window.location.href = j.redirect; return; } throw new Error(j.error || 'Could not load stats'); }
      setStats(j); setStatsErr('');
    } catch (e) { setStatsErr(e instanceof Error ? e.message : 'Could not load stats'); }
  }, [api]);
  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => () => { runRef.current = false; }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (runRef.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const setItems = (fn: (q: Item[]) => Item[]) => { setQueue(q => { const n = fn(q); queueRef.current = n; return n; }); };

  async function fetchQueue() {
    setLoadingQ(true); setNote(null);
    try {
      const qs = new URLSearchParams({ kind: 'list', filter, limit: '2000' }); if (examId.trim()) qs.set('exam_id', examId.trim());
      const r = await fetch(`${api}?${qs}`, { headers: { Accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store' });
      const j = await r.json();
      if (!r.ok || !j.success) throw new Error(j.error || 'Failed to load queue');
      const items: Item[] = (j.records as RecalcRow[]).map(x => ({ ...x, st: 'pending' }));
      queueRef.current = items; setQueue(items); idxRef.current = 0; setIdx(0);
      setNote(items.length ? null : { kind: 'warn', text: 'No matching candidates found in user_ranks_clean.' });
    } catch (e) { setNote({ kind: 'err', text: e instanceof Error ? e.message : 'Failed to load queue' }); }
    setLoadingQ(false);
  }

  async function step() {
    if (!runRef.current) { loopRef.current = false; return; }
    loopRef.current = true;
    const i = idxRef.current, list = queueRef.current;
    if (i >= list.length) {
      runRef.current = false; loopRef.current = false; setRunning(false); loadStats();
      const ok = list.filter(x => x.st === 'ok').length, bad = list.filter(x => x.st === 'err').length;
      setNote({ kind: bad ? 'warn' : 'ok', text: `Batch completed! Total: ${list.length}, Success: ${ok}, Errors: ${bad}` });
      return;
    }
    const row = list[i];
    setItems(q => q.map((x, k) => (k === i ? { ...x, st: 'running' } : x)));
    listRef.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    try {
      const fd = new FormData();
      Object.entries({ _action: 'process', user_id: row.user_id, url: row.url, exam_id: row.exam_id, marks_right: mr, marks_wrong: mw }).forEach(([k, v]) => fd.append(k, v));
      const r = await fetch(api, { method: 'POST', body: fd, headers: { Accept: 'application/json' }, credentials: 'same-origin' });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) { runRef.current = false; loopRef.current = false; setRunning(false); setNote({ kind: 'err', text: 'Session expired — please log in again (progress kept).' }); setItems(q => q.map((x, k) => (k === i ? { ...x, st: 'pending' } : x))); return; }
      if (j.success) setItems(q => q.map((x, k) => (k === i ? { ...x, st: 'ok', name: j.candidate_name, newMarks: j.new_marks, newSubject: j.new_subject, changed: j.rows_updated } : x)));
      else setItems(q => q.map((x, k) => (k === i ? { ...x, st: 'err', err: j.error || `HTTP ${r.status}` } : x)));
    } catch (e) {
      setItems(q => q.map((x, k) => (k === i ? { ...x, st: 'err', err: e instanceof Error ? e.message : 'Network error' } : x)));
    }
    idxRef.current = i + 1; setIdx(i + 1);
    window.setTimeout(step, Math.max(Number(delay) || 300, 50));
  }

  function start() {
    const left = queueRef.current.length - idxRef.current;
    if (left <= 0) return;
    if (!/^-?\d+(\.\d+)?$/.test(mr.trim()) || !/^-?\d+(\.\d+)?$/.test(mw.trim())) { setNote({ kind: 'err', text: 'Marks Right / Wrong must be numbers.' }); return; }
    if (!window.confirm(`This will re-calculate ${left} candidate(s) with +${mr} / −${mw} and OVERWRITE total_marks & subject in user_ranks_clean.\n\nTip: download the Backup CSV first.\n\nContinue?`)) return;
    runRef.current = true; setRunning(true); setNote(null);
    if (!loopRef.current) step(); // a still-running chain simply continues
  }
  function pause() { runRef.current = false; setRunning(false); setNote({ kind: 'warn', text: `Paused at ${idxRef.current} / ${queueRef.current.length}. Press Start to resume.` }); }

  const total = queue.length, okN = queue.filter(x => x.st === 'ok').length, errN = queue.filter(x => x.st === 'err').length;
  const pct = total ? Math.round((idx / total) * 100) : 0;
  const n = (v?: number) => (stats ? Number(v || 0).toLocaleString('en-IN') : '—');

  return (
    <div className="cbt-recalc">
      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h2>🔄 Sequential Re-calculator &amp; Subject Updater</h2>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 4 }}>Table <b>user_ranks_clean</b> • strict row match <b>(user_id &amp; url)</b> • updates <b>total_marks</b> &amp; <b>subject</b></div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadStats}>↻ Refresh</button>
        </div>
        {statsErr && <div className="cbt-note err" style={{ marginBottom: 12 }}>⚠️ {statsErr}</div>}
        <div className="stats-grid cbt-rc-stats">
          <div className="stat-card"><h3>Total Clean Candidates</h3><div className="stat-val">{n(stats?.total_candidates)}</div></div>
          <div className="stat-card"><h3>Missing Subject</h3><div className="stat-val" style={{ color: '#d97706' }}>{n(stats?.missing_subject_count)}</div></div>
          <div className="stat-card"><h3>Already Updated</h3><div className="stat-val" style={{ color: '#16a34a' }}>{n(stats?.with_subject_count)}</div></div>
        </div>

        <div className="cbt-rc-form">
          <div className="form-group">
            <label htmlFor="rc-exam">Exam ID Filter</label>
            <input id="rc-exam" className="form-control" list="rc-exams" value={examId} onChange={e => setExamId(e.target.value)} placeholder="e.g. 33128O2677 (empty = all)" disabled={running} />
            <datalist id="rc-exams">{stats?.exams.map(x => <option key={x.exam_id} value={x.exam_id}>{x.cnt} rows</option>)}</datalist>
          </div>
          <div className="form-group">
            <label htmlFor="rc-filter">Target Candidates</label>
            <select id="rc-filter" className="form-control" value={filter} onChange={e => setFilter(e.target.value)} disabled={running}>
              <option value="missing_subject">Only Missing Subject (Empty/NULL)</option>
              <option value="all">All Candidates in Exam</option>
              <option value="missing_marks">Only Zero/Missing Marks</option>
            </select>
          </div>
          <div className="form-group"><label htmlFor="rc-mr">Marks Right (+)</label><input id="rc-mr" type="number" step="0.25" className="form-control" value={mr} onChange={e => setMr(e.target.value)} disabled={running} /></div>
          <div className="form-group"><label htmlFor="rc-mw">Marks Wrong (−)</label><input id="rc-mw" type="number" step="0.25" className="form-control" value={mw} onChange={e => setMw(e.target.value)} disabled={running} /></div>
          <div className="form-group"><label htmlFor="rc-delay">Delay Between URLs (ms)</label><input id="rc-delay" type="number" min={50} step={50} className="form-control" value={delay} onChange={e => setDelay(e.target.value)} disabled={running} /></div>
        </div>

        <div className="cbt-btn-row cbt-rc-btns">
          <button type="button" className="btn btn-primary" onClick={fetchQueue} disabled={running || loadingQ}>{loadingQ ? '⏳ Loading Queue…' : '⬇️ Fetch Candidates Queue'}</button>
          <button type="button" className="btn btn-success" onClick={start} disabled={running || !total || idx >= total}>▶ {idx > 0 && idx < total ? 'Resume' : 'Start Re-Calculate & Update'}</button>
          <button type="button" className="btn btn-danger" onClick={pause} disabled={!running}>⏸ Pause / Stop</button>
          <button type="button" className="btn btn-secondary" disabled={!total} onClick={() => download(`user_ranks_clean_backup_${examId || 'all'}_${new Date().toISOString().slice(0, 10)}.csv`,
            csv([['user_id', 'url', 'exam_id', 'total_marks', 'subject'], ...queue.map(x => [x.user_id, x.url, x.exam_id, x.total_marks, x.subject])]))}>💾 Backup CSV (old values)</button>
          <button type="button" className="btn btn-secondary" disabled={!okN && !errN} onClick={() => download(`recalc_result_${new Date().toISOString().slice(0, 19).replace(/:/g, '')}.csv`,
            csv([['user_id', 'url', 'exam_id', 'old_marks', 'new_marks', 'old_subject', 'new_subject', 'status', 'error'], ...queue.filter(x => x.st === 'ok' || x.st === 'err').map(x => [x.user_id, x.url, x.exam_id, x.total_marks, x.newMarks, x.subject, x.newSubject, x.st, x.err])]))}>📄 Result CSV</button>
        </div>

        {total > 0 && (
          <div className="cbt-rc-progress" aria-live="polite">
            <div className="track"><div className="fill" style={{ width: `${pct}%` }} /></div>
            <div className="txt"><span>Processing: {idx} / {total} (Success: {okN}, Failed: {errN})</span><span>{pct}%</span></div>
          </div>
        )}
        {note && <div className={`cbt-note ${note.kind}`} style={{ marginTop: 12 }}>{note.text}</div>}
      </div>

      <div className="admin-card">
        <div className="admin-card-header"><h2>Execution Queue &amp; Update History ({total} rows loaded)</h2></div>
        <div className="cbt-rc-list" ref={listRef}>
          <table className="admin-table cbt-rc-table">
            <thead><tr><th style={{ width: 44 }}>#</th><th>User ID</th><th>Candidate Name</th><th>URL</th><th>Old Marks</th><th>New Marks</th><th>Subject</th><th>Status</th></tr></thead>
            <tbody>
              {queue.map((x, i) => (
                <tr key={i} data-i={i} className={`st-${x.st}`}>
                  <td className="c-n">{i + 1}</td>
                  <td className="c-u"><b>{x.user_id}</b></td>
                  <td className="c-name">{x.name || '—'}</td>
                  <td className="c-url"><span title={x.url}>{x.url}</span></td>
                  <td className="c-old" data-label="Old">{x.total_marks ?? '—'}</td>
                  <td className="c-new" data-label="New"><b>{x.newMarks ?? '—'}</b></td>
                  <td className="c-sub" data-label="Subject">{x.newSubject ? <b style={{ color: '#0284c7' }}>{x.newSubject}</b> : x.subject || <i style={{ color: '#94a3b8' }}>Empty</i>}</td>
                  <td className="c-st">
                    {x.st === 'pending' && <span className="rc-b pending">Pending</span>}
                    {x.st === 'running' && <span className="rc-b running">Calculating…</span>}
                    {x.st === 'ok' && <span className={`rc-b ${x.changed ? 'ok' : 'warn'}`} title={x.changed ? '' : 'Calculated, but no row matched (0 rows updated)'}>{x.changed ? 'Updated ✔' : '0 rows ⚠'}</span>}
                    {x.st === 'err' && <span className="rc-b err" title={x.err}>Failed ✖</span>}
                    {x.st === 'err' && <div className="rc-err">{x.err}</div>}
                  </td>
                </tr>
              ))}
              {!total && <tr><td colSpan={8} style={{ textAlign: 'center', padding: 28, color: '#64748b' }}>Click <b>Fetch Candidates Queue</b> to load candidates from user_ranks_clean.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
