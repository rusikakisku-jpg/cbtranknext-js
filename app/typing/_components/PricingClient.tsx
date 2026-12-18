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
    <div className="tp-container" style={{ paddingTop: '34px', paddingBottom: '52px' }}>
      <div className="tp-pricing-head">
        <span className="tp-eyebrow">Freemium Model • Free (Ads) vs Pro (Ad-Free)</span>
        <h1>Simple, Transparent Student Plans</h1>
        <p style={{ margin: 0, color: 'var(--tp-muted)', fontSize: '1rem', lineHeight: 1.6 }}>
          Practice across all <strong>29 Central &amp; State exams</strong> free with light display ads, or upgrade to{' '}
          <strong>Pro Pass</strong> for a <strong>100% ad-free</strong> interface and High-Difficulty Passage 3 drills.
        </p>
      </div>

      {notice && (
        <div className="tp-alert-ok" style={{ maxWidth: '820px', margin: '0 auto 22px', textAlign: 'center' }}>
          {notice}{' '}
          <Link href="/typing/dashboard" style={{ color: 'inherit', textDecoration: 'underline', marginLeft: '6px' }}>
            Open Dashboard →
          </Link>
        </div>
      )}

      <div className="tp-pricing-grid">
        {/* Free Forever Plan */}
        <article className="tp-price-card">
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--tp-teal)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Starter Access
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 800 }}>Free Forever</h2>
            <div className="tp-price-amount">
              ₹0 <span>/ forever</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
              Complete daily English &amp; Hindi typing practice with official SSC/RRB scoring rules.
            </p>
            <div className="tp-price-divider" />
            <ul className="tp-price-list">
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>All 29 Central &amp; State Govt Exam Presets</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Unlimited Passage 1 &amp; Passage 2 practice sets</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Kruti Dev 010 &amp; Mangal Inscript Hindi typing modes</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Live Net WPM, Gross WPM, KDPH &amp; Word Diff review</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Supported by light non-intrusive display ads</span>
              </li>
            </ul>
          </div>

          <div>
            {user && user.plan === 'pro' ? (
              <button type="button" className="tp-btn tp-btn-outline" style={{ width: '100%' }} onClick={handleSwitchFree}>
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
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--tp-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Skill Test Ready
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 800 }}>Pro Pass Quarterly</h2>
            <div className="tp-price-amount">
              ₹249 <span>/ 3 months</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
              Built for Tier-II &amp; Skill Test candidates preparing with toughest high-difficulty sets.
            </p>
            <div className="tp-price-divider" />
            <ul className="tp-price-list">
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Everything included in Free Forever</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Unlocks Passage 3 (High Difficulty) on all 29 exams</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>100% Ad-Free Experience (zero display or auto ads)</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Complex punctuation, numeric &amp; legal stamina drills</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Dashboard speed trend &amp; multi-exam attempt history</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Priority additions for State Court &amp; SSC Mains sets</span>
              </li>
            </ul>
          </div>

          <div>
            {user ? (
              user.plan === 'pro' ? (
                <Link href="/typing/dashboard" className="tp-btn tp-btn-primary" style={{ width: '100%' }}>
                  Pro Preview Active ✓ (Dashboard)
                </Link>
              ) : (
                <button type="button" className="tp-btn tp-btn-primary" style={{ width: '100%' }} onClick={handleActivatePro}>
                  Activate Pro Preview (Free Trial)
                </button>
              )
            ) : (
              <Link href="/typing/signup" className="tp-btn tp-btn-primary" style={{ width: '100%' }}>
                Create Free Account
              </Link>
            )}
          </div>
        </article>

        {/* Pro Annual Plan */}
        <article className="tp-price-card">
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--tp-warning)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Best Yearly Value
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 800 }}>Pro Pass Annual</h2>
            <div className="tp-price-amount">
              ₹499 <span>/ 12 months</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
              Full-year access for aspirants targeting SSC, Railway, and State Court cycles together.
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
                <span>Best monthly cost (under ₹42 / month)</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Complete exam-wise WPM &amp; accuracy tracking</span>
              </li>
              <li className="tp-price-item">
                <span className="tp-price-check">✓</span>
                <span>Early access to upcoming custom mock test packs</span>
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
                <button type="button" className="tp-btn tp-btn-outline" style={{ width: '100%' }} onClick={handleActivatePro}>
                  Try Annual Pro Preview
                </button>
              )
            ) : (
              <Link href="/typing/signup" className="tp-btn tp-btn-outline" style={{ width: '100%' }}>
                Sign Up &amp; Test Free
              </Link>
            )}
          </div>
        </article>
      </div>

      {/* Transparent Preview Status Bar */}
      <div className="tp-pricing-note">
        <div style={{ fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
          <strong style={{ color: 'var(--tp-text)' }}>Preview Mode Active:</strong> Live UPI / payment gateway checkout is not enabled yet.
          Create a free account to test Pro Pass Passage 3 features directly inside your browser.
        </div>
        {user ? (
          <Link href="/typing/dashboard" className="tp-btn tp-btn-outline">
            Manage Plan in Dashboard
          </Link>
        ) : (
          <Link href="/typing/login" className="tp-btn tp-btn-outline">
            Login to Manage Plan
          </Link>
        )}
      </div>

      {/* Feature Comparison Table */}
      <section className="tp-card" style={{ marginBottom: '26px' }}>
        <div style={{ marginBottom: '14px' }}>
          <h2 style={{ margin: '0 0 4px', fontSize: '1.25rem', fontWeight: 800 }}>
            Free vs Pro Pass Feature Breakdown
          </h2>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
            Compare what is unlocked immediately for free and what unlocks with Pro Pass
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
                <td>Hindi Typing (Kruti Dev 010 &amp; Mangal Inscript)</td>
                <td><span className="tp-status-pill ok">✓ Included</span></td>
                <td><span className="tp-status-pill ok">✓ Included</span></td>
              </tr>
              <tr>
                <td>Dashboard Analytics &amp; Speed History</td>
                <td><span className="tp-status-pill ok">Basic History</span></td>
                <td><span className="tp-status-pill pro">★ Full View</span></td>
              </tr>
              <tr>
                <td>Ad-Free Distraction-Free Experience</td>
                <td><span className="tp-status-pill muted">Light Display Ads</span></td>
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
            Yes. Every student can practice Passage 1 and Passage 2 across all 13 English &amp; Hindi exam presets without paying anything.
          </p>
        </div>
        <div className="tp-step-card">
          <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 800 }}>Are Hindi keyboards free too?</h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
            Yes. Built-in Mangal Inscript, Remington (Kruti Dev 010), and Windows IME modes work on both Free and Pro plans.
          </p>
        </div>
        <div className="tp-step-card">
          <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 800 }}>How to unlock Passage 3 now?</h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
            Sign up for a free account and toggle <strong>Activate Pro Preview</strong> on this page or inside your Dashboard.
          </p>
        </div>
      </section>
    </div>
  );
}
