export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  ensureTypingSchema,
  getSessionUserFromRequest,
  getTypingD1,
  mapTransactionRow,
  mapUserRow,
} from '../../../typing/_lib/db';

const PLAN_CATALOG = {
  free: {
    planTier: 'free' as const,
    name: 'Free Forever Plan',
    amountInr: 0,
    daysValid: 0,
  },
  pro_quarterly: {
    planTier: 'pro' as const,
    name: 'Pro Pass Quarterly (3 Months)',
    amountInr: 249,
    daysValid: 90,
  },
  pro_annual: {
    planTier: 'pro' as const,
    name: 'Pro Pass Annual (12 Months)',
    amountInr: 499,
    daysValid: 365,
  },
};

export type PlanCatalogCode = keyof typeof PLAN_CATALOG;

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
         FROM typing_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`
      )
      .bind(user.id)
      .all();

    return NextResponse.json({
      ok: true,
      transactions: (res.results || []).map(mapTransactionRow),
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

  let body: { planCode?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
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
  const refId = `CBT${now.getFullYear()}${Math.floor(100000 + Math.random() * 900000)}`;
  const method = spec.amountInr > 0 ? 'Preview Checkout (Trial)' : 'Free Tier Switch';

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
