'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_RESULT_STATES,
  examMatchesState,
  getPrimaryLocationLabel,
  type ResultsExamItem,
} from '../_lib/states';

type RegionFilter = 'all' | 'state' | 'ut';

export default function ResultsExplorerClient({
  exams,
  initialState = '',
  initialQuery = '',
}: {
  exams: ResultsExamItem[];
  initialState?: string;
  initialQuery?: string;
}) {
  const [selectedState, setSelectedState] = useState<string>(initialState);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const examsSectionRef = useRef<HTMLElement | null>(null);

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

  const filteredExams = useMemo(() => {
    if (trimmedQuery) {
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
    }
    if (selectedState) {
      return visibleExams.filter(ex => examMatchesState(ex, selectedState));
    }
    return visibleExams;
  }, [visibleExams, selectedState, trimmedQuery]);

  // Keep clean query params in sync without full reload
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (selectedState) url.searchParams.set('state', selectedState);
      else url.searchParams.delete('state');
      if (searchQuery.trim()) url.searchParams.set('q', searchQuery.trim());
      else url.searchParams.delete('q');
      window.history.replaceState({}, '', url.pathname + url.search);
    } catch { /* ignore */ }
  }, [selectedState, searchQuery]);

  const handleSelectState = (stateName: string) => {
    setSearchQuery('');
    setSelectedState(prev => (prev === stateName ? '' : stateName));
    setTimeout(() => {
      examsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const panelHeading = trimmedQuery
    ? `Search Results for "${searchQuery.trim()}"`
    : selectedState
      ? `${selectedState} Exam Results`
      : 'All Available Exams';

  const panelSubtext = trimmedQuery
    ? 'Click any exam below to open its credential result check page.'
    : selectedState
      ? `Showing backend exams added for ${selectedState}. Click any exam to continue.`
      : 'Select a state above to filter exams, or choose an exam directly below.';

  return (
    <main className="cbt-res-wrap">
      {/* Executive Hero + Instant Exam Search */}
      <section className="cbt-res-hero">
        <div className="cbt-res-hero-inner">
          <div className="cbt-res-pill">State-Wise Result Portal</div>
          <h1>Check Govt Exam Results by State</h1>
          <p>
            Select your State or Union Territory to view available exams, or search directly for any SSC, RRB, or State recruitment exam.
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

      {/* All Indian States & Union Territories */}
      <section className="cbt-res-section" aria-label="Select State or Union Territory">
        <div className="cbt-res-sec-head">
          <div>
            <h2>Select State / Union Territory</h2>
            <p className="cbt-res-sec-sub">
              Choose a state to view exams added from the backend for that region.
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
            const isActive = !trimmedQuery && selectedState === st.name;
            return (
              <button
                key={st.name}
                type="button"
                className={`cbt-state-card${isActive ? ' active' : ''}${st.regionType === 'central' && !isActive ? ' central' : ''}`}
                onClick={() => handleSelectState(st.name)}
                aria-pressed={isActive}
              >
                <span className="cbt-state-code" aria-hidden="true">{st.shortCode}</span>
                <span className="cbt-state-info">
                  <span className="cbt-state-name">{st.name}</span>
                  <span className={`cbt-state-count${count > 0 ? ' has-exams' : ''}`}>
                    {count > 0 ? `${count} ${count === 1 ? 'Exam' : 'Exams'}` : 'No exams yet'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filtered Exams List */}
      <section
        ref={examsSectionRef}
        className="cbt-res-section cbt-res-exams-anchor"
        aria-label="Exam Results List"
      >
        <div className="cbt-res-sec-head">
          <div>
            <h2>{panelHeading}</h2>
            <p className="cbt-res-sec-sub">{panelSubtext}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span className="cbt-res-count-badge">
              {filteredExams.length} {filteredExams.length === 1 ? 'Exam' : 'Exams'}
            </span>
            {(selectedState || trimmedQuery) && (
              <button
                type="button"
                className="cbt-res-back-btn"
                onClick={() => {
                  setSelectedState('');
                  setSearchQuery('');
                }}
              >
                Show All Exams
              </button>
            )}
          </div>
        </div>

        {filteredExams.length > 0 ? (
          <div className="cbt-res-exams-grid">
            {filteredExams.map(exam => {
              const locLabel = getPrimaryLocationLabel(exam);
              const dateLabel = exam.last_exam_date || exam.answerkey_publish_date || '';
              return (
                <Link
                  key={exam.slug}
                  href={`/results/${encodeURIComponent(exam.slug)}`}
                  className="cbt-exam-card"
                >
                  <div>
                    <div className="cbt-exam-badges">
                      <span className="cbt-ebadge cbt-ebadge-loc">{locLabel}</span>
                      {Number(exam.is_latest) === 1 && (
                        <span className="cbt-ebadge cbt-ebadge-live">Latest</span>
                      )}
                    </div>
                    <h3>{exam.title}</h3>
                    <p>
                      {exam.subtitle || 'Open this exam page to check your result using your candidate credentials.'}
                    </p>
                  </div>
                  <div className="cbt-exam-card-foot">
                    <span className="cbt-exam-date">{dateLabel || 'Result Portal'}</span>
                    <span className="cbt-exam-cta">Check Result →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="cbt-res-empty">
            <h3>
              {trimmedQuery
                ? `No exams found matching "${searchQuery.trim()}"`
                : `No exams added for ${selectedState} yet`}
            </h3>
            <p>
              {trimmedQuery
                ? 'Try searching with a shorter keyword like SSC, RRB, OSSC, or OSSSC.'
                : 'Once an exam is added for this state in the admin panel, it will automatically appear here.'}
            </p>
            <div className="cbt-res-empty-actions">
              <button
                type="button"
                className="cbt-res-primary-btn"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedState('All India');
                }}
              >
                View All India Exams
              </button>
              <button
                type="button"
                className="cbt-res-back-btn"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedState('');
                }}
              >
                Show All Exams
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
