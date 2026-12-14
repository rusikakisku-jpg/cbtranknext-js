/**
 * /api/recalc (admin session required)
 *   GET  ?kind=stats | ?kind=list&exam_id=&filter=&limit=&offset=
 *   POST _action=process (user_id, url, exam_id, marks_right, marks_wrong) → calculate + update ONE row
 */
import { NextResponse } from 'next/server';
import { guard, errMsg, field } from '../../_lib/http';
import { getRecalcStats, listRecalc, processSingle } from '../../_lib/recalc';

export const runtime = 'edge';
const headers = { 'Cache-Control': 'no-store' };
const tableErr = (e: unknown) => { const m = errMsg(e); return /no such table/i.test(m) ? `Table not found in D1 (${m.replace(/^.*no such table:\s*/i, '')})` : m; };

export async function GET(req: Request) {
  const denied = await guard(req); if (denied) return denied;
  const q = new URL(req.url).searchParams;
  try {
    if ((q.get('kind') || 'stats') === 'stats') return NextResponse.json({ success: true, ...(await getRecalcStats()) }, { headers });
    const records = await listRecalc(q.get('exam_id') || '', q.get('filter') || 'all', Number(q.get('limit') || 2000), Number(q.get('offset') || 0));
    return NextResponse.json({ success: true, count: records.length, records }, { headers });
  } catch (e) { return NextResponse.json({ success: false, error: tableErr(e) }, { status: 400, headers }); }
}

export async function POST(req: Request) {
  const denied = await guard(req); if (denied) return denied;
  const fd = await req.formData();
  if (field(fd, '_action') !== 'process') return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400, headers });
  const user_id = field(fd, 'user_id'), url = field(fd, 'url');
  try {
    return NextResponse.json(await processSingle({ user_id, url, exam_id: field(fd, 'exam_id'), marks_right: field(fd, 'marks_right'), marks_wrong: field(fd, 'marks_wrong') }), { headers });
  } catch (e) {
    // 200 + success:false so the batch loop keeps going (same as the worker)
    return NextResponse.json({ success: false, user_id, url, error: tableErr(e) }, { headers });
  }
}
