'use client';

import { useMemo } from 'react';
import type { TypingAttemptRecord } from '../_lib/auth';
import { groupByExam, practiceTime } from '../_lib/practice';

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

/** Dashboard → Attempt History: everything the student practised, one line per exam. */
export default function PracticeByExam({ attempts, onSelect }: { attempts: TypingAttemptRecord[]; onSelect: (slug: string) => void }) {
  const exams = useMemo(() => groupByExam(attempts), [attempts]);
  if (exams.length === 0) return null;
  return (
    <section className="tp-card">
      <h2 style={{ margin: '0 0 12px', fontSize: '1.2rem', fontWeight: 800 }}>Practice by Exam ({exams.length})</h2>
      <div style={{ overflowX: 'auto' }}>
        <table className="tp-table">
          <thead>
            <tr><th>Exam</th><th>Tests</th><th>Qualified</th><th>Best Speed</th><th>Avg Speed</th><th>Avg Accuracy</th><th>Time</th><th>First Practice</th><th>Last Practice</th><th>History</th></tr>
          </thead>
          <tbody>
            {exams.map(e => (
              <tr key={e.slug} className="tp-exam-row">
                <td><strong>{e.title}</strong><div style={{ fontSize: '0.74rem', color: 'var(--tp-subtle)' }}>{e.language}</div></td>
                <td>{e.tests}</td>
                <td>{e.passed}</td>
                <td>{e.bestWpm} WPM</td>
                <td>{e.avgWpm} WPM</td>
                <td>{e.avgAccuracy}%</td>
                <td>{practiceTime(e.seconds)}</td>
                <td>{day(e.firstAt)}</td>
                <td>{day(e.lastAt)}</td>
                <td><button type="button" className="tp-link-btn" aria-label={`View tests of ${e.title}`} onClick={() => onSelect(e.slug)}>View tests</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
