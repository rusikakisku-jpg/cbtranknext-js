import type { Metadata } from 'next';
import './admin.css';
import './admin-compat.css';
import './admin-mobile.css';
import { notFound } from 'next/navigation';
import AdGuard from './_components/AdGuard';
import { adminHostAllowed } from './_lib/host';

/**
 * /admin — CBTRank Admin Console (UI ported from odishaaspirants admin).
 * Never indexed by search engines. Ads are paused and hidden on every admin page.
 */
const ADMIN_METADATA: Metadata = {
  title: { absolute: 'CBT RANK - Admin Console' },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

/** On any host other than setup.cbtrank.com add nothing — the page must look like a plain site 404. */
export async function generateMetadata(): Promise<Metadata> {
  return (await adminHostAllowed()) ? ADMIN_METADATA : {};
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Admin exists only on setup.cbtrank.com — cbtrank.com/admin shows the normal site 404.
  if (!(await adminHostAllowed())) notFound();
  return (
    <>
      {/* Pause AdSense requests on admin pages (no ads for the site owner's own console) */}
      <script
        id="cbt-admin-pause-ads"
        dangerouslySetInnerHTML={{ __html: '(window.adsbygoogle=window.adsbygoogle||[]).pauseAdRequests=1;' }}
      />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
        precedence="default"
      />
      <AdGuard />
      {children}
    </>
  );
}
