export const runtime = 'edge';

/** Cashfree webhook (event: success payment) — activates Pro even if the browser was closed. */
import { getTypingD1 } from '../../../../typing/_lib/db';
import { handleCashfreeWebhook, PaymentError } from '../../../../typing/_lib/payments';

export async function POST(req: Request) {
  const db = getTypingD1();
  if (!db) return new Response('unavailable', { status: 503 });
  try {
    const raw = await req.text(); // the signature covers the exact text
    return new Response(await handleCashfreeWebhook(db, raw, req.headers.get('x-webhook-timestamp') || '', req.headers.get('x-webhook-signature') || ''));
  } catch (e) {
    if (e instanceof PaymentError) return new Response(e.message, { status: e.status });
    return new Response('error', { status: 500 }); // Cashfree retries
  }
}
