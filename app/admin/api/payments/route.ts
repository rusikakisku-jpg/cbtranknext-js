export const runtime = 'edge';

/** Admin API: gateway status + switch + recent Pro Pass orders. Never returns any secret. */
import { NextResponse } from 'next/server';
import { getTypingD1 } from '../../../typing/_lib/db';
import { activeGateway, gatewayReady, gatewayTestMode, razorpayWebhookReady, setActiveGateway } from '../../../typing/_lib/payments';
import { d1All } from '../../_lib/db';
import { errMsg, guard } from '../../_lib/http';

const headers = { 'Cache-Control': 'no-store' };

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const db = getTypingD1();
    if (!db) throw new Error('Cloudflare D1 binding "DB" is not available.');
    const active = await activeGateway(db);
    const orders = await d1All(
      `SELECT o.order_id, o.gateway, o.plan_name, o.amount_inr, o.coupon_code, o.status, o.payment_id, o.reference_id, o.created_at, u.email
       FROM typing_payment_orders o LEFT JOIN typing_users u ON u.id = o.user_id ORDER BY o.created_at DESC LIMIT 50`
    );
    const info = (id: 'razorpay' | 'cashfree') => ({ id, ready: gatewayReady(id), testMode: gatewayReady(id) && gatewayTestMode(id), webhookReady: id === 'cashfree' ? gatewayReady(id) : razorpayWebhookReady() });
    return NextResponse.json({ ok: true, active, gateways: [info('razorpay'), info('cashfree')], orders }, { headers });
  } catch (e) {
    return NextResponse.json({ ok: false, error: errMsg(e) }, { status: 500, headers });
  }
}

export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const body = (await req.json().catch(() => ({}))) as { gateway?: string };
    if (body.gateway !== 'razorpay' && body.gateway !== 'cashfree') throw new Error('Select a valid gateway.');
    const db = getTypingD1();
    if (!db) throw new Error('Cloudflare D1 binding "DB" is not available.');
    await setActiveGateway(db, body.gateway);
    return NextResponse.json({ ok: true }, { headers });
  } catch (e) {
    return NextResponse.json({ ok: false, error: errMsg(e) }, { status: 400, headers });
  }
}
