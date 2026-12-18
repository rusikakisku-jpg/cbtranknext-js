import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About Us — CBTRank Typing Platform',
  description:
    'Learn about CBTRank Typing Platform: an ad-free English & Hindi typing skill test simulator built for SSC, RRB NTPC, DSSSB, High Court, and State Govt aspirants.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/about',
  },
};

export default function TypingAboutPage() {
  return (
    <div className="tp-container" style={{ paddingTop: '28px', paddingBottom: '44px' }}>
      <article className="tp-card tp-prose">
        <span className="tp-eyebrow">About CBTRank Typing</span>
        <h1 style={{ marginTop: '10px' }}>Built for Govt Exam Typing Skill Tests</h1>
        <p>
          <strong>CBTRank Typing Platform</strong> (<code>cbtrank.com/typing</code>) is an independent,
          distraction-free typing skill test module created by the CBTRank team for Indian competitive exam aspirants.
          While our main <a href="https://cbtrank.com/" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>CBTRank Answerkey Calculator</a> helps candidates check CBT marks and rank, this dedicated typing workspace prepares you for the qualifying Skill Test stage.
        </p>

        <h2>Why We Built This Platform</h2>
        <ul>
          <li>
            <strong>Exam-Accurate Rules:</strong> SSC (5 keystrokes per word, Full + Half mistakes), RRB NTPC (30 WPM English / 25 WPM Hindi with 5% ignorable error margin), DSSSB, and High Court benchmarks pre-configured cleanly.
          </li>
          <li>
            <strong>Bilingual Hindi Support:</strong> Built-in <strong>Kruti Dev 010</strong> (Remington) and <strong>Mangal Inscript</strong> key-mapping directly in the browser without installing external fonts or plugins.
          </li>
          <li>
            <strong>Freemium Exam Access:</strong> Passage 1 &amp; Passage 2 across all 29 Central and State exam presets are Free Forever (ad-supported), while Pro Pass unlocks 100% ad-free practice and Passage 3 stamina drills.
          </li>
        </ul>

        <h2>Explore Platform Sections</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '14px' }}>
          <Link href="/typing/exams" className="tp-btn tp-btn-primary">
            Browse All 29 Exams
          </Link>
          <Link href="/typing/guides" className="tp-btn tp-btn-outline">
            Typing Rules &amp; Formulas
          </Link>
          <Link href="/typing/pricing" className="tp-btn tp-btn-outline">
            View Freemium Plans
          </Link>
        </div>
      </article>
    </div>
  );
}
