import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Use — CBTRank Typing Platform',
  description:
    'Terms of Use for CBTRank Typing Platform covering Free Forever access, Pro Pass preview, fair usage, and exam rule simulations.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/terms',
  },
};

export default function TypingTermsPage() {
  return (
    <div className="tp-container" style={{ paddingTop: '28px', paddingBottom: '44px' }}>
      <article className="tp-card tp-prose">
        <span className="tp-eyebrow">Terms of Use</span>
        <h1 style={{ marginTop: '10px' }}>Terms &amp; Conditions — CBTRank Typing Platform</h1>
        <p>Last Updated: 2026</p>
        <p>
          By accessing or practicing on CBTRank Typing Platform (<code>cbtrank.com/typing</code>), you agree to the following Terms of Use.
        </p>

        <h2>1. Freemium Service Scope</h2>
        <ul>
          <li>
            <strong>Free Forever:</strong> Practice access to Passage 1 and Passage 2 across all listed exam presets is provided free of charge for personal, non-commercial exam preparation.
          </li>
          <li>
            <strong>Pro Pass Preview:</strong> High-Difficulty Passage 3 drills and extended dashboard tracking are currently offered in Freemium Preview Mode inside your browser. Pricing tiers displayed on the{' '}
            <Link href="/typing/pricing" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>Pricing page</Link> describe planned subscription tiers and may be updated before live payment checkout is launched.
          </li>
        </ul>

        <h2>2. Educational Simulation Only</h2>
        <p>
          WPM formulas, error margins, and Kruti Dev / Mangal layouts are built for realistic practice. Final qualifying criteria always depend on the official testing agency&apos;s examination software and latest notification.
        </p>

        <h2>3. Acceptable Use</h2>
        <p>
          Users must not attempt automated scraping, abuse of platform infrastructure, or redistribution of platform code/passages for commercial resale.
        </p>

        <h2>4. Contact &amp; Updates</h2>
        <p>
          We may update these terms alongside platform improvements. Questions? Contact{' '}
          <a href="mailto:contact.cbtrank@gmail.com" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>
            contact.cbtrank@gmail.com
          </a>.
        </p>
      </article>
    </div>
  );
}
