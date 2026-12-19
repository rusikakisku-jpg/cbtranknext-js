'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ALL_RESULT_STATES,
  examMatchesState,
  getPrimaryLocationLabel,
  type ResultsExamItem,
} from '../_lib/states';

type RegionFilter = 'all' | 'state' | 'ut';

export default function ResultsExplorerClient({
  exams,
  initialQuery = '',
}: {
  exams: ResultsExamItem[];
  initialQuery?: string;
}) {
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');

  const visibleExams = useMemo(
    () => exams.filter(e => e && e.slug && e.title && e.is_visible !== 0 && e.is_visible !== false),
    [exams]
  );

  // Precompute real backend exam counts per state / UT / All India
  const stateCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const st of ALL_RESULT_STATES) {
      map[st.name] = visibleExams.filter(ex => examMatchesState(ex, st.name)).length;
    }
    return map;
  }, [visibleExams]);

  const displayedStates = useMemo(() => {
    if (regionFilter === 'all') return ALL_RESULT_STATES;
    return ALL_RESULT_STATES.filter(s => s.regionType === regionFilter);
  }, [regionFilter]);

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
    <main className="cbt-res-wrap">
      {/* Executive Hero + Instant Exam Search */}
      <section className="cbt-res-hero">
        <div className="cbt-res-hero-inner">
          <h1>Check Govt Exam Results by State</h1>
          <p>
            Select your State or Union Territory to open its dedicated exam results list, or search directly for any SSC, RRB, or State recruitment exam.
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
                Click any exam below to open its result verification page.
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
              {searchedExams.map((exam, idx) => {
                const locLabel = getPrimaryLocationLabel(exam);
                const dateLabel = exam.last_exam_date || exam.answerkey_publish_date || '';
                return (
                  <Link
                    key={exam.slug}
                    href={`/results/${encodeURIComponent(exam.slug)}`}
                    className="cbt-list-row"
                  >
                    <div className="cbt-list-num" aria-hidden="true">
                      {String(idx + 1).padStart(2, '0')}
                    </div>
                    <div className="cbt-list-main">
                      <h3>{exam.title}</h3>
                      <div className="cbt-list-meta">
                        <span className="cbt-ebadge cbt-ebadge-loc">{locLabel}</span>
                        {Number(exam.is_latest) === 1 && (
                          <span className="cbt-ebadge cbt-ebadge-live">Latest</span>
                        )}
                        {dateLabel && <span className="cbt-exam-date">{dateLabel}</span>}
                      </div>
                    </div>
                    <div className="cbt-list-action">
                      <span className="cbt-list-cta">Check Result →</span>
                    </div>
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

      {/* All Indian States & Union Territories — Clean SEO Links */}
      <section className="cbt-res-section" aria-label="Select State or Union Territory">
        <div className="cbt-res-sec-head">
          <div>
            <h2>Select State / Union Territory</h2>
            <p className="cbt-res-sec-sub">
              Choose a state to open its full exam results list on a dedicated page.
            </p>
          </div>
          <div className="cbt-res-filter-tabs" role="tablist" aria-label="Filter regions">
            <button
              type="button"
              role="tab"
              aria-selected={regionFilter === 'all'}
              className={`cbt-res-tab${regionFilter === 'all' ? ' active' : ''}`}
              onClick={() => setRegionFilter('all')}
            >
              All ({ALL_RESULT_STATES.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={regionFilter === 'state'}
              className={`cbt-res-tab${regionFilter === 'state' ? ' active' : ''}`}
              onClick={() => setRegionFilter('state')}
            >
              States (28)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={regionFilter === 'ut'}
              className={`cbt-res-tab${regionFilter === 'ut' ? ' active' : ''}`}
              onClick={() => setRegionFilter('ut')}
            >
              UTs (8)
            </button>
          </div>
        </div>

        <div className="cbt-res-states-grid">
          {displayedStates.map(st => {
            const count = stateCounts[st.name] || 0;
            return (
              <Link
                key={st.slug}
                href={`/results/${st.slug}`}
                className={`cbt-state-card${st.regionType === 'central' ? ' central' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                <span className="cbt-state-code" aria-hidden="true">{st.shortCode}</span>
                <span className="cbt-state-info">
                  <span className="cbt-state-name">{st.name}</span>
                  <span className={`cbt-state-count${count > 0 ? ' has-exams' : ''}`}>
                    {count > 0 ? `${count} ${count === 1 ? 'Exam' : 'Exams'}` : 'No exams yet'}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
