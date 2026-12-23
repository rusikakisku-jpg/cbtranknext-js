export const runtime = 'edge';

/** Admin API for /typing coupon codes (login required). */
import { NextResponse } from 'next/server';
import { deleteCoupon, listCoupons, listRedemptions, saveCoupon, setCouponActive } from '../../_lib/coupons';
import { errMsg, guard } from '../../_lib/http';

const headers = { 'Cache-Control': 'no-store' };
const parseId = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new Error('Invalid coupon id.');
  return n;
};

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const uses = new URL(req.url).searchParams.get('uses');
    if (uses) return NextResponse.json({ ok: true, redemptions: await listRedemptions(parseId(uses)) }, { headers });
    return NextResponse.json({ ok: true, coupons: await listCoupons() }, { headers });
  } catch (e) {
    return NextResponse.json({ ok: false, error: errMsg(e) }, { status: 500, headers });
  }
}

export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    switch (body.action) {
      case 'create': await saveCoupon(null, body); break;
      case 'update': await saveCoupon(parseId(body.id), body); break;
      case 'toggle': await setCouponActive(parseId(body.id), body.isActive === true); break;
      case 'delete': await deleteCoupon(parseId(body.id)); break;
      default: return NextResponse.json({ ok: false, error: 'Unknown action.' }, { status: 400, headers });
    }
    return NextResponse.json({ ok: true }, { headers });
  } catch (e) {
    return NextResponse.json({ ok: false, error: errMsg(e) }, { status: 400, headers });
  }
}
