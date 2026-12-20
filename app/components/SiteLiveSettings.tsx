'use client';
/**
 * Live website settings controlled from the admin Settings page (setup.cbtrank.com/settings):
 *   - Google ads master switch
 *
 * Reads the public https://api.cbtrank.com/settings JSON in the browser (cached 30s per tab),
 * so it adds NO work to server rendering and works the same on static and dynamic pages.
 * Default = current behaviour (ads ON). If the API cannot be reached nothing changes.
 * Renders nothing visible.
 */
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const API = 'https://api.cbtrank.com/settings';
const CACHE_KEY = 'cbt_live_settings_v3';
const CACHE_TTL_MS = 30 * 1000;

interface LiveSettings {
  adsOn: boolean;
  typingAdsOn: boolean;
  /** /results pages; undefined until the key is first saved → results follow adsOn, as before */
  resultsAdsOn?: boolean;
  /** whole-website master switch (missing = ON) */
  masterOn?: boolean;
}

interface LiveWin {
  __cbtAdsChecked?: boolean;
  __cbtAdsOff?: boolean;
  adsbygoogle?: unknown[] & { pauseAdRequests?: number };
}

function parse(raw: Record<string, unknown>): LiveSettings {
  return {
    adsOn: raw.cbt_ads_enabled !== '0',
    typingAdsOn: raw.cbt_typing_ads_enabled === '1',
    resultsAdsOn: raw.cbt_results_ads_enabled === undefined ? undefined : raw.cbt_results_ads_enabled !== '0',
    masterOn: raw.cbt_site_ads_master !== '0',
  };
}

function readCache(): { at: number; data: LiveSettings } | null {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
    return c && typeof c.at === 'number' && c.data ? c : null;
  } catch { return null; }
}

// Remove only non-React Google-injected Auto Ads / iframe nodes; .cbt-adslot unmounts cleanly via React state.
const AUTO_AD_SELECTOR = [
  'ins.adsbygoogle:not(.cbt-adslot ins.adsbygoogle)',
  '.google-auto-placed',
  '.adsbygoogle-noablate',
  'iframe[id^="aswift_"]',
  'iframe[id^="google_ads_iframe"]',
  'div[id^="google_ads_"]',
].join(',');

function applyAdsSwitch(adsOn: boolean): (() => void) | undefined {
  const w = window as unknown as LiveWin;
  w.__cbtAdsChecked = true;
  w.__cbtAdsOff = !adsOn;
  document.documentElement.dataset.cbtAds = adsOn ? 'on' : 'off';
  try {
    w.adsbygoogle = w.adsbygoogle || ([] as unknown[]);
    (w.adsbygoogle as { pauseAdRequests?: number }).pauseAdRequests = adsOn ? 0 : 1;
  } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('cbt-live-settings', { detail: { adsOn } }));
  if (adsOn) return undefined;
  const sweep = () => document.querySelectorAll(AUTO_AD_SELECTOR).forEach(el => el.remove());
  sweep();
  const mo = new MutationObserver(sweep);
  mo.observe(document.documentElement, { childList: true, subtree: true });
  return () => mo.disconnect();
}

function isTypingProSession(): boolean {
  try {
    const raw = JSON.parse(localStorage.getItem('cbt_typing_session_v1') || 'null');
    return Boolean(raw && raw.plan === 'pro');
  } catch {
    return false;
  }
}

export default function SiteLiveSettings() {
  const pathname = usePathname();
  const isTypingRoute = pathname === '/typing' || (pathname?.startsWith('/typing/') ?? false);
  const isResultsRoute = pathname === '/results' || (pathname?.startsWith('/results/') ?? false);
  const [s, setS] = useState<LiveSettings | null>(null);
  const [typingPro, setTypingPro] = useState(false);

  useEffect(() => {
    const syncPlan = () => setTypingPro(isTypingProSession());
    syncPlan();
    window.addEventListener('cbt-typing-auth-change', syncPlan);
    window.addEventListener('storage', syncPlan);
    return () => {
      window.removeEventListener('cbt-typing-auth-change', syncPlan);
      window.removeEventListener('storage', syncPlan);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const cached = readCache();
    if (cached) setS(cached.data);
    if (!cached || Date.now() - cached.at > CACHE_TTL_MS) {
      fetch(API, { headers: { Accept: 'application/json' }, cache: 'no-store' })
        .then(r => (r.ok ? r.json() : null))
        .then(json => {
          if (cancelled) return;
          if (!json || typeof json !== 'object') {
            setS(prev => prev ?? { adsOn: true, typingAdsOn: false });
            return;
          }
          const data = parse(json as Record<string, unknown>);
          try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data })); } catch { /* ignore */ }
          setS(data);
        })
        .catch(() => {
          if (!cancelled) setS(prev => prev ?? { adsOn: true, typingAdsOn: false });
        });
    }
    return () => { cancelled = true; };
  }, [isTypingRoute]);

  useEffect(() => {
    if (!s) return;
    // Master switch OFF = no ads anywhere; ON = each section follows its own switch.
    const sectionAdsOn = isTypingRoute
      ? (Boolean(s.typingAdsOn) && !typingPro)
      : isResultsRoute
        ? (s.resultsAdsOn ?? s.adsOn)
        : s.adsOn;
    const effectiveAdsOn = s.masterOn !== false && sectionAdsOn;
    return applyAdsSwitch(effectiveAdsOn);
  }, [s, isTypingRoute, isResultsRoute, typingPro]);

  return null;
}
