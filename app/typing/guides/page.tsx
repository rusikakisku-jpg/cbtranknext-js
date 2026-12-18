import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Govt Typing Exam Rules, Speed Formula & Hindi Layout Guide',
  description:
    'Complete guide to SSC CHSL & CGL DEST error formulas, RRB NTPC typing rules, UPSSSC / UP Police 25-30 WPM benchmarks, and Hindi Mangal InScript vs Kruti Dev.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/guides',
  },
};

export default function TypingGuidesPage() {
  return (
    <section className="tp-section">
      <div className="tp-container">
        <div className="tp-card">
          <h1 style={{ margin: '0 0 10px', fontSize: 'clamp(1.45rem, 2.8vw, 2rem)', fontWeight: 800 }}>
            Government Typing Exam Rules, Speed Formulas &amp; Strategy Guide
          </h1>
          <p style={{ margin: 0, color: 'var(--tp-muted)', fontSize: '0.96rem' }}>
            Clearing a government typing skill test requires understanding how error percentages, backspace permissions, and font layouts work in official CBT evaluation.
          </p>
        </div>

        <div className="tp-card">
          <h2 style={{ margin: '0 0 10px', fontSize: '1.25rem', fontWeight: 800 }}>1. SSC CHSL &amp; SSC CGL DEST Rules</h2>
          <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--tp-muted)' }}>
            <li><strong>SSC CHSL (LDC / JSA):</strong> 35 WPM in English (10,500 KDPH) or 30 WPM in Hindi (9,000 KDPH) in 15 minutes.</li>
            <li><strong>SSC CGL (DEST):</strong> 2,000 key depressions in 15 minutes (8,000 KDPH / ~27 WPM).</li>
            <li><strong>Full Mistakes:</strong> Every omission, substitution, or addition of a word/figure.</li>
            <li><strong>Half Mistakes:</strong> Spacing mistakes, wrong capitalization, or punctuation slips.</li>
            <li><strong>Permissible Errors:</strong> Typically up to 7% for UR (5% on stricter CPT/DEST posts) and 10% for reserved categories.</li>
          </ul>
          <div style={{ marginTop: 14 }}>
            <Link href="/typing/test/ssc-chsl-english" className="tp-btn tp-btn-blue">Practice SSC CHSL Test →</Link>
          </div>
        </div>

        <div className="tp-card">
          <h2 style={{ margin: '0 0 10px', fontSize: '1.25rem', fontWeight: 800 }}>2. RRB NTPC, UPSSSC &amp; UP Police Benchmarks</h2>
          <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--tp-muted)' }}>
            <li><strong>RRB NTPC:</strong> 30 WPM in English or 25 WPM in Hindi for 10 minutes without editing/highlight assistance (5% mistakes ignored).</li>
            <li><strong>UPSSSC Junior Assistant:</strong> Both 25 WPM Hindi and 30 WPM English in 5-minute sessions.</li>
            <li><strong>UP Police SI / ASI / Computer Operator:</strong> 25 WPM Hindi (Mangal InScript) and 30 WPM English for 15 minutes.</li>
            <li><strong>High Courts &amp; SCI JCA:</strong> 35 WPM in English with strict 3% maximum error limit.</li>
          </ul>
        </div>

        <div className="tp-card">
          <h2 style={{ margin: '0 0 10px', fontSize: '1.25rem', fontWeight: 800 }}>3. Mangal InScript vs Kruti Dev (Remington)</h2>
          <p style={{ margin: '0 0 10px', color: 'var(--tp-muted)' }}>
            <strong>Mangal (InScript)</strong> is a Unicode layout standardized by the Government of India where vowels sit on the left hand and consonants on the right hand. It is widely used in UP Police, SSC, and central examinations.
          </p>
          <p style={{ margin: '0 0 14px', color: 'var(--tp-muted)' }}>
            <strong>Kruti Dev 010 / Remington</strong> follows traditional mechanical Hindi typewriter key positions and remains popular in UPPSC, Rajasthan, and Bihar court/clerk skill tests. Our Hindi simulator supports Built-in InScript, Built-in Remington, and native Windows IME so you can practice seamlessly on any computer.
          </p>
          <Link href="/typing/test/free-practice-hindi" className="tp-btn tp-btn-blue">Try Hindi Typing Simulator →</Link>
        </div>
      </div>
    </section>
  );
}
