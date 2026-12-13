'use client';
/**
 * Exams list with INSTANT actions: Visible / Latest / Top toggles and Delete update the
 * row immediately (optimistic), then confirm with the server; on error they roll back.
 * Plain <form> posts still work if JavaScript is unavailable.
 */
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useAdminPost } from './useAdminPost';

export interface ExamListItem {
  id: number; title: string; slug: string; location: string; marks: string;
  is_visible: number; is_latest: number; set_on_top: number;
}
type Flag = 'is_visible' | 'is_latest' | 'set_on_top';

function applyRules(list: ExamListItem[], id: number, field: Flag): ExamListItem[] {
  const target = list.find(e => e.id === id);
  if (!target) return list;
  const turnOn = !target[field];
  return list.map(e => {
    if (e.id !== id) return field === 'set_on_top' && turnOn ? { ...e, set_on_top: 0 } : e;
    if (field === 'set_on_top' && turnOn) return { ...e, set_on_top: 1, is_visible: 1, is_latest: 1 };
    if (field === 'is_latest' && turnOn) return { ...e, is_latest: 1, is_visible: 1 };
    return { ...e, [field]: turnOn ? 1 : 0 };
  });
}

export default function ExamsTable({ initial, initialQuery, base, pub }: { initial: ExamListItem[]; initialQuery: string; base: string; pub: string }) {
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState(initialQuery);
  const [busy, setBusy] = useState<Record<number, boolean>>({});
  const { post, show, Toast } = useAdminPost(`${base}/api/exams`);

  const visible = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? rows.filter(e => e.title.toLowerCase().includes(t) || e.slug.toLowerCase().includes(t)) : rows;
  }, [rows, q]);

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

  async function remove(id: number, title: string) {
    if (!window.confirm(`Permanently delete "${title}"? This cannot be undone.`)) return;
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

  return (
    <>
      <form method="GET" action={`${base}/exams`} onSubmit={ev => ev.preventDefault()} className="admin-filter-form" style={{ display: 'flex', gap: 10, marginBottom: 22, flexWrap: 'wrap', background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0', alignItems: 'center' }}>
        <input type="search" name="q" className="form-control" style={{ maxWidth: 300 }} placeholder="🔍 Search title or slug..." value={q} onChange={ev => setQ(ev.target.value)} />
        <span style={{ fontSize: 12.5, color: '#64748b', fontWeight: 600 }}>{visible.length} of {rows.length} exams</span>
        {q && <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '8px 14px' }} onClick={() => setQ('')}>Reset</button>}
      </form>

      <div style={{ overflowX: 'auto' }}>
        <table className="admin-table cbt-mlist">
          <thead>
            <tr>
              <th style={{ width: 50 }}>ID</th>
              <th>Exam Title</th>
              <th style={{ width: 150 }}>Location</th>
              <th style={{ width: 90 }}>Marks</th>
              <th style={{ width: 230 }}>Show on Website</th>
              <th style={{ width: 170, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(e => (
              <tr key={e.id} className={busy[e.id] ? 'cbt-row-busy' : ''}>
                <td className="m-id" style={{ fontWeight: 600, color: '#64748b' }}>#{e.id}</td>
                <td className="m-title">
                  <a href={`${pub}/${e.slug}/answerkey`} target="_blank" rel="noopener" style={{ fontWeight: 600, color: '#0f172a', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span>{e.title}</span><span style={{ fontSize: 11, color: '#94a3b8' }}>↗</span>
                  </a>
                  <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>/{e.slug}/answerkey</div>
                </td>
                <td className="m-meta" data-label="📍" style={{ fontSize: 12.5, color: '#475569' }}>{e.location || '-'}</td>
                <td className="m-meta" data-label="✏️" style={{ fontSize: 12.5, color: '#475569' }}>{e.marks}</td>
                <td className="m-flags">
                  <div className="m-flag-row" style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    <Pill e={e} field="is_visible" label="Visible" />
                    <Pill e={e} field="is_latest" label="Latest" />
                    <Pill e={e} field="set_on_top" label="Top" />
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
            ))}
            {!visible.length && (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 35, color: '#64748b' }}>No exams found matching your search.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {Toast}
    </>
  );
}
