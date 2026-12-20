export const runtime = 'edge';

/**
 * Admin API for contact-form messages (admin session required).
 *   GET  ?status=new|read|replied|spam&q=&page=&id=   → list (+ counts) or one message
 *   POST {action:'status', id, status} | {action:'mark_all_read'} | {action:'delete', id}
 *        | {action:'resend_email', id}
 */
import { NextResponse } from 'next/server';
import { guard, errMsg } from '../../_lib/http';
import {
  CONTACT_STATUSES,
  deleteContact,
  getContact,
  listContacts,
  markAllRead,
  pickContactEnv,
  setContactStatus,
  setEmailResult,
  type ContactStatus,
} from '../../../contact-us/_lib/contact-store';
import { sendContactNotification } from '../../../contact-us/_lib/contact-email';

const headers = { 'Cache-Control': 'no-store' };

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const q = new URL(req.url).searchParams;
  try {
    const id = parseInt(q.get('id') || '', 10);
    if (Number.isFinite(id) && id > 0 && q.get('single') === '1') {
      return NextResponse.json({ ok: true, message: await getContact(id) }, { headers });
    }
    const data = await listContacts({ status: q.get('status') || '', q: q.get('q') || '', page: Number(q.get('page') || 1) });
    return NextResponse.json({ ok: true, ...data }, { headers });
  } catch (e) {
    return NextResponse.json({ ok: false, error: errMsg(e) }, { status: 500, headers });
  }
}

export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action || '');
    const id = parseInt(String(body.id ?? ''), 10);
    const needId = () => {
      if (!Number.isFinite(id) || id <= 0) throw new Error('Invalid message id.');
    };
    if (action === 'status') {
      needId();
      const st = String(body.status || '') as ContactStatus;
      if (!(CONTACT_STATUSES as readonly string[]).includes(st)) throw new Error('Invalid status.');
      await setContactStatus(id, st);
      return NextResponse.json({ ok: true }, { headers });
    }
    if (action === 'mark_all_read') {
      return NextResponse.json({ ok: true, changed: await markAllRead() }, { headers });
    }
    if (action === 'delete') {
      needId();
      await deleteContact(id);
      return NextResponse.json({ ok: true }, { headers });
    }
    if (action === 'resend_email') {
      needId();
      const msg = await getContact(id);
      if (!msg) throw new Error('Message not found.');
      const adminUrl = `${(pickContactEnv('ADMIN_PUBLIC_ORIGIN') || 'https://setup.cbtrank.com').replace(/\/+$/, '')}/messages?id=${id}`;
      const r = await sendContactNotification(msg, adminUrl);
      await setEmailResult(id, r.sent ? 'sent' : r.reason?.startsWith('not configured') ? 'skipped' : 'failed', r.reason || '');
      return NextResponse.json({ ok: r.sent, emailStatus: r.sent ? 'sent' : 'failed', note: r.reason || '' }, { headers });
    }
    return NextResponse.json({ ok: false, error: 'Unknown action.' }, { status: 400, headers });
  } catch (e) {
    return NextResponse.json({ ok: false, error: errMsg(e) }, { status: 400, headers });
  }
}
