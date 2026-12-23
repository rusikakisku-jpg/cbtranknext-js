export const runtime = 'edge';

/** Pro Pass checkout: GET = is online payment ready; POST action = create | verify | status. */
import { NextResponse } from 'next/server';
import { CouponError } from '../../../typing/_lib/coupons';
import { getSessionUserFromRequest, getTypingD1 } from '../../../typing/_lib/db';
import { getPublicOrigin } from '../../../typing/_lib/email';
import { activeGateway, checkOrder, createPaymentOrder, orderTransaction, PaymentError, verifyPayment } from '../../../typing/_lib/payments';

const json = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/* Order-creation guard: best-effort per account, per edge instance */
const tries = new Map<string, { n: number; reset: number }>();
function limited(userId: string): boolean {
  const now = Date.now();
  if (tries.size > 5000) for (const [k, v] of tries) if (v.reset < now) tries.delete(k);
  const hit = tries.get(userId);
  if (!hit || hit.reset < now) { tries.set(userId, { n: 1, reset: now + 60_000 }); return false; }
  return ++hit.n > 10;
}

export async function GET() {
  const db = getTypingD1();
  const gateway = db ? await activeGateway(db).catch(() => null) : null;
  return json({ ok: true, available: Boolean(gateway), gateway });
}

export async function POST(req: Request) {
  const db = getTypingD1();
  if (!db) return json({ ok: false, error: 'Database connection unavailable.' }, 503);
  const user = await getSessionUserFromRequest(db);
  if (!user) return json({ ok: false, error: 'Please login first.' }, 401);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const orderId = String(body.orderId || '');
  try {
    if (body.action === 'create') {
      if (limited(user.id)) return json({ ok: false, error: 'Too many attempts. Please wait a minute.' }, 429);
      const o = await createPaymentOrder(db, user, {
        planCode: body.planCode, couponCode: body.couponCode, expectedAmount: body.expectedAmount,
        phone: body.phone, method: body.method, origin: getPublicOrigin(req),
      });
      if (!o.alreadyPaid) return json({ ok: true, ...o });
      return json({ ok: true, ...o, paid: true, user: { ...user, plan: 'pro' }, transaction: await orderTransaction(db, o.orderId) });
    }
    if (body.action === 'verify' || body.action === 'status') {
      const paid = body.action === 'verify'
        ? await verifyPayment(db, user.id, { orderId, paymentId: String(body.paymentId || ''), signature: String(body.signature || '') })
        : await checkOrder(db, user.id, orderId);
      if (!paid) return json({ ok: true, paid: false });
      return json({ ok: true, paid: true, user: { ...user, plan: 'pro' }, transaction: await orderTransaction(db, orderId) });
    }
    return json({ ok: false, error: 'Unknown action.' }, 400);
  } catch (e) {
    if (e instanceof PaymentError) return json({ ok: false, error: e.message }, e.status);
    if (e instanceof CouponError) return json({ ok: false, error: e.message }, 400);
    console.error('typing payment failed', e instanceof Error ? e.message : e);
    return json({ ok: false, error: 'Something went wrong. Please try again.' }, 500);
  }
}
