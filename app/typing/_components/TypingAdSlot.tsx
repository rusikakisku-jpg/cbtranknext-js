'use client';

/**
 * Freemium Display Ad Slot for /typing:
 * - Renders clean responsive AdSense unit for Free tier users (when Admin ads are enabled).
 * - Immediately unmounts (renders zero DOM) for Paid / Pro Pass users.
 */
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ADSENSE_CONFIG, getAdSenseClientId } from '../../config/adsense';
import { ADSENSE_SLOTS_CONFIG, getAdSlotId, type AdPlacement } from '../../config/adsense-slots';
import { getCurrentTypingUser, TYPING_AUTH_EVENT } from '../_lib/auth';

function TypingAdUnit({
  clientId,
  slotId,
  format,
}: {
  clientId: string;
  slotId: string;
  format: 'auto' | 'horizontal' | 'rectangle';
}) {
  const insRef = useRef<HTMLModElement>(null);
  const pushedRef = useRef(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    let attempts = 0;

    const tryPush = () => {
      const ins = insRef.current;
      if (cancelled || !ins || pushedRef.current) return;
      const w = window as unknown as { __cbtAdsOff?: boolean; __cbtAdsChecked?: boolean; adsbygoogle?: unknown[] };
      if (w.__cbtAdsOff) return;
      if (!w.__cbtAdsChecked) {
        if (attempts++ < 20) timer = setTimeout(tryPush, 250);
        return;
      }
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
        (w.adsbygoogle = w.adsbygoogle || []).push({ element: ins } as unknown as object);
      } catch {
        /* ignore adblocker / network skip */
      }
    };

    const onSettings = () => tryPush();
    window.addEventListener('cbt-live-settings', onSettings);
    tryPush();
    return () => {
      cancelled = true;
      window.removeEventListener('cbt-live-settings', onSettings);
      if (timer) clearTimeout(timer);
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
      data-full-width-responsive="false"
    />
  );
}

export default function TypingAdSlot({
  placement,
  format = 'horizontal',
}: {
  placement: AdPlacement;
  format?: 'auto' | 'horizontal' | 'rectangle';
}) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [adsDisabled, setAdsDisabled] = useState(false);

  const clientId = getAdSenseClientId();
  const slotId = getAdSlotId(placement);

  useEffect(() => {
    const syncState = () => {
      const user = getCurrentTypingUser();
      setIsPro(user?.plan === 'pro');
      const w = window as unknown as { __cbtAdsOff?: boolean };
      setAdsDisabled(Boolean(w.__cbtAdsOff));
      setMounted(true);
    };

    const onSettings = (e: Event) => {
      const detail = (e as CustomEvent<{ adsOn?: boolean }>).detail;
      const user = getCurrentTypingUser();
      setIsPro(user?.plan === 'pro');
      if (detail && typeof detail.adsOn === 'boolean') {
        setAdsDisabled(!detail.adsOn);
      } else {
        const w = window as unknown as { __cbtAdsOff?: boolean };
        setAdsDisabled(Boolean(w.__cbtAdsOff));
      }
    };

    syncState();
    window.addEventListener(TYPING_AUTH_EVENT, syncState);
    window.addEventListener('storage', syncState);
    window.addEventListener('cbt-live-settings', onSettings);
    return () => {
      window.removeEventListener(TYPING_AUTH_EVENT, syncState);
      window.removeEventListener('storage', syncState);
      window.removeEventListener('cbt-live-settings', onSettings);
    };
  }, []);

  if (
    !mounted ||
    isPro ||
    adsDisabled ||
    !ADSENSE_CONFIG.ENABLED ||
    !ADSENSE_SLOTS_CONFIG.MANUAL_ADS_ENABLED ||
    !clientId ||
    !slotId
  ) {
    return null;
  }

  return (
    <div className="tp-container" style={{ marginTop: '18px', marginBottom: '18px' }}>
      <aside className="tp-ad-slot cbt-adslot" aria-label="Advertisement">
        <div className="tp-ad-slot-head">
          <span>Advertisement</span>
          <Link href="/typing/pricing">Remove Ads with Pro →</Link>
        </div>
        <div className="tp-ad-slot-box">
          <TypingAdUnit
            key={`${pathname}::${placement}::free`}
            clientId={clientId}
            slotId={slotId}
            format={format}
          />
        </div>
      </aside>
    </div>
  );
}
