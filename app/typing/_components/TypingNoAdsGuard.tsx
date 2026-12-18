'use client';

/**
 * Ensures ZERO ads are requested or rendered anywhere under /typing
 * while leaving all main CBTRank routes untouched.
 */
import { useEffect } from 'react';

const AD_SELECTORS = [
  'ins.adsbygoogle:not(.cbt-adslot ins.adsbygoogle)',
  '.google-auto-placed',
  '.adsbygoogle-noablate',
  'iframe[id^="aswift_"]',
  'iframe[id^="google_ads_iframe"]',
  'div[id^="google_ads_"]',
  '.fc-consent-root',
  '.fc-ab-root',
].join(',');

export default function TypingNoAdsGuard() {
  useEffect(() => {
    const w = window as unknown as {
      __cbtAdsChecked?: boolean;
      __cbtAdsOff?: boolean;
      adsbygoogle?: unknown[] & { pauseAdRequests?: number };
    };
    w.__cbtAdsChecked = true;
    w.__cbtAdsOff = true;
    document.documentElement.dataset.cbtAds = 'off';
    try {
      w.adsbygoogle = w.adsbygoogle || ([] as unknown[]);
      (w.adsbygoogle as { pauseAdRequests?: number }).pauseAdRequests = 1;
    } catch { /* ignore */ }

    const sweep = () => {
      document.querySelectorAll(AD_SELECTORS).forEach(el => el.remove());
    };
    sweep();
    const mo = new MutationObserver(sweep);
    mo.observe(document.documentElement, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      delete document.documentElement.dataset.cbtAds;
    };
  }, []);

  return null;
}
