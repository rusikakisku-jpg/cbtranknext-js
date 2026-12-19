/**
 * Server-only exam fetcher for /results pages.
 * Merges live API exams (`api.cbtrank.com/exams`) with published admin-managed
 * result exams (`result_exams` table in D1), keeping `states.ts` client-safe.
 */
import { ALL_EXAMS_FALLBACK } from '../../data/exams';
import { listPublishedResultExams } from './db';
import type { ResultsExamItem } from './states';

export async function fetchResultsBackendExams(): Promise<ResultsExamItem[]> {
  let apiExams: ResultsExamItem[] = [];
  const endpoints = [
    'https://api.cbtrank.com/exams',
    'https://cbtrank.rusikakisku.workers.dev/exams',
  ];
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        headers: { 'User-Agent': 'CBTRank-Results/1.0' },
        next: { revalidate: 60 },
      });
      if (res.ok) {
        const json = await res.json();
        const rows = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
        if (rows.length > 0) {
          apiExams = rows as ResultsExamItem[];
          break;
        }
      }
    } catch { /* fallback to next endpoint */ }
  }
  if (apiExams.length === 0) {
    apiExams = ALL_EXAMS_FALLBACK as ResultsExamItem[];
  }

  // Merge published exams created from /admin/results (deduplicated by slug)
  let adminExams: ResultsExamItem[] = [];
  try {
    const dbRows = await listPublishedResultExams();
    adminExams = dbRows.map(r => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      subtitle: r.boardName || '',
      is_latest: r.isLatest ? 1 : 0,
      is_visible: 1,
      location_type_id: r.stateSlug === 'all-india' ? 'Central' : 'States/UT',
      location_id: [r.stateName],
      last_exam_date: r.resultDate || '',
    }));
  } catch { /* safe fallback if DB unavailable */ }

  const seen = new Set<string>();
  const merged: ResultsExamItem[] = [];
  for (const ex of [...adminExams, ...apiExams]) {
    if (!ex || !ex.slug || seen.has(ex.slug)) continue;
    seen.add(ex.slug);
    merged.push(ex);
  }
  return merged;
}
