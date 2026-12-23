import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Disclaimer — CBTRank Typing Platform',
  description:
    'Educational disclaimer for CBTRank Typing Platform. Not affiliated with SSC, RRB, DSSSB, or any High Court recruitment board.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/disclaimer',
  },
};

export default function TypingDisclaimerPage() {
  return (
    <div className="tp-container" style={{ paddingTop: '28px', paddingBottom: '44px' }}>
      <article className="tp-card tp-prose">
        <span className="tp-eyebrow">Official Disclaimer</span>
        <h1 style={{ marginTop: '10px' }}>Disclaimer — CBTRank Typing Platform</h1>
        <p>Last updated: 23 December 2026</p>
        <p>
          CBTRank Typing Platform (<code>cbtrank.com/typing</code>) is a private educational practice portal designed strictly for competitive exam skill-test preparation.
        </p>

        <h2>No Government Affiliation</h2>
        <p>
          We are <strong>not affiliated with, endorsed by, or connected to</strong> the Staff Selection Commission (SSC), Railway Recruitment Boards (RRB), DSSSB, NTA, State High Courts, or any government recruitment authority. All exam names are used solely for educational identification of typing pattern standards.
        </p>

        <h2>Score &amp; Rule Accuracy</h2>
        <p>
          While our{' '}
          <Link href="/typing/guides" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>
            Rules &amp; Formulas
          </Link>{' '}
          follow widely published SSC (5 key depressions = 1 word, Full + Half error deduction) and RRB norms, conducting agencies occasionally revise backspace policies, error allowances, or Hindi font rules. Always verify the current Skill Test admit card and official notification before appearing for your exam.
        </p>

        <h2>No Guarantee of Results</h2>
        <p>
          Practice scores show your performance on this platform only. They do not predict or guarantee your marks, qualification or selection in any real exam.
        </p>

        <h2>Ads &amp; External Links</h2>
        <p>
          Free pages may show third-party ads, and some pages link to other websites. We do not control or endorse their content. Please check any offer or claim before you act on it.
        </p>

        <h2>Feedback &amp; Corrections</h2>
        <p>
          If you spot an outdated WPM benchmark or rule note, please email{' '}
          <a href="mailto:contact.cbtrank@gmail.com" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>
            contact.cbtrank@gmail.com
          </a>{' '}
          via our <Link href="/typing/contact" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>Contact page</Link>.
        </p>
      </article>
    </div>
  );
}
