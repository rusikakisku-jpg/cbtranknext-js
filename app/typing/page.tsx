import type { Metadata } from 'next';
import Link from 'next/link';
import TypingAdSlot from './_components/TypingAdSlot';
import TypingHomeClient from './_components/TypingHomeClient';
import { TYPING_EXAMS } from './_data/exams';

export const metadata: Metadata = {
  title: 'Online Typing Test for Govt Exams — SSC, RRB, UPSSSC, High Court | CBTRank Typing',
  description:
    'Free online typing test simulator for SSC CHSL, CGL DEST, RRB NTPC, UPSSSC Junior Assistant, UP Police, UPPSC RO/ARO, High Court & Odisha OSSC in English and Hindi.',
  alternates: {
    canonical: 'https://cbtrank.com/typing',
  },
};

const FAQS = [
  {
    q: 'Are these typing tests based on real government exam patterns?',
    a: 'Yes. Each test matches real exam timers (5, 10, or 15 minutes), speed cutoffs (25, 30, or 35 WPM / 8000 KDPH), and lets you toggle word highlighting OFF and backspace rules just like SSC, RRB, and UPSSSC exam software.',
  },
  {
    q: 'Which English and Hindi keyboard layouts are supported?',
    a: 'English tests work on any standard QWERTY keyboard. Hindi tests support Built-in Mangal InScript, Built-in Remington (Kruti Dev style), and native Windows Hindi IME directly inside your browser.',
  },
  {
    q: 'How are Net WPM, Gross WPM, and Error % calculated?',
    a: 'Gross WPM divides total 5-character word units by test duration in minutes. Full Mistakes (wrong, skipped, or extra words) and Half Mistakes (capitalization or punctuation slips) are deducted to compute Net WPM and Error %.',
  },
  {
    q: 'Is CBTRank Typing free to use without registration?',
    a: 'Yes. Passage 1 and Passage 2 across all 13 English & Hindi exams are Free Forever with instant scorecards, and you can optionally create an account to unlock Pro Pass Preview and track WPM history.',
  },
];

export default function TypingHomePage() {
  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'CBTRank Typing Platform',
    url: 'https://cbtrank.com/typing',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any (Web Browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      {/* Modern Hero Section */}
      <section className="tp-home-hero">
        <div className="tp-container tp-home-hero-grid">
          <div>
            <div className="tp-pill">⌨️ All-India Govt Typing Suite • Central &amp; State</div>
            <h1>Master Govt Exam Typing with Real Skill-Test Precision</h1>
            <p className="tp-home-hero-sub">
              Practice SSC, RRB NTPC, DSSSB, KVS, CAPF, Supreme Court, High Courts, UPSSSC, Bihar BSSC, Rajasthan, MP CPCT &amp; Odisha OSSC in English and Hindi.
            </p>
            <div className="tp-btn-row">
              <Link href="/typing/test/ssc-chsl-english" className="tp-btn tp-btn-primary">
                Start SSC CHSL English →
              </Link>
              <Link href="/typing/exams" className="tp-btn tp-btn-outline">
                Browse All {TYPING_EXAMS.length} Exams
              </Link>
            </div>

            <div className="tp-hero-mini-metrics">
              <div>
                <strong>{TYPING_EXAMS.length} Exam Presets</strong>
                <span>All-India Central &amp; State</span>
              </div>
              <div>
                <strong>Ad-Free Pro Pass</strong>
                <span>Distraction-Free Arena</span>
              </div>
              <div>
                <strong>Kruti Dev &amp; Mangal</strong>
                <span>Built-in Browser Mapping</span>
              </div>
            </div>
          </div>

          {/* Interactive-style Console Showcase */}
          <div className="tp-hero-console" aria-label="Live exam simulator overview">
            <div className="tp-console-topbar">
              <span className="tp-preview-dots" aria-hidden="true">
                <span /><span /><span />
              </span>
              <span style={{ fontSize: '0.77rem', fontWeight: 700, color: '#cbd5e1' }}>
                SSC CHSL SKILL TEST • 15:00
              </span>
              <span className="tp-console-badge">EXAM MODE</span>
            </div>

            <div className="tp-console-metrics">
              <div className="tp-console-metric">
                <span>Target</span>
                <strong>35 WPM</strong>
              </div>
              <div className="tp-console-metric">
                <span>Timer</span>
                <strong>15 Min</strong>
              </div>
              <div className="tp-console-metric">
                <span>Max Error</span>
                <strong>7%</strong>
              </div>
              <div className="tp-console-metric">
                <span>Hindi</span>
                <strong>InScript</strong>
              </div>
            </div>

            <div className="tp-preview-passage tp-mono">
              <span className="tp-preview-ok">Digital public infrastructure has </span>
              <span className="tp-preview-cur">transformed</span>{' '}
              the delivery of transparent citizen services across districts with verifiable speed...
            </div>

            <div className="tp-console-footer">
              <span>Highlight ON/OFF • Backspace Rules • Word Diff</span>
              <Link href="/typing/test/free-practice-english" style={{ color: '#93c5fd', fontWeight: 700, textDecoration: 'none' }}>
                Quick 1-Min Warmup →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Trust Bar */}
      <div className="tp-trust-bar">
        <div className="tp-container tp-trust-grid">
          <div className="tp-trust-item">
            <span className="tp-trust-icon" aria-hidden="true">🎯</span>
            <span>Exact 5-Keystroke Formula</span>
          </div>
          <div className="tp-trust-item">
            <span className="tp-trust-icon" aria-hidden="true">🔤</span>
            <span>Kruti Dev &amp; Mangal Built-in</span>
          </div>
          <div className="tp-trust-item">
            <span className="tp-trust-icon" aria-hidden="true">📊</span>
            <span>Word-by-Word Error Review</span>
          </div>
          <div className="tp-trust-item">
            <span className="tp-trust-icon" aria-hidden="true">🛡️</span>
            <span>Ad-Free Upgrade with Pro</span>
          </div>
        </div>
      </div>

      {/* 3 Simple Steps Workflow */}
      <section className="tp-section" style={{ paddingBottom: '8px' }}>
        <div className="tp-container">
          <div className="tp-section-head">
            <div>
              <h2>How CBTRank Typing Prepares You</h2>
              <p>Built for daily speed building and real exam simulation</p>
            </div>
            <Link href="/typing/pricing" className="tp-btn tp-btn-outline">
              View Free &amp; Pro Plans →
            </Link>
          </div>

          <div className="tp-grid-3">
            <div className="tp-step-card">
              <div className="tp-step-num">01</div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.06rem', fontWeight: 800 }}>Select Official Exam Preset</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
                Pick from SSC CHSL, CGL DEST, RRB NTPC, UPSSSC, High Court, or OSSC with matching target WPM and error caps.
              </p>
            </div>
            <div className="tp-step-card">
              <div className="tp-step-num">02</div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.06rem', fontWeight: 800 }}>Practice Exam Conditions</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
                Toggle highlight OFF, disable backspace if needed, switch fonts A-/A/A+, or use built-in Hindi Remington / Inscript.
              </p>
            </div>
            <div className="tp-step-card">
              <div className="tp-step-num">03</div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.06rem', fontWeight: 800 }}>Review Full &amp; Half Mistakes</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
                Check exact Net WPM, KDPH, skipped/extra words, and save attempts automatically in your Student Dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Categories & Exam Directory */}
      <TypingHomeClient showCategoryCards />

      <TypingAdSlot placement="home_after_exams" format="horizontal" />

      {/* Formula Visual Breakdown */}
      <section className="tp-section" style={{ paddingTop: 0 }}>
        <div className="tp-container">
          <div className="tp-card">
            <div className="tp-formula-shell">
              <div>
                <span className="tp-eyebrow">Official Evaluation Logic</span>
                <h2 style={{ margin: '12px 0 10px', fontSize: '1.45rem', fontWeight: 800 }}>
                  How Govt Typing Tests Score Speed &amp; Accuracy
                </h2>
                <p style={{ margin: '0 0 16px', color: 'var(--tp-muted)', fontSize: '0.94rem', lineHeight: 1.65 }}>
                  Most central and state typing exams (SSC, RRB NTPC, UPSSSC &amp; High Courts) count every <strong>5 keystrokes</strong> (including spaces) as 1 standard word so fair comparison holds across passages.
                </p>
                <Link href="/typing/guides" className="tp-btn tp-btn-primary">
                  Explore Rules &amp; Hindi Key Charts →
                </Link>
              </div>

              <div className="tp-formula-tiles">
                <div className="tp-formula-tile">
                  <strong>Gross WPM</strong>
                  <span>(Total Keystrokes ÷ 5) ÷ Minutes</span>
                </div>
                <div className="tp-formula-tile">
                  <strong>Full Mistake (1.0)</strong>
                  <span>Skipped, extra, or misspelled word</span>
                </div>
                <div className="tp-formula-tile">
                  <strong>Half Mistake (0.5)</strong>
                  <span>Case slip or punctuation mismatch</span>
                </div>
                <div className="tp-formula-tile">
                  <strong>Net Speed (WPM)</strong>
                  <span>Gross WPM − (Error Words ÷ Minutes)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="tp-section" style={{ paddingTop: 0 }}>
        <div className="tp-container">
          <div className="tp-section-head">
            <div>
              <h2>Frequently Asked Questions</h2>
              <p>Quick answers for SSC, RRB &amp; State typing aspirants</p>
            </div>
          </div>
          <div className="tp-faq-grid">
            {FAQS.map((item, idx) => (
              <div key={idx} className="tp-faq-item">
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
