'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { getPrimaryLocationLabel, type ResultsExamItem, type ResultStateOption } from '../_lib/states';

export default function StateExamsListClient({
  stateInfo,
  exams,
}: {
  stateInfo: ResultStateOption;
  exams: ResultsExamItem[];
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const qLower = searchQuery.trim().toLowerCase();

  const filteredExams = useMemo(() => {
    if (!qLower) return exams;
    return exams.filter(ex => {
      const hay = `${ex.title} ${ex.subtitle || ''} ${ex.slug}`.toLowerCase();
      return hay.includes(qLower);
    });
  }, [exams, qLower]);

  return (
    <main className="cbt-res-wrap">
      <nav className="cbt-cred-breadcrumb" aria-label="Breadcrumb">
        <Link href="/results">Results</Link>
        <span aria-hidden="true">/</span>
        <span style={{ color: '#0f172a' }}>{stateInfo.name}</span>
      </nav>

      {/* Executive State Hero Header */}
      <section className="cbt-state-hero">
        <div className="cbt-state-hero-top">
          <div className="cbt-state-hero-emblem" aria-hidden="true">
            {stateInfo.shortCode}
          </div>
          <div className="cbt-state-hero-text">
            <h1>{stateInfo.name} Exam Results</h1>
            <p>
              {exams.length > 0
                ? `Browse ${exams.length} available ${exams.length === 1 ? 'exam' : 'exams'} for ${stateInfo.name}. Select any exam below to open its result page.`
                : `Official exams added for ${stateInfo.name} will be listed here automatically.`}
            </p>
          </div>
        </div>

        <div className="cbt-res-search-box" role="search" style={{ marginTop: '22px' }}>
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
            placeholder={`Search exams in ${stateInfo.name}...`}
            aria-label={`Search exams in ${stateInfo.name}`}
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
      </section>

      {/* List-Wise Exams Panel */}
      <section className="cbt-res-section" aria-label={`${stateInfo.name} Exams List`}>
        <div className="cbt-res-sec-head">
          <div>
            <h2>
              {qLower
                ? `Search Results for "${searchQuery.trim()}"`
                : `Available Exams in ${stateInfo.name}`}
            </h2>
            <p className="cbt-res-sec-sub">
              Click any exam from the list to open the result verification page.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span className="cbt-res-count-badge">
              {filteredExams.length} {filteredExams.length === 1 ? 'Exam' : 'Exams'}
            </span>
            <Link href="/results" className="cbt-res-back-btn">
              All States
            </Link>
          </div>
        </div>

        {filteredExams.length > 0 ? (
          <div className="cbt-list-wrap">
            {filteredExams.map((exam, idx) => {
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
            <h3>
              {qLower
                ? `No exams matched "${searchQuery.trim()}" in ${stateInfo.name}`
                : `No exams added for ${stateInfo.name} yet`}
            </h3>
            <p>
              {qLower
                ? 'Try clearing your search or checking All India / Central exams.'
                : 'Once exams are added for this state from the admin panel, they will appear automatically in this list.'}
            </p>
            <div className="cbt-res-empty-actions">
              {qLower ? (
                <button
                  type="button"
                  className="cbt-res-primary-btn"
                  onClick={() => setSearchQuery('')}
                >
                  Clear Search
                </button>
              ) : (
                stateInfo.slug !== 'all-india' && (
                  <Link href="/results/all-india" className="cbt-res-primary-btn">
                    View All India Exams
                  </Link>
                )
              )}
              <Link href="/results" className="cbt-res-back-btn">
                Browse All States
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
