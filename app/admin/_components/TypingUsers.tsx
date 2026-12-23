'use client';
/** Admin → Typing Users: totals, searchable user list and each user's purchases and tests (read only). */
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import type { AdminUserDetail, AdminUserList, AdminUserStats, UserStatus } from '../_lib/typing-users';
import './coupons-admin.css';
import './users-admin.css';

const FILTERS = [['', 'All'], ['pro', 'Pro active'], ['expired', 'Pro expired'], ['free', 'Free']] as const;
const PILL: Record<UserStatus, [string, string]> = { pro: ['ok', 'Pro active'], expired: ['bad', 'Pro expired'], free: ['off', 'Free'] };

const ist = (iso: string, time = true) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', ...(time ? { timeStyle: 'short' } : {}) });
};
const until = (iso: string) => (iso ? ist(iso) : 'No end date');

/** Date with the time on a small second line, for narrow table columns. */
function When({ iso }: { iso: string }) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return <>—</>;
  return (
    <span className="us-when">
      {ist(iso, false)}
      <small>{d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })}</small>
    </span>
  );
}

/** What the student really paid. Old free activations were saved with the plan price. */
function Money({ amount, paid }: { amount: number; paid: boolean }) {
  if (paid) return <span className="cp-pill ok">Paid ₹{amount}</span>;
  return <span className="cp-pill wait">{amount > 0 ? <>Not paid<span className="us-long"> (free trial)</span></> : 'Free ₹0'}</span>;
}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } });
  const j = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
  if (!j.ok) throw new Error(j.error || `Could not load (HTTP ${res.status}).`);
  return j;
}

function Detail({ api, id }: { api: string; id: string }) {
  const [data, setData] = useState<AdminUserDetail | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    get<AdminUserDetail>(`${api}?id=${encodeURIComponent(id)}`)
      .then(d => { if (live) setData(d); })
      .catch(e => { if (live) setError(e instanceof Error ? e.message : 'Could not load this user.'); });
    return () => { live = false; };
  }, [api, id]);

  if (error) return <div className="cp-err" role="alert">⚠️ {error}</div>;
  if (!data) return <div className="cp-dim">Loading…</div>;
  return (
    <div className="us-detail">
      <div className="cp-meta">
        {data.user.targetExam && <span>Target exam: {data.user.targetExam}</span>}
        <span>Daily goal: {data.user.dailyGoalWpm} WPM</span>
        <span>Tests done: {data.testCount}</span>
        {data.testCount > 0 && <span>Best speed: {data.bestWpm} WPM</span>}
      </div>
      <h4>Plan history</h4>
      {data.purchases.length === 0 && <div className="cp-dim">No plan taken yet.</div>}
      {data.purchases.map(p => (
        <div key={p.id} className="us-row">
          <div className="cp-head">
            <strong>{p.plan}</strong>
            {p.planCode !== 'free' && <Money amount={p.amount} paid={p.paid} />}
          </div>
          <div className="cp-dim">
            {ist(p.boughtAt)}
            {p.planCode !== 'free' && <> • Valid till {until(p.validUntil)} • {p.method}</>}
            {' '}• Ref: {p.referenceId}
            {p.paymentId && <> • Payment ID: {p.paymentId}</>}
          </div>
        </div>
      ))}
      <h4>Recent typing tests{data.testCount > data.tests.length ? ` (last ${data.tests.length} of ${data.testCount})` : ''}</h4>
      {data.tests.length === 0 && <div className="cp-dim">No typing test yet.</div>}
      {data.tests.map(t => (
        <div key={t.id} className="us-row">
          <strong>{t.exam}</strong> <span className="cp-dim">({t.language})</span>
          <div className="cp-dim">{t.netWpm} WPM • {t.accuracy}% accuracy • {t.passed ? 'Passed' : 'Not passed'} • {ist(t.at)}</div>
        </div>
      ))}
    </div>
  );
}

export default function TypingUsers({ base }: { base: string }) {
  const api = `${base}/api/users`;
  const [text, setText] = useState('');
  const [query, setQuery] = useState({ q: '', status: '', page: 1 });
  const [data, setData] = useState<(AdminUserList & { stats: AdminUserStats }) | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [open, setOpen] = useState('');
  const seq = useRef(0);

  // Search starts shortly after typing stops
  useEffect(() => {
    const t = setTimeout(() => setQuery(p => (p.q === text.trim() ? p : { ...p, q: text.trim(), page: 1 })), 350);
    return () => clearTimeout(t);
  }, [text]);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setBusy(true);
    setError('');
    try {
      const d = await get<AdminUserList & { stats: AdminUserStats }>(`${api}?${new URLSearchParams({ q: query.q, status: query.status, page: String(query.page) })}`);
      if (mine === seq.current) setData(d);
    } catch (e) {
      if (mine === seq.current) setError(e instanceof Error ? e.message : 'Could not load users.');
    } finally {
      if (mine === seq.current) setBusy(false); // a slower, older answer never replaces a newer one
    }
  }, [api, query]);
  useEffect(() => { setOpen(''); void load(); }, [load]);

  const st = data?.stats;
  const cards: [string, string | number, string][] = st
    ? [
        ['Total users', st.total, `${st.verified} email verified`],
        ['New today', st.today, 'Indian time'],
        ['Pro active', st.pro, 'right now'],
        ['Pro expired', st.expired, 'can renew'],
        ['Money received', `₹${st.revenue.toLocaleString('en-IN')}`, `${st.payments} confirmed payment${st.payments === 1 ? '' : 's'}`],
      ]
    : [];

  return (
    <div className="cbt-coupons cbt-users">
      {error && <div className="cp-err" role="alert">⚠️ {error}</div>}
      <div className="us-stats">
        {cards.map(([label, value, note]) => (
          <div key={label} className="us-stat"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
        ))}
      </div>

      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h2>👥 Typing Users</h2>
            <div className="cp-sub">Everyone registered on /typing, newest first. This page only shows data; it changes nothing.</div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => void load()}>↻ Refresh</button>
        </div>

        <div className="us-tools">
          <input type="search" className="form-control" aria-label="Search users" placeholder="Search name or email" maxLength={100} value={text} onChange={e => setText(e.target.value)} />
          <div className="cp-btns" role="group" aria-label="Filter by plan">
            {FILTERS.map(([id, label]) => (
              <button key={id} type="button" className={`btn btn-sm ${query.status === id ? 'btn-primary' : 'btn-secondary'}`} aria-pressed={query.status === id}
                onClick={() => setQuery(p => ({ ...p, status: id, page: 1 }))}>{label}</button>
            ))}
          </div>
        </div>

        {!data && !error && <div className="cp-empty">Loading…</div>}
        {data && <div className="cp-dim us-count" role="status">{data.total} user{data.total === 1 ? '' : 's'}{query.q || query.status ? ' found' : ''}</div>}
        {data?.users.length === 0 && <div className="cp-empty">No users found.</div>}
        {data && data.users.length > 0 && (
          <div className="us-scroll" tabIndex={0} role="region" aria-label="Users table" style={{ opacity: busy ? 0.6 : 1 }}>
            <table className="us-table">
              <thead>
                <tr>
                  {['Name', 'Email', 'Registered', 'Status', 'Plan', 'Plan taken', 'Valid till', 'Payment', 'Details'].map(h => <th key={h} scope="col">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.users.map(u => (
                  <Fragment key={u.id}>
                    <tr className="us-user">
                      <td className="us-name"><strong>{u.name}</strong></td>
                      <td className="us-email">
                        {u.email}
                        {!u.verified && <span className="cp-pill wait">Not verified</span>}
                      </td>
                      <td><When iso={u.registeredAt} /></td>
                      <td><span className={`cp-pill ${PILL[u.status][0]}`}>{PILL[u.status][1]}</span></td>
                      <td>{u.purchase ? u.purchase.plan : '—'}</td>
                      <td>{u.purchase ? <When iso={u.purchase.boughtAt} /> : '—'}</td>
                      <td>
                        {!u.purchase ? '—' : u.purchase.validUntil ? <When iso={u.purchase.validUntil} /> : 'No end date'}
                        {u.purchase && u.status === 'free' && <small>Switched to Free</small>}
                      </td>
                      <td>{u.purchase ? <Money amount={u.purchase.amount} paid={u.purchase.paid} /> : '—'}</td>
                      <td>
                        <button type="button" className="btn btn-secondary btn-sm" aria-expanded={open === u.id} aria-label={`${open === u.id ? 'Hide' : 'View'} details of ${u.name}`} onClick={() => setOpen(open === u.id ? '' : u.id)}>
                          {open === u.id ? 'Hide' : 'View'}
                        </button>
                      </td>
                    </tr>
                    {open === u.id && (
                      <tr><td colSpan={9} className="us-open"><div className="us-pin"><Detail api={api} id={u.id} /></div></td></tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && data.pages > 1 && (
          <div className="us-pages">
            <button type="button" className="btn btn-secondary btn-sm" disabled={busy || data.page <= 1} onClick={() => setQuery(p => ({ ...p, page: data.page - 1 }))}>← Previous</button>
            <span>Page {data.page} of {data.pages}</span>
            <button type="button" className="btn btn-secondary btn-sm" disabled={busy || data.page >= data.pages} onClick={() => setQuery(p => ({ ...p, page: data.page + 1 }))}>Next →</button>
          </div>
        )}
      </div>
    </div>
  );
}
