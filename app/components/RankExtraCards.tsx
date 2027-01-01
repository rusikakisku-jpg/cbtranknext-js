'use client';

import { useEffect, useState } from 'react';
import { MIN_SHIFT_CANDIDATES, type RankExtras } from '../utils/rankExtras';

interface Props {
  /** Same request body as /api/live-rank plus the candidate's state / zone. */
  query: Record<string, unknown> | null;
  state: string;
  stateLabel: string;
  /** Label of the post / trade / paper field, when the exam has one. */
  postLabel?: string;
}

const card: React.CSSProperties = { flex: '1 1 105px', minWidth: 0 };

/** State / zone rank and estimated normalized marks & rank. Shows nothing if they cannot be loaded. */
export default function RankExtraCards({ query, state, stateLabel, postLabel }: Props) {
  const [data, setData] = useState<RankExtras | null>(null);

  useEffect(() => {
    if (!query) return;
    let active = true;
    fetch('/api/rank-extras', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(query),
    })
      .then(r => (r.ok ? r.json() : null))
      .then(json => { if (active && json?.success) setData(json.data); })
      .catch(() => {});
    return () => { active = false; };
  }, [query]);

  if (!data) return null;
  const { state: stateRank, postCategory, normalized } = data;

  return (
    <div style={{ gridColumn: '1 / -1' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {postCategory && (
          <div className="rank-metric-card card-category" style={{ ...card, flexBasis: '100%' }}>
            <span className="rank-card-label">🏅 {postLabel || 'Post'} + Category Rank</span>
            <div className="rank-card-value rank-val-category">
              #{postCategory.rank}<span className="rank-card-total"> / {postCategory.total}</span>
            </div>
            <span className="rank-subtag rank-subtag-category">{String(query?.sub_type || '')} · {String(query?.category || '')}</span>
          </div>
        )}
        {stateRank && (
          <div className="rank-metric-card card-shift" style={card}>
            <span className="rank-card-label">📍 {stateLabel.replace(/zones$/i, 'Zone')} Rank</span>
            <div className="rank-card-value rank-val-shift">
              #{stateRank.rank}<span className="rank-card-total"> / {stateRank.total}</span>
            </div>
            <span className="rank-subtag rank-subtag-category">{state}</span>
          </div>
        )}
        {normalized && (
          <>
            <div className="rank-metric-card card-overall" style={card}>
              <span className="rank-card-label">⚖️ Normalized Marks (Est.)</span>
              <div className="rank-card-value rank-val-overall">{normalized.marks}</div>
            </div>
            <div className="rank-metric-card card-gender" style={card}>
              <span className="rank-card-label">📈 Normalized Rank (Est.)</span>
              <div className="rank-card-value rank-val-gender">
                #{normalized.rank}<span className="rank-card-total"> / {normalized.total}</span>
              </div>
            </div>
          </>
        )}
      </div>
      <p style={{ fontSize: '0.7rem', color: '#64748b', margin: '8px 0 0', lineHeight: 1.45 }}>
        {normalized
          ? `Estimated from ${normalized.total} candidates in ${normalized.shifts} shifts on CBTRank, using the equi-percentile method. The official normalized marks may differ.`
          : `For multi-shift exams, estimated normalized marks appear here once at least ${MIN_SHIFT_CANDIDATES} candidates each from your shift and another shift have checked their marks.`}
      </p>
    </div>
  );
}
