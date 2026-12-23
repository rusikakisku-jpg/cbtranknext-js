export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  ensureTypingSchema,
  getSessionUserFromRequest,
  getTypingD1,
  mapTransactionRow,
  mapUserRow,
} from '../../../typing/_lib/db';
import { CouponError, quoteCoupon, redeemCoupon } from '../../../typing/_lib/coupons';
import { listUserOrders } from '../../../typing/_lib/payments';
import { PLAN_CATALOG } from '../../../typing/_lib/plans';

export type PlanCatalogCode = keyof typeof PLAN_CATALOG;

/* Coupon guessing guard: best-effort per account, per edge instance */
const COUPON_TRIES_PER_MIN = 15;
const couponTries = new Map<string, { n: number; reset: number }>();
function couponLimited(userId: string): boolean {
  const now = Date.now();
  if (couponTries.size > 5000) for (const [k, v] of couponTries) if (v.reset < now) couponTries.delete(k);
  const hit = couponTries.get(userId);
  if (!hit || hit.reset < now) {
    couponTries.set(userId, { n: 1, reset: now + 60_000 });
    return false;
  }
  hit.n++;
  return hit.n > COUPON_TRIES_PER_MIN;
}

export async function GET() {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: true, transactions: [] });
  }

  const user = await getSessionUserFromRequest(db);
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  try {
    await ensureTypingSchema(db);
    const res = await db
      .prepare(
        `SELECT id, plan_code, plan_name, amount_inr, currency, payment_method, status, reference_id, valid_until, created_at
         FROM typing_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1000`
      )
      .bind(user.id)
      .all();

    return NextResponse.json({
      ok: true,
      transactions: (res.results || []).map(mapTransactionRow),
      orders: await listUserOrders(db, user.id).catch(() => []),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to fetch transaction history.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database connection unavailable.' }, { status: 503 });
  }

  const user = await getSessionUserFromRequest(db);
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Please login first.' }, { status: 401 });
  }

  let body: { planCode?: string; couponCode?: string; quoteOnly?: boolean; expectedAmount?: number } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
  }

  // Coupon price preview (writes nothing)
  if (body.quoteOnly) {
    if (couponLimited(user.id)) {
      return NextResponse.json({ ok: false, error: 'Too many coupon attempts. Please wait a minute.' }, { status: 429 });
    }
    try {
      await ensureTypingSchema(db);
      return NextResponse.json({ ok: true, coupon: await quoteCoupon(db, user.id, body.couponCode, PLAN_CATALOG) });
    } catch (err) {
      if (err instanceof CouponError) return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
      return NextResponse.json({ ok: false, error: 'Unable to check this coupon right now.' }, { status: 500 });
    }
  }

  const code = String(body.planCode || '') as PlanCatalogCode;
  const spec = PLAN_CATALOG[code];
  if (!spec) {
    return NextResponse.json({ ok: false, error: 'Invalid plan selected.' }, { status: 400 });
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const validUntil = spec.daysValid > 0
    ? new Date(now.getTime() + spec.daysValid * 24 * 60 * 60 * 1000).toISOString()
    : '';
  const txId = `txn_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  const refId = `CBT${now.getFullYear()}${crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`;
  const method = spec.amountInr > 0 ? 'Preview Checkout (Trial)' : 'Free Tier Switch';

  // Purchase with a coupon — separate atomic path; purchases without a coupon continue below unchanged
  if (body.couponCode) {
    if (couponLimited(user.id)) {
      return NextResponse.json({ ok: false, error: 'Too many coupon attempts. Please wait a minute.' }, { status: 429 });
    }
    if (user.plan === 'pro') {
      return NextResponse.json({ ok: false, error: 'Your Pro Pass is already active.' }, { status: 409 });
    }
    try {
      await ensureTypingSchema(db);
      const r = await redeemCoupon(db, {
        userId: user.id,
        rawCode: body.couponCode,
        planCode: code,
        spec,
        expectedAmount: typeof body.expectedAmount === 'number' ? body.expectedAmount : undefined,
        txId,
        refId,
        validUntil,
        nowIso,
      });
      return NextResponse.json({
        ok: true,
        user: { ...user, plan: spec.planTier },
        transaction: {
          id: txId,
          planCode: code,
          planName: spec.name,
          amountInr: r.quote.finalAmount,
          currency: 'INR',
          paymentMethod: r.paymentMethod,
          status: 'completed',
          referenceId: refId,
          validUntil,
          createdAt: nowIso,
        },
      });
    } catch (err) {
      if (err instanceof CouponError) return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
      return NextResponse.json({ ok: false, error: 'Unable to activate the plan right now.' }, { status: 500 });
    }
  }

  // Paid plans are activated only by a confirmed payment (see /api/typing/payments)
  if (spec.amountInr > 0) {
    return NextResponse.json({ ok: false, error: 'Please complete the payment on the checkout page.' }, { status: 402 });
  }

  try {
    await ensureTypingSchema(db);
    const statements = [
      db
        .prepare(
          `INSERT INTO typing_transactions (
            id, user_id, plan_code, plan_name, amount_inr, currency, payment_method, status, reference_id, valid_until, created_at
          ) VALUES (?, ?, ?, ?, ?, 'INR', ?, 'completed', ?, ?, ?)`
        )
        .bind(txId, user.id, code, spec.name, spec.amountInr, method, refId, validUntil, nowIso),
      db
        .prepare('UPDATE typing_users SET plan = ?, updated_at = ? WHERE id = ?')
        .bind(spec.planTier, nowIso, user.id),
    ];

    if (typeof db.batch === 'function') {
      await db.batch(statements);
    } else {
      for (const st of statements) await st.run();
    }

    const updatedRes = await db
      .prepare('SELECT id, name, email, plan, target_exam, daily_goal_wpm, email_verified, created_at FROM typing_users WHERE id = ? LIMIT 1')
      .bind(user.id)
      .all();
    const updatedUser = updatedRes.results?.[0]
      ? mapUserRow(updatedRes.results[0])
      : { ...user, plan: spec.planTier };

    return NextResponse.json({
      ok: true,
      user: updatedUser,
      transaction: {
        id: txId,
        planCode: code,
        planName: spec.name,
        amountInr: spec.amountInr,
        currency: 'INR',
        paymentMethod: method,
        status: 'completed',
        referenceId: refId,
        validUntil,
        createdAt: nowIso,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to record transaction.' },
      { status: 500 }
    );
  }
}
