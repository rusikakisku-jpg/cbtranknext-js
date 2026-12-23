/**
 * Coupon codes for /typing Pro Pass (server only).
 * Uses its OWN tables (`typing_coupons`, `typing_coupon_redemptions`), created on first use;
 * no existing table is altered. Shared by the checkout API and the admin panel.
 *
 * All dates are stored as ISO UTC strings ('' = no limit), so string comparison works in SQL.
 */
import type { D1DatabaseLike } from './db';

export type CouponDiscountType = 'percent' | 'flat';
export type CouponPlanScope = 'all' | 'pro_quarterly' | 'pro_annual';
export const COUPON_PLAN_SCOPES: readonly CouponPlanScope[] = ['all', 'pro_quarterly', 'pro_annual'];

export interface TypingCoupon {
  id: number;
  code: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: number;
  /** Highest discount in ₹ for percent coupons (0 = no cap) */
  maxDiscount: number;
  planScope: CouponPlanScope;
  startsAt: string;
  expiresAt: string;
  /** Total uses allowed (0 = unlimited) */
  maxUses: number;
  /** Uses allowed per account (0 = unlimited) */
  perUserLimit: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CouponPlanSpec {
  planTier: 'free' | 'pro';
  name: string;
  amountInr: number;
  daysValid: number;
}

export interface CouponQuote {
  planCode: string;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
}

export class CouponError extends Error {}

let schemaReady = false;
export async function ensureCouponSchema(db: D1DatabaseLike): Promise<void> {
  if (schemaReady) return;
  const sql = [
    `CREATE TABLE IF NOT EXISTS typing_coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      discount_type TEXT NOT NULL,
      discount_value INTEGER NOT NULL,
      max_discount INTEGER NOT NULL DEFAULT 0,
      plan_scope TEXT NOT NULL DEFAULT 'all',
      starts_at TEXT NOT NULL DEFAULT '',
      expires_at TEXT NOT NULL DEFAULT '',
      max_uses INTEGER NOT NULL DEFAULT 0,
      per_user_limit INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS typing_coupon_redemptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      coupon_id INTEGER NOT NULL,
      coupon_code TEXT NOT NULL,
      user_id TEXT NOT NULL,
      transaction_id TEXT NOT NULL UNIQUE,
      plan_code TEXT NOT NULL,
      original_amount INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL,
      final_amount INTEGER NOT NULL,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_typing_coupon_red_coupon ON typing_coupon_redemptions(coupon_id, user_id)`,
  ];
  if (typeof db.batch === 'function') await db.batch(sql.map(s => db.prepare(s)));
  else for (const s of sql) await db.prepare(s).run();
  schemaReady = true;
}

export function normalizeCouponCode(raw: unknown): string {
  return String(raw ?? '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 40);
}

export function isValidCouponCode(code: string): boolean {
  return /^[A-Z0-9_-]{3,24}$/.test(code);
}

export function mapCouponRow(r: Record<string, unknown>): TypingCoupon {
  const scope = String(r.plan_scope || 'all') as CouponPlanScope;
  return {
    id: Number(r.id || 0),
    code: String(r.code || ''),
    description: String(r.description || ''),
    discountType: r.discount_type === 'flat' ? 'flat' : 'percent',
    discountValue: Number(r.discount_value || 0),
    maxDiscount: Number(r.max_discount || 0),
    planScope: COUPON_PLAN_SCOPES.includes(scope) ? scope : 'all',
    startsAt: String(r.starts_at || ''),
    expiresAt: String(r.expires_at || ''),
    maxUses: Number(r.max_uses || 0),
    perUserLimit: Number(r.per_user_limit ?? 1),
    isActive: Number(r.is_active || 0) === 1,
    createdAt: String(r.created_at || ''),
    updatedAt: String(r.updated_at || ''),
  };
}

/** Whole-rupee discount; never more than the plan price. */
export function computeQuote(c: TypingCoupon, planCode: string, amountInr: number): CouponQuote {
  let discount = c.discountType === 'flat' ? c.discountValue : Math.round((amountInr * c.discountValue) / 100);
  if (c.discountType === 'percent' && c.maxDiscount > 0) discount = Math.min(discount, c.maxDiscount);
  discount = Math.max(0, Math.min(amountInr, Math.floor(discount)));
  return { planCode, originalAmount: amountInr, discountAmount: discount, finalAmount: amountInr - discount };
}

const scopeAllows = (c: TypingCoupon, planCode: string) => c.planScope === 'all' || c.planScope === planCode;

/** Loads a coupon and throws a student-friendly CouponError when this user cannot use it now. */
async function loadUsableCoupon(db: D1DatabaseLike, userId: string, rawCode: unknown): Promise<TypingCoupon> {
  const code = normalizeCouponCode(rawCode);
  if (!code) throw new CouponError('Please enter a coupon code.');
  if (!isValidCouponCode(code)) throw new CouponError('This coupon code is not valid.');
  await ensureCouponSchema(db);
  const res = await db
    .prepare(
      `SELECT c.*,
         (SELECT COUNT(*) FROM typing_coupon_redemptions r WHERE r.coupon_id = c.id) AS used_total,
         (SELECT COUNT(*) FROM typing_coupon_redemptions r WHERE r.coupon_id = c.id AND r.user_id = ?) AS used_by_user
       FROM typing_coupons c WHERE c.code = ? LIMIT 1`
    )
    .bind(userId, code)
    .all();
  const row = res.results?.[0];
  if (!row) throw new CouponError('This coupon code is not valid.');
  const c = mapCouponRow(row);
  const now = new Date().toISOString();
  if (!c.isActive) throw new CouponError('This coupon is not active.');
  if (c.startsAt && c.startsAt > now) throw new CouponError('This coupon has not started yet.');
  if (c.expiresAt && c.expiresAt <= now) throw new CouponError('This coupon has expired.');
  if (c.maxUses > 0 && Number(row.used_total || 0) >= c.maxUses) throw new CouponError('This coupon has reached its usage limit.');
  if (c.perUserLimit > 0 && Number(row.used_by_user || 0) >= c.perUserLimit) throw new CouponError('You have already used this coupon.');
  return c;
}

/** Price preview for every paid plan the coupon covers. Writes nothing. */
export async function quoteCoupon(
  db: D1DatabaseLike,
  userId: string,
  rawCode: unknown,
  catalog: Record<string, CouponPlanSpec>
): Promise<{ code: string; description: string; quotes: CouponQuote[] }> {
  const c = await loadUsableCoupon(db, userId, rawCode);
  const quotes = Object.entries(catalog)
    .filter(([planCode, spec]) => spec.amountInr > 0 && scopeAllows(c, planCode))
    .map(([planCode, spec]) => computeQuote(c, planCode, spec.amountInr));
  return { code: c.code, description: c.description, quotes };
}

/**
 * Activates a plan with a coupon. The redemption, the transaction and the plan change are ONE
 * atomic D1 batch: every limit is re-checked inside the INSERT, so two people using the last
 * coupon at the same moment can never both succeed.
 */
export async function redeemCoupon(
  db: D1DatabaseLike,
  input: {
    userId: string;
    rawCode: unknown;
    planCode: string;
    spec: CouponPlanSpec;
    /** Price the student saw; a mismatch stops the purchase instead of charging another price */
    expectedAmount?: number;
    txId: string;
    refId: string;
    validUntil: string;
    nowIso: string;
  }
): Promise<{ quote: CouponQuote; code: string; paymentMethod: string }> {
  const { userId, planCode, spec, txId, refId, validUntil, nowIso } = input;
  if (spec.amountInr <= 0) throw new CouponError('Coupons can be used only on Pro Pass plans.');
  const c = await loadUsableCoupon(db, userId, input.rawCode);
  if (!scopeAllows(c, planCode)) throw new CouponError('This coupon is not valid for the selected plan.');
  const quote = computeQuote(c, planCode, spec.amountInr);
  // Only a 100% discount can activate a plan here; anything else must be paid (see payments.ts)
  if (quote.finalAmount > 0) throw new CouponError('Please complete the payment on the checkout page.');
  if (input.expectedAmount !== undefined && input.expectedAmount !== quote.finalAmount) {
    throw new CouponError('The coupon price has changed. Please apply the coupon again.');
  }
  if (typeof db.batch !== 'function') throw new Error('Database batch is unavailable.');

  const paymentMethod = `Coupon ${c.code} (−₹${quote.discountAmount})`;
  const redeemed = 'EXISTS (SELECT 1 FROM typing_coupon_redemptions WHERE transaction_id = ?)';
  const out = await db.batch([
    db
      .prepare(
        `INSERT INTO typing_coupon_redemptions
           (coupon_id, coupon_code, user_id, transaction_id, plan_code, original_amount, discount_amount, final_amount, created_at)
         SELECT c.id, c.code, ?, ?, ?, ?, ?, ?, ?
         FROM typing_coupons c
         WHERE c.id = ? AND c.is_active = 1
           AND c.discount_type = ? AND c.discount_value = ? AND c.max_discount = ?
           AND c.plan_scope IN ('all', ?)
           AND (c.starts_at = '' OR c.starts_at <= ?)
           AND (c.expires_at = '' OR c.expires_at > ?)
           AND (c.max_uses = 0 OR (SELECT COUNT(*) FROM typing_coupon_redemptions r WHERE r.coupon_id = c.id) < c.max_uses)
           AND (c.per_user_limit = 0 OR (SELECT COUNT(*) FROM typing_coupon_redemptions r WHERE r.coupon_id = c.id AND r.user_id = ?) < c.per_user_limit)
           AND EXISTS (SELECT 1 FROM typing_users u WHERE u.id = ? AND u.plan <> 'pro')`
      )
      .bind(
        userId, txId, planCode, quote.originalAmount, quote.discountAmount, quote.finalAmount, nowIso,
        c.id, c.discountType, c.discountValue, c.maxDiscount, planCode, nowIso, nowIso, userId, userId
      ),
    db
      .prepare(
        `INSERT INTO typing_transactions
           (id, user_id, plan_code, plan_name, amount_inr, currency, payment_method, status, reference_id, valid_until, created_at)
         SELECT ?, ?, ?, ?, ?, 'INR', ?, 'completed', ?, ?, ? WHERE ${redeemed}`
      )
      .bind(txId, userId, planCode, spec.name, quote.finalAmount, paymentMethod, refId, validUntil, nowIso, txId),
    db
      .prepare(`UPDATE typing_users SET plan = ?, updated_at = ? WHERE id = ? AND ${redeemed}`)
      .bind(spec.planTier, nowIso, userId, txId),
    db.prepare('SELECT id FROM typing_transactions WHERE id = ? LIMIT 1').bind(txId),
  ]);
  if (!out[3]?.results?.length) throw new CouponError('This coupon can no longer be used. Please apply it again.');
  return { quote, code: c.code, paymentMethod };
}
