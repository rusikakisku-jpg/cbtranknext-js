/**
 * GET /api/submissions (admin session required, read-only)
 *   ?kind=list&category=VALID|INVALID|TCS|CBEXAMS&date=YYYY-MM-DD&search=&page=
 *   ?kind=activity      → today's counters + 7-day traffic (dashboard)
 *   ?kind=exam_counts   → candidates submitted per exam (user_ranks)
 */
import { NextResponse } from 'next/server';
import { guard, errMsg } from '../../_lib/http';
import { listSubmissions, getActivity, getExamCandidateCounts } from '../../_lib/submissions';

export const runtime = 'edge';

export async function GET(req: Request) {
  const denied = await guard(req); if (denied) return denied;
  const q = new URL(req.url).searchParams;
  const kind = q.get('kind') || 'list';
  const headers = { 'Cache-Control': 'no-store' };
  try {
    if (kind === 'activity') return NextResponse.json({ ok: true, ...(await getActivity()) }, { headers });
    if (kind === 'exam_counts') return NextResponse.json({ ok: true, counts: await getExamCandidateCounts() }, { headers });
    const data = await listSubmissions({
      category: q.get('category') || 'VALID', date: q.get('date') || '', search: q.get('search') || '', page: Number(q.get('page') || 1),
    });
    return NextResponse.json({ ok: true, ...data }, { headers });
  } catch (e) {
    const msg = errMsg(e);
    const missing = /no such table/i.test(msg);
    return NextResponse.json({ error: missing ? `Table not found in D1 (${msg.replace(/^.*no such table:\s*/i, '')})` : msg }, { status: missing ? 404 : 400, headers });
  }
}
