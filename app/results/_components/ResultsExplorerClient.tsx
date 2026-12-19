'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  type ResultsExamItem,
  type ResultStateOption,
} from '../_lib/states';
import ResultsAdShell from './ResultsAdShell';

export default function ResultsExplorerClient({
  exams,
  states,
  initialQuery = '',
}: {
  exams: ResultsExamItem[];
  states: ResultStateOption[];
  initialQuery?: string;
}) {
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);

  const visibleExams = useMemo(
    () => exams.filter(e => e && e.slug && e.title && e.is_visible !== 0 && e.is_visible !== false),
    [exams]
  );

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const searchedExams = useMemo(() => {
    if (!trimmedQuery) return [];
    return visibleExams.filter(ex => {
      const hay = [
        ex.title,
        ex.subtitle || '',
        ex.slug,
        ex.location_type_id || '',
        Array.isArray(ex.location_id) ? ex.location_id.join(' ') : String(ex.location_id || ''),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(trimmedQuery);
    });
  }, [visibleExams, trimmedQuery]);

  return (
    <ResultsAdShell
      topPlacement="results_top"
      bottomPlacement="results_bottom"
      leftPlacement="results_left_rail"
      rightPlacement="results_right_rail"
    >
    <main className="cbt-res-wrap">
      {/* Executive Hero + Instant Exam Search */}
      <section className="cbt-res-hero">
        <div className="cbt-res-hero-inner">
          <h1>Check Your Exam Results</h1>
          <p>
            Select your State or Union Territory to open its dedicated exam results list, or search directly by exam name.
          </p>
          <div className="cbt-res-search-box" role="search">
            <svg
              className="cbt-res-search-icon"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search exams (e.g., OSSC, OSSSC, SSC CHSL, RRB NTPC)..."
              aria-label="Search exams"
            />
            {searchQuery && (
              <button
                type="button"
                className="cbt-res-clear-btn"
                onClick={() => setSearchQuery('')}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Instant Search Results (List-Wise) */}
      {trimmedQuery && (
        <section className="cbt-res-section" aria-label="Search Results List">
          <div className="cbt-res-sec-head">
            <div>
              <h2>Search Results for &ldquo;{searchQuery.trim()}&rdquo;</h2>
              <p className="cbt-res-sec-sub">
                Click any exam below to open its result page.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span className="cbt-res-count-badge">
                {searchedExams.length} {searchedExams.length === 1 ? 'Exam' : 'Exams'}
              </span>
              <button
                type="button"
                className="cbt-res-back-btn"
                onClick={() => setSearchQuery('')}
              >
                Clear Search
              </button>
            </div>
          </div>

          {searchedExams.length > 0 ? (
            <div className="cbt-list-wrap">
              {searchedExams.map(exam => {
                const dateLabel = exam.last_exam_date || exam.answerkey_publish_date || '';
                const isLatest = Number(exam.is_latest) === 1;
                return (
                  <Link
                    key={exam.slug}
                    href={`/results/${encodeURIComponent(exam.slug)}`}
                    className="cbt-list-row"
                  >
                    <div className="cbt-list-main">
                      <h3>{exam.title}</h3>
                      {dateLabel && (
                        <div className="cbt-list-meta" style={{ marginTop: '6px' }}>
                          <span className="cbt-exam-date">{dateLabel}</span>
                        </div>
                      )}
                    </div>
                    {isLatest && (
                      <span className="cbt-ebadge cbt-ebadge-live cbt-list-latest">Latest</span>
                    )}
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="cbt-res-empty">
              <h3>No exams found matching &ldquo;{searchQuery.trim()}&rdquo;</h3>
              <p>Try searching with a shorter keyword like SSC, RRB, OSSC, or OSSSC.</p>
              <div className="cbt-res-empty-actions">
                <button
                  type="button"
                  className="cbt-res-primary-btn"
                  onClick={() => setSearchQuery('')}
                >
                  Browse All States
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Published States & Union Territories from Backend Database */}
      <section className="cbt-res-section" aria-label="Select State or Union Territory">
        <div className="cbt-res-sec-head">
          <div>
            <h2>Select State / Union Territory</h2>
            <p className="cbt-res-sec-sub">
              Choose a state to open its full exam results list on a dedicated page.
            </p>
          </div>
        </div>

        {states.length > 0 ? (
          <div className="cbt-res-states-grid">
            {states.map(st => (
              <Link
                key={st.slug}
                href={`/results/${st.slug}`}
                className={`cbt-state-card${st.regionType === 'central' ? ' central' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                <span className="cbt-state-info">
                  <span className="cbt-state-name">{st.name}</span>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="cbt-res-empty">
            <h3>No exam results published yet</h3>
            <p>
              States and exam results added &amp; published in the admin panel will automatically appear here.
            </p>
          </div>
        )}
      </section>
    </main>
    </ResultsAdShell>
  );
}
