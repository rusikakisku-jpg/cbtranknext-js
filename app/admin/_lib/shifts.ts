/**
 * Exam Shifts & Answer Key URL Explorer — READ-ONLY port of the shifts worker.
 * STRICT exact match on user_ranks.exam_id (a parameter, never string-built SQL).
 * Groups rows by (date, time) → shift with its languages and the first URL per language,
 * collects all distinct candidate URLs serial-wise (same order as the worker).
 */
import { d1All } from './db';

export interface ShiftRow { exam_date: string; exam_time: string; languages: string[]; first_url_by_lang: Record<string, string> }
export interface CandidateUrl { serial_no: number; exam_date: string; exam_time: string; paper_language: string; user_id: string; url: string }
export interface ShiftsData {
  success: true; exam_id: string; match_type: 'STRICT_EXACT_MATCH'; table: 'user_ranks';
  total_shifts: number; total_dates: number; total_languages: number; total_candidate_urls: number;
  all_languages: string[]; dates: string[]; shifts: ShiftRow[]; candidate_urls: CandidateUrl[];
}

export async function getExamShifts(examIdRaw: string): Promise<ShiftsData> {
  const examId = String(examIdRaw || '').trim();
  const rows = await d1All<Record<string, unknown>>(`
    SELECT TRIM(exam_date) AS exam_date, TRIM(exam_time) AS exam_time, TRIM(paper_language) AS paper_language,
           TRIM(url) AS url, TRIM(user_id) AS user_id
    FROM user_ranks
    WHERE exam_id = ?
      AND exam_date IS NOT NULL AND TRIM(exam_date) != '' AND LOWER(exam_date) != 'null'
      AND exam_time IS NOT NULL AND TRIM(exam_time) != '' AND LOWER(exam_time) != 'null'
    ORDER BY exam_date ASC, exam_time ASC, paper_language ASC`, [examId]);

  const s = (v: unknown) => (v === null || v === undefined ? '' : String(v)).trim();
  const shiftMap = new Map<string, ShiftRow>();
  const allLangs: string[] = [];
  const dateSet = new Set<string>();
  const candidates: CandidateUrl[] = [];
  const seenUrls = new Set<string>();

  for (const r of rows) {
    const d = s(r.exam_date), t = s(r.exam_time);
    const lang = s(r.paper_language) || 'Unknown';
    const url = s(r.url), userId = s(r.user_id);
    if (!d || !t || d.toLowerCase() === 'null' || t.toLowerCase() === 'null') continue;
    const key = `${d}___${t}`;
    let sh = shiftMap.get(key);
    if (!sh) { sh = { exam_date: d, exam_time: t, languages: [], first_url_by_lang: {} }; shiftMap.set(key, sh); dateSet.add(d); }
    if (lang && lang.toLowerCase() !== 'null') {
      const low = lang.toLowerCase();
      if (!sh.languages.some(l => l.toLowerCase() === low)) sh.languages.push(lang);
      if (!sh.first_url_by_lang[lang] && url) sh.first_url_by_lang[lang] = url;
      if (!allLangs.some(l => l.toLowerCase() === low)) allLangs.push(lang);
    }
    if (url && url.toLowerCase() !== 'null' && !seenUrls.has(url)) {
      seenUrls.add(url);
      candidates.push({ serial_no: candidates.length + 1, exam_date: d, exam_time: t, paper_language: lang, user_id: userId, url });
    }
  }
  const shifts = Array.from(shiftMap.values()).map(x => ({ ...x, languages: [...x.languages].sort((a, b) => a.localeCompare(b)) }));
  const dates = Array.from(dateSet).sort();
  const languages = [...allLangs].sort((a, b) => a.localeCompare(b));
  return {
    success: true, exam_id: examId, match_type: 'STRICT_EXACT_MATCH', table: 'user_ranks',
    total_shifts: shifts.length, total_dates: dates.length, total_languages: languages.length, total_candidate_urls: candidates.length,
    all_languages: languages, dates, shifts, candidate_urls: candidates,
  };
}
