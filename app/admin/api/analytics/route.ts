/** GET /api/analytics?exam_id=… — same JSON as the analytics worker's ?format=json (admin session required). */
import { NextResponse } from 'next/server';
import { guard, errMsg } from '../../_lib/http';
import { getStrictExamAnalytics } from '../../_lib/analytics';

export const runtime = 'edge';

export async function GET(req: Request) {
  const denied = await guard(req); if (denied) return denied;
  const id = (new URL(req.url).searchParams.get('exam_id') || '').trim();
  const headers = { 'Cache-Control': 'no-store' };
  if (!id) return NextResponse.json({ status: 'error', message: "Missing 'exam_id' query parameter." }, { status: 400, headers });
  try {
    const data = await getStrictExamAnalytics(id);
    if (!data.matched) return NextResponse.json({ status: 'not_found', message: `No candidate records found strictly matching exam_id: '${id}' in user_ranks or ssc_cbe_users_ranks.`, query: id }, { status: 404, headers });
    return NextResponse.json(data, { headers });
  } catch (e) {
    return NextResponse.json({ status: 'error', message: errMsg(e) }, { status: 500, headers });
  }
}
