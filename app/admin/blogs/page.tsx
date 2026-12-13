import Link from 'next/link';
import AdminShell from '../_components/AdminShell';
import Flash from '../_components/Flash';
import ConfirmButton from '../_components/ConfirmButton';
import { requireAdmin } from '../_lib/auth';
import { listBlogs, isPublished, type BlogRow } from '../_lib/blogs';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminBlogsPage({ searchParams }: { searchParams: Promise<{ q?: string; msg?: string; error?: string }> }) {
  await requireAdmin();
  const { q = '', msg, error } = await searchParams;
  let blogs: BlogRow[] = []; let dbError = '';
  try { blogs = await listBlogs(q); } catch (e) { dbError = e instanceof Error ? e.message : 'Database error'; }

  return (
    <AdminShell section="blogs">
      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h2>All Blog Articles ({blogs.length})</h2>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>Write, edit, publish/unpublish or delete articles shown on cbtrank.com/blog</div>
          </div>
          <Link href="/admin/blogs/new" className="btn btn-primary">✍️ Write New Article</Link>
        </div>

        <Flash msg={msg} error={error || dbError} />

        <form method="GET" action="/admin/blogs" className="admin-filter-form" style={{ display: 'flex', gap: 10, marginBottom: 22, flexWrap: 'wrap', background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0', alignItems: 'center' }}>
          <input type="text" name="q" className="form-control" style={{ maxWidth: 300 }} placeholder="🔍 Search title or slug..." defaultValue={q} />
          <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '9px 16px' }}>Filter Results</button>
          {q && <Link href="/admin/blogs" className="btn btn-secondary btn-sm" style={{ padding: '8px 14px' }}>Reset</Link>}
        </form>

        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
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
              {blogs.map(bp => {
                const live = isPublished(bp);
                return (
                  <tr key={bp.id}>
                    <td style={{ fontWeight: 600, color: '#64748b' }}>#{bp.id}</td>
                    <td>
                      <a href={`/blog/${bp.slug}`} target="_blank" rel="noopener" style={{ fontWeight: 600, color: '#0f172a', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span>{String(bp.title)}</span><span style={{ fontSize: 11, color: '#94a3b8' }}>↗</span>
                      </a>
                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>{String(bp.published_at || bp.publish_date || '').split(/[ T]/)[0] || '—'}</div>
                    </td>
                    <td><span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: 12, fontSize: 11.5, fontWeight: 700, display: 'inline-block' }}>{String(bp.category || 'General')}</span></td>
                    <td style={{ fontSize: 13, color: '#475569' }}>{Number(bp.views || 0).toLocaleString('en-IN')}</td>
                    <td>
                      <form action="/admin/api/blogs" method="post">
                        <input type="hidden" name="_action" value="toggle" />
                        <input type="hidden" name="id" value={bp.id} />
                        <button type="submit" className={`cbt-toggle-pill ${live ? 'on' : 'off'}`} title={live ? 'Click to move to Draft' : 'Click to Publish'}>
                          ● {live ? 'Published' : 'Draft'}
                        </button>
                      </form>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }} className="cbt-actions-cell">
                      {live && <a href={`/blog/${bp.slug}`} target="_blank" rel="noopener" className="btn btn-secondary btn-sm" style={{ marginRight: 3 }}>View</a>}
                      <Link href={`/admin/blogs/${bp.id}`} className="btn btn-secondary btn-sm" style={{ marginRight: 3 }}>Edit</Link>
                      <form action="/admin/api/blogs" method="post">
                        <input type="hidden" name="_action" value="delete" />
                        <input type="hidden" name="id" value={bp.id} />
                        <ConfirmButton message={`Permanently delete "${bp.title}"?`} className="btn btn-danger btn-sm">Delete</ConfirmButton>
                      </form>
                    </td>
                  </tr>
                );
              })}
              {!blogs.length && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 35, color: '#64748b' }}>{dbError ? 'Could not load articles.' : 'No articles found.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
