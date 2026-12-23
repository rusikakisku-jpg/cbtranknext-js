export const runtime = 'edge';

/** Razorpay webhook (events: payment.captured, order.paid) — activates Pro even if the browser was closed. */
import { getTypingD1 } from '../../../../typing/_lib/db';
import { handleWebhook, PaymentError } from '../../../../typing/_lib/payments';

export async function POST(req: Request) {
  const db = getTypingD1();
  if (!db) return new Response('unavailable', { status: 503 });
  try {
    return new Response(await handleWebhook(db, await req.text(), req.headers.get('x-razorpay-signature') || ''));
  } catch (e) {
    if (e instanceof PaymentError) return new Response(e.message, { status: e.status });
    return new Response('error', { status: 500 }); // Razorpay retries
  }
}
