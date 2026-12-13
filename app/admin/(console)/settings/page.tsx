import Flash from '../../_components/Flash';
import SettingsForm from '../../_components/SettingsForm';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases, ADMIN_SUBDOMAIN, PUBLIC_SITE_URL } from '../../_lib/host';
import { getSiteSettings, SITE_SETTING_DEFAULTS, type SiteSettings } from '../../_lib/settings';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireAdmin();
  const { base } = await getAdminBases();
  const { msg, error } = await searchParams;
  let values: SiteSettings = { ...SITE_SETTING_DEFAULTS }; let dbError = '';
  try { values = await getSiteSettings(); } catch (e) { dbError = e instanceof Error ? e.message : 'Database error'; }

  return (
    <>
      <div className="admin-card" style={{ paddingBottom: 18 }}>
        <div className="admin-card-header" style={{ marginBottom: 0, borderBottom: 'none', paddingBottom: 0 }}>
          <div>
            <h2>⚙️ Portal Master Settings</h2>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>Settings that change the live website {PUBLIC_SITE_URL.replace(/^https?:\/\//, '')}</div>
          </div>
        </div>
      </div>

      <Flash msg={msg} error={error || dbError} />
      {!dbError && <SettingsForm values={values} base={base} />}

      <div className="admin-card" style={{ marginTop: 24 }}>
        <div className="admin-card-header"><h2>🛡️ Admin Access</h2></div>
        <table className="admin-table">
          <tbody>
            <tr><td style={{ width: 200, fontWeight: 600 }}>Admin address</td><td>https://{ADMIN_SUBDOMAIN}</td></tr>
            <tr><td style={{ fontWeight: 600 }}>cbtrank.com/admin</td><td>Closed (shows normal 404)</td></tr>
            <tr><td style={{ fontWeight: 600 }}>Login username / password</td><td>Cloudflare Pages secrets ADMIN_USERNAME / ADMIN_PASSWORD (change them there; all sessions log out automatically)</td></tr>
            <tr><td style={{ fontWeight: 600 }}>Search engines</td><td>Blocked (noindex + robots.txt Disallow)</td></tr>
            <tr><td style={{ fontWeight: 600 }}>Ads inside admin</td><td>Always off</td></tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
