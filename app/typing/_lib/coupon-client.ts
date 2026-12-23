'use client';
/** Browser helpers for coupon codes on /typing/pricing. The server always decides the final price. */
import { setLocalTypingSession, type TypingTransactionRecord, type TypingUser } from './auth';

export interface CouponQuoteView {
  planCode: string;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
}
export interface AppliedCoupon {
  code: string;
  description: string;
  quotes: CouponQuoteView[];
}

async function post(body: Record<string, unknown>) {
  const res = await fetch('/api/typing/transactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok && json.ok === true, json, error: String(json.error || 'Something went wrong. Please try again.') };
}

export async function applyTypingCoupon(code: string): Promise<{ ok: true; coupon: AppliedCoupon } | { ok: false; error: string }> {
  try {
    const r = await post({ couponCode: code, quoteOnly: true });
    if (!r.ok) return { ok: false, error: r.error };
    return { ok: true, coupon: r.json.coupon as AppliedCoupon };
  } catch {
    return { ok: false, error: 'Network error while checking the coupon.' };
  }
}

export async function purchaseWithCoupon(
  planCode: string,
  couponCode: string,
  expectedAmount: number
): Promise<{ ok: true; user: TypingUser; transaction: TypingTransactionRecord } | { ok: false; error: string }> {
  try {
    const r = await post({ planCode, couponCode, expectedAmount });
    if (!r.ok || !r.json.user || !r.json.transaction) return { ok: false, error: r.error };
    const user = r.json.user as TypingUser;
    setLocalTypingSession(user);
    return { ok: true, user, transaction: r.json.transaction as TypingTransactionRecord };
  } catch {
    return { ok: false, error: 'Network error while activating the plan.' };
  }
}
