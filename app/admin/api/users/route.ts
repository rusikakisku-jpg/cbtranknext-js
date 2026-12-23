export const runtime = 'edge';

/** Admin API for the Typing Users page (login required, read only). */
import { NextResponse } from 'next/server';
import { errMsg, guard } from '../../_lib/http';
import { listUsers, userDetail, userStats } from '../../_lib/typing-users';

const headers = { 'Cache-Control': 'no-store' };

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const sp = new URL(req.url).searchParams;
    const id = sp.get('id');
    if (id !== null) {
      if (!/^[\w-]{1,80}$/.test(id)) return NextResponse.json({ ok: false, error: 'Invalid user id.' }, { status: 400, headers });
      return NextResponse.json({ ok: true, ...(await userDetail(id)) }, { headers });
    }
    const page = Number(sp.get('page'));
    const [stats, list] = await Promise.all([
      userStats(),
      listUsers({ q: sp.get('q') || '', status: sp.get('status') || '', page: Number.isInteger(page) ? page : 1 }),
    ]);
    return NextResponse.json({ ok: true, stats, ...list }, { headers });
  } catch (e) {
    return NextResponse.json({ ok: false, error: errMsg(e) }, { status: 500, headers });
  }
}
