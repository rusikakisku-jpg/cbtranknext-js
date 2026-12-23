/**
 * Cashfree Payments API (server only).
 * Secrets: CASHFREE_CLIENT_ID (App ID), CASHFREE_CLIENT_SECRET. Optional CASHFREE_ENV = sandbox for
 * test keys; anything else means production, so a test setup can never be live by accident.
 */
import { pickTypingEnv } from './db';
import { hmacSha256, PaymentError, safeEqual } from './payment-util';

const API_VERSION = '2023-08-01';
const keys = () => ({ id: pickTypingEnv('CASHFREE_CLIENT_ID'), secret: pickTypingEnv('CASHFREE_CLIENT_SECRET') });
export const cashfreeReady = () => Boolean(keys().id && keys().secret);
export const cashfreeMode = (): 'sandbox' | 'production' => (pickTypingEnv('CASHFREE_ENV').toLowerCase() === 'sandbox' ? 'sandbox' : 'production');

async function call(path: string, body?: unknown): Promise<{ ok: boolean; status: number; data: unknown }> {
  const { id, secret } = keys();
  if (!id || !secret) throw new PaymentError('Online payment is not available yet.', 503);
  // CASHFREE_API_BASE is only for local testing
  const base = pickTypingEnv('CASHFREE_API_BASE') || `https://${cashfreeMode() === 'sandbox' ? 'sandbox' : 'api'}.cashfree.com/pg`;
  const res = await fetch(`${base}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'x-api-version': API_VERSION, 'x-client-id': id, 'x-client-secret': secret, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) console.error(`Cashfree ${res.status} on ${path.split('/')[1]}: ${String((data as { code?: string } | null)?.code || '')}`);
  return { ok: res.ok && data !== null, status: res.status, data };
}

async function must<T>(path: string): Promise<T> {
  const r = await call(path);
  if (!r.ok) throw new PaymentError('The payment service did not respond. Please try again.', 502);
  return r.data as T;
}

/** Student's choice on our page → Cashfree payment method codes */
const METHODS: Record<string, string> = { upi: 'upi', card: 'cc,dc', netbanking: 'nb', wallet: 'app' };

export async function createCashfreeOrder(input: {
  orderId: string; amountInr: number; note: string; method: string; origin: string;
  user: { id: string; name: string; email: string }; phone: string;
}): Promise<string> {
  const https = input.origin.startsWith('https://');
  const meta = https
    ? {
        return_url: `${input.origin}/typing/checkout?order_id={order_id}`,
        notify_url: `${input.origin}/api/typing/payments/cashfree-webhook`,
      }
    : {};
  const order = (extra: Record<string, string>) => ({
    order_id: input.orderId,
    order_amount: input.amountInr,
    order_currency: 'INR',
    order_note: input.note,
    customer_details: {
      customer_id: input.user.id.replace(/[^A-Za-z0-9_-]/g, ''),
      customer_name: input.user.name,
      customer_email: input.user.email,
      customer_phone: input.phone,
    },
    order_meta: { ...meta, ...extra },
  });
  const wanted = METHODS[input.method];
  let r = wanted ? await call('/orders', order({ payment_methods: wanted })) : null;
  // The chosen method may not be enabled on the merchant account → offer every enabled method
  if (!r || (!r.ok && r.status >= 400 && r.status < 500)) r = await call('/orders', order({}));
  const session = (r.data as { payment_session_id?: string } | null)?.payment_session_id;
  if (!r.ok || !session) throw new PaymentError('Could not start the payment. Please try again.', 502);
  return session;
}

/** Payment id when the order is fully paid with the exact amount, otherwise ''. */
export async function cashfreePaidId(orderId: string, amountInr: number): Promise<string> {
  const path = `/orders/${encodeURIComponent(orderId)}`;
  const o = await must<{ order_status?: string; order_amount?: number; order_currency?: string }>(path);
  if (o.order_status !== 'PAID') return '';
  if (o.order_currency !== 'INR' || Math.round(Number(o.order_amount) * 100) !== amountInr * 100) return '';
  const list = await must<{ cf_payment_id?: string | number; payment_status?: string }[]>(`${path}/payments`);
  const ok = Array.isArray(list) ? list.find(p => p.payment_status === 'SUCCESS') : undefined;
  return ok ? String(ok.cf_payment_id || '') : '';
}

/** Checks the signature and returns the order id of a success event ('' for other events). */
export async function readCashfreeWebhook(raw: string, timestamp: string, signature: string): Promise<string> {
  const { secret } = keys();
  if (!secret) throw new PaymentError('Webhook is not configured.', 503);
  const want = btoa(String.fromCharCode(...(await hmacSha256(secret, timestamp + raw))));
  if (!timestamp || !safeEqual(want, signature)) throw new PaymentError('Invalid signature.', 401);
  const e = JSON.parse(raw) as { type?: string; data?: { order?: { order_id?: string } } };
  return e.type === 'PAYMENT_SUCCESS_WEBHOOK' ? String(e.data?.order?.order_id || '') : '';
}
