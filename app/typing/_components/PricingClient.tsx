'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  getCurrentTypingUser,
  purchaseTypingPlan,
  TYPING_AUTH_EVENT,
  type TypingUser,
} from '../_lib/auth';
import { type AppliedCoupon } from '../_lib/coupon-client';
import CouponBox, { CouponPrice } from './CouponBox';

export default function PricingClient() {
  const router = useRouter();
  const [user, setUser] = useState<TypingUser | null>(null);
  const [notice, setNotice] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [orderError, setOrderError] = useState('');
  const quoteFor = (planCode: string) => coupon?.quotes.find(q => q.planCode === planCode);

  useEffect(() => {
    const sync = () => setUser(getCurrentTypingUser());
    sync();
    window.addEventListener(TYPING_AUTH_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(TYPING_AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const handlePlanOrder = async (planCode: 'free' | 'pro_quarterly' | 'pro_annual') => {
    if (busy) return;
    if (planCode !== 'free') {
      // Paid plans go to the checkout page; Pro starts only after payment
      router.push(`/typing/checkout?plan=${planCode}${coupon && quoteFor(planCode) ? `&coupon=${encodeURIComponent(coupon.code)}` : ''}`);
      return;
    }
    setBusy(true);
    setOrderError('');
    const res = await purchaseTypingPlan(planCode);
    setBusy(false);
    if (res.ok) {
      setUser(res.user);
      setNotice(
        planCode === 'free'
          ? `Switched to Free Forever (Ref: ${res.transaction.referenceId}).`
          : `${res.transaction.planName} activated! Receipt #${res.transaction.referenceId} saved in Transaction History.`
      );
    } else {
      setOrderError(res.error);
    }
  };

  return (
    <div className="tp-container" style={{ paddingTop: '36px', paddingBottom: '56px' }}>
      <div className="tp-pricing-head">
        <h1 style={{ marginTop: 0 }}>Simple, Transparent Student Plans</h1>
        <p style={{ margin: 0, color: 'var(--tp-muted)', fontSize: '1rem', lineHeight: 1.6 }}>
          Practice across all <strong>29 Central &amp; State exams</strong> free forever, or upgrade to{' '}
          <strong>Pro Pass</strong> for High-Difficulty Passage 3 drills and an ad-free workspace.
        </p>
      </div>

      {notice && (
        <div className="tp-alert-ok" style={{ maxWidth: '780px', margin: '0 auto 24px', textAlign: 'center' }}>
          {notice}{' '}
          <Link href="/typing/dashboard" style={{ color: 'inherit', textDecoration: 'underline', marginLeft: '6px' }}>
            Open Dashboard →
          </Link>
        </div>
      )}

      {orderError && (
        <div className="tp-alert-err" role="alert" style={{ maxWidth: '780px', margin: '0 auto 24px', textAlign: 'center' }}>
          {orderError}
        </div>
      )}

      {user?.plan !== 'pro' && <CouponBox loggedIn={Boolean(user)} applied={coupon} onChange={setCoupon} />}

      <div className="tp-pricing-grid">
        {/* Free Forever Plan */}
        <article className="tp-price-card">
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--tp-teal)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Starter
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.38rem', fontWeight: 800 }}>Free Forever</h2>
            <div className="tp-price-amount">
              ₹0 <span>/ forever</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
              Complete daily English &amp; Hindi typing practice with official exam rules.
            </p>
            <div className="tp-price-divider" />
            <ul className="tp-price-list">
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>All 29 Central &amp; State Exam Presets</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Unlimited Passage 1 &amp; Passage 2 practice sets</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Kruti Dev 010 &amp; Mangal InScript Hindi layouts</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Live Net WPM, Gross WPM, KDPH &amp; Word Diff</span>
              </li>
            </ul>
          </div>

          <div>
            {user && user.plan === 'pro' ? (
              <button type="button" className="tp-btn tp-btn-outline" style={{ width: '100%' }} disabled={busy} onClick={() => handlePlanOrder('free')}>
                Switch to Free Plan
              </button>
            ) : (
              <Link href="/typing/exams" className="tp-btn tp-btn-outline" style={{ width: '100%' }}>
                {user ? 'Current Plan • Browse Exams' : 'Start Free Practice'}
              </Link>
            )}
          </div>
        </article>

        {/* Pro Quarterly Plan */}
        <article className="tp-price-card featured">
          <span className="tp-price-badge">MOST POPULAR</span>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--tp-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Skill Test Pro
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.38rem', fontWeight: 800 }}>Pro Pass Quarterly</h2>
            <div className="tp-price-amount">
              ₹249 <span>/ 3 months</span>
            </div>
            <CouponPrice coupon={coupon} quote={quoteFor('pro_quarterly')} />
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
              Designed for SSC Tier-II, RRB, CAPF &amp; Court candidates needing tough passages.
            </p>
            <div className="tp-price-divider" />
            <ul className="tp-price-list">
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Everything included in Free Forever</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Unlocks Passage 3 (High Difficulty) across all 29 exams</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>100% Ad-Free workspace across every page</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Complex punctuation, numeric &amp; legal drills</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Dashboard speed trend &amp; attempt history</span>
              </li>
            </ul>
          </div>

          <div>
            {user ? (
              user.plan === 'pro' ? (
                <Link href="/typing/dashboard" className="tp-btn tp-btn-primary" style={{ width: '100%' }}>
                  Pro Active ✓ (Open Dashboard)
                </Link>
              ) : (
                <button type="button" className="tp-btn tp-btn-primary" style={{ width: '100%' }} disabled={busy} onClick={() => handlePlanOrder('pro_quarterly')}>
                  Activate Pro Pass
                </button>
              )
            ) : (
              <Link href="/typing/signup" className="tp-btn tp-btn-primary" style={{ width: '100%' }}>
                Get Started with Pro
              </Link>
            )}
          </div>
        </article>

        {/* Pro Annual Plan */}
        <article className="tp-price-card">
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--tp-warning)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Best Value
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.38rem', fontWeight: 800 }}>Pro Pass Annual</h2>
            <div className="tp-price-amount">
              ₹499 <span>/ 12 months</span>
            </div>
            <CouponPrice coupon={coupon} quote={quoteFor('pro_annual')} />
            <span className="tp-price-subtag">Save ₹497 Yearly</span>
            <p style={{ margin: '10px 0 0', fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
              Year-round coverage for aspirants targeting SSC, Railway, and State Court exams.
            </p>
            <div className="tp-price-divider" />
            <ul className="tp-price-list">
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Everything in Pro Pass Quarterly</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Full 12-month Passage 3 High-Difficulty unlock</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>100% Ad-Free typing practice &amp; analytics</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Lowest cost per month (under ₹42 / month)</span>
              </li>
            </ul>
          </div>

          <div>
            {user ? (
              user.plan === 'pro' ? (
                <Link href="/typing/exams" className="tp-btn tp-btn-outline" style={{ width: '100%' }}>
                  Practice Pro Passage 3 →
                </Link>
              ) : (
                <button type="button" className="tp-btn tp-btn-outline" style={{ width: '100%' }} disabled={busy} onClick={() => handlePlanOrder('pro_annual')}>
                  Activate Annual Pro
                </button>
              )
            ) : (
              <Link href="/typing/signup" className="tp-btn tp-btn-outline" style={{ width: '100%' }}>
                Choose Annual Plan
              </Link>
            )}
          </div>
        </article>
      </div>

      {/* Feature Comparison Table */}
      <section className="tp-card" style={{ marginBottom: '28px' }}>
        <div style={{ marginBottom: '14px' }}>
          <h2 style={{ margin: '0 0 4px', fontSize: '1.25rem', fontWeight: 800 }}>
            Compare Plan Features
          </h2>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
            Clear breakdown of Free Forever vs Pro Pass features
          </p>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tp-table">
            <thead>
              <tr>
                <th>Platform Feature</th>
                <th>Free Forever (₹0)</th>
                <th>Pro Pass (₹249 / ₹499)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>All 29 Central &amp; State Govt Exam Presets</td>
                <td><span className="tp-status-pill ok">✓ Included</span></td>
                <td><span className="tp-status-pill ok">✓ Included</span></td>
              </tr>
              <tr>
                <td>Passage 1 &amp; Passage 2 Practice Sets</td>
                <td><span className="tp-status-pill ok">Unlimited</span></td>
                <td><span className="tp-status-pill ok">Unlimited</span></td>
              </tr>
              <tr>
                <td>Passage 3 (High-Difficulty Exam Sets)</td>
                <td><span className="tp-status-pill muted">Locked</span></td>
                <td><span className="tp-status-pill pro">★ Unlocked</span></td>
              </tr>
              <tr>
                <td>Hindi Typing (Kruti Dev 010 &amp; Mangal InScript)</td>
                <td><span className="tp-status-pill ok">✓ Included</span></td>
                <td><span className="tp-status-pill ok">✓ Included</span></td>
              </tr>
              <tr>
                <td>Dashboard Analytics &amp; Speed History</td>
                <td><span className="tp-status-pill ok">Basic History</span></td>
                <td><span className="tp-status-pill pro">★ Full View</span></td>
              </tr>
              <tr>
                <td>Ad-Free Distraction-Free Practice</td>
                <td><span className="tp-status-pill muted">Standard Tier</span></td>
                <td><span className="tp-status-pill pro">★ 100% Ad-Free</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Clean Pricing Questions */}
      <section className="tp-grid-3">
        <div className="tp-step-card">
          <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 800 }}>Are Passage 1 &amp; 2 always free?</h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
            Yes. Every aspirant can practice Passage 1 and Passage 2 across all 29 English &amp; Hindi exam presets free forever.
          </p>
        </div>
        <div className="tp-step-card">
          <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 800 }}>Are Hindi keyboards free too?</h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
            Yes. Built-in Mangal InScript, Remington (Kruti Dev 010), and Windows IME modes work on both Free and Pro plans.
          </p>
        </div>
        <div className="tp-step-card">
          <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 800 }}>What does Pro Pass unlock?</h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
            Pro Pass unlocks all High-Difficulty Passage 3 sets, full speed analytics in Dashboard, and a 100% ad-free workspace.
          </p>
        </div>
      </section>
    </div>
  );
}
