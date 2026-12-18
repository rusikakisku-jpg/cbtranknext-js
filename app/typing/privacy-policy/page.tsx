import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy — CBTRank Typing Platform',
  description:
    'Privacy Policy for CBTRank Typing Platform (/typing). Learn how local browser storage works for typing test history, preferences, and accounts.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/privacy-policy',
  },
};

export default function TypingPrivacyPolicyPage() {
  return (
    <div className="tp-container" style={{ paddingTop: '28px', paddingBottom: '44px' }}>
      <article className="tp-card tp-prose">
        <span className="tp-eyebrow">Privacy Policy</span>
        <h1 style={{ marginTop: '10px' }}>Privacy Policy — CBTRank Typing Platform</h1>
        <p>Last Updated: 2026</p>
        <p>
          CBTRank Typing Platform (<code>cbtrank.com/typing</code>) respects student privacy. This page explains what data is processed when you use our online typing tests, guides, pricing preview, and student account features.
        </p>

        <h2>1. Local Browser Storage (Typing Tests &amp; Account Preview)</h2>
        <ul>
          <li>
            Your completed typing test results (<code>cbt_typing_history_v1</code>) and local account/plan preview settings are stored strictly inside your own browser&apos;s <code>localStorage</code>.
          </li>
          <li>
            Keystrokes typed during live English or Hindi typing tests are evaluated in real time directly in your browser without sending passage text to third-party servers.
          </li>
          <li>
            You may clear all locally stored accounts or history at any time using your browser&apos;s Site Data / Clear Storage controls or the Logout option in your Dashboard.
          </li>
        </ul>

        <h2>2. Cookies &amp; Advertising Policy (Freemium Tier)</h2>
        <p>
          On <code>/typing</code>, Free tier visitors may see standard Google AdSense display units placed outside the active typing text box. Users who activate <strong>Pro Pass</strong> receive an <strong>ad-free</strong> workspace with ad requests paused cleanly in their browser.
        </p>

        <h2>3. External Links</h2>
        <p>
          Our navigation links back to <a href="https://cbtrank.com/" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>CBTRank Answerkey Calculator</a>, which is governed by CBTRank&apos;s{' '}
          <a href="https://cbtrank.com/privacy-policy" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>main Privacy Policy</a>.
        </p>

        <h2>4. Contact</h2>
        <p>
          For privacy questions regarding <code>cbtrank.com/typing</code>, email us at{' '}
          <a href="mailto:contact.cbtrank@gmail.com" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>
            contact.cbtrank@gmail.com
          </a>{' '}
          or visit our <Link href="/typing/contact" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>Contact page</Link>.
        </p>
      </article>
    </div>
  );
}
