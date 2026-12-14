/**
 * Exam Deep Analytics — READ-ONLY port of the "CBT Exam Deep Analytics, Candidate Demographics &
 * Toppers" worker. Same matching and maths:
 *  - Strict exact match: user_ranks.exam_id → user_ranks.exam_slug → ssc_cbe_users_ranks.exam_id
 *    → ssc_cbe_users_ranks.exam_slug (ssc rows de-duplicated by url_hash).
 *  - Overview (total / male / female / other %, average, highest, lowest > 0, shifts)
 *  - Top 100 (roll masked to last 4), shift-wise (hardest → easiest) with category counts,
 *    cumulative "> marks" distribution in steps of 5 (overall / male / female / per location A→Z),
 *    category-wise breakdown.
 */
import { d1All, d1Batch } from './db';

type Row = Record<string, unknown>;
const num = (v: unknown) => Number(v || 0);

const STATS_COLS = (dateCol: string, timeCol: string) => `
  COUNT(*) as total_candidates,
  SUM(CASE WHEN LOWER(TRIM(gender)) IN ('male', 'm') THEN 1 ELSE 0 END) as male_count,
  SUM(CASE WHEN LOWER(TRIM(gender)) IN ('female', 'f') THEN 1 ELSE 0 END) as female_count,
  SUM(CASE WHEN LOWER(TRIM(gender)) NOT IN ('male', 'm', 'female', 'f') OR gender IS NULL OR TRIM(gender) = '' THEN 1 ELSE 0 END) as other_count,
  ROUND(AVG(CAST(total_marks AS REAL)), 2) as overall_avg_marks,
  MAX(CAST(total_marks AS REAL)) as highest_marks,
  COALESCE(MIN(CASE WHEN CAST(total_marks AS REAL) > 0 THEN CAST(total_marks AS REAL) END), MIN(CAST(total_marks AS REAL)), 0) as lowest_marks,
  COUNT(DISTINCT CASE WHEN ${dateCol} IS NOT NULL AND TRIM(${dateCol}) != '' THEN TRIM(${dateCol}) || ' ' || TRIM(COALESCE(${timeCol}, '')) ELSE NULL END) as total_shifts`;

const CAT_EXPR = "UPPER(TRIM(COALESCE(NULLIF(TRIM(category), ''), 'Unspecified')))";
const GENDER_EXPR = "CASE WHEN LOWER(TRIM(gender)) IN ('male', 'm') THEN 'male' WHEN LOWER(TRIM(gender)) IN ('female', 'f') THEN 'female' ELSE 'other' END";

export function maskRollNoOnlyLast4(roll: unknown): string {
  const s = String(roll ?? '').trim();
  if (!s) return '****';
  if (s.length <= 4) return '****' + s;
  return '*'.repeat(s.length - 4) + s.slice(-4);
}

export { shiftDifficultyColor } from './analytics-color';

export interface DistRow { sl: number; range: string; threshold: number; total_students: number; categories: Record<string, number> }
export interface AnalyticsData {
  matched: true;
  filter_criteria: { searched_value: string; matched_table: string; matched_column: string; match_type: string };
  exam: { title: string; slug: string; exam_id: string };
  available_categories: string[];
  available_locations: string[];
  top_10_candidates: { rank: number; roll_no: string; total_marks: number }[];
  overview: {
    total_candidates: number;
    gender_distribution: { male: { count: number; percentage: number }; female: { count: number; percentage: number }; other_or_unspecified: { count: number; percentage: number } };
    shifts_summary: { total_shifts: number };
    marks_summary: { overall_average_marks: number; highest_marks: number; lowest_marks: number };
  };
  shifts_breakdown: { shift_date: string; shift_time: string; total_students: number; shift_avg_marks: number; max_marks: number; min_marks: number; categories: Record<string, number> }[];
  raw_marks_distribution: DistRow[];
  raw_marks_distribution_male: DistRow[];
  raw_marks_distribution_female: DistRow[];
  location_raw_marks_tables: { location: string; total_candidates: number; distribution: DistRow[] }[];
  category_breakdown: { category: string; candidates: number; male: number; female: number; avg_marks: number; max_marks: number; min_marks: number }[];
}

async function tryStats(sql: string, id: string): Promise<Row | null> {
  try {
    const r = await d1All(sql, [id]);
    return r[0] && num(r[0].total_candidates) > 0 ? r[0] : null;
  } catch { return null; } // table may not exist (e.g. ssc_cbe_users_ranks)
}

export async function getStrictExamAnalytics(inputExamId: string): Promise<AnalyticsData | { matched: false }> {
  const id = inputExamId.trim();
  if (!id) return { matched: false };
  let table = '', col = 'exam_id', stats: Row | null = null;

  stats = await tryStats(`SELECT ${STATS_COLS('exam_date', 'exam_time')} FROM user_ranks WHERE TRIM(exam_id) = ?`, id);
  if (stats) { table = 'user_ranks'; col = 'exam_id'; }
  if (!stats) {
    stats = await tryStats(`SELECT ${STATS_COLS('exam_date', 'exam_time')} FROM user_ranks WHERE TRIM(exam_slug) = ?`, id);
    if (stats) { table = 'user_ranks'; col = 'exam_slug'; }
  }
  for (const c of ['exam_id', 'exam_slug']) {
    if (stats) break;
    stats = await tryStats(`WITH distinct_ssc AS (SELECT * FROM ssc_cbe_users_ranks WHERE TRIM(${c}) = ? GROUP BY url_hash)
      SELECT ${STATS_COLS('test_date', 'test_time_shift')} FROM distinct_ssc`, id);
    if (stats) { table = 'ssc_cbe_users_ranks'; col = c; }
  }
  if (!stats || !table) return { matched: false };

  const isUR = table === 'user_ranks';
  // FROM-source for every following query (ssc rows de-duplicated by url_hash, like the worker)
  const src = isUR ? `(SELECT * FROM user_ranks WHERE TRIM(${col}) = ?)` : `(SELECT * FROM ssc_cbe_users_ranks WHERE TRIM(${col}) = ? GROUP BY url_hash)`;
  const dateCol = isUR ? 'exam_date' : 'test_date';
  const timeCol = isUR ? 'exam_time' : 'test_time_shift';

  const tableInfo = await d1All<{ name: string }>(`PRAGMA table_info(${table})`).catch(() => [] as { name: string }[]);
  const names = tableInfo.map(c => String(c.name).toLowerCase());
  const hasLocation = names.includes('location');
  const rollCol = names.includes('roll_number') ? 'roll_number' : names.includes('roll_no') ? 'roll_no' : 'user_id';
  const locExpr = hasLocation ? "COALESCE(NULLIF(TRIM(location), ''), 'Unspecified')" : "'All India'";

  const [meta, top, shifts, catShifts, cats, locs] = await d1Batch([
    { sql: 'SELECT id, title, slug, external_exam_id FROM exams WHERE external_exam_id = ? OR slug = ? OR CAST(id AS TEXT) = ? LIMIT 1', params: [id, id, id] },
    { sql: `SELECT CAST(${rollCol} AS TEXT) as roll_no, CAST(total_marks AS REAL) as total_marks FROM ${src} ORDER BY CAST(total_marks AS REAL) DESC LIMIT 100`, params: [id] },
    { sql: `SELECT COALESCE(NULLIF(TRIM(${dateCol}), ''), 'Unknown Date') as shift_date, COALESCE(NULLIF(TRIM(${timeCol}), ''), 'Unknown Shift') as shift_time,
              COUNT(*) as total_students, ROUND(AVG(CAST(total_marks AS REAL)), 2) as shift_avg_marks, MAX(CAST(total_marks AS REAL)) as max_marks,
              COALESCE(MIN(CASE WHEN CAST(total_marks AS REAL) > 0 THEN CAST(total_marks AS REAL) END), MIN(CAST(total_marks AS REAL)), 0) as min_marks
            FROM ${src} GROUP BY shift_date, shift_time ORDER BY shift_avg_marks ASC`, params: [id] },
    { sql: `SELECT COALESCE(NULLIF(TRIM(${dateCol}), ''), 'Unknown Date') as shift_date, COALESCE(NULLIF(TRIM(${timeCol}), ''), 'Unknown Shift') as shift_time,
              ${CAT_EXPR} as category, COUNT(*) as count FROM ${src} GROUP BY shift_date, shift_time, ${CAT_EXPR}`, params: [id] },
    { sql: `SELECT ${CAT_EXPR} as category, COUNT(*) as candidates,
              SUM(CASE WHEN LOWER(TRIM(gender)) IN ('male', 'm') THEN 1 ELSE 0 END) as male,
              SUM(CASE WHEN LOWER(TRIM(gender)) IN ('female', 'f') THEN 1 ELSE 0 END) as female,
              ROUND(AVG(CAST(total_marks AS REAL)), 2) as avg_marks, MAX(CAST(total_marks AS REAL)) as max_marks,
              COALESCE(MIN(CASE WHEN CAST(total_marks AS REAL) > 0 THEN CAST(total_marks AS REAL) END), MIN(CAST(total_marks AS REAL)), 0) as min_marks
            FROM ${src} GROUP BY ${CAT_EXPR} ORDER BY candidates DESC`, params: [id] },
    { sql: hasLocation ? `SELECT ${locExpr} as location, COUNT(*) as candidates FROM ${src} GROUP BY ${locExpr} ORDER BY location COLLATE NOCASE ASC` : 'SELECT 1 WHERE 0', params: hasLocation ? [id] : [] },
  ]);

  // grouped marks rows (paged, like the worker — no truncation)
  const marksRows: { marks: number; category: string; gender: string; location: string; candidate_count: number }[] = [];
  for (let offset = 0, pageSize = 5000; ; offset += pageSize) {
    const page = await d1All(`SELECT CAST(total_marks AS REAL) as marks, UPPER(TRIM(COALESCE(NULLIF(TRIM(category), ''), 'UR'))) as category,
        ${GENDER_EXPR} as gender, ${locExpr} as location, COUNT(*) as candidate_count
      FROM ${src} GROUP BY CAST(total_marks AS REAL), UPPER(TRIM(COALESCE(NULLIF(TRIM(category), ''), 'UR'))), ${GENDER_EXPR}, ${locExpr}
      LIMIT ${pageSize} OFFSET ${offset}`, [id]);
    for (const r of page) marksRows.push({ marks: num(r.marks), category: String(r.category ?? 'UR'), gender: String(r.gender), location: String(r.location ?? ''), candidate_count: num(r.candidate_count) || 1 });
    if (page.length < pageSize) break;
  }

  const total = num(stats.total_candidates), male = num(stats.male_count), female = num(stats.female_count), other = num(stats.other_count);
  const pct = (n: number) => (total > 0 ? Number(((n / total) * 100).toFixed(1)) : 0);

  // categories in standard order
  const STD = ['UR', 'GEN', 'GENERAL', 'OBC', 'EWS', 'SC', 'ST'];
  const sortedCategories = Array.from(new Set(cats.map(c => String(c.category || '').trim().toUpperCase()).filter(c => c && c !== 'UNSPECIFIED')))
    .sort((a, b) => { const ia = STD.indexOf(a), ib = STD.indexOf(b); if (ia !== -1 && ib !== -1) return ia - ib; if (ia !== -1) return -1; if (ib !== -1) return 1; return a.localeCompare(b); });

  // shifts + per-category counts
  const shiftsBreakdown = shifts.map(s => ({
    shift_date: String(s.shift_date), shift_time: String(s.shift_time), total_students: num(s.total_students),
    shift_avg_marks: num(s.shift_avg_marks), max_marks: num(s.max_marks), min_marks: num(s.min_marks), categories: {} as Record<string, number>,
  }));
  const shiftMap = new Map(shiftsBreakdown.map(s => [`${s.shift_date}|${s.shift_time}`, s]));
  for (const cs of catShifts) { const s = shiftMap.get(`${cs.shift_date}|${cs.shift_time}`); if (s) s.categories[String(cs.category || '').trim().toUpperCase()] = num(cs.count); }

  // thresholds 1, 6, 11 … up to the highest one that can hold candidates; highest first
  let maxScore = num(stats.highest_marks);
  if (maxScore <= 0) for (const r of marksRows) if (r.marks > maxScore) maxScore = r.marks;
  if (maxScore <= 0) maxScore = 100;
  const maxK = maxScore > 1 ? Math.floor((maxScore - 1.0001) / 5) : 0;
  const thresholds: number[] = [];
  for (let t = 1; t <= maxK * 5 + 1; t += 5) thresholds.push(t);
  thresholds.reverse();

  const computeDistribution = (rows: typeof marksRows): DistRow[] => {
    let dist = thresholds.map((t, idx) => {
      let tot = 0; const c: Record<string, number> = {};
      for (const cat of sortedCategories) c[cat] = 0;
      for (const r of rows) if (r.marks > t) { tot += r.candidate_count; const k = r.category.trim().toUpperCase(); c[k] = (c[k] || 0) + r.candidate_count; }
      return { sl: idx + 1, range: `> ${t}`, threshold: t, total_students: tot, categories: c };
    });
    const first = dist.findIndex(d => d.total_students > 0);
    if (first > 0) { dist = dist.slice(first); dist.forEach((r, i) => { r.sl = i + 1; }); }
    return dist;
  };

  // locations A→Z, de-duplicated case-insensitively
  const locMap = new Map<string, string>();
  for (const l of locs) { const v = String(l.location || '').trim(); if (v && v.toLowerCase() !== 'unspecified' && !locMap.has(v.toLowerCase())) locMap.set(v.toLowerCase(), v); }
  const sortedLocations = Array.from(locMap.values()).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

  return {
    matched: true,
    filter_criteria: { searched_value: id, matched_table: table, matched_column: col, match_type: 'STRICT_EXACT_EQUALITY (=)' },
    exam: { title: String(meta[0]?.title || id), slug: String(meta[0]?.slug || id), exam_id: id },
    available_categories: sortedCategories,
    available_locations: sortedLocations,
    top_10_candidates: top.map((c, i) => ({ rank: i + 1, roll_no: maskRollNoOnlyLast4(c.roll_no), total_marks: num(c.total_marks) })),
    overview: {
      total_candidates: total,
      gender_distribution: { male: { count: male, percentage: pct(male) }, female: { count: female, percentage: pct(female) }, other_or_unspecified: { count: other, percentage: pct(other) } },
      shifts_summary: { total_shifts: num(stats.total_shifts) },
      marks_summary: { overall_average_marks: num(stats.overall_avg_marks), highest_marks: num(stats.highest_marks), lowest_marks: num(stats.lowest_marks) },
    },
    shifts_breakdown: shiftsBreakdown,
    raw_marks_distribution: computeDistribution(marksRows),
    raw_marks_distribution_male: computeDistribution(marksRows.filter(r => r.gender === 'male')),
    raw_marks_distribution_female: computeDistribution(marksRows.filter(r => r.gender === 'female')),
    location_raw_marks_tables: sortedLocations.map(loc => {
      const rows = marksRows.filter(r => r.location.trim().toLowerCase() === loc.toLowerCase());
      return { location: loc, total_candidates: rows.reduce((s, r) => s + r.candidate_count, 0), distribution: computeDistribution(rows) };
    }),
    category_breakdown: cats.map(c => ({ category: String(c.category), candidates: num(c.candidates), male: num(c.male), female: num(c.female), avg_marks: num(c.avg_marks), max_marks: num(c.max_marks), min_marks: num(c.min_marks) })),
  };
}

/** For the search screen: exam IDs that have submissions, with candidate counts and titles (helper, not in the worker). */
export async function listAnalyticsExams(): Promise<{ exam_id: string; candidates: number; title: string }[]> {
  const [rows, exams] = await d1Batch([
    { sql: "SELECT TRIM(exam_id) AS exam_id, COUNT(*) AS c FROM user_ranks WHERE exam_id IS NOT NULL AND TRIM(exam_id) != '' GROUP BY TRIM(exam_id) ORDER BY c DESC LIMIT 200" },
    { sql: 'SELECT id, title, slug, external_exam_id FROM exams' },
  ]);
  const titleOf = new Map<string, string>();
  for (const e of exams) for (const k of [e.external_exam_id, e.slug, e.id]) if (k !== null && k !== undefined && String(k).trim()) titleOf.set(String(k).trim(), String(e.title || ''));
  return rows.map(r => ({ exam_id: String(r.exam_id), candidates: num(r.c), title: titleOf.get(String(r.exam_id)) || '' }));
}
