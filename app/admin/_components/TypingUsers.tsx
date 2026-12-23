'use client';
/** Admin → Typing Users: totals, searchable user list and each user's purchases and tests (read only). */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { groupByExam, practiceTime } from '../../typing/_lib/practice';
import type { AdminUserDetail, AdminUserList, AdminUserStats, UserStatus } from '../_lib/typing-users';
import './coupons-admin.css';
import './users-admin.css';

const FILTERS = [['', 'All'], ['premium', 'Premium'], ['free', 'Free']] as const;
const PILL: Record<UserStatus, [string, string]> = { premium: ['ok', 'Premium'], free: ['off', 'Free'] };

const ist = (iso: string, time = true) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', ...(time ? { timeStyle: 'short' } : {}) });
};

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
  return <span className="cp-pill wait">{amount > 0 ? 'Not paid (free trial)' : 'Free ₹0'}</span>;
}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } });
  const j = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
  if (!j.ok) throw new Error(j.error || `Could not load (HTTP ${res.status}).`);
  return j;
}

type Test = AdminUserDetail['tests'][number];
const TESTS_STEP = 50;

function Tests({ tests }: { tests: Test[] }) {
  const exams = useMemo(() => groupByExam(tests), [tests]);
  const [exam, setExam] = useState('');
  const [shown, setShown] = useState(TESTS_STEP);
  if (tests.length === 0) return <div className="cp-dim">No typing test yet.</div>;
  const list = exam ? tests.filter(t => t.slug === exam) : tests;
  const pick = (slug: string) => { setExam(slug); setShown(TESTS_STEP); };
  const premium = tests.filter(t => t.planThen === 'premium').length;
  const free = tests.filter(t => t.planThen === 'free').length;
  return (
    <>
      <div className="us-facts">
        <div><span>Tests given</span><strong>{tests.length}</strong><small>{exams.length} exam{exams.length === 1 ? '' : 's'}</small></div>
        <div><span>Qualified</span><strong>{tests.filter(t => t.passed).length}</strong><small>of {tests.length}</small></div>
        <div><span>Given as Premium</span><strong>{premium}</strong><small>Premium at that time</small></div>
        <div><span>Given as Free</span><strong>{free}</strong><small>Free at that time</small></div>
      </div>
      <h4>Practice by exam ({exams.length})</h4>
      <div className="us-scroll">
        <table className="us-table us-exams">
          <thead><tr>{['Exam', 'Tests', 'Qualified', 'Best speed', 'Avg speed', 'Avg accuracy', 'Time', 'First practice', 'Last practice', 'History'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>
            {exams.map(e => (
              <tr key={e.slug}>
                <td><strong>{e.title}</strong><small>{e.language}</small></td>
                <td>{e.tests}</td><td>{e.passed}</td><td>{e.bestWpm} WPM</td><td>{e.avgWpm} WPM</td><td>{e.avgAccuracy}%</td><td>{practiceTime(e.seconds)}</td>
                <td><When iso={e.firstAt} /></td><td><When iso={e.lastAt} /></td>
                <td><button type="button" className="btn btn-secondary btn-sm" aria-label={`Show tests of ${e.title}`} onClick={() => pick(e.slug)}>Tests</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="us-tests-head">
        <h4>Every test ({list.length})</h4>
        <select className="form-control" aria-label="Filter tests by exam" value={exam} onChange={e => pick(e.target.value)}>
          <option value="">All exams</option>
          {exams.map(e => <option key={e.slug} value={e.slug}>{e.title}</option>)}
        </select>
      </div>
      <div className="us-scroll">
        <table className="us-table us-tests">
          <thead><tr>{['Date', 'Exam', 'Passage', 'Plan then', 'Result', 'Net speed', 'Gross speed', 'KDPH', 'Accuracy', 'Error', 'Full mistakes', 'Half mistakes', 'Backspaces', 'Time'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>
            {list.slice(0, shown).map(t => (
              <tr key={t.id}>
                <td><When iso={t.at} /></td>
                <td>{t.examTitle}<small>{t.language}</small></td>
                <td>{t.passage || '—'}</td>
                <td>{t.planThen ? <span className={`cp-pill ${PILL[t.planThen][0]}`}>{PILL[t.planThen][1]}</span> : 'Not recorded'}</td>
                <td><span className={`cp-pill ${t.passed ? 'ok' : 'bad'}`}>{t.passed ? 'Qualified' : 'Not qualified'}</span></td>
                <td><strong>{t.netWpm} WPM</strong></td>
                <td>{t.grossWpm} WPM</td>
                <td>{t.kdph}</td>
                <td>{t.accuracy}%</td>
                <td>{t.errorPercent}%</td>
                <td>{t.fullMistakes}</td>
                <td>{t.halfMistakes}</td>
                <td>{t.backspaces}</td>
                <td>{practiceTime(t.durationSec)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length > shown && (
        <div className="us-pages"><button type="button" className="btn btn-secondary btn-sm" onClick={() => setShown(n => n + TESTS_STEP)}>Show more ({list.length - shown} left)</button></div>
      )}
    </>
  );
}

type Tx = AdminUserDetail['transactions'][number];

/** Whole days left, counted up: the last day shows "1 day". */
const daysLeft = (iso: string) => Math.max(1, Math.ceil((Date.parse(iso) - Date.now()) / 86_400_000));

function PlanState({ t }: { t: Tx }) {
  switch (t.state) {
    case 'open': return <span className="cp-pill bad">Payment not completed</span>;
    case 'switch': return <span className="cp-pill off">Switched to Free</span>;
    case 'switched': return <><span className="cp-pill off">Ended early</span><small>Switched to Free{t.endedAt && ` on ${ist(t.endedAt)}`}</small></>;
    case 'expired': return <span className="cp-pill bad">Expired</span>;
    default: return <><span className="cp-pill ok">Active</span>{t.validUntil && <small>Expires in {daysLeft(t.validUntil)} day{daysLeft(t.validUntil) === 1 ? '' : 's'}</small>}</>;
  }
}

function Payments({ list, status }: { list: Tx[]; status: UserStatus }) {
  const plans = list.filter(t => t.state !== 'open' && t.state !== 'switch');
  const counts = new Map<string, number>();
  for (const t of plans) counts.set(t.plan, (counts.get(t.plan) || 0) + 1);
  // The plan that ends last decides when Premium ends
  const active = plans.filter(t => t.state === 'active').sort((a, b) => (!a.validUntil ? -1 : !b.validUntil ? 1 : a.validUntil < b.validUntil ? 1 : -1))[0];
  const last = plans.map(t => t.endedAt || t.validUntil).sort().pop();
  return (
    <>
      <div className="us-facts">
        <div><span>Plans taken</span><strong>{plans.length} time{plans.length === 1 ? '' : 's'}</strong><small>{[...counts].map(([plan, n]) => `${plan} × ${n}`).join(', ') || 'No plan yet'}</small></div>
        <div><span>Total paid</span><strong>₹{plans.reduce((n, t) => n + (t.paid ? t.amount : 0), 0).toLocaleString('en-IN')}</strong><small>confirmed payments only</small></div>
        <div>
          <span>{status === 'premium' ? 'Premium until' : 'Current plan'}</span>
          <strong>{status !== 'premium' ? 'Free' : active?.validUntil ? ist(active.validUntil, false) : 'No end date'}</strong>
          <small>{status !== 'premium' ? (last ? `Last plan ended ${ist(last, false)}` : 'Never had a plan') : active?.validUntil ? `${daysLeft(active.validUntil)} day${daysLeft(active.validUntil) === 1 ? '' : 's'} left` : 'does not expire'}</small>
        </div>
      </div>
      {list.length === 0 ? <div className="cp-dim">No plan taken yet.</div> : (
        <div className="us-scroll">
          <table className="us-table us-tx">
            <thead><tr>{['Plan', 'Plan ID', 'Taken on', 'Expiry', 'Plan status', 'Payment', 'Method', 'Reference ID', 'Transaction ID', 'Payment ID'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>
              {list.map(t => (
                <tr key={t.id}>
                  <td><strong>{t.plan}</strong></td>
                  <td><code>{t.planCode}</code></td>
                  <td><When iso={t.at} /></td>
                  <td>{t.state === 'open' || t.state === 'switch' ? '—' : t.validUntil ? <When iso={t.validUntil} /> : 'No end date'}</td>
                  <td><PlanState t={t} /></td>
                  <td>{t.state === 'open' ? `₹${t.amount} not received` : t.state === 'switch' ? '—' : <Money amount={t.amount} paid={t.paid} />}</td>
                  <td>{t.method}</td>
                  <td><code>{t.referenceId}</code></td>
                  <td><code>{t.id}</code></td>
                  <td>{t.paymentId ? <code>{t.paymentId}</code> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Detail({ api, id }: { api: string; id: string }) {
  const [data, setData] = useState<AdminUserDetail | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'pay' | 'typing'>('pay');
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
      <div className="cp-btns us-tabs" role="tablist" aria-label="User history">
        {([['pay', `💳 Payment History (${data.transactions.length})`], ['typing', `⌨️ Typing History (${data.tests.length})`]] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={`btn btn-sm ${tab === key ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {tab === 'pay' ? <Payments list={data.transactions} status={data.user.status} /> : <Tests tests={data.tests} />}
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
        ['Premium', st.premium, 'plan running now'],
        ['Free', st.free, `${st.expired} had a plan that ended`],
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
          <input type="search" className="form-control" aria-label="Search users" placeholder="Search name, email, user ID, reference or payment ID" maxLength={100} value={text} onChange={e => setText(e.target.value)} />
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
            <table className="us-table us-list">
              <thead>
                <tr>
                  {['Name', 'User ID', 'Email', 'Registered', 'Status', 'Details'].map(h => <th key={h} scope="col">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.users.map(u => (
                  <Fragment key={u.id}>
                    <tr className="us-user">
                      <td className="us-name"><strong>{u.name}</strong></td>
                      <td><code>{u.id}</code></td>
                      <td className="us-email">
                        {u.email}
                        {!u.verified && <span className="cp-pill wait">Not verified</span>}
                      </td>
                      <td><When iso={u.registeredAt} /></td>
                      <td><span className={`cp-pill ${PILL[u.status][0]}`}>{PILL[u.status][1]}</span></td>
                      <td className="us-act">
                        <button type="button" className="btn btn-secondary btn-sm" aria-expanded={open === u.id} aria-label={`${open === u.id ? 'Hide' : 'View'} details of ${u.name}`} onClick={() => setOpen(open === u.id ? '' : u.id)}>
                          {open === u.id ? 'Hide' : 'View'}
                        </button>
                      </td>
                    </tr>
                    {open === u.id && (
                      <tr><td colSpan={6} className="us-open"><div className="us-pin"><Detail api={api} id={u.id} /></div></td></tr>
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
