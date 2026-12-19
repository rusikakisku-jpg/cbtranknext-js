/**
 * Server-only data loader for /results pages.
 * Reads strictly from the Cloudflare D1 `result_exams` table managed in /admin/results
 * so no demo/fallback states or unrelated answer-key exams appear on /results.
 */
import { listPublishedResultExams, listPublishedResultStates } from './db';
import { getStateBySlug, type ResultsExamItem, type ResultStateOption } from './states';

export async function fetchResultsBackendExams(): Promise<ResultsExamItem[]> {
  const dbRows = await listPublishedResultExams();
  return dbRows.map(r => ({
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
}

export async function fetchResultsBackendStates(): Promise<ResultStateOption[]> {
  const rows = await listPublishedResultStates();
  return rows.map(row => {
    const meta = getStateBySlug(row.slug);
    return meta ?? row;
  });
}

export async function fetchResultsSitemapEntries(): Promise<{
  stateSlugs: string[];
  examSlugs: string[];
}> {
  const [states, exams] = await Promise.all([
    listPublishedResultStates(),
    listPublishedResultExams(),
  ]);
  return {
    stateSlugs: states.map(s => s.slug).filter(Boolean),
    examSlugs: exams.map(e => e.slug).filter(Boolean),
  };
}
