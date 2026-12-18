'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  getCurrentTypingUser,
  setTypingUserPlan,
  TYPING_AUTH_EVENT,
  type TypingUser,
} from '../_lib/auth';

export default function PricingClient() {
  const [user, setUser] = useState<TypingUser | null>(null);
  const [notice, setNotice] = useState<string>('');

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

  const handleActivatePro = () => {
    const updated = setTypingUserPlan('pro');
    if (updated) {
      setUser(updated);
      setNotice('Pro Pass Preview activated! Passage 3 (High Difficulty) is now unlocked across all 13 exams.');
    }
  };

  const handleSwitchFree = () => {
    const updated = setTypingUserPlan('free');
    if (updated) {
      setUser(updated);
      setNotice('Switched back to Free Forever plan. Passage 1 & Passage 2 remain unlimited.');
    }
  };

  return (
    <div className="tp-container" style={{ paddingTop: '28px', paddingBottom: '44px' }}>
      <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 28px' }}>
        <span className="tp-eyebrow">Freemium Model • Zero Ads</span>
        <h1 style={{ margin: '12px 0 10px', fontSize: 'clamp(1.75rem, 3.2vw, 2.45rem)', fontWeight: 800 }}>
          Simple Plans for Serious Govt Exam Aspirants
        </h1>
        <p style={{ margin: 0, color: 'var(--tp-muted)', fontSize: '1rem' }}>
          Core typing practice across all 13 SSC, RRB, DSSSB &amp; Court exams is <strong>Free Forever</strong>.
          Upgrade to <strong>Pro Pass</strong> for High-Difficulty Passage 3 drills and detailed dashboard analytics.
        </p>
      </div>

      {notice && (
        <div className="tp-alert-ok" style={{ maxWidth: '760px', margin: '0 auto 20px' }}>
          {notice}{' '}
          <Link href="/typing/dashboard" style={{ color: 'inherit', textDecoration: 'underline', marginLeft: '6px' }}>
            Go to Dashboard →
          </Link>
        </div>
      )}

      <div className="tp-pricing-grid">
        {/* Free Forever Plan */}
        <article className="tp-price-card">
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--tp-teal)', textTransform: 'uppercase' }}>
              Starter Access
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 800 }}>Free Forever</h2>
            <div className="tp-price-amount">
              ₹0 <span>/ forever</span>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
              Everything you need for daily English &amp; Hindi speed building without distractions.
            </p>
            <ul className="tp-price-list">
              <li>✓ All 13 Govt Exam Presets (SSC, RRB, High Court, DSSSB)</li>
              <li>✓ Free Passage 1 &amp; Passage 2 on every exam</li>
              <li>✓ Kruti Dev 010 &amp; Mangal Inscript Hindi typing support</li>
              <li>✓ Official Net WPM, Gross WPM &amp; Error % formula</li>
              <li>✓ 100% Ad-free fullscreen practice mode</li>
            </ul>
          </div>
          <div style={{ display: 'grid', gap: '8px' }}>
            {user && user.plan === 'pro' ? (
              <button type="button" className="tp-btn tp-btn-outline" onClick={handleSwitchFree}>
                Switch to Free Plan
              </button>
            ) : (
              <Link href="/typing/exams" className="tp-btn tp-btn-outline" style={{ textAlign: 'center' }}>
                {user ? 'Current Plan • Browse Exams' : 'Start Free Practice'}
              </Link>
            )}
          </div>
        </article>

        {/* Pro Quarterly Plan */}
        <article className="tp-price-card featured">
          <span className="tp-price-badge">MOST POPULAR</span>
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--tp-primary)', textTransform: 'uppercase' }}>
              Skill Test Ready
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 800 }}>Pro Pass Quarterly</h2>
            <div className="tp-price-amount">
              ₹249 <span>/ 3 months</span>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
              Built for Tier-II &amp; Skill Test candidates needing toughest passages and progress tracking.
            </p>
            <ul className="tp-price-list">
              <li>✓ Everything in Free Forever</li>
              <li>✓ Unlocks Passage 3 (High Difficulty) on all 13 exams</li>
              <li>✓ Dashboard speed analytics &amp; attempt history</li>
              <li>✓ Punctuation, numeric &amp; long-word stamina drills</li>
              <li>✓ Priority updates for new State &amp; SSC exam rules</li>
            </ul>
          </div>
          <div style={{ display: 'grid', gap: '8px' }}>
            {user ? (
              user.plan === 'pro' ? (
                <Link href="/typing/dashboard" className="tp-btn tp-btn-primary" style={{ textAlign: 'center' }}>
                  Pro Preview Active ✓ (Open Dashboard)
                </Link>
              ) : (
                <button type="button" className="tp-btn tp-btn-primary" onClick={handleActivatePro}>
                  Activate Pro Preview (Free Trial)
                </button>
              )
            ) : (
              <Link href="/typing/signup?plan=pro" className="tp-btn tp-btn-primary" style={{ textAlign: 'center' }}>
                Sign Up for Pro Preview
              </Link>
            )}
          </div>
        </article>

        {/* Pro Annual Plan */}
        <article className="tp-price-card">
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--tp-warning)', textTransform: 'uppercase' }}>
              Best Value
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 800 }}>Pro Pass Annual</h2>
            <div className="tp-price-amount">
              ₹499 <span>/ 12 months</span>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
              Year-round access for aspirants preparing for SSC, Railway, and High Court exams together.
            </p>
            <ul className="tp-price-list">
              <li>✓ Everything in Pro Pass Quarterly</li>
              <li>✓ Full 12-month Passage 3 High-Difficulty unlock</li>
              <li>✓ Complete exam-wise WPM &amp; accuracy tracking</li>
              <li>✓ Best per-month value (under ₹42/month)</li>
              <li>✓ Early access to upcoming mock test sets</li>
            </ul>
          </div>
          <div style={{ display: 'grid', gap: '8px' }}>
            {user ? (
              user.plan === 'pro' ? (
                <Link href="/typing/exams" className="tp-btn tp-btn-outline" style={{ textAlign: 'center' }}>
                  Practice Pro Passage 3 →
                </Link>
              ) : (
                <button type="button" className="tp-btn tp-btn-outline" onClick={handleActivatePro}>
                  Try Annual Pro Preview
                </button>
              )
            ) : (
              <Link href="/typing/signup?plan=pro" className="tp-btn tp-btn-outline" style={{ textAlign: 'center' }}>
                Create Account &amp; Unlock
              </Link>
            )}
          </div>
        </article>
      </div>

      {/* Preview Mode Transparency Notice */}
      <div className="tp-pro-lock-banner" style={{ marginBottom: '26px' }}>
        <div style={{ fontSize: '0.9rem', color: 'var(--tp-text)' }}>
          <strong>Preview Mode Active:</strong> Live UPI / payment gateway checkout is not enabled yet.
          Right now you can{' '}
          <Link href="/typing/signup" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>
            create an account
          </Link>{' '}
          and test Pro Pass Passage 3 features free inside your browser storage.
        </div>
        {user ? (
          <Link href="/typing/dashboard" className="tp-btn tp-btn-outline">
            Manage Plan in Dashboard
          </Link>
        ) : (
          <Link href="/typing/login" className="tp-btn tp-btn-outline">
            Already have account? Login
          </Link>
        )}
      </div>

      {/* Plan Comparison Table */}
      <section className="tp-card">
        <h2 style={{ margin: '0 0 12px', fontSize: '1.25rem', fontWeight: 800 }}>
          Free vs Pro Pass Comparison
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table className="tp-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th>Free Forever (₹0)</th>
                <th>Pro Pass (₹249 / ₹499)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>All 13 SSC, RRB, DSSSB &amp; Court Exam Presets</td>
                <td>Included</td>
                <td>Included</td>
              </tr>
              <tr>
                <td>Passage 1 &amp; Passage 2 Practice Sets</td>
                <td>Unlimited</td>
                <td>Unlimited</td>
              </tr>
              <tr>
                <td>Passage 3 (High-Difficulty Exam Sets)</td>
                <td>Locked</td>
                <td>Unlocked Across All Exams</td>
              </tr>
              <tr>
                <td>Hindi Typing (Kruti Dev 010 &amp; Mangal Inscript)</td>
                <td>Included</td>
                <td>Included</td>
              </tr>
              <tr>
                <td>Student Dashboard &amp; Local Progress Tracker</td>
                <td>Basic History</td>
                <td>Full Analytics View</td>
              </tr>
              <tr>
                <td>Ad-Free Distraction-Free Typing Arena</td>
                <td>100% Ad-Free</td>
                <td>100% Ad-Free</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
