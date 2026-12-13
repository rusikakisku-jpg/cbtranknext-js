import { getAdminBases, adminHref } from './_lib/host';

/** Admin 404 — same message as odishaaspirants' admin subdomain. No ads, noindex (admin layout). */
export default async function AdminNotFound() {
  const { base, pub } = await getAdminBases();
  return (
    <div className="cbt-admin-root" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div className="admin-card" style={{ maxWidth: 460, width: '100%', textAlign: 'center', padding: '36px 28px' }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>🔍</div>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 8px' }}>404 - Page Not Found</h1>
        <p style={{ color: '#64748b', margin: '0 0 20px' }}>Only the Admin Panel is served here.</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href={adminHref(base, '/')} className="btn btn-primary">Go to Admin Console</a>
          <a href={`${pub}/`} className="btn btn-secondary">Open Public Website</a>
        </div>
      </div>
    </div>
  );
}
