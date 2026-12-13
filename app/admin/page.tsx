import Link from 'next/link';
import AdminShell from './_components/AdminShell';
import Flash from './_components/Flash';
import { requireAdmin } from './_lib/auth';
import { countExams, listExams } from './_lib/exams';
import { countBlogs, listBlogs, isPublished } from './_lib/blogs';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  await requireAdmin();
  let error = '';
  let ex = { total: 0, visible: 0, latest: 0 }, bl = { total: 0, published: 0, views: 0 };
  let recentExams: Awaited<ReturnType<typeof listExams>> = [], recentBlogs: Awaited<ReturnType<typeof listBlogs>> = [];
  try {
    [ex, bl, recentExams, recentBlogs] = await Promise.all([countExams(), countBlogs(), listExams(), listBlogs()]);
  } catch (e) { error = e instanceof Error ? e.message : 'Database error'; }

  const card = (title: string, val: React.ReactNode, sub: string, subColor: string, icon: string, bg: string, color: string) => (
    <div className="stat-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h3>{title}</h3>
          <div className="stat-val">{val}</div>
          <div className="stat-sub" style={{ color: subColor, fontWeight: 600 }}>{sub}</div>
        </div>
        <div style={{ width: 44, height: 44, borderRadius: 10, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{icon}</div>
      </div>
    </div>
  );

  return (
    <AdminShell section="dashboard">
      <div className="admin-welcome-banner" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', borderRadius: 12, padding: '22px 26px', marginBottom: 24, color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{ background: error ? 'rgba(239,68,68,0.2)' : 'rgba(16, 185, 129, 0.2)', color: error ? '#fca5a5' : '#34d399', fontSize: 11.5, fontWeight: 700, padding: '2px 8px', borderRadius: 12, border: `1px solid ${error ? 'rgba(239,68,68,0.3)' : 'rgba(16, 185, 129, 0.3)'}` }}>
              ● {error ? 'Database Not Connected' : 'System Operational'}
            </span>
            <span style={{ color: '#94a3b8', fontSize: 12 }}>Cloudflare D1 Architecture</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 6px 0', letterSpacing: '-0.5px' }}>CBT RANK Administrative Suite</h1>
          <p style={{ color: '#94a3b8', fontSize: 13.5, margin: 0 }}>Manage answer-key exams and blog articles of cbtrank.com — changes go live within about a minute.</p>
        </div>
        <div className="admin-welcome-actions" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href="/admin/exams/new" className="btn btn-primary" style={{ padding: '10px 18px', fontSize: 13.5 }}>➕ Create New Exam</Link>
          <a href="/" target="_blank" rel="noopener" className="btn btn-secondary" style={{ background: 'rgba(255,255,255,0.1)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.2)' }}>🌐 View Live Portal</a>
        </div>
      </div>

      <Flash error={error} />

      <div className="stats-grid">
        {card('Total Exams', ex.total, `${ex.visible} visible on website`, '#0284c7', '📝', '#e0f2fe', '#0284c7')}
        {card('Latest Exams', ex.latest, '● Marked “Latest”', '#10b981', '🆕', '#f0fdf4', '#16a34a')}
        {card('Blog Articles', bl.total, `${bl.published} published`, '#64748b', '📰', '#ecfdf5', '#059669')}
        {card('Blog Views', bl.views.toLocaleString('en-IN'), '● All-time article views', '#8b5cf6', '👁️', '#f5f3ff', '#7c3aed')}
      </div>

      <div className="admin-card" style={{ padding: '16px 20px', marginBottom: 24, background: '#ffffff' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 13.5, color: '#334155' }}>⚡ Quick Management Actions:</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link href="/admin/exams/new" className="btn btn-primary btn-sm">➕ New Exam</Link>
            <Link href="/admin/exams" className="btn btn-secondary btn-sm">📝 All Exams</Link>
            <Link href="/admin/blogs/new" className="btn btn-secondary btn-sm">✍️ Write Article</Link>
            <Link href="/admin/blogs" className="btn btn-secondary btn-sm">📰 All Articles</Link>
          </div>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-header">
          <h2>Recent Exams</h2>
          <Link href="/admin/exams" className="btn btn-secondary btn-sm">View All →</Link>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead><tr><th style={{ width: 50 }}>ID</th><th>Exam</th><th style={{ width: 110 }}>Visible</th><th style={{ width: 90, textAlign: 'right' }}>Action</th></tr></thead>
            <tbody>
              {recentExams.slice(0, 6).map(e => (
                <tr key={e.id}>
                  <td style={{ fontWeight: 600, color: '#64748b' }}>#{e.id}</td>
                  <td style={{ fontWeight: 600 }}>{String(e.title)}{e.set_on_top ? <span style={{ marginLeft: 6, background: '#fef08a', color: '#854d0e', padding: '1px 6px', borderRadius: 4, fontSize: 10, fontWeight: 700 }}>★ TOP</span> : null}</td>
                  <td>{e.is_visible ? '● Yes' : '○ Hidden'}</td>
                  <td style={{ textAlign: 'right' }}><Link href={`/admin/exams/${e.id}`} className="btn btn-secondary btn-sm">Edit</Link></td>
                </tr>
              ))}
              {!recentExams.length && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>No exams yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-header">
          <h2>Recent Blog Articles</h2>
          <Link href="/admin/blogs" className="btn btn-secondary btn-sm">View All →</Link>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead><tr><th style={{ width: 50 }}>ID</th><th>Article</th><th style={{ width: 110 }}>Status</th><th style={{ width: 90, textAlign: 'right' }}>Action</th></tr></thead>
            <tbody>
              {recentBlogs.slice(0, 6).map(bp => (
                <tr key={bp.id}>
                  <td style={{ fontWeight: 600, color: '#64748b' }}>#{bp.id}</td>
                  <td style={{ fontWeight: 600 }}>{String(bp.title)}</td>
                  <td>{isPublished(bp) ? '● Published' : '○ Draft'}</td>
                  <td style={{ textAlign: 'right' }}><Link href={`/admin/blogs/${bp.id}`} className="btn btn-secondary btn-sm">Edit</Link></td>
                </tr>
              ))}
              {!recentBlogs.length && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>No articles yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
