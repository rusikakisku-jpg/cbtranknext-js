'use client';

/**
 * Freemium Ads Guard for /typing:
 * - Free tier (logged out or plan === 'free'): allows clean display ads (respecting admin master switch).
 * - Paid / Pro Pass tier (plan === 'pro'): blocks and removes all Google Auto Ads / iframes cleanly.
 */
import { useEffect, useState } from 'react';
import { getCurrentTypingUser, TYPING_AUTH_EVENT } from '../_lib/auth';

const AUTO_AD_SELECTORS = [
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
  const [isPro, setIsPro] = useState(false);

  useEffect(() => {
    const sync = () => {
      const user = getCurrentTypingUser();
      setIsPro(user?.plan === 'pro');
    };
    sync();
    window.addEventListener(TYPING_AUTH_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(TYPING_AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (!isPro) return;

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
      document.querySelectorAll(AUTO_AD_SELECTORS).forEach(el => el.remove());
    };
    sweep();
    const mo = new MutationObserver(sweep);
    mo.observe(document.documentElement, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
    };
  }, [isPro]);

  return null;
}
