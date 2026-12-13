'use client';
/** Blog list with INSTANT publish/draft toggle, delete and search (no page reloads). */
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useAdminPost } from './useAdminPost';
import AssetsModal from './AssetsModal';

const CATEGORIES = ['Syllabus & Exam pattern', 'Exam date Out', 'City Intimation Out', 'Answerkey Out', 'Admit Card Out'];

export interface BlogListItem { id: number; title: string; slug: string; category: string; views: number; date: string; live: boolean; cover?: string }

export default function BlogsTable({ initial, initialQuery, base, pub }: { initial: BlogListItem[]; initialQuery: string; base: string; pub: string }) {
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState(initialQuery);
  const [busy, setBusy] = useState<Record<number, boolean>>({});
  const { post, show, Toast } = useAdminPost(`${base}/api/blogs`);
  const [cat, setCat] = useState('All');
  const [st, setSt] = useState<'all' | 'publish' | 'draft'>('all');
  const [assetsOpen, setAssetsOpen] = useState(false);
  const stats = useMemo(() => {
    const published = rows.filter(b => b.live).length;
    return { total: rows.length, published, drafts: rows.length - published, views: rows.reduce((n, b) => n + (b.views || 0), 0) };
  }, [rows]);

  const visible = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter(b => {
      if (st === 'publish' && !b.live) return false;
      if (st === 'draft' && b.live) return false;
      if (cat === 'Other' && CATEGORIES.includes(b.category)) return false;
      if (cat !== 'All' && cat !== 'Other' && b.category !== cat) return false;
      return !t || b.title.toLowerCase().includes(t) || b.slug.toLowerCase().includes(t) || b.category.toLowerCase().includes(t);
    });
  }, [rows, q, cat, st]);

  async function toggle(id: number) {
    if (busy[id]) return;
    const before = rows;
    setRows(r => r.map(b => (b.id === id ? { ...b, live: !b.live } : b)));
    setBusy(x => ({ ...x, [id]: true }));
    try {
      const { status } = await post({ _action: 'toggle', id });
      setRows(r => r.map(b => (b.id === id ? { ...b, live: status === 'publish' } : b)));
      show('ok', status === 'publish' ? '🚀 Published — live within ~1 minute' : '📝 Moved to Draft');
    } catch (e) {
      setRows(before);
      show('err', '⚠️ ' + (e instanceof Error ? e.message : 'Could not save'));
    }
    setBusy(x => ({ ...x, [id]: false }));
  }

  async function remove(id: number, title: string) {
    if (!window.confirm(`Permanently delete "${title}"?`)) return;
    setBusy(x => ({ ...x, [id]: true }));
    try {
      await post({ _action: 'delete', id });
      setRows(r => r.filter(b => b.id !== id));
      show('ok', '🗑️ Article deleted');
    } catch (e) {
      show('err', '⚠️ ' + (e instanceof Error ? e.message : 'Could not delete'));
    }
    setBusy(x => ({ ...x, [id]: false }));
  }

  return (
    <>
      <div className="stats-grid cbt-blog-stats">
        {([['Total Articles', stats.total, '📚', '#0284c7'], ['Published Live', stats.published, '🚀', '#059669'], ['Drafts', stats.drafts, '📝', '#d97706'], ['Total Views', stats.views.toLocaleString('en-IN'), '👁️', '#7c3aed']] as const).map(([label, val, icon, color]) => (
          <div className="stat-card" key={label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div><h3>{label}</h3><div className="stat-val" style={{ color }}>{val}</div></div>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{icon}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="cbt-pills" style={{ marginBottom: 14 }}>
        {['All', ...CATEGORIES, 'Other'].map(c => (
          <button key={c} type="button" className={`cbt-pill ${st === 'all' && cat === c ? 'active' : ''}`} onClick={() => { setCat(c); setSt('all'); }}>{c === 'All' ? 'All Categories' : c}</button>
        ))}
        <button type="button" className={`cbt-pill ${st === 'publish' ? 'active' : ''}`} onClick={() => { setSt('publish'); setCat('All'); }}>Published</button>
        <button type="button" className={`cbt-pill ${st === 'draft' ? 'active' : ''}`} onClick={() => { setSt('draft'); setCat('All'); }}>Drafts</button>
        <button type="button" className="cbt-pill" style={{ marginLeft: 'auto' }} onClick={() => setAssetsOpen(true)}>📁 Assets Library</button>
      </div>

      <form method="GET" action={`${base}/blogs`} onSubmit={ev => ev.preventDefault()} className="admin-filter-form" style={{ display: 'flex', gap: 10, marginBottom: 22, flexWrap: 'wrap', background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0', alignItems: 'center' }}>
        <input type="search" name="q" className="form-control" style={{ maxWidth: 300 }} placeholder="🔍 Search title or slug..." value={q} onChange={ev => setQ(ev.target.value)} />
        <span style={{ fontSize: 12.5, color: '#64748b', fontWeight: 600 }}>{visible.length} of {rows.length} articles</span>
        {q && <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '8px 14px' }} onClick={() => setQ('')}>Reset</button>}
      </form>

      <div style={{ overflowX: 'auto' }}>
        <table className="admin-table cbt-mlist">
          <thead>
            <tr>
              <th style={{ width: 50 }}>ID</th>
              <th>Article Title</th>
              <th style={{ width: 140 }}>Category</th>
              <th style={{ width: 80 }}>Views</th>
              <th style={{ width: 120 }}>Status</th>
              <th style={{ width: 170, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(b => (
              <tr key={b.id} className={busy[b.id] ? 'cbt-row-busy' : ''}>
                <td className="m-id" style={{ fontWeight: 600, color: '#64748b' }}>#{b.id}</td>
                <td className="m-title">
                  {b.cover
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={b.cover} alt="" loading="lazy" className="cbt-blog-thumb" onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                    : null}
                  <a href={`${pub}/blog/${b.slug}`} target="_blank" rel="noopener" style={{ fontWeight: 600, color: '#0f172a', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span>{b.title}</span><span style={{ fontSize: 11, color: '#94a3b8' }}>↗</span>
                  </a>
                  <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>{b.date || '—'}</div>
                </td>
                <td className="m-meta m-chip-raw"><span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: 12, fontSize: 11.5, fontWeight: 700, display: 'inline-block' }}>{b.category}</span></td>
                <td className="m-meta" data-label="👁️" style={{ fontSize: 13, color: '#475569' }}>{b.views.toLocaleString('en-IN')}</td>
                <td className="m-flags">
                  <form action={`${base}/api/blogs`} method="post" onSubmit={ev => { ev.preventDefault(); toggle(b.id); }}>
                    <input type="hidden" name="_action" value="toggle" />
                    <input type="hidden" name="id" value={b.id} />
                    <button type="submit" disabled={busy[b.id]} className={`cbt-toggle-pill ${b.live ? 'on' : 'off'}`} title={b.live ? 'Click to move to Draft' : 'Click to Publish'}>
                      ● {b.live ? 'Published' : 'Draft'}
                    </button>
                  </form>
                </td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }} className="cbt-actions-cell m-actions">
                  {b.live && <a href={`${pub}/blog/${b.slug}`} target="_blank" rel="noopener" className="btn btn-secondary btn-sm" style={{ marginRight: 3 }}>View</a>}
                  <Link href={`${base}/blogs/${b.id}`} className="btn btn-secondary btn-sm" style={{ marginRight: 3 }}>Edit</Link>
                  <form action={`${base}/api/blogs`} method="post" onSubmit={ev => { ev.preventDefault(); remove(b.id, b.title); }}>
                    <input type="hidden" name="_action" value="delete" />
                    <input type="hidden" name="id" value={b.id} />
                    <button type="submit" className="btn btn-danger btn-sm" disabled={busy[b.id]}>Delete</button>
                  </form>
                </td>
              </tr>
            ))}
            {!visible.length && (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 35, color: '#64748b' }}>No articles found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {Toast}
      <AssetsModal base={base} mode="manage" open={assetsOpen} onClose={() => setAssetsOpen(false)} />
    </>
  );
}
