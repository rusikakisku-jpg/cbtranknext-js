/** GET /api/shifts?exam_id=… → shifts + languages + candidate URLs (admin session required, read-only). */
import { NextResponse } from 'next/server';
import { guard, errMsg } from '../../_lib/http';
import { getExamShifts } from '../../_lib/shifts';

export const runtime = 'edge';

export async function GET(req: Request) {
  const denied = await guard(req); if (denied) return denied;
  const q = new URL(req.url).searchParams;
  const examId = (q.get('exam_id') || q.get('id') || '').trim().slice(0, 120);
  const headers = { 'Cache-Control': 'no-store' };
  if (!examId) return NextResponse.json({ success: false, error: 'Missing exam_id parameter.' }, { status: 400, headers });
  try { return NextResponse.json(await getExamShifts(examId), { headers }); }
  catch (e) {
    const m = errMsg(e);
    return NextResponse.json({ success: false, error: /no such table/i.test(m) ? "Table 'user_ranks' not found in D1" : m }, { status: 500, headers });
  }
}
