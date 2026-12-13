import Link from 'next/link';
import Flash from '../_components/Flash';
import DashboardActivity from '../_components/DashboardActivity';
import { requireAdmin } from '../_lib/auth';
import { getDashboardData } from '../_lib/dashboard';
import { getAdminBases } from '../_lib/host';
import { isPublished } from '../_lib/blogs';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  await requireAdmin();
  const { base } = await getAdminBases();
  let error = '';
  let ex = { total: 0, visible: 0, latest: 0 }, bl = { total: 0, published: 0, views: 0 };
  let recentExams: Awaited<ReturnType<typeof getDashboardData>>['recentExams'] = [];
  let recentBlogs: Awaited<ReturnType<typeof getDashboardData>>['recentBlogs'] = [];
  try {
    const d = await getDashboardData(); // one database round-trip
    ex = d.exams; bl = d.blogs; recentExams = d.recentExams; recentBlogs = d.recentBlogs;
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
    <>
      <Flash error={error} />

      <div className="stats-grid">
        {card('Total Exams', ex.total, `${ex.visible} visible on website`, '#0284c7', '📝', '#e0f2fe', '#0284c7')}
        {card('Latest Exams', ex.latest, '● Marked “Latest”', '#10b981', '🆕', '#f0fdf4', '#16a34a')}
        {card('Blog Articles', bl.total, `${bl.published} published`, '#64748b', '📰', '#ecfdf5', '#059669')}
        {card('Blog Views', bl.views.toLocaleString('en-IN'), '● All-time article views', '#8b5cf6', '👁️', '#f5f3ff', '#7c3aed')}
      </div>

      <DashboardActivity base={base} />

      <div className="admin-card">
        <div className="admin-card-header">
          <h2>Recent Exams</h2>
          <Link href={`${base}/exams`} className="btn btn-secondary btn-sm">View All →</Link>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table cbt-mlist">
            <thead><tr><th style={{ width: 50 }}>ID</th><th>Exam</th><th style={{ width: 110 }}>Visible</th><th style={{ width: 90, textAlign: 'right' }}>Action</th></tr></thead>
            <tbody>
              {recentExams.map(e => (
                <tr key={e.id}>
                  <td className="m-id" style={{ fontWeight: 600, color: '#64748b' }}>#{e.id}</td>
                  <td className="m-title" style={{ fontWeight: 600 }}>{String(e.title)}{e.set_on_top ? <span style={{ marginLeft: 6, background: '#fef08a', color: '#854d0e', padding: '1px 6px', borderRadius: 4, fontSize: 10, fontWeight: 700 }}>★ TOP</span> : null}</td>
                  <td className="m-meta">{e.is_visible ? '● Visible' : '○ Hidden'}</td>
                  <td className="m-actions m-actions-inline" style={{ textAlign: 'right' }}><Link href={`${base}/exams/${e.id}`} className="btn btn-secondary btn-sm">Edit</Link></td>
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
          <Link href={`${base}/blogs`} className="btn btn-secondary btn-sm">View All →</Link>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table cbt-mlist">
            <thead><tr><th style={{ width: 50 }}>ID</th><th>Article</th><th style={{ width: 110 }}>Status</th><th style={{ width: 90, textAlign: 'right' }}>Action</th></tr></thead>
            <tbody>
              {recentBlogs.map(bp => (
                <tr key={bp.id}>
                  <td className="m-id" style={{ fontWeight: 600, color: '#64748b' }}>#{bp.id}</td>
                  <td className="m-title" style={{ fontWeight: 600 }}>{String(bp.title)}</td>
                  <td className="m-meta">{isPublished(bp) ? '● Published' : '○ Draft'}</td>
                  <td className="m-actions m-actions-inline" style={{ textAlign: 'right' }}><Link href={`${base}/blogs/${bp.id}`} className="btn btn-secondary btn-sm">Edit</Link></td>
                </tr>
              ))}
              {!recentBlogs.length && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>No articles yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
