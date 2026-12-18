import type { Metadata } from 'next';
import Link from 'next/link';
import TypingAdSlot from '../_components/TypingAdSlot';
import { TYPING_EXAMS } from '../_data/exams';

export const metadata: Metadata = {
  title: 'All-India Govt Typing Rules, Speed Formulas & Hindi Font Guides',
  description:
    'Authentic guide to latest typing skill test rules across Central & State Govt exams: SSC CHSL, CGL DEST, RRB NTPC, DSSSB, KVS, CAPF, EPFO, Supreme Court JCA, UPSSSC, UP Police, BSSC, RSMSSB, MP CPCT & Odisha OSSC.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/guides',
  },
};

const INSCRIPT_SAMPLE = [
  ['e → ा', 'f → ि', 'r → ी', 'g → ु', 't → ू'],
  ['k → क', 'i → ग', 'l → त', 'o → द', 'h → प'],
  ['j → र', 'n → ल', 'm → स', 'u → ह', 'v → न'],
];

const REMINGTON_SAMPLE = [
  ['k → ा', 'f → ि', 'h → ी', 'q → ु', 'w → ू'],
  ['d → क', 'x → ग', 'r → त', 'n → द', 'i → प'],
  ['j → र', 'y → ल', 'l → स', 'g → ह', 'u → न'],
];

export default function TypingGuidesPage() {
  const catalogExams = TYPING_EXAMS.filter(e => e.scope !== 'Practice');

  return (
    <div className="tp-container" style={{ paddingTop: '28px', paddingBottom: '48px' }}>
      {/* Executive Header */}
      <section className="tp-guides-hero">
        <span className="tp-pill" style={{ marginBottom: 0 }}>
          📚 Official Exam Pattern Reference • Central &amp; State
        </span>
        <h1>All-India Government Typing Rules, Formulas &amp; Hindi Guides</h1>
        <p>
          Verified speed benchmarks, 5-keystroke calculation rules, mistake tolerance limits, backspace restrictions, and Hindi keyboard layouts across Central and State recruitment boards.
        </p>
      </section>

      {/* 3 Core Board Pattern Cards */}
      <section className="tp-guide-grid" aria-label="Major exam rule groups">
        <article className="tp-guide-card">
          <div>
            <span className="tp-scope-badge central">Central • SSC Standards</span>
            <h2>SSC CHSL, CGL DEST &amp; Central</h2>
            <ul className="tp-guide-list">
              <li>
                <strong>5 Keystrokes Rule:</strong> Every 5 key depressions (including spaces) count as 1 standard word.
              </li>
              <li>
                <strong>SSC CHSL (LDC / JSA):</strong> 35 WPM English (10,500 KDPH) or 30 WPM Hindi (9,000 KDPH) in 15 minutes.
              </li>
              <li>
                <strong>SSC CGL (DEST):</strong> ~2,000 key depressions in 15 minutes (8,000 KDPH / ~27 WPM).
              </li>
              <li>
                <strong>Full Mistakes (1.0):</strong> Word omitted, substituted, wrong spelling, or extra word/figure.
              </li>
              <li>
                <strong>Half Mistakes (0.5):</strong> Spacing errors, wrong capitalization, or punctuation misses.
              </li>
              <li>
                <strong>Error Ceiling:</strong> Usually up to 7% for UR (5% on stricter CPT/DEST posts) and 10% for reserved categories.
              </li>
            </ul>
          </div>
          <Link href="/typing/test/ssc-chsl-english" className="tp-btn tp-btn-primary">
            Practice SSC CHSL Rules →
          </Link>
        </article>

        <article className="tp-guide-card">
          <div>
            <span className="tp-scope-badge central">Central • Strict Rules</span>
            <h2>RRB NTPC, CAPF, DSSSB &amp; Courts</h2>
            <ul className="tp-guide-list">
              <li>
                <strong>RRB NTPC:</strong> 30 WPM English (~300 words) or 25 WPM Hindi (~250 words) in 10 minutes. Editing tools, spellcheck &amp; highlights remain disabled; 5% of typed words are ignored as free error margin.
              </li>
              <li>
                <strong>CAPF (CISF / CRPF / BSF / ITBP HCM):</strong> 35 WPM English or 30 WPM Hindi in 10 minutes with strict 5% mistake limit.
              </li>
              <li>
                <strong>DSSSB / KVS / NVS / EPFO SSA:</strong> 35 WPM English (10,500 KDPH) or 30 WPM Hindi (9,000 KDPH) in 10 minutes.
              </li>
              <li>
                <strong>Supreme Court JCA &amp; High Courts:</strong> Typically 35 WPM English with ultra-strict &le;3% mistake cap; Allahabad HC RO/ARO evaluates ~500 words in 20 minutes.
              </li>
            </ul>
          </div>
          <Link href="/typing/test/rrb-ntpc-english" className="tp-btn tp-btn-outline">
            Try RRB Strict Mode →
          </Link>
        </article>

        <article className="tp-guide-card">
          <div>
            <span className="tp-scope-badge state">State Govt Boards</span>
            <h2>UP, Bihar, Raj, MP &amp; Odisha</h2>
            <ul className="tp-guide-list">
              <li>
                <strong>UPSSSC Junior Assistant:</strong> Pass BOTH English (30 WPM) &amp; Hindi (25 WPM) in 5-minute rounds.
              </li>
              <li>
                <strong>UP Police (SI Conf. / ASI / Comp Op):</strong> 30 WPM English &amp; 25 WPM Hindi (Mangal InScript) in 15 minutes.
              </li>
              <li>
                <strong>Bihar BSSC / Beltron DEO:</strong> 30–35 WPM English &amp; 25–30 WPM Hindi (Mangal Remington Gail / InScript) in 10 minutes.
              </li>
              <li>
                <strong>Rajasthan RSMSSB / RHC:</strong> 20 WPM Hindi (Kruti Dev 010) &amp; 25 WPM English in 10 minutes.
              </li>
              <li>
                <strong>MP CPCT / MPESB &amp; Odisha OSSC:</strong> MP CPCT requires 30 Net WPM English / 20 Net WPM Hindi in 15 min; Odisha OSSC / OSSSC targets 35 WPM English in 10 min.
              </li>
            </ul>
          </div>
          <Link href="/typing/exams" className="tp-btn tp-btn-outline">
            Browse All State Exams →
          </Link>
        </article>
      </section>

      {/* Authentic Master Reference Table */}
      <section className="tp-card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
          <div>
            <h2 style={{ margin: '0 0 4px', fontSize: '1.28rem', fontWeight: 800 }}>
              All-India Typing Exam Benchmark Table ({catalogExams.length} Official Patterns)
            </h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
              Verified duration, minimum Net WPM / KDPH targets, error limits, backspace setting, and font standards
            </p>
          </div>
          <Link href="/typing/exams" className="tp-btn tp-btn-soft">
            Filter Interactive Directory →
          </Link>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="tp-table">
            <thead>
              <tr>
                <th>Exam &amp; Post</th>
                <th>Board</th>
                <th>Duration</th>
                <th>Target Speed</th>
                <th>Max Error</th>
                <th>Backspace</th>
                <th>Font / Layout</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {catalogExams.map(exam => (
                <tr key={exam.slug}>
                  <td>{exam.shortTitle}</td>
                  <td>
                    <span className={`tp-scope-badge ${exam.scope === 'Central' ? 'central' : 'state'}`}>
                      {exam.scope}
                    </span>
                  </td>
                  <td>{exam.durationMinutes} Min</td>
                  <td>
                    <strong>{exam.targetWpm} WPM</strong>
                    {exam.targetKdph ? <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--tp-subtle)' }}>{exam.targetKdph.toLocaleString()} KDPH</span> : null}
                  </td>
                  <td>&le; {exam.maxErrorPercent}%</td>
                  <td>{exam.backspaceAllowed ? 'Allowed' : 'Disabled'}</td>
                  <td>{exam.fontNote}</td>
                  <td>
                    <Link
                      href={`/typing/test/${exam.slug}`}
                      style={{ color: 'var(--tp-primary)', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}
                    >
                      Practice →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <TypingAdSlot placement="blog_after_content" format="horizontal" />

      {/* Hindi Layout Comparison & Key Charts */}
      <section className="tp-grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', marginBottom: '24px' }}>
        <div className="tp-card" style={{ marginBottom: 0 }}>
          <span className="tp-eyebrow">Unicode Standard</span>
          <h2 style={{ margin: '10px 0 8px', fontSize: '1.2rem', fontWeight: 800 }}>
            Mangal InScript Layout Guide
          </h2>
          <p style={{ margin: '0 0 10px', fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
            Standardized by the Government of India for Unicode Hindi. All vowels and matras sit cleanly on the <strong>left hand</strong>, while consonants sit on the <strong>right hand</strong>. Widely used in UP Police, SSC, DSSSB, and KVS CBT centers.
          </p>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--tp-subtle)', marginTop: '10px' }}>
            Quick Key Reference (Active in Simulator):
          </div>
          <div className="tp-key-grid">
            {INSCRIPT_SAMPLE.flat().map(item => (
              <div key={item} className="tp-key-pill tp-mono">
                <span>{item.split(' → ')[0]}</span>
                <strong className="tp-hindi">{item.split(' → ')[1]}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="tp-card" style={{ marginBottom: 0 }}>
          <span className="tp-eyebrow">Typewriter Standard</span>
          <h2 style={{ margin: '10px 0 8px', fontSize: '1.2rem', fontWeight: 800 }}>
            Kruti Dev 010 / Remington Gail Guide
          </h2>
          <p style={{ margin: '0 0 10px', fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
            Based on traditional Hindi typewriter key placement. Popular across UPPSC RO/ARO, UPSSSC, Bihar BSSC / Beltron (Remington Gail), RRB NTPC, and Rajasthan RSMSSB / RHC exams. Our built-in Remington mapper works directly inside the browser.
          </p>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--tp-subtle)', marginTop: '10px' }}>
            Quick Key Reference (Active in Simulator):
          </div>
          <div className="tp-key-grid">
            {REMINGTON_SAMPLE.flat().map(item => (
              <div key={item} className="tp-key-pill tp-mono">
                <span>{item.split(' → ')[0]}</span>
                <strong className="tp-hindi">{item.split(' → ')[1]}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Exam-Day Checklist */}
      <section className="tp-card" style={{ marginBottom: 0 }}>
        <h2 style={{ margin: '0 0 10px', fontSize: '1.2rem', fontWeight: 800 }}>
          Exam-Day Skill Test Rules Every Aspirant Should Follow
        </h2>
        <div className="tp-grid-3">
          <div className="tp-formula-tile">
            <strong>1. Never Depend on Word Highlighting</strong>
            <span>Real SSC, RRB, CAPF, and Court test windows do not highlight your current word in green/red. Always practice with Highlight OFF before your exam.</span>
          </div>
          <div className="tp-formula-tile">
            <strong>2. Respect Backspace Policies</strong>
            <span>While SSC allows Backspace, RRB NTPC and strict drills penalize or block editing tools. Train yourself to type accurately on the first stroke.</span>
          </div>
          <div className="tp-formula-tile">
            <strong>3. Check Font Selection Before Timer Starts</strong>
            <span>In bilingual UPSSSC, Bihar, MP CPCT, and SSC centers, confirm whether your admit card mentions Mangal InScript, Remington Gail, or Kruti Dev 010.</span>
          </div>
        </div>
      </section>
    </div>
  );
}
