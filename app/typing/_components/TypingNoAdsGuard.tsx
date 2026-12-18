'use client';

/**
 * Freemium Ads Guard for /typing:
 * - Follows admin toggle `cbt_typing_ads_enabled` (defaults to OFF right now).
 * - Even when enabled in Admin Settings, Paid / Pro Pass users (plan === 'pro') always have ZERO ads.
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
  const [blockAds, setBlockAds] = useState(true);

  useEffect(() => {
    const sync = (e?: Event) => {
      const user = getCurrentTypingUser();
      const isPro = user?.plan === 'pro';
      const detail = (e as CustomEvent<{ adsOn?: boolean }> | undefined)?.detail;
      const w = window as unknown as { __cbtAdsOff?: boolean };
      const settingsOff = detail && typeof detail.adsOn === 'boolean'
        ? !detail.adsOn
        : w.__cbtAdsOff !== false;
      setBlockAds(isPro || settingsOff);
    };

    sync();
    window.addEventListener(TYPING_AUTH_EVENT, sync);
    window.addEventListener('storage', sync);
    window.addEventListener('cbt-live-settings', sync);
    return () => {
      window.removeEventListener(TYPING_AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('cbt-live-settings', sync);
    };
  }, []);

  useEffect(() => {
    if (!blockAds) return;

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
  }, [blockAds]);

  return null;
}
