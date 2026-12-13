'use client';
/**
 * Live website settings controlled from the admin Settings page (setup.cbtrank.com/settings):
 *   - Notice / announcement bar under the header
 *   - Google ads master switch
 *
 * Reads the public https://api.cbtrank.com/settings JSON in the browser (cached 60s per tab),
 * so it adds NO work to server rendering and works the same on static and dynamic pages.
 * Defaults = current behaviour: notice OFF, ads ON. If the API cannot be reached nothing changes.
 */
import { useEffect, useState } from 'react';

const API = 'https://api.cbtrank.com/settings';
const CACHE_KEY = 'cbt_live_settings_v1';
const CACHE_TTL_MS = 60 * 1000;
const DISMISS_KEY = 'cbt_notice_dismissed_v1';

interface LiveSettings {
  noticeOn: boolean; text: string; url: string; bg: string; color: string; adsOn: boolean;
}

const HEX = /^#[0-9a-fA-F]{6}$/;

function parse(raw: Record<string, unknown>): LiveSettings {
  const str = (k: string) => (typeof raw[k] === 'string' ? (raw[k] as string) : '');
  const url = str('cbt_notice_url').trim();
  return {
    noticeOn: str('cbt_notice_enabled') === '1' && str('cbt_notice_text').trim() !== '',
    text: str('cbt_notice_text').trim().slice(0, 250),
    url: /^https?:\/\//i.test(url) || /^\/[^\s]*$/.test(url) ? url : '',
    bg: HEX.test(str('cbt_notice_bg')) ? str('cbt_notice_bg') : '#0044cc',
    color: HEX.test(str('cbt_notice_color')) ? str('cbt_notice_color') : '#ffffff',
    adsOn: str('cbt_ads_enabled') !== '0',
  };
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
  const [dismissed, setDismissed] = useState(false);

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

  useEffect(() => {
    if (!s) return;
    try { setDismissed(sessionStorage.getItem(DISMISS_KEY) === s.text); } catch { /* ignore */ }
  }, [s]);

  if (!s || !s.noticeOn || dismissed) return null;

  const content = <span className="cbt-notice-text">{s.text}{s.url ? <span aria-hidden="true"> →</span> : null}</span>;
  const external = /^https?:\/\//i.test(s.url) && !/^https?:\/\/(www\.)?cbtrank\.com/i.test(s.url);
  return (
    <div className="cbt-notice-bar" role="region" aria-label="Site notice" style={{ background: s.bg, color: s.color }}>
      {s.url
        ? <a href={s.url} style={{ color: s.color }} {...(external ? { target: '_blank', rel: 'noopener' } : {})}>{content}</a>
        : content}
      <button type="button" className="cbt-notice-close" aria-label="Close notice" style={{ color: s.color }}
        onClick={() => { setDismissed(true); try { sessionStorage.setItem(DISMISS_KEY, s.text); } catch { /* ignore */ } }}>
        ×
      </button>
      <style>{`
        .cbt-notice-bar { position: relative; width: 100%; box-sizing: border-box; padding: 8px 40px; text-align: center;
          font-size: 0.86rem; font-weight: 600; line-height: 1.4; }
        .cbt-notice-bar a { text-decoration: none; display: inline-block; }
        .cbt-notice-bar a:hover .cbt-notice-text { text-decoration: underline; }
        .cbt-notice-close { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: transparent;
          border: 0; font-size: 1.25rem; line-height: 1; cursor: pointer; padding: 4px 8px; opacity: 0.85; }
        .cbt-notice-close:hover { opacity: 1; }
        @media (max-width: 600px) { .cbt-notice-bar { font-size: 0.8rem; padding: 7px 36px 7px 12px; } }
        @media print { .cbt-notice-bar { display: none; } }
      `}</style>
    </div>
  );
}
