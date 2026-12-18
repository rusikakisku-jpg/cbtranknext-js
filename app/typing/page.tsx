import type { Metadata } from 'next';
import Link from 'next/link';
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
    a: 'Yes, all English and Hindi typing exams and custom practice drills are 100% free with instant scorecards and local progress tracking in your browser.',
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

      {/* Hero with Live Exam Window Preview */}
      <section className="tp-hero">
        <div className="tp-container tp-hero-grid">
          <div>
            <div className="tp-pill">⌨️ Exam-Accurate Typing Simulator • English &amp; Hindi</div>
            <h1>Practice Typing the Way Government Exams Actually Test It</h1>
            <p>
              Real exam timers, Full &amp; Half mistake evaluation, Highlight ON/OFF mode, and built-in Hindi Mangal InScript &amp; Remington support for SSC, RRB NTPC, UPSSSC, UP Police, Courts, and Odisha OSSC.
            </p>
            <div className="tp-btn-row">
              <Link href="/typing/test/ssc-chsl-english" className="tp-btn tp-btn-primary">
                Start SSC CHSL English →
              </Link>
              <Link href="/typing/test/upsssc-junior-assistant-hindi" className="tp-btn tp-btn-outline">
                Start Hindi InScript / Kruti
              </Link>
            </div>
          </div>

          <div className="tp-hero-preview" aria-label="Simulator preview">
            <div className="tp-preview-top">
              <span className="tp-preview-dots" aria-hidden="true">
                <span /><span /><span />
              </span>
              <span>LIVE EXAM PREVIEW • SSC CHSL 15 MIN</span>
            </div>
            <div className="tp-preview-passage tp-mono">
              <span className="tp-preview-ok">Digital public infrastructure has </span>
              <span className="tp-preview-cur">transformed</span>{' '}
              the delivery of citizen services across districts...
            </div>
            <div className="tp-hero-stats">
              <div className="tp-hero-stat">
                <strong>{TYPING_EXAMS.length} Exams</strong>
                <span>SSC, RRB, UPSSSC, Courts</span>
              </div>
              <div className="tp-hero-stat">
                <strong>3 Hindi Modes</strong>
                <span>InScript, Remington, OS IME</span>
              </div>
              <div className="tp-hero-stat">
                <strong>Exam Strict</strong>
                <span>Highlight OFF &amp; Backspace Toggle</span>
              </div>
              <div className="tp-hero-stat">
                <strong>100% Free</strong>
                <span>Instant Net WPM &amp; Word Diff</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Strip */}
      <div className="tp-feature-strip">
        <div className="tp-container tp-feature-grid">
          <div className="tp-feature-item">
            <span className="tp-feature-icon" aria-hidden="true">🎯</span>
            <span>Exact Net WPM &amp; KDPH Formula</span>
          </div>
          <div className="tp-feature-item">
            <span className="tp-feature-icon" aria-hidden="true">🔤</span>
            <span>Built-in Mangal &amp; Remington</span>
          </div>
          <div className="tp-feature-item">
            <span className="tp-feature-icon" aria-hidden="true">🔍</span>
            <span>Word-by-Word Error Review</span>
          </div>
          <div className="tp-feature-item">
            <span className="tp-feature-icon" aria-hidden="true">⚡</span>
            <span>Zero Ads &amp; Distraction-Free</span>
          </div>
        </div>
      </div>

      {/* Interactive Categories & Exam Directory */}
      <TypingHomeClient showCategoryCards />

      {/* How Speed & Errors Are Calculated */}
      <section className="tp-section" style={{ paddingTop: 0 }}>
        <div className="tp-container">
          <div className="tp-card">
            <h2 style={{ margin: '0 0 12px', fontSize: '1.35rem', fontWeight: 800 }}>
              How Government Typing Exams Calculate Speed &amp; Mistakes
            </h2>
            <p style={{ margin: '0 0 12px', color: 'var(--tp-muted)', fontSize: '0.94rem' }}>
              Most central and state skill tests (SSC CHSL, CGL DEST, RRB NTPC, UPSSSC, and High Courts) normalize every <strong>5 keystrokes</strong> (including spaces) as 1 standard word.
            </p>
            <ul style={{ margin: '0 0 14px', paddingLeft: 20, color: 'var(--tp-muted)', fontSize: '0.94rem' }}>
              <li><strong>Gross WPM:</strong> <code>(Total Keystrokes ÷ 5) ÷ Time in Minutes</code></li>
              <li><strong>Full Mistakes (1.0 error each):</strong> Omitting a word, adding an extra word, or substituting an incorrect spelling.</li>
              <li><strong>Half Mistakes (0.5 error each):</strong> Wrong capitalization or missing/incorrect punctuation marks.</li>
              <li><strong>Net WPM:</strong> <code>Gross WPM − (Total Error Words ÷ Time in Minutes)</code></li>
            </ul>
            <Link href="/typing/guides" className="tp-btn tp-btn-soft">
              Read Complete Exam Rules &amp; Hindi Font Guide →
            </Link>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="tp-section" style={{ paddingTop: 0 }}>
        <div className="tp-container">
          <div className="tp-section-head">
            <div>
              <h2>Frequently Asked Questions</h2>
              <p>Everything you need to know before starting your typing practice</p>
            </div>
          </div>
          <div className="tp-faq-list">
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
