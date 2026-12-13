'use client';
/**
 * Live website settings controlled from the admin Settings page (setup.cbtrank.com/settings):
 *   - Google ads master switch
 *
 * Reads the public https://api.cbtrank.com/settings JSON in the browser (cached 60s per tab),
 * so it adds NO work to server rendering and works the same on static and dynamic pages.
 * Default = current behaviour (ads ON). If the API cannot be reached nothing changes.
 * Renders nothing visible.
 */
import { useEffect, useState } from 'react';

const API = 'https://api.cbtrank.com/settings';
const CACHE_KEY = 'cbt_live_settings_v2';
const CACHE_TTL_MS = 60 * 1000;

interface LiveSettings { adsOn: boolean }

function parse(raw: Record<string, unknown>): LiveSettings {
  return { adsOn: raw.cbt_ads_enabled !== '0' };
}

function readCache(): { at: number; data: LiveSettings } | null {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
    return c && typeof c.at === 'number' && c.data ? c : null;
  } catch { return null; }
}

const AD_SELECTOR = 'ins.adsbygoogle, .google-auto-placed, iframe[id^="aswift_"], .cbt-adslot';

function applyAdsSwitch(adsOn: boolean): (() => void) | undefined {
  const w = window as unknown as { __cbtAdsOff?: boolean; adsbygoogle?: unknown[] & { pauseAdRequests?: number } };
  w.__cbtAdsOff = !adsOn;
  if (adsOn) return undefined;
  try {
    w.adsbygoogle = w.adsbygoogle || ([] as unknown[]);
    (w.adsbygoogle as { pauseAdRequests?: number }).pauseAdRequests = 1;
  } catch { /* ignore */ }
  const sweep = () => document.querySelectorAll(AD_SELECTOR).forEach(el => el.remove());
  sweep();
  const mo = new MutationObserver(sweep);
  mo.observe(document.documentElement, { childList: true, subtree: true });
  return () => mo.disconnect();
}

export default function SiteLiveSettings() {
  const [s, setS] = useState<LiveSettings | null>(null);

  useEffect(() => {
    let cancelled = false;
    const cached = readCache();
    if (cached) setS(cached.data);
    if (!cached || Date.now() - cached.at > CACHE_TTL_MS) {
      fetch(API, { headers: { Accept: 'application/json' } })
        .then(r => (r.ok ? r.json() : null))
        .then(json => {
          if (cancelled || !json || typeof json !== 'object') return;
          const data = parse(json as Record<string, unknown>);
          try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data })); } catch { /* ignore */ }
          setS(data);
        })
        .catch(() => { /* API unreachable → keep current behaviour */ });
    }
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!s) return;
    return applyAdsSwitch(s.adsOn);
  }, [s]);

  return null;
}
