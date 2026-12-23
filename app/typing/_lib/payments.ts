/**
 * Payments for /typing Pro Pass (server only) through Razorpay or Cashfree.
 * Secrets (Cloudflare Pages → Settings → Variables and Secrets):
 *   Razorpay: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET
 *   Cashfree: see cashfree.ts
 * New orders use the gateway chosen in the admin panel. Every order remembers its own gateway, so
 * payments already started still complete after a switch.
 * Pro is activated only after the gateway confirms a successful payment of the exact order amount.
 * Uses its OWN tables `typing_payment_orders` and `typing_payment_settings`, created on first use.
 */
import { cashfreeMode, cashfreePaidId, cashfreeReady, createCashfreeOrder, readCashfreeWebhook } from './cashfree';
import { CouponError, ensureCouponSchema, quoteCoupon } from './coupons';
import { ensureTypingSchema, mapTransactionRow, pickTypingEnv, type D1DatabaseLike, type TypingTransactionRow } from './db';
import { hmacSha256, PaymentError, safeEqual } from './payment-util';
import { PLAN_CATALOG } from './plans';

export { PaymentError };
export type Gateway = 'razorpay' | 'cashfree';

const keys = () => ({ id: pickTypingEnv('RAZORPAY_KEY_ID'), secret: pickTypingEnv('RAZORPAY_KEY_SECRET') });
const razorpayReady = () => Boolean(keys().id && keys().secret);
export const gatewayReady = (g: Gateway) => (g === 'cashfree' ? cashfreeReady() : razorpayReady());
export const gatewayTestMode = (g: Gateway) => (g === 'cashfree' ? cashfreeMode() === 'sandbox' : keys().id.startsWith('rzp_test_'));
export const razorpayWebhookReady = () => Boolean(pickTypingEnv('RAZORPAY_WEBHOOK_SECRET'));

let schemaReady = false;
export async function ensurePaymentSchema(db: D1DatabaseLike): Promise<void> {
  if (schemaReady) return;
  await ensureTypingSchema(db);
  await ensureCouponSchema(db);
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS typing_payment_orders (
        order_id TEXT PRIMARY KEY,
        gateway TEXT NOT NULL,
        user_id TEXT NOT NULL,
        plan_code TEXT NOT NULL,
        plan_name TEXT NOT NULL,
        days_valid INTEGER NOT NULL,
        original_amount INTEGER NOT NULL,
        discount_amount INTEGER NOT NULL DEFAULT 0,
        amount_inr INTEGER NOT NULL,
        coupon_code TEXT NOT NULL DEFAULT '',
        reference_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'created',
        payment_id TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        paid_at TEXT NOT NULL DEFAULT ''
      )`
    )
    .run();
  await db.prepare('CREATE TABLE IF NOT EXISTS typing_payment_settings (name TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_typing_pay_user ON typing_payment_orders(user_id, created_at DESC)').run();
  schemaReady = true;
}

/** Gateway for new orders: the admin's choice, or (before any choice) the first one with keys. */
export async function activeGateway(db: D1DatabaseLike): Promise<Gateway | null> {
  await ensurePaymentSchema(db);
  const r = await db.prepare("SELECT value FROM typing_payment_settings WHERE name = 'gateway'").all();
  const saved = r.results?.[0]?.value;
  if (saved === 'razorpay' || saved === 'cashfree') return gatewayReady(saved) ? saved : null;
  return (['razorpay', 'cashfree'] as const).find(gatewayReady) || null;
}

export async function setActiveGateway(db: D1DatabaseLike, g: Gateway): Promise<void> {
  if (!gatewayReady(g)) throw new PaymentError('Add the API keys of this gateway in Cloudflare first.');
  await ensurePaymentSchema(db);
  await db
    .prepare("INSERT INTO typing_payment_settings (name, value, updated_at) VALUES ('gateway', ?, ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
    .bind(g, new Date().toISOString())
    .run();
}

interface RazorpayPayment { id?: string; order_id?: string; amount?: number; currency?: string; status?: string }

async function razorpay<T>(path: string, body?: unknown): Promise<T> {
  const { id, secret } = keys();
  if (!id || !secret) throw new PaymentError('Online payment is not available yet.', 503);
  // RAZORPAY_API_BASE is only for local testing
  const base = pickTypingEnv('RAZORPAY_API_BASE') || 'https://api.razorpay.com/v1';
  const res = await fetch(`${base}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Basic ${btoa(`${id}:${secret}`)}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const data = (await res.json().catch(() => null)) as T | null;
  if (!res.ok || !data) {
    console.error(`Razorpay ${res.status} on ${path.split('/')[1]}`);
    throw new PaymentError('The payment service did not respond. Please try again.', 502);
  }
  return data;
}

async function signatureOk(secret: string, message: string, given: string): Promise<boolean> {
  if (!secret) return false;
  const want = Array.from(await hmacSha256(secret, message)).map(b => b.toString(16).padStart(2, '0')).join('');
  return safeEqual(want, given);
}

async function getOrder(db: D1DatabaseLike, orderId: string) {
  const r = await db.prepare('SELECT * FROM typing_payment_orders WHERE order_id = ? LIMIT 1').bind(orderId).all();
  return r.results?.[0];
}

const txIdFor = (orderId: string) => `txn_${orderId}`;

/** Marks an order paid and activates Pro in one atomic batch. Safe to call many times. */
async function fulfil(db: D1DatabaseLike, order: Record<string, unknown>, paymentId: string): Promise<void> {
  if (typeof db.batch !== 'function') throw new Error('Database batch is unavailable.');
  const orderId = String(order.order_id);
  const now = new Date();
  const nowIso = now.toISOString();
  const validUntil = new Date(now.getTime() + Number(order.days_valid) * 86_400_000).toISOString();
  const coupon = String(order.coupon_code || '');
  const method = `${order.gateway === 'cashfree' ? 'Cashfree' : 'Razorpay'}${coupon ? ` • Coupon ${coupon} (−₹${Number(order.discount_amount)})` : ''}`;
  const open = "FROM typing_payment_orders o WHERE o.order_id = ? AND o.status = 'created'";
  await db.batch([
    db
      .prepare(
        `INSERT INTO typing_transactions (id, user_id, plan_code, plan_name, amount_inr, currency, payment_method, status, reference_id, valid_until, created_at)
         SELECT ?, o.user_id, o.plan_code, o.plan_name, o.amount_inr, 'INR', ?, 'completed', o.reference_id, ?, ? ${open}`
      )
      .bind(txIdFor(orderId), method, validUntil, nowIso, orderId),
    db
      .prepare(
        `INSERT INTO typing_coupon_redemptions (coupon_id, coupon_code, user_id, transaction_id, plan_code, original_amount, discount_amount, final_amount, created_at)
         SELECT c.id, c.code, o.user_id, ?, o.plan_code, o.original_amount, o.discount_amount, o.amount_inr, ?
         FROM typing_payment_orders o JOIN typing_coupons c ON c.code = o.coupon_code
         WHERE o.order_id = ? AND o.status = 'created'`
      )
      .bind(txIdFor(orderId), nowIso, orderId),
    db
      .prepare(`UPDATE typing_users SET plan = 'pro', updated_at = ? WHERE id = (SELECT o.user_id ${open})`)
      .bind(nowIso, orderId),
    db
      .prepare("UPDATE typing_payment_orders SET status = 'paid', payment_id = ?, paid_at = ? WHERE order_id = ? AND status = 'created'")
      .bind(paymentId, nowIso, orderId),
  ]);
}

function matches(order: Record<string, unknown>, p: RazorpayPayment): boolean {
  return p.order_id === order.order_id && p.currency === 'INR' && Number(p.amount) === Number(order.amount_inr) * 100;
}

/** Fulfils when Razorpay says this payment is captured (captures it first if only authorised). */
async function settle(db: D1DatabaseLike, order: Record<string, unknown>, payment: RazorpayPayment): Promise<boolean> {
  if (!payment.id || !matches(order, payment)) return false;
  let p = payment;
  if (p.status === 'authorized') {
    p = await razorpay<RazorpayPayment>(`/payments/${encodeURIComponent(payment.id)}/capture`, { amount: payment.amount, currency: 'INR' });
  }
  if (p.status !== 'captured') return false;
  await fulfil(db, order, payment.id);
  return true;
}

/** Asks the gateway whether an unpaid order was in fact paid (browser closed, slow bank, missed webhook). */
async function recheck(db: D1DatabaseLike, order: Record<string, unknown>): Promise<boolean> {
  if (order.status === 'paid') return true;
  if (order.gateway === 'cashfree') {
    const paymentId = await cashfreePaidId(String(order.order_id), Number(order.amount_inr));
    if (!paymentId) return false;
    await fulfil(db, order, paymentId);
    return true;
  }
  const list = await razorpay<{ items?: RazorpayPayment[] }>(`/orders/${encodeURIComponent(String(order.order_id))}/payments`);
  const good = (list.items || []).find(p => p.status === 'captured') || (list.items || []).find(p => p.status === 'authorized');
  return good ? settle(db, order, good) : false;
}

export async function createPaymentOrder(
  db: D1DatabaseLike,
  user: { id: string; plan: string; name: string; email: string },
  input: { planCode: unknown; couponCode?: unknown; expectedAmount?: unknown; phone?: unknown; method?: unknown; origin: string }
): Promise<
  | { alreadyPaid: true; orderId: string }
  | { alreadyPaid: false; gateway: 'razorpay'; orderId: string; keyId: string; amount: number; planName: string }
  | { alreadyPaid: false; gateway: 'cashfree'; orderId: string; sessionId: string; mode: 'sandbox' | 'production' }
> {
  const gateway = await activeGateway(db);
  if (!gateway) throw new PaymentError('Online payment is not available yet.', 503);
  if (user.plan === 'pro') throw new PaymentError('Your Pro Pass is already active.', 409);

  // Never charge twice: look for a recent order that was paid but not yet activated
  const since = new Date(Date.now() - 2 * 86_400_000).toISOString();
  const recent = await db
    .prepare("SELECT * FROM typing_payment_orders WHERE user_id = ? AND status = 'created' AND created_at > ? ORDER BY created_at DESC LIMIT 3")
    .bind(user.id, since)
    .all();
  const paid = await Promise.all((recent.results || []).filter(o => gatewayReady(o.gateway as Gateway)).map(async o => ((await recheck(db, o)) ? String(o.order_id) : '')));
  const done = paid.find(Boolean);
  if (done) return { alreadyPaid: true, orderId: done };

  const planCode = String(input.planCode || '');
  const spec = Object.hasOwn(PLAN_CATALOG, planCode) ? PLAN_CATALOG[planCode as keyof typeof PLAN_CATALOG] : undefined;
  if (!spec || spec.amountInr <= 0) throw new PaymentError('Please select a valid plan.');
  let quote = { originalAmount: spec.amountInr, discountAmount: 0, finalAmount: spec.amountInr };
  let couponCode = '';
  if (input.couponCode) {
    const c = await quoteCoupon(db, user.id, input.couponCode, PLAN_CATALOG);
    const q = c.quotes.find(x => x.planCode === planCode);
    if (!q) throw new CouponError('This coupon is not valid for the selected plan.');
    if (q.finalAmount <= 0) throw new PaymentError('This order is free and needs no payment.');
    quote = q;
    couponCode = c.code;
  }
  if (input.expectedAmount !== quote.finalAmount) throw new PaymentError('The price has changed. Please refresh the page.', 409);

  const now = new Date();
  const ref = `CBT${now.getFullYear()}${crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`;
  const phone = String(input.phone || '');
  if (!/^[6-9]\d{9}$/.test(phone)) throw new PaymentError('Please enter your 10-digit mobile number.');
  let orderId = '';
  let sessionId = '';
  if (gateway === 'cashfree') {
    orderId = `cbt_${crypto.randomUUID().replace(/-/g, '')}`;
    sessionId = await createCashfreeOrder({
      orderId, amountInr: quote.finalAmount, note: spec.name, method: String(input.method || ''), origin: input.origin, user, phone,
    });
  } else {
    const order = await razorpay<{ id?: string }>('/orders', {
      amount: quote.finalAmount * 100,
      currency: 'INR',
      receipt: ref,
      notes: { product: 'cbtrank-typing', plan: planCode },
    });
    orderId = order.id || '';
  }
  if (!orderId) throw new PaymentError('Could not start the payment. Please try again.', 502);
  await db
    .prepare(
      `INSERT INTO typing_payment_orders (order_id, gateway, user_id, plan_code, plan_name, days_valid, original_amount, discount_amount, amount_inr, coupon_code, reference_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(orderId, gateway, user.id, planCode, spec.name, spec.daysValid, quote.originalAmount, quote.discountAmount, quote.finalAmount, couponCode, ref, now.toISOString())
    .run();
  if (gateway === 'cashfree') return { alreadyPaid: false, gateway, orderId, sessionId, mode: cashfreeMode() };
  return { alreadyPaid: false, gateway, orderId, keyId: keys().id, amount: quote.finalAmount * 100, planName: spec.name };
}

/** After Razorpay Checkout succeeds in the browser. Returns false while the bank is still processing. */
export async function verifyPayment(db: D1DatabaseLike, userId: string, input: { orderId: string; paymentId: string; signature: string }): Promise<boolean> {
  await ensurePaymentSchema(db);
  const order = await getOrder(db, input.orderId);
  if (!order || order.user_id !== userId) throw new PaymentError('Order not found.', 404);
  if (order.status === 'paid') return true;
  if (order.gateway !== 'razorpay') throw new PaymentError('Payment could not be verified.');
  if (!(await signatureOk(keys().secret, `${input.orderId}|${input.paymentId}`, input.signature))) throw new PaymentError('Payment could not be verified.');
  return settle(db, order, await razorpay<RazorpayPayment>(`/payments/${encodeURIComponent(input.paymentId)}`));
}

export async function checkOrder(db: D1DatabaseLike, userId: string, orderId: string): Promise<boolean> {
  await ensurePaymentSchema(db);
  const order = await getOrder(db, orderId);
  if (!order || order.user_id !== userId) throw new PaymentError('Order not found.', 404);
  return recheck(db, order);
}

export async function orderTransaction(db: D1DatabaseLike, orderId: string): Promise<TypingTransactionRow | null> {
  const r = await db.prepare('SELECT * FROM typing_transactions WHERE id = ? LIMIT 1').bind(txIdFor(orderId)).all();
  return r.results?.[0] ? mapTransactionRow(r.results[0]) : null;
}

/** Razorpay webhook. Orders of other apps on the same Razorpay account are ignored. */
export async function handleWebhook(db: D1DatabaseLike, rawBody: string, signature: string): Promise<'done' | 'ignored'> {
  const secret = pickTypingEnv('RAZORPAY_WEBHOOK_SECRET');
  if (!secret) throw new PaymentError('Webhook is not configured.', 503);
  if (!(await signatureOk(secret, rawBody, signature))) throw new PaymentError('Invalid signature.', 401);
  const event = JSON.parse(rawBody) as { event?: string; payload?: { payment?: { entity?: RazorpayPayment } } };
  const p = event.payload?.payment?.entity;
  if (!p?.order_id || (event.event !== 'payment.captured' && event.event !== 'order.paid')) return 'ignored';
  await ensurePaymentSchema(db);
  const order = await getOrder(db, p.order_id);
  if (!order || order.gateway !== 'razorpay') return 'ignored';
  return (await settle(db, order, p)) ? 'done' : 'ignored';
}

/** Cashfree webhook. The event is only a hint: the order is always re-checked with Cashfree itself. */
export async function handleCashfreeWebhook(db: D1DatabaseLike, raw: string, timestamp: string, signature: string): Promise<'done' | 'ignored'> {
  const orderId = await readCashfreeWebhook(raw, timestamp, signature);
  if (!orderId) return 'ignored';
  await ensurePaymentSchema(db);
  const order = await getOrder(db, orderId);
  if (!order || order.gateway !== 'cashfree') return 'ignored';
  return (await recheck(db, order)) ? 'done' : 'ignored';
}

export interface TypingOrder {
  /** Same id as the transaction once paid (unique for every order) */
  transactionId: string;
  gateway: string;
  planCode: string;
  planName: string;
  amountInr: number;
  couponCode: string;
  paid: boolean;
  paymentId: string;
  referenceId: string;
  createdAt: string;
}

/** Every payment a user started, also the ones not completed (newest first). */
export async function listUserOrders(db: D1DatabaseLike, userId: string): Promise<TypingOrder[]> {
  await ensurePaymentSchema(db);
  const r = await db.prepare('SELECT * FROM typing_payment_orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 1000').bind(userId).all();
  return (r.results || []).map(o => ({
    transactionId: txIdFor(String(o.order_id)),
    gateway: o.gateway === 'cashfree' ? 'Cashfree' : 'Razorpay',
    planCode: String(o.plan_code),
    planName: String(o.plan_name),
    amountInr: Number(o.amount_inr || 0),
    couponCode: String(o.coupon_code || ''),
    paid: o.status === 'paid',
    paymentId: String(o.payment_id || ''),
    referenceId: String(o.reference_id),
    createdAt: String(o.created_at),
  }));
}
