import type { Metadata } from 'next';
import Link from 'next/link';
import TypingContactForm from '../_components/TypingContactForm';

export const metadata: Metadata = {
  title: 'Contact Us — CBTRank Typing Platform',
  description:
    'Contact CBTRank Typing Platform for passage corrections, new state court/SSC exam requests, Kruti Dev feedback, or Pro Pass questions.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/contact',
  },
};

export default function TypingContactPage() {
  return (
    <div className="tp-container" style={{ paddingTop: '28px', paddingBottom: '44px' }}>
      <article className="tp-card tp-prose">
        <span className="tp-eyebrow">Support &amp; Feedback</span>
        <h1 style={{ marginTop: '10px' }}>Contact CBTRank Typing Support</h1>
        <p>
          Need a new State High Court or SSC/State PSC typing pattern added, noticed a passage typo, or have questions about Pro Pass plans? Reach out directly to our team.
        </p>

        <div className="tp-grid-3" style={{ marginTop: '18px', marginBottom: '20px' }}>
          <div className="tp-metric-card" style={{ textAlign: 'left' }}>
            <div className="tp-metric-label">Direct Email</div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem', wordBreak: 'break-word' }}>
              <a href="mailto:contact.cbtrank@gmail.com" style={{ color: 'var(--tp-primary)', textDecoration: 'none' }}>
                contact.cbtrank@gmail.com
              </a>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: '0.84rem' }}>Typical response time: 24–48 hours</p>
          </div>

          <div className="tp-metric-card" style={{ textAlign: 'left' }}>
            <div className="tp-metric-label">Exam Requests</div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>New Exam Presets</div>
            <p style={{ margin: '6px 0 0', fontSize: '0.84rem' }}>
              Share official notification PDF or WPM rules via email and we will review adding it to All Exams.
            </p>
          </div>

          <div className="tp-metric-card" style={{ textAlign: 'left' }}>
            <div className="tp-metric-label">Main Portal</div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
              <a href="https://cbtrank.com/contact-us" style={{ color: 'var(--tp-primary)', textDecoration: 'none' }}>
                CBTRank Contact Form ↗
              </a>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: '0.84rem' }}>
              For answer key parser &amp; rank predictor queries on CBTRank.
            </p>
          </div>
        </div>

        <h2>Send Us a Message</h2>
        <p>For payment, refund or coupon questions, include the Reference ID from Dashboard → Transactions. Never share your password, OTP or UPI PIN.</p>
        <TypingContactForm />

        <h2>Policies</h2>
        <p>
          <Link href="/typing/refund-policy" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>Refund &amp; Cancellation</Link> •{' '}
          <Link href="/typing/delivery-policy" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>Delivery</Link> •{' '}
          <Link href="/typing/terms" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>Terms</Link> •{' '}
          <Link href="/typing/privacy-policy" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>Privacy</Link>
        </p>

        <h2>Quick Links</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <Link href="/typing/exams" className="tp-btn tp-btn-primary">
            Start Typing Practice
          </Link>
          <Link href="/typing/pricing" className="tp-btn tp-btn-outline">
            Pricing &amp; Pro Pass
          </Link>
        </div>
      </article>
    </div>
  );
}
