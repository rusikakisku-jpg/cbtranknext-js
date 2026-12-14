/**
 * Bulk Re-calculator & Subject Updater for `user_ranks_clean` — same logic as the worker:
 *  - stats: total / missing subject / with subject / per-exam counts
 *  - list:  user_id, url, … FROM user_ranks_clean [exam_id = ?] [missing_subject | missing_marks] ORDER BY rowid LIMIT/OFFSET
 *  - process one row: GET {calculator}?url=…&marks_right=…&marks_wrong=… → score_summary.marks_obtained,
 *    candidate_info.Subject → UPDATE user_ranks_clean SET total_marks = ?, subject = ?
 *    WHERE user_id = ? AND url = ? [AND exam_id = ?]
 * Only reachable through the logged-in admin API (the worker's endpoints had no auth).
 */
import { d1All, d1Batch } from './db';
import { getD1, getAdminVar } from './env';

export const DEFAULT_CALC_API = 'https://digialm1.cbtrank.online/api/v12/calculate';
export type RecalcFilter = 'all' | 'missing_subject' | 'missing_marks';

export async function getRecalcStats() {
  const [t, m, ex] = await d1Batch([
    { sql: 'SELECT COUNT(*) as cnt FROM user_ranks_clean' },
    { sql: "SELECT COUNT(*) as cnt FROM user_ranks_clean WHERE subject IS NULL OR subject = ''" },
    { sql: 'SELECT exam_id, COUNT(*) as cnt FROM user_ranks_clean GROUP BY exam_id ORDER BY cnt DESC' },
  ]);
  const total = Number(t[0]?.cnt || 0), missing = Number(m[0]?.cnt || 0);
  return { total_candidates: total, missing_subject_count: missing, with_subject_count: total - missing, exams: ex.map(r => ({ exam_id: String(r.exam_id ?? ''), cnt: Number(r.cnt || 0) })) };
}

export interface RecalcRow { user_id: string; url: string; paper_language: string; exam_date: string; exam_time: string; exam_id: string; gender: string; category: string; location: string; subject: string; total_marks: number | null }

export async function listRecalc(examId: string, filter: string, limit = 2000, offset = 0): Promise<RecalcRow[]> {
  const where: string[] = []; const params: unknown[] = [];
  if (examId.trim()) { where.push('exam_id = ?'); params.push(examId.trim()); }
  if (filter === 'missing_subject') where.push("(subject IS NULL OR subject = '')");
  else if (filter === 'missing_marks') where.push('(total_marks IS NULL OR total_marks = 0)');
  params.push(Math.min(Math.max(limit, 1), 5000), Math.max(offset, 0));
  const rows = await d1All(`SELECT user_id, url, paper_language, exam_date, exam_time, exam_id, gender, category, location, subject, total_marks
    FROM user_ranks_clean ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY rowid ASC LIMIT ? OFFSET ?`, params);
  const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));
  return rows.map(r => ({
    user_id: s(r.user_id), url: s(r.url), paper_language: s(r.paper_language), exam_date: s(r.exam_date), exam_time: s(r.exam_time),
    exam_id: s(r.exam_id), gender: s(r.gender), category: s(r.category), location: s(r.location), subject: s(r.subject),
    total_marks: r.total_marks === null || r.total_marks === undefined ? null : Number(r.total_marks),
  }));
}

export interface ProcessInput { user_id: string; url: string; exam_id?: string; marks_right?: string; marks_wrong?: string }

export async function processSingle(inp: ProcessInput) {
  // exact stored values are used in WHERE (like the worker) — trimming could miss the row
  const userId = String(inp.user_id ?? ''), url = String(inp.url ?? ''), examId = String(inp.exam_id ?? '');
  if (!userId.trim() || !url.trim()) throw new Error("Missing required 'url' or 'user_id'");
  if (!/^https?:\/\//i.test(url.trim())) throw new Error('Only http(s) answer-sheet URLs can be calculated');
  const mr = inp.marks_right !== undefined && String(inp.marks_right).trim() !== '' ? String(inp.marks_right).trim() : '1';
  const mw = inp.marks_wrong !== undefined && String(inp.marks_wrong).trim() !== '' ? String(inp.marks_wrong).trim() : '0';
  if (!/^-?\d+(\.\d+)?$/.test(mr) || !/^-?\d+(\.\d+)?$/.test(mw)) throw new Error('Marks must be numbers');

  const api = getAdminVar('RECALC_API_URL') || DEFAULT_CALC_API;
  const calcUrl = `${api}?url=${encodeURIComponent(url.trim())}&marks_right=${encodeURIComponent(mr)}&marks_wrong=${encodeURIComponent(mw)}`;
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 30000);
  let data: Record<string, unknown>;
  try {
    const res = await fetch(calcUrl, { headers: { 'User-Agent': 'CBTRank-Batch-Updater/1.0', Accept: 'application/json' }, signal: ctrl.signal });
    if (!res.ok) throw new Error(`Calculator API responded with HTTP status ${res.status}`);
    data = await res.json() as Record<string, unknown>;
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') throw new Error('Calculator API timed out (30s)');
    throw e;
  } finally { clearTimeout(timer); }
  if (!data.success && data.error) throw new Error(String(data.error || 'Calculator API returned failure'));

  const sum = (data.score_summary || {}) as Record<string, unknown>;
  const info = (data.candidate_info || {}) as Record<string, unknown>;
  const rawMarks = sum.marks_obtained;
  const newMarks = rawMarks !== undefined && rawMarks !== null && String(rawMarks).trim() !== '' && Number.isFinite(Number(rawMarks)) ? Number(rawMarks) : null;
  if (newMarks === null) throw new Error('Could not extract marks_obtained from calculator response');
  const newSubject = String(info.Subject ?? info['Subject'] ?? '');

  const db = getD1(); if (!db) throw new Error("Cloudflare D1 binding 'DB' is not available.");
  const sql = examId.trim()
    ? 'UPDATE user_ranks_clean SET total_marks = ?, subject = ? WHERE user_id = ? AND url = ? AND exam_id = ?'
    : 'UPDATE user_ranks_clean SET total_marks = ?, subject = ? WHERE user_id = ? AND url = ?';
  const params = examId.trim() ? [newMarks, newSubject, userId, url, examId] : [newMarks, newSubject, userId, url];
  const r = await db.prepare(sql).bind(...params).run() as { meta?: { changes?: number } };
  return {
    success: true, user_id: userId, url, candidate_name: String(info['Participant Name'] ?? ''), new_marks: newMarks, new_subject: newSubject,
    test_date: String(info['Test Date'] ?? ''), test_time: String(info['Test Time'] ?? ''), rows_updated: Number(r?.meta?.changes ?? 0),
  };
}
