import type { Metadata } from 'next';
import './admin.css';
import './admin-compat.css';
import AdGuard from './_components/AdGuard';

/**
 * /admin — CBTRank Admin Console (UI ported from odishaaspirants admin).
 * Never indexed by search engines. Ads are paused and hidden on every admin page.
 */
export const metadata: Metadata = {
  title: { absolute: 'CBT RANK - Admin Console' },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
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
