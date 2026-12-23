/** Admin side of /typing coupon codes (tables are owned by app/typing/_lib/coupons.ts). */
import {
  COUPON_PLAN_SCOPES,
  ensureCouponSchema,
  isValidCouponCode,
  mapCouponRow,
  normalizeCouponCode,
  type CouponPlanScope,
  type TypingCoupon,
} from '../../typing/_lib/coupons';
import { ensureTypingSchema, type D1DatabaseLike } from '../../typing/_lib/db';
import { d1All, d1Batch, d1Run, AdminDbError } from './db';
import { getD1 } from './env';

export interface AdminCoupon extends TypingCoupon {
  usedTotal: number;
  discountGiven: number;
}

async function ready() {
  const db = getD1() as D1DatabaseLike | null;
  if (!db) throw new AdminDbError('Cloudflare D1 binding "DB" is not available.');
  await ensureTypingSchema(db);
  await ensureCouponSchema(db);
}

export async function listCoupons(): Promise<AdminCoupon[]> {
  await ready();
  const rows = await d1All(
    `SELECT c.*, COUNT(r.id) AS used_total, COALESCE(SUM(r.discount_amount), 0) AS discount_given
     FROM typing_coupons c LEFT JOIN typing_coupon_redemptions r ON r.coupon_id = c.id
     GROUP BY c.id ORDER BY c.id DESC LIMIT 500`
  );
  return rows.map(r => ({ ...mapCouponRow(r), usedTotal: Number(r.used_total || 0), discountGiven: Number(r.discount_given || 0) }));
}

export async function listRedemptions(couponId: number) {
  await ready();
  const rows = await d1All(
    `SELECT r.*, u.name AS user_name, u.email AS user_email, t.reference_id AS reference_id
     FROM typing_coupon_redemptions r
     LEFT JOIN typing_users u ON u.id = r.user_id
     LEFT JOIN typing_transactions t ON t.id = r.transaction_id
     WHERE r.coupon_id = ? ORDER BY r.id DESC LIMIT 100`,
    [couponId]
  );
  return rows.map(r => ({
    id: Number(r.id),
    userName: String(r.user_name || 'Deleted user'),
    userEmail: String(r.user_email || ''),
    referenceId: String(r.reference_id || ''),
    planCode: String(r.plan_code || ''),
    originalAmount: Number(r.original_amount || 0),
    discountAmount: Number(r.discount_amount || 0),
    finalAmount: Number(r.final_amount || 0),
    createdAt: String(r.created_at || ''),
  }));
}

function int(v: unknown, label: string, min: number, max: number): number {
  const s = String(v ?? '').trim();
  const n = s === '' ? min : Number(s);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${label} must be a whole number from ${min} to ${max}.`);
  return n;
}

/** <input type="datetime-local"> value, always read as Indian time → ISO UTC. */
function istToIso(v: unknown, label: string): string {
  const s = String(v ?? '').trim();
  if (!s) return '';
  const d = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) ? new Date(`${s}:00+05:30`) : new Date(NaN);
  if (Number.isNaN(d.getTime())) throw new Error(`${label} is not a valid date and time.`);
  return d.toISOString();
}

export async function saveCoupon(id: number | null, body: Record<string, unknown>): Promise<void> {
  await ready();
  const code = normalizeCouponCode(body.code);
  if (!isValidCouponCode(code)) throw new Error('Code must be 3–24 characters: letters, numbers, - or _ only.');
  const type = body.discountType === 'flat' ? 'flat' : body.discountType === 'percent' ? 'percent' : '';
  if (!type) throw new Error('Select a discount type.');
  const value = int(body.discountValue, type === 'percent' ? 'Discount %' : 'Discount ₹', 1, type === 'percent' ? 100 : 100000);
  const maxDiscount = type === 'percent' ? int(body.maxDiscount, 'Maximum discount', 0, 100000) : 0;
  const scope = String(body.planScope || 'all') as CouponPlanScope;
  if (!COUPON_PLAN_SCOPES.includes(scope)) throw new Error('Select a valid plan.');
  const startsAt = istToIso(body.startsAt, 'Start date');
  const expiresAt = istToIso(body.expiresAt, 'Expiry date');
  if (startsAt && expiresAt && startsAt >= expiresAt) throw new Error('Expiry must be after the start date.');
  const maxUses = int(body.maxUses, 'Total usage limit', 0, 1000000);
  const perUser = int(body.perUserLimit, 'Limit per user', 0, 1000);
  const description = String(body.description ?? '').trim().replace(/\s+/g, ' ').slice(0, 160);
  const active = body.isActive === false ? 0 : 1;
  const now = new Date().toISOString();

  try {
    if (id === null) {
      await d1Run(
        `INSERT INTO typing_coupons (code, description, discount_type, discount_value, max_discount, plan_scope, starts_at, expires_at, max_uses, per_user_limit, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [code, description, type, value, maxDiscount, scope, startsAt, expiresAt, maxUses, perUser, active, now, now]
      );
      return;
    }
    const cur = await d1All<{ code: string; used: number }>(
      'SELECT code, (SELECT COUNT(*) FROM typing_coupon_redemptions r WHERE r.coupon_id = c.id) AS used FROM typing_coupons c WHERE id = ?',
      [id]
    );
    if (!cur[0]) throw new Error('Coupon not found.');
    if (Number(cur[0].used) > 0 && cur[0].code !== code) throw new Error('This coupon has been used, so its code cannot be changed. Create a new coupon instead.');
    await d1Run(
      `UPDATE typing_coupons SET code = ?, description = ?, discount_type = ?, discount_value = ?, max_discount = ?, plan_scope = ?,
         starts_at = ?, expires_at = ?, max_uses = ?, per_user_limit = ?, is_active = ?, updated_at = ? WHERE id = ?`,
      [code, description, type, value, maxDiscount, scope, startsAt, expiresAt, maxUses, perUser, active, now, id]
    );
  } catch (e) {
    if (e instanceof Error && /UNIQUE/i.test(e.message)) throw new Error(`Coupon code "${code}" already exists.`);
    throw e;
  }
}

export async function setCouponActive(id: number, active: boolean): Promise<void> {
  await ready();
  await d1Run('UPDATE typing_coupons SET is_active = ?, updated_at = ? WHERE id = ?', [active ? 1 : 0, new Date().toISOString(), id]);
}

/** Used coupons are kept (purchase history needs them) — switch them off instead. */
export async function deleteCoupon(id: number): Promise<void> {
  await ready();
  const out = await d1Batch([
    { sql: 'DELETE FROM typing_coupons WHERE id = ? AND NOT EXISTS (SELECT 1 FROM typing_coupon_redemptions WHERE coupon_id = ?)', params: [id, id] },
    { sql: 'SELECT id FROM typing_coupons WHERE id = ?', params: [id] },
  ]);
  if (out[1]?.length) throw new Error('This coupon has been used, so it cannot be deleted. Turn it off instead.');
}
