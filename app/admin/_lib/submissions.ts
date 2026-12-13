/**
 * Response-sheet URL submissions — READ-ONLY, same logic as the live api.cbtrank.com worker:
 *  - Tables: valid_answerkey_urls / invalid_answerkey_urls (id, url, created_at 'YYYY-MM-DD HH:MM:SS' IST)
 *  - Categories: VALID, INVALID, TCS (valid + url LIKE digialm|tcs), CBEXAMS (valid + url LIKE cbexam|cbe)
 *  - Date filter: DATE(created_at) = 'YYYY-MM-DD'; search: comma-separated keywords (OR, url LIKE)
 *  - "Today" is the IST date.  Weekly traffic = valid submissions per day for the last 7 IST days.
 *  - Candidates per exam = COUNT(*) of user_ranks grouped by exam_id / exam_slug (real numbers only).
 * Nothing here writes to the database.
 */
import { d1All, d1Batch } from './db';

export type SubCategory = 'VALID' | 'INVALID' | 'TCS' | 'CBEXAMS';
export const SUB_CATEGORIES: SubCategory[] = ['VALID', 'INVALID', 'TCS', 'CBEXAMS'];
const CAT_KEYWORDS: Record<SubCategory, string[]> = { VALID: [], INVALID: [], TCS: ['digialm', 'tcs'], CBEXAMS: ['cbexam', 'cbe'] };

export function istDate(offsetDays = 0): string {
  return new Date(Date.now() + 5.5 * 3600 * 1000 + offsetDays * 86400 * 1000).toISOString().slice(0, 10);
}
const isIsoDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

function whereFor(cat: SubCategory, date: string, search: string): { sql: string; params: unknown[] } {
  const parts: string[] = []; const params: unknown[] = [];
  if (date && isIsoDate(date)) { parts.push('DATE(created_at) = ?'); params.push(date); }
  const catKw = CAT_KEYWORDS[cat];
  if (catKw.length) { parts.push('(' + catKw.map(() => 'url LIKE ?').join(' OR ') + ')'); catKw.forEach(k => params.push(`%${k}%`)); }
  let kws = search.split(',').map(s => s.trim()).filter(Boolean).slice(0, 8);
  if (kws.length === 1 && /^(tcs|tcsion)$/i.test(kws[0])) kws = ['digialm', 'tcs', 'tcsion'];
  else if (kws.length === 1 && /^cbexams?$/i.test(kws[0])) kws = ['cbexam', 'cbe', 'sscexams'];
  if (kws.length) { parts.push('(' + kws.map(() => 'url LIKE ?').join(' OR ') + ')'); kws.forEach(k => params.push(`%${k}%`)); }
  return { sql: parts.length ? `WHERE ${parts.join(' AND ')}` : '', params };
}
const tableFor = (cat: SubCategory) => (cat === 'INVALID' ? 'invalid_answerkey_urls' : 'valid_answerkey_urls');

export interface SubmissionRow { id: number; url: string; created_at: string }
export interface SubmissionPage { category: SubCategory; date: string; search: string; page: number; limit: number; total: number; totalPages: number; rows: SubmissionRow[] }

export async function listSubmissions(opts: { category?: string; date?: string; search?: string; page?: number; limit?: number }): Promise<SubmissionPage> {
  const category = (SUB_CATEGORIES as string[]).includes(String(opts.category || '').toUpperCase()) ? (String(opts.category).toUpperCase() as SubCategory) : 'VALID';
  const date = String(opts.date || '').trim();
  const search = String(opts.search || '').trim().slice(0, 200);
  const limit = Math.min(Math.max(Number(opts.limit) || 30, 1), 100);
  const page = Math.max(Number(opts.page) || 1, 1);
  const w = whereFor(category, date, search);
  const t = tableFor(category);
  const [cnt, rows] = await d1Batch([
    { sql: `SELECT COUNT(*) AS total FROM ${t} ${w.sql}`, params: w.params },
    { sql: `SELECT id, url, created_at FROM ${t} ${w.sql} ORDER BY id DESC LIMIT ? OFFSET ?`, params: [...w.params, limit, (page - 1) * limit] },
  ]);
  const total = Number(cnt[0]?.total || 0);
  return {
    category, date: isIsoDate(date) ? date : '', search, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)),
    rows: rows.map(r => ({ id: Number(r.id), url: String(r.url ?? ''), created_at: String(r.created_at ?? '') })),
  };
}

export interface ActivityData { today: string; valid: number; invalid: number; tcs: number; cbexams: number; week: { date: string; count: number }[] }

/** Dashboard: today's 4 counters + last-7-days valid traffic, in ONE round-trip. */
export async function getActivity(): Promise<ActivityData> {
  const today = istDate(0); const from = istDate(-6);
  const [v, i, tcs, cbe, wk] = await d1Batch([
    { sql: 'SELECT COUNT(*) AS c FROM valid_answerkey_urls WHERE DATE(created_at) = ?', params: [today] },
    { sql: 'SELECT COUNT(*) AS c FROM invalid_answerkey_urls WHERE DATE(created_at) = ?', params: [today] },
    { sql: "SELECT COUNT(*) AS c FROM valid_answerkey_urls WHERE DATE(created_at) = ? AND (url LIKE '%digialm%' OR url LIKE '%tcs%')", params: [today] },
    { sql: "SELECT COUNT(*) AS c FROM valid_answerkey_urls WHERE DATE(created_at) = ? AND (url LIKE '%cbexam%' OR url LIKE '%cbe%')", params: [today] },
    { sql: "SELECT DATE(created_at) AS d, COUNT(*) AS c FROM valid_answerkey_urls WHERE created_at >= ? AND created_at IS NOT NULL AND TRIM(created_at) != '' GROUP BY DATE(created_at)", params: [from] },
  ]);
  const byDay = new Map(wk.map(r => [String(r.d), Number(r.c || 0)]));
  const week = Array.from({ length: 7 }, (_, k) => { const d = istDate(k - 6); return { date: d, count: byDay.get(d) || 0 }; });
  return { today, valid: Number(v[0]?.c || 0), invalid: Number(i[0]?.c || 0), tcs: Number(tcs[0]?.c || 0), cbexams: Number(cbe[0]?.c || 0), week };
}

/** Real number of candidate submissions per exam (keyed by exam id and by slug). */
export async function getExamCandidateCounts(): Promise<Record<string, number>> {
  // same join key as the worker: user_ranks.exam_id matches exams.slug or exams.id
  const rows = await d1All<{ k: string; c: number }>('SELECT exam_id AS k, COUNT(*) AS c FROM user_ranks GROUP BY exam_id');
  const out: Record<string, number> = {};
  for (const r of rows) if (r.k !== null && r.k !== undefined) out[String(r.k)] = (out[String(r.k)] || 0) + Number(r.c || 0);
  return out;
}
