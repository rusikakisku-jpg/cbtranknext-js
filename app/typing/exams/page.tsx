import type { Metadata } from 'next';
import TypingHomeClient from '../_components/TypingHomeClient';

export const metadata: Metadata = {
  title: 'All Typing Exams Directory — SSC, RRB, UPSSSC, UP Police & Courts',
  description:
    'Browse all online government typing test simulators in English and Hindi (Mangal InScript & Kruti Dev) with official speed cutoffs and error limits.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/exams',
  },
};

export default function TypingExamsPage() {
  return (
    <>
      <section className="tp-section" style={{ paddingBottom: 0 }}>
        <div className="tp-container">
          <div className="tp-card" style={{ marginBottom: 0 }}>
            <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(1.45rem, 2.8vw, 2rem)', fontWeight: 800 }}>
              All Government Typing Exam Simulators
            </h1>
            <p style={{ margin: 0, color: 'var(--tp-muted)', fontSize: '0.96rem' }}>
              Select your target examination below to launch a timed English or Hindi typing test with authentic exam error evaluation, adjustable highlight mode, and word-by-word diff review.
            </p>
          </div>
        </div>
      </section>

      <TypingHomeClient showCategoryCards={false} />
    </>
  );
}
