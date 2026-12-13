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
  // Google consent (Funding Choices) dialog + its click-blocking layer — not needed in the admin (no ads here)
  '.fc-consent-root',
  '.fc-ab-root',
].join(',');

export default function AdGuard() {
  useEffect(() => {
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] & { pauseAdRequests?: number } };
      w.adsbygoogle = w.adsbygoogle || ([] as unknown[]);
      (w.adsbygoogle as { pauseAdRequests?: number }).pauseAdRequests = 1;
    } catch { /* ignore */ }
    const sweep = () => {
      document.querySelectorAll(AD_SELECTOR).forEach(el => el.remove());
      // Funding Choices also adds an empty, style-reset <div> directly in <body> that swallows taps
      document.querySelectorAll('body > div:not([class]):not([id]):not([hidden])').forEach(el => {
        if (!el.childElementCount && /animation-delay:\s*0s\s*!important/.test(el.getAttribute('style') || '')) el.remove();
      });
      if (document.body.style.overflow === 'hidden' && !document.querySelector('.admin-sidebar.open')) document.body.style.overflow = '';
    };
    sweep();
    const mo = new MutationObserver(sweep);
    mo.observe(document.documentElement, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  return null;
}
