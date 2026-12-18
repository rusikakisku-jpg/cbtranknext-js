'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TYPING_CATEGORIES,
  TYPING_EXAMS,
  type ExamCategory,
  type ExamLanguage,
  type ExamScope,
} from '../_data/exams';

type SortOrder = 'relevance' | 'wpm-desc' | 'wpm-asc' | 'duration-asc' | 'alpha';

const SORT_LABELS: Record<SortOrder, string> = {
  relevance: 'Relevance',
  'wpm-desc': 'Speed: High to Low',
  'wpm-asc': 'Speed: Low to High',
  'duration-asc': 'Duration: Short to Long',
  alpha: 'Name (A–Z)',
};

export default function TypingExamsDirectory() {
  const [query, setQuery] = useState('');
  const [selectedScope, setSelectedScope] = useState<'All' | ExamScope>('All');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ExamCategory>('All');
  const [selectedLang, setSelectedLang] = useState<'All' | ExamLanguage>('All');
  const [sortOrder, setSortOrder] = useState<SortOrder>('relevance');

  const [catOpen, setCatOpen] = useState(false);
  const [catSearch, setCatSearch] = useState('');
  const [sortOpen, setSortOpen] = useState(false);

  const catRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false);
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) setSortOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const exam of TYPING_EXAMS) {
      counts[exam.category] = (counts[exam.category] || 0) + 1;
    }
    return counts;
  }, []);

  const visibleDropdownCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    return TYPING_CATEGORIES.filter(c => !q || c.name.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q));
  }, [catSearch]);

  const filteredExams = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = TYPING_EXAMS.filter(exam => {
      if (selectedScope !== 'All' && exam.scope !== selectedScope) return false;
      if (selectedCategory !== 'All' && exam.category !== selectedCategory) return false;
      if (selectedLang !== 'All' && exam.language !== selectedLang) return false;
      if (q) {
        const hay = `${exam.title} ${exam.shortTitle} ${exam.scope} ${exam.category} ${exam.language} ${exam.fontNote} ${exam.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortOrder === 'wpm-desc') return [...list].sort((a, b) => b.targetWpm - a.targetWpm);
    if (sortOrder === 'wpm-asc') return [...list].sort((a, b) => a.targetWpm - b.targetWpm);
    if (sortOrder === 'duration-asc') return [...list].sort((a, b) => a.durationMinutes - b.durationMinutes);
    if (sortOrder === 'alpha') return [...list].sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [query, selectedScope, selectedCategory, selectedLang, sortOrder]);

  const hasActiveFilter =
    selectedScope !== 'All' ||
    selectedCategory !== 'All' ||
    selectedLang !== 'All' ||
    query.trim() !== '' ||
    sortOrder !== 'relevance';

  const clearAll = () => {
    setQuery('');
    setSelectedScope('All');
    setSelectedCategory('All');
    setSelectedLang('All');
    setSortOrder('relevance');
  };

  return (
    <div className="tp-container">
      {/* Header matching clean All Exams directory style */}
      <div className="tp-exams-page-head">
        <h1>All India Typing Exams</h1>
        <p>Central &amp; State govt skill tests configured by latest official speed, duration, error limit, and font rules.</p>
        <div className="tp-divider" />
      </div>

      {/* 3-Column Search + Exam Type + Order By Row */}
      <div className="tp-exams-controls">
        <div className="tp-input-icon-wrap">
          <span className="tp-input-icon" aria-hidden="true">🔍</span>
          <input
            type="search"
            className="tp-exams-search"
            placeholder="Search exams (e.g. SSC CHSL, RRB NTPC, Hindi, Court)..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            aria-label="Search exams"
          />
        </div>

        {/* Searchable Exam Type Dropdown */}
        <div className="tp-dropdown" ref={catRef}>
          <button
            type="button"
            className="tp-dropdown-btn"
            aria-expanded={catOpen}
            onClick={() => {
              setCatOpen(o => !o);
              setSortOpen(false);
            }}
          >
            <span>
              {selectedCategory === 'All' ? 'Exam Type: All Boards' : `Exam Type: ${selectedCategory}`}
            </span>
            <span aria-hidden="true">▾</span>
          </button>

          {catOpen && (
            <div className="tp-dropdown-menu" role="menu">
              <input
                type="search"
                className="tp-dropdown-search"
                placeholder="Search categories..."
                value={catSearch}
                onChange={e => setCatSearch(e.target.value)}
              />
              <button
                type="button"
                className={`tp-dropdown-item${selectedCategory === 'All' ? ' active' : ''}`}
                onClick={() => {
                  setSelectedCategory('All');
                  setCatOpen(false);
                }}
              >
                <span>All Exam Types</span>
                <span style={{ fontSize: '0.76rem', color: 'var(--tp-subtle)' }}>{TYPING_EXAMS.length}</span>
              </button>
              {visibleDropdownCategories.map(cat => (
                <button
                  key={cat.name}
                  type="button"
                  className={`tp-dropdown-item${selectedCategory === cat.name ? ' active' : ''}`}
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    setCatOpen(false);
                  }}
                >
                  <span>{cat.icon} {cat.name}</span>
                  <span style={{ fontSize: '0.76rem', color: 'var(--tp-subtle)' }}>{categoryCounts[cat.name] || 0}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Order By Dropdown */}
        <div className="tp-dropdown" ref={sortRef}>
          <button
            type="button"
            className="tp-dropdown-btn"
            aria-expanded={sortOpen}
            onClick={() => {
              setSortOpen(o => !o);
              setCatOpen(false);
            }}
          >
            <span>
              Order by: <strong>{SORT_LABELS[sortOrder]}</strong>
            </span>
            <span aria-hidden="true">▾</span>
          </button>

          {sortOpen && (
            <div className="tp-dropdown-menu" role="menu">
              {(Object.keys(SORT_LABELS) as SortOrder[]).map(key => (
                <button
                  key={key}
                  type="button"
                  className={`tp-dropdown-item${sortOrder === key ? ' active' : ''}`}
                  onClick={() => {
                    setSortOrder(key);
                    setSortOpen(false);
                  }}
                >
                  <span>{SORT_LABELS[key]}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Scope + Language Quick Chips & Active Filter Summary */}
      <div className="tp-active-row">
        <div className="tp-filter-chips" role="group" aria-label="Scope and language filter">
          {(['All', 'Central', 'State', 'Practice'] as const).map(sc => (
            <button
              key={sc}
              type="button"
              className={`tp-chip${selectedScope === sc ? ' active' : ''}`}
              onClick={() => setSelectedScope(sc)}
            >
              {sc === 'All' ? 'All India' : sc === 'Central' ? 'Central Govt' : sc === 'State' ? 'State Govt & Courts' : 'Warmup'}
            </button>
          ))}

          {(['English', 'Hindi'] as const).map(lang => (
            <button
              key={lang}
              type="button"
              className={`tp-chip${selectedLang === lang ? ' active' : ''}`}
              onClick={() => setSelectedLang(prev => (prev === lang ? 'All' : lang))}
            >
              {lang}
            </button>
          ))}

          {selectedCategory !== 'All' && (
            <button type="button" className="tp-filter-pill" onClick={() => setSelectedCategory('All')}>
              {selectedCategory} ✕
            </button>
          )}
          {hasActiveFilter && (
            <button type="button" className="tp-chip" onClick={clearAll}>
              Clear All
            </button>
          )}
        </div>

        <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--tp-subtle)' }}>
          Showing {filteredExams.length} of {TYPING_EXAMS.length} Exams
        </span>
      </div>

      {/* Framed Exam Cards Container */}
      <div className="tp-exams-wrapper">
        {filteredExams.length === 0 ? (
          <div className="tp-card" style={{ textAlign: 'center', marginBottom: 0 }}>
            <p style={{ margin: '0 0 12px', color: 'var(--tp-muted)' }}>No exams matched your search or filter selection.</p>
            <button type="button" className="tp-btn tp-btn-blue" onClick={clearAll}>
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="tp-exam-grid">
            {filteredExams.map(exam => (
              <article key={exam.slug} className="tp-exam-card">
                <div>
                  <div className="tp-exam-meta">
                    <span className="tp-tag">{exam.category}</span>
                    <span className="tp-tag tp-tag-lang">{exam.language}</span>
                    <span className="tp-tag tp-tag-time">{exam.badge}</span>
                  </div>
                  <h3>{exam.title}</h3>
                  <p>{exam.summary}</p>
                  <div className="tp-exams-card-specs">
                    <span className="tp-spec-dot">⏱ {exam.durationMinutes} Min</span>
                    <span className="tp-spec-dot">🎯 {exam.targetWpm} WPM</span>
                    <span className="tp-spec-dot">✓ Max {exam.maxErrorPercent}% Err</span>
                    <span className="tp-spec-dot">📄 {exam.passages.length} Passages</span>
                  </div>
                </div>

                <div className="tp-exam-footer">
                  <span style={{ fontSize: '0.78rem', color: 'var(--tp-subtle)', fontWeight: 600 }}>
                    {exam.fontNote}
                  </span>
                  <Link
                    href={`/typing/test/${exam.slug}`}
                    className="tp-btn tp-btn-blue"
                    style={{ padding: '8px 15px', fontSize: '0.86rem', whiteSpace: 'nowrap' }}
                  >
                    Start Test →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
