'use client';
/** Dashboard block: today's response-sheet URL counters + 7-day valid traffic chart (same data as the worker dashboard). */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ActivityData } from '../_lib/submissions';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function DashboardActivity({ base }: { base: string }) {
  const [d, setD] = useState<ActivityData | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const res = await fetch(`${base}/api/submissions?kind=activity`, { headers: { Accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store' });
        const j = await res.json();
        if (!alive) return;
        if (!res.ok || j.error) throw new Error(j.error || 'Could not load activity');
        setD(j); setErr('');
      } catch (e) { if (alive) setErr(e instanceof Error ? e.message : 'Could not load activity'); }
    };
    load();
    const t = window.setInterval(load, 30000);
    document.addEventListener('visibilitychange', load);
    return () => { alive = false; window.clearInterval(t); document.removeEventListener('visibilitychange', load); };
  }, [base]);

  const n = (v?: number) => (d ? (v ?? 0).toLocaleString('en-IN') : '—');
  const cards: [string, number | undefined, string, string, string, string, string][] = [
    ['Today Valid URL', d?.valid, '● 200 OK verified', '✓', '#059669', '#ecfdf5', 'VALID'],
    ['Today Invalid URL', d?.invalid, '✕ Errors / expired', '✕', '#e11d48', '#fff1f2', 'INVALID'],
    ['Today TCS URL', d?.tcs, '● DigiALM stream', '⚡', '#0284c7', '#e0f2fe', 'TCS'],
    ['Today CBExams URL', d?.cbexams, '● Direct portal', '◈', '#7c3aed', '#f5f3ff', 'CBEXAMS'],
  ];
  const max = Math.max(1, ...(d?.week.map(w => w.count) || [1]));
  const weekTotal = d?.week.reduce((s, w) => s + w.count, 0) ?? 0;

  return (
    <div className="admin-card cbt-activity">
      <div className="admin-card-header">
        <h2>⚡ Today Response Sheet Activity</h2>
        <span className="cbt-live-pill"><span className="cbt-live-dot" /> Live</span>
      </div>
      {err && <div className="cbt-note err" style={{ marginBottom: 12 }}>⚠️ {err}</div>}
      <div className="stats-grid cbt-act-grid">
        {cards.map(([title, val, sub, icon, color, bg, cat]) => (
          <Link key={cat} href={`${base}/submissions?cat=${cat}&date=today`} className="stat-card cbt-act-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div>
                <h3>{title}</h3>
                <div className="stat-val" style={{ color }}>{n(val)}</div>
                <div className="stat-sub" style={{ color, fontWeight: 600 }}>{sub}</div>
              </div>
              <div className="cbt-act-icon" style={{ background: bg, color }}>{icon}</div>
            </div>
          </Link>
        ))}
      </div>

      <div className="cbt-chart">
        <div className="cbt-chart-head">
          <b>📊 Valid URLs Submission Traffic</b>
          <span>7-Day Total: {d ? weekTotal.toLocaleString('en-IN') : '—'}</span>
        </div>
        <div className="cbt-bars" role="img" aria-label="Valid URL submissions in the last 7 days">
          {(d?.week || Array.from({ length: 7 }, (_, i) => ({ date: String(i), count: 0 }))).map((w, i, arr) => {
            const isToday = d ? w.date === d.today : i === arr.length - 1;
            const p = w.date.split('-');
            const label = isToday ? 'Today' : p.length === 3 ? `${p[2]} ${MONTHS[parseInt(p[1], 10) - 1] || ''}` : '';
            return (
              <Link key={w.date} href={`${base}/submissions?cat=VALID&date=${d ? w.date : 'today'}`} className={`cbt-bar ${isToday ? 'today' : ''}`} title={`${w.date}: ${w.count}`}>
                <span className="v">{d ? w.count.toLocaleString('en-IN') : ''}</span>
                <span className="f" style={{ height: `${d ? Math.max(6, Math.round((w.count / max) * 100)) : 6}%` }} />
                <span className="l">{label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
