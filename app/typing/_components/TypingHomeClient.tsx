'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { TYPING_CATEGORIES, TYPING_EXAMS, type ExamCategory, type ExamLanguage } from '../_data/exams';

const FEATURED_HOME_SLUGS = new Set([
  'ssc-chsl-english',
  'rrb-ntpc-english',
  'upsssc-junior-assistant-hindi',
  'high-court-jca-english',
  'dsssb-jsa-ldc-english',
  'bssc-inter-level-hindi',
]);

export default function TypingHomeClient({ showCategoryCards = true }: { showCategoryCards?: boolean }) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ExamCategory>('All');
  const [selectedLang, setSelectedLang] = useState<'All' | ExamLanguage>('All');
  const [query, setQuery] = useState('');
  const testsSectionRef = useRef<HTMLElement>(null);

  const scrollToTests = () => {
    const el = testsSectionRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 82;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const exam of TYPING_EXAMS) {
      counts[exam.category] = (counts[exam.category] || 0) + 1;
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TYPING_EXAMS.filter(exam => {
      if (selectedCategory !== 'All' && exam.category !== selectedCategory) return false;
      if (selectedLang !== 'All' && exam.language !== selectedLang) return false;
      if (q) {
        const hay = `${exam.title} ${exam.shortTitle} ${exam.category} ${exam.language} ${exam.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedCategory, selectedLang, query]);

  const isDefaultHome = selectedCategory === 'All' && selectedLang === 'All' && query.trim() === '';

  const visibleExams = useMemo(() => {
    if (isDefaultHome) {
      const picked = filtered.filter(e => FEATURED_HOME_SLUGS.has(e.slug));
      return picked.length >= 6 ? picked.slice(0, 6) : filtered.slice(0, 6);
    }
    return filtered.slice(0, 6);
  }, [filtered, isDefaultHome]);

  return (
    <>
      {showCategoryCards && (
        <section className="tp-section" style={{ paddingBottom: 12 }}>
          <div className="tp-container">
            <div className="tp-section-head">
              <div>
                <h2>Exam Categories</h2>
                <p>Choose a recruitment board to filter official typing test simulators</p>
              </div>
              {selectedCategory !== 'All' && (
                <button type="button" className="tp-btn tp-btn-soft" onClick={() => setSelectedCategory('All')}>
                  Show All Categories
                </button>
              )}
            </div>

            <div className="tp-cat-grid">
              {TYPING_CATEGORIES.map(cat => (
                <button
                  key={cat.name}
                  type="button"
                  className={`tp-cat-card${selectedCategory === cat.name ? ' active' : ''}`}
                  onClick={() => {
                    setSelectedCategory(prev => (prev === cat.name ? 'All' : cat.name));
                    setTimeout(scrollToTests, 40);
                  }}
                >
                  <div className="tp-cat-top">
                    <span className="tp-cat-icon" aria-hidden="true">{cat.icon}</span>
                    <span className="tp-cat-count">{categoryCounts[cat.name] || 0} Tests</span>
                  </div>
                  <h3>{cat.name}</h3>
                  <p>{cat.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="tp-section" id="typing-exams-list" ref={testsSectionRef}>
        <div className="tp-container">
          <div className="tp-section-head">
            <div>
              <h2>
                {isDefaultHome
                  ? 'Popular Typing Practice Tests'
                  : `Online Typing Practice Tests (${filtered.length})`}
              </h2>
              <p>Exam-pattern timers, real error evaluation, and instant Net WPM scorecards</p>
            </div>
          </div>

          <div className="tp-filter-bar">
            <div className="tp-filter-chips" role="group" aria-label="Filter by language">
              {(['All', 'English', 'Hindi'] as const).map(lang => (
                <button
                  key={lang}
                  type="button"
                  className={`tp-chip${selectedLang === lang ? ' active' : ''}`}
                  onClick={() => setSelectedLang(lang)}
                >
                  {lang === 'All' ? 'All Languages' : lang}
                </button>
              ))}
              {!showCategoryCards && (
                <select
                  className="tp-select"
                  aria-label="Filter by exam board"
                  value={selectedCategory}
                  onChange={e => setSelectedCategory(e.target.value as 'All' | ExamCategory)}
                >
                  <option value="All">All Boards</option>
                  {TYPING_CATEGORIES.map(c => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              )}
            </div>

            <input
              type="search"
              className="tp-search-input"
              placeholder="Search exam (e.g. SSC, NTPC, Hindi, UPSSSC)..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              aria-label="Search typing exams"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="tp-card" style={{ textAlign: 'center' }}>
              <p style={{ margin: '0 0 12px', color: 'var(--tp-muted)' }}>No typing test matched your filter.</p>
              <button
                type="button"
                className="tp-btn tp-btn-blue"
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedLang('All');
                  setQuery('');
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="tp-exam-grid">
                {visibleExams.map(exam => (
                  <article key={exam.slug} className="tp-exam-card">
                    <div>
                      <div className="tp-exam-meta">
                        <span className="tp-tag">{exam.category}</span>
                        <span className="tp-tag tp-tag-lang">{exam.language}</span>
                        <span className="tp-tag tp-tag-time">{exam.badge}</span>
                      </div>
                      <h3>{exam.title}</h3>
                      <p>{exam.summary}</p>
                    </div>

                    <div className="tp-exam-footer">
                      <span style={{ fontSize: '0.79rem', color: 'var(--tp-subtle)', fontWeight: 600 }}>
                        Target: {exam.targetWpm} WPM • Max Err {exam.maxErrorPercent}%
                      </span>
                      <Link href={`/typing/test/${exam.slug}`} className="tp-btn tp-btn-blue" style={{ padding: '8px 15px', fontSize: '0.86rem' }}>
                        Start Test →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              <div style={{ marginTop: '24px', textAlign: 'center' }}>
                <Link href="/typing/exams" className="tp-btn tp-btn-primary">
                  Browse All Exams →
                </Link>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
