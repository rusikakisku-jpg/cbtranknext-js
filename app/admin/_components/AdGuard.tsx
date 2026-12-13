'use client';
/**
 * Guarantees NO ads inside the admin panel (cbtrank.com/admin and setup.cbtrank.com):
 *  1. pauses AdSense ad requests,
 *  2. removes any ad element (Auto ads anchor/vignette/side-rail, manual units, ad iframes)
 *     the moment it is added to the page.
 * Mounted only by app/admin/layout.tsx and disconnected when leaving the admin.
 */
import { useEffect } from 'react';

const AD_SELECTOR = [
  'ins.adsbygoogle',
  '.google-auto-placed',
  '.adsbygoogle-noablate',
  'iframe[id^="aswift_"]',
  'iframe[id^="google_ads_iframe"]',
  'div[id^="google_ads_"]',
  '.cbt-adslot',
].join(',');

export default function AdGuard() {
  useEffect(() => {
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] & { pauseAdRequests?: number } };
      w.adsbygoogle = w.adsbygoogle || ([] as unknown[]);
      (w.adsbygoogle as { pauseAdRequests?: number }).pauseAdRequests = 1;
    } catch { /* ignore */ }
    const sweep = () => document.querySelectorAll(AD_SELECTOR).forEach(el => el.remove());
    sweep();
    const mo = new MutationObserver(sweep);
    mo.observe(document.documentElement, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  return null;
}
