'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { applyTypingCoupon, type AppliedCoupon, type CouponQuoteView } from '../_lib/coupon-client';
import './typing-extra.css';

/** "Have a coupon?" box on the pricing page. A code can be pre-filled with ?coupon=CODE. */
export default function CouponBox({
  loggedIn,
  applied,
  onChange,
}: {
  loggedIn: boolean;
  applied: AppliedCoupon | null;
  onChange: (c: AppliedCoupon | null) => void;
}) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('coupon');
    if (fromUrl) setCode(fromUrl.trim().toUpperCase().slice(0, 24));
  }, []);

  const apply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !code.trim()) return;
    setBusy(true);
    setError('');
    const res = await applyTypingCoupon(code);
    setBusy(false);
    if (res.ok) onChange(res.coupon);
    else setError(res.error);
  };

  return (
    <section className="tp-coupon" id="coupon" aria-label="Coupon code">
      {applied ? (
        <div className="tp-coupon-row">
          <div className="tp-coupon-applied" role="status">
            <strong>✓ {applied.code}</strong> applied{applied.description ? ` — ${applied.description}` : ''}
          </div>
          <button type="button" className="tp-btn tp-btn-outline" onClick={() => { onChange(null); setCode(''); }}>
            Remove
          </button>
        </div>
      ) : (
        <form className="tp-coupon-row" onSubmit={apply}>
          <label htmlFor="tp-coupon-code">Have a coupon?</label>
          <input
            id="tp-coupon-code"
            className="tp-input"
            value={code}
            maxLength={24}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="Enter coupon code"
            onChange={e => { setCode(e.target.value.toUpperCase()); setError(''); }}
          />
          {loggedIn ? (
            <button type="submit" className="tp-btn tp-btn-primary" disabled={busy || !code.trim()}>
              {busy ? 'Checking…' : 'Apply'}
            </button>
          ) : (
            <Link href="/typing/login" className="tp-btn tp-btn-primary">Login to apply</Link>
          )}
        </form>
      )}
      {error && <p className="tp-coupon-error" role="alert">{error}</p>}
    </section>
  );
}

/** Discounted price line under a plan price. */
export function CouponPrice({ coupon, quote }: { coupon: AppliedCoupon | null; quote?: CouponQuoteView }) {
  if (!coupon) return null;
  if (!quote) return <p className="tp-coupon-price muted">{coupon.code} does not apply to this plan</p>;
  return (
    <p className="tp-coupon-price">
      With coupon: <s>₹{quote.originalAmount}</s> <strong>₹{quote.finalAmount}</strong> (you save ₹{quote.discountAmount})
    </p>
  );
}
