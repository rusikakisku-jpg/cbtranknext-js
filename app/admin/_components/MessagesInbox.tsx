'use client';
/** Admin inbox for /contact-us messages (stored in D1 table contact_messages). */
import { useCallback, useEffect, useState } from 'react';
import './messages-admin.css';

interface Msg {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  pageUrl: string;
  userAgent: string;
  country: string;
  status: 'new' | 'read' | 'replied' | 'spam';
  emailStatus: string;
  emailNote: string;
  createdAt: string;
}
interface ListData {
  messages: Msg[];
  total: number;
  page: number;
  totalPages: number;
  counts: Record<string, number>;
}

const TABS: Array<[string, string, string]> = [
  ['', '📥', 'All'],
  ['new', '🆕', 'New'],
  ['read', '👁️', 'Read'],
  ['replied', '✅', 'Replied'],
  ['spam', '🚫', 'Spam'],
];

const ist = (iso: string) => {
  try {
    return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return iso;
  }
};

export default function MessagesInbox({ base, focusId }: { base: string; focusId?: number }) {
  const api = `${base}/api/messages`;
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [qInput, setQInput] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(focusId || null);
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const p = new URLSearchParams({ page: String(page) });
      if (status) p.set('status', status);
      if (q) p.set('q', q);
      const res = await fetch(`${api}?${p}`, { cache: 'no-store', headers: { Accept: 'application/json' } });
      const j = (await res.json()) as ListData & { ok?: boolean; error?: string };
      if (!res.ok || !j.ok) throw new Error(j.error || `HTTP ${res.status}`);
      setData(j);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load messages.');
    } finally {
      setLoading(false);
    }
  }, [api, page, status, q]);

  useEffect(() => {
    load();
  }, [load]);

  const post = async (body: Record<string, unknown>) => {
    const res = await fetch(api, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    const j = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; note?: string; changed?: number };
    if (!res.ok && !('ok' in j)) throw new Error(j.error || `HTTP ${res.status}`);
    return j;
  };

  const act = async (m: Msg, action: string, extra: Record<string, unknown> = {}) => {
    if (action === 'delete' && !confirm(`Delete message #${m.id} from ${m.name}? This cannot be undone.`)) return;
    setBusyId(m.id);
    try {
      const j = await post({ action, id: m.id, ...extra });
      if (action === 'resend_email') setToast(j.ok ? `📧 Notification email sent for #${m.id}` : `⚠️ Email not sent: ${j.note || j.error || 'unknown error'}`);
      else if (!j.ok) throw new Error(j.error || 'Failed');
      await load();
    } catch (e) {
      setToast(`⚠️ ${e instanceof Error ? e.message : 'Failed'}`);
    } finally {
      setBusyId(null);
    }
  };

  const openMsg = async (m: Msg) => {
    const willOpen = open !== m.id;
    setOpen(willOpen ? m.id : null);
    if (willOpen && m.status === 'new') {
      try {
        await post({ action: 'status', id: m.id, status: 'read' });
        setData(d => d && { ...d, messages: d.messages.map(x => (x.id === m.id ? { ...x, status: 'read' } : x)), counts: { ...d.counts, new: Math.max(0, (d.counts.new || 0) - 1), read: (d.counts.read || 0) + 1 } });
      } catch { /* ignore */ }
    }
  };

  const markAll = async () => {
    try {
      const j = await post({ action: 'mark_all_read' });
      setToast(`👁️ ${j.changed ?? 0} message(s) marked as read`);
      await load();
    } catch (e) {
      setToast(`⚠️ ${e instanceof Error ? e.message : 'Failed'}`);
    }
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const setFilter = (fn: () => void) => {
    fn();
    setPage(1);
  };

  const replyHref = (m: Msg) =>
    `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Re: ${m.subject || 'Your message to CBTRank'}`)}&body=${encodeURIComponent(
      `\n\n---\nOn ${ist(m.createdAt)}, ${m.name} wrote:\n${m.message.split('\n').map(l => `> ${l}`).join('\n')}`
    )}`;

  return (
    <div className="admin-card cbt-subs cbt-msgs">
      <div className="admin-card-header">
        <div>
          <h2>📩 Contact Messages</h2>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
            Messages sent from the <code>/contact-us</code> form{data ? ` • ${data.counts.all || 0} total • ${data.counts.new || 0} new` : ''}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={markAll} disabled={loading || !(data?.counts.new)}>👁️ Mark all read</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={load} disabled={loading}>{loading ? '⏳ Loading…' : '↻ Refresh'}</button>
        </div>
      </div>

      <div className="cbt-sub-tabs" role="tablist">
        {TABS.map(([k, icon, label]) => (
          <button key={label} type="button" role="tab" aria-selected={status === k} className={`cbt-sub-tab ${status === k ? 'active' : ''}`}
            onClick={() => setFilter(() => setStatus(k))}>
            <span className="i">{icon}</span>
            <span>{label}</span>
            <span className="cbt-msg-count">{data ? (k ? data.counts[k] || 0 : data.counts.all || 0) : '·'}</span>
          </button>
        ))}
      </div>

      <form className="cbt-sub-search" onSubmit={e => { e.preventDefault(); setFilter(() => setQ(qInput.trim())); }}>
        <span aria-hidden>🔍</span>
        <input type="search" className="form-control" placeholder="Search name, email or message…" value={qInput} onChange={e => setQInput(e.target.value)} />
        {qInput && <button type="button" className="cbt-mini" aria-label="Clear search" onClick={() => { setQInput(''); setFilter(() => setQ('')); }}>✕</button>}
        <button type="submit" className="btn btn-primary btn-sm">Search</button>
      </form>

      {err && <div className="cbt-note err" style={{ marginBottom: 12 }}>⚠️ {err}</div>}
      {toast && <div className="cbt-msg-toast" role="status">{toast}</div>}

      <div className={`cbt-msg-list ${loading ? 'is-loading' : ''}`}>
        {data && data.messages.length === 0 && (
          <div className="cbt-msg-empty">{q ? 'No message matches your search.' : status ? `No ${status} messages.` : 'No messages yet. New /contact-us messages will appear here.'}</div>
        )}
        {data?.messages.map(m => {
          const isOpen = open === m.id;
          return (
            <article key={m.id} className={`cbt-msg ${m.status === 'new' ? 'is-new' : ''} ${isOpen ? 'is-open' : ''}`}>
              <button type="button" className="cbt-msg-head" onClick={() => openMsg(m)} aria-expanded={isOpen}>
                <span className={`cbt-msg-dot st-${m.status}`} aria-hidden />
                <span className="cbt-msg-who">
                  <strong>{m.name}</strong>
                  <span>{m.email}</span>
                </span>
                <span className="cbt-msg-preview">{m.subject && m.subject !== 'Contact Form Submission' ? `${m.subject} — ` : ''}{m.message.slice(0, 140)}</span>
                <span className="cbt-msg-meta">
                  <span className={`cbt-msg-badge st-${m.status}`}>{m.status}</span>
                  <time dateTime={m.createdAt}>{ist(m.createdAt)}</time>
                </span>
              </button>
              {isOpen && (
                <div className="cbt-msg-body">
                  <div className="cbt-msg-info">
                    <span>#{m.id}</span>
                    <span>📧 <a href={`mailto:${m.email}`}>{m.email}</a></span>
                    {m.pageUrl && <span>📄 {m.pageUrl}</span>}
                    {m.country && <span>🌍 {m.country}</span>}
                    <span title={m.emailNote}>
                      ✉️ Notification: {m.emailStatus === 'sent' ? 'sent' : m.emailStatus === 'pending' ? 'pending' : `${m.emailStatus}${m.emailNote ? ` (${m.emailNote})` : ''}`}
                    </span>
                  </div>
                  {m.subject && m.subject !== 'Contact Form Submission' && <div className="cbt-msg-subject">{m.subject}</div>}
                  <div className="cbt-msg-text">{m.message}</div>
                  <div className="cbt-msg-actions">
                    <a className="btn btn-primary btn-sm" href={replyHref(m)} onClick={() => { if (m.status !== 'replied') act(m, 'status', { status: 'replied' }); }}>↩️ Reply by email</a>
                    {m.status !== 'replied' && <button type="button" className="btn btn-secondary btn-sm" disabled={busyId === m.id} onClick={() => act(m, 'status', { status: 'replied' })}>✅ Mark replied</button>}
                    {m.status !== 'new' && <button type="button" className="btn btn-secondary btn-sm" disabled={busyId === m.id} onClick={() => act(m, 'status', { status: 'new' })}>🆕 Mark unread</button>}
                    {m.status !== 'spam'
                      ? <button type="button" className="btn btn-secondary btn-sm" disabled={busyId === m.id} onClick={() => act(m, 'status', { status: 'spam' })}>🚫 Spam</button>
                      : <button type="button" className="btn btn-secondary btn-sm" disabled={busyId === m.id} onClick={() => act(m, 'status', { status: 'read' })}>↩ Not spam</button>}
                    {m.emailStatus !== 'sent' && <button type="button" className="btn btn-secondary btn-sm" disabled={busyId === m.id} onClick={() => act(m, 'resend_email')}>📧 Send notification email</button>}
                    <button type="button" className="btn btn-danger btn-sm cbt-msg-del" disabled={busyId === m.id} onClick={() => act(m, 'delete')}>🗑️ Delete</button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {data && data.totalPages > 1 && (
        <div className="cbt-msg-pager">
          <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1 || loading} onClick={() => setPage(p => p - 1)}>‹ Prev</button>
          <span>Page {data.page} of {data.totalPages}</span>
          <button type="button" className="btn btn-secondary btn-sm" disabled={page >= data.totalPages || loading} onClick={() => setPage(p => p + 1)}>Next ›</button>
        </div>
      )}
    </div>
  );
}
