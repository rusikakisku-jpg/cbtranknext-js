'use client';

/**
 * AdSlot — Google AdSense manual ad unit that works with Next.js client-side navigation.
 *
 * Why: Auto Ads only run on a full page load. When a user moves between pages with
 * <Link> / router.push (no reload), Auto Ads do not place new ads. This component
 * creates a fresh <ins class="adsbygoogle"> for every route (keyed by pathname) and
 * pushes it once, so ads show on first load, on reload AND after in-app navigation.
 *
 * Safe by design:
 *  - Renders nothing if AdSense is disabled or no slot ID is configured.
 *  - Pushes each <ins> exactly once (guards against React StrictMode double effects).
 *  - Waits until the slot has a real width (avoids "availableWidth=0" AdSense errors).
 *  - Hidden when AdSense returns no ad, and on print / downloaded scorecards.
 */

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ADSENSE_CONFIG, getAdSenseClientId } from '../config/adsense';
import { ADSENSE_SLOTS_CONFIG, getAdSlotId, type AdPlacement } from '../config/adsense-slots';
import './AdSlot.css';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    __cbtAdsChecked?: boolean;
    __cbtAdsOff?: boolean;
  }
}

interface AdSlotProps {
  placement: AdPlacement;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal' | 'vertical';
  className?: string;
}

function AdUnit({ clientId, slotId, format }: { clientId: string; slotId: string; format: string }) {
  const insRef = useRef<HTMLModElement>(null);
  const pushedRef = useRef(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let waitFallback: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    let attempts = 0;

    const tryPush = () => {
      const ins = insRef.current;
      if (cancelled || !ins || pushedRef.current) return;
      if (window.__cbtAdsOff) return; // admin Settings: ads switched OFF
      if (!window.__cbtAdsChecked) return; // wait for SiteLiveSettings check before requesting ads
      if (ins.getAttribute('data-adsbygoogle-status')) {
        pushedRef.current = true;
        return;
      }
      if (ins.offsetWidth === 0) {
        if (attempts++ < 20) timer = setTimeout(tryPush, 250);
        return;
      }
      pushedRef.current = true;
      try {
        // Target THIS <ins> explicitly so a push never fills another (e.g. hidden) slot
        (window.adsbygoogle = window.adsbygoogle || []).push({ element: ins } as unknown as object);
      } catch {
        /* AdSense not ready / blocked by ad blocker — fail silently */
      }
    };

    const onSettings = () => tryPush();
    window.addEventListener('cbt-live-settings', onSettings);
    if (window.__cbtAdsChecked) {
      tryPush();
    } else {
      // Safety fallback if settings endpoint is unreachable
      waitFallback = setTimeout(() => {
        if (!window.__cbtAdsChecked && !window.__cbtAdsOff) {
          window.__cbtAdsChecked = true;
          tryPush();
        }
      }, 1500);
    }

    return () => {
      cancelled = true;
      window.removeEventListener('cbt-live-settings', onSettings);
      if (timer) clearTimeout(timer);
      if (waitFallback) clearTimeout(waitFallback);
    };
  }, []);

  return (
    <ins
      ref={insRef}
      className="adsbygoogle"
      style={{ display: 'block' }}
      data-ad-client={clientId}
      data-ad-slot={slotId}
      data-ad-format={format}
      data-full-width-responsive="false" /* fit inside layout — never overflow on mobile */
    />
  );
}

export default function AdSlot({ placement, format = 'auto', className = '' }: AdSlotProps) {
  const pathname = usePathname();
  const [adsDisabled, setAdsDisabled] = useState(false);
  const clientId = getAdSenseClientId();
  const slotId = getAdSlotId(placement);

  useEffect(() => {
    setAdsDisabled(Boolean(window.__cbtAdsOff));
    const onSettings = (e: Event) => {
      const detail = (e as CustomEvent<{ adsOn?: boolean }>).detail;
      setAdsDisabled(detail ? detail.adsOn === false : Boolean(window.__cbtAdsOff));
    };
    window.addEventListener('cbt-live-settings', onSettings);
    return () => window.removeEventListener('cbt-live-settings', onSettings);
  }, []);

  if (adsDisabled || !ADSENSE_CONFIG.ENABLED || !ADSENSE_SLOTS_CONFIG.MANUAL_ADS_ENABLED || !clientId || !slotId) {
    return null;
  }

  return (
    <div className={`cbt-adslot no-print ${className}`.trim()} data-ad-placement={placement}>
      <span className="cbt-adslot-label">Advertisement</span>
      <div className="cbt-adslot-box">
        {/* key = pathname → new ad unit on every page change */}
        <AdUnit key={`${pathname}::${placement}`} clientId={clientId} slotId={slotId} format={format} />
      </div>
    </div>
  );
}
