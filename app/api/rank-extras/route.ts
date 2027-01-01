export const runtime = 'edge';

/**
 * State / zone rank, post + category rank and estimated normalized marks for the rank page.
 * READ-ONLY: one SELECT that returns counts, never candidate details.
 * Uses the same exam group as the API's /live_rank, so the totals agree with the Overall Rank.
 */
import { NextResponse } from 'next/server';
import { getD1 } from '../../admin/_lib/env';
import { computeRankExtras, type MarksGroup } from '../../utils/rankExtras';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const str = (key: string, max = 200) => String(body?.[key] ?? '').trim().slice(0, max);
    const examId = str('examId');
    const examSlug = str('examSlug') === 'general' ? '' : str('examSlug');
    const state = str('state').toLowerCase();
    const subType = str('sub_type', 500).toLowerCase();
    const category = str('category').toLowerCase();
    const userId = str('userId').toLowerCase();
    const url = str('url', 2000);
    const marks = Number(body?.totalMarks);
    if ((!examId && !examSlug) || body?.totalMarks === null || !Number.isFinite(marks)) {
      return NextResponse.json({ success: false }, { status: 400 });
    }
    const db = getD1();
    if (!db) return NextResponse.json({ success: false }, { status: 503 });

    const load = async (where: string, params: string[]) => {
      // The candidate's own saved row is left out and added again with the current marks.
      const notMe = userId ? "LOWER(TRIM(COALESCE(user_id, ''))) != ?" : "COALESCE(url, '') != ?";
      const res = await db.prepare(`
        SELECT TRIM(exam_date) AS exam_date, TRIM(exam_time) AS exam_time, CAST(total_marks AS REAL) AS marks,
               COALESCE(LOWER(TRIM(location)) = ?, 0) AS same_state,
               ${subType ? 'COALESCE(LOWER(TRIM(sub_type)) = ?, 0)' : '1'} AS same_type,
               COALESCE(LOWER(TRIM(category)) = ?, 0) AS same_category,
               COUNT(*) AS n
        FROM user_ranks
        WHERE ${where} AND ${notMe} AND total_marks IS NOT NULL
        GROUP BY 1, 2, 3, 4, 5, 6`)
        .bind(state, ...(subType ? [subType] : []), category, ...params, userId || url)
        .all();
      return (res.results || []) as unknown as MarksGroup[];
    };

    let rows: MarksGroup[];
    if (examId && examSlug) {
      rows = await load("(exam_id = ? OR (exam_slug = ? AND (exam_id IS NULL OR exam_id = '')))", [examId, examSlug]);
      if (!rows.length) rows = await load('exam_slug = ?', [examSlug]);
    } else {
      rows = await load(examId ? 'exam_id = ?' : 'exam_slug = ?', [examId || examSlug]);
    }

    const data = computeRankExtras(rows, {
      examDate: str('examDate'), examTime: str('examTime'), marks, hasState: state !== '',
      hasPostCategory: subType !== '' && category !== '',
    });
    return NextResponse.json({ success: true, data }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
