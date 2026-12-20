export const runtime = 'edge';

/**
 * POST /api/contact — public contact form.
 * Saves the message in D1 (contact_messages) FIRST and answers success only after it is stored;
 * then emails a notification (in the background when possible). Spam protection: hidden honeypot
 * field, length limits, per-IP limits (in-memory burst + D1 hourly count, IP stored only as hash).
 */
import { getRequestContext } from '@cloudflare/next-on-pages';
import { NextResponse } from 'next/server';
import { getContact, insertContact, pickContactEnv, recentFromIp, setEmailResult, sha256Hex } from '../../contact-us/_lib/contact-store';
import { sendContactNotification } from '../../contact-us/_lib/contact-email';

const BURST_LIMIT = 3; // per IP per 10 minutes (this edge instance)
const HOURLY_LIMIT = 8; // per IP per hour (database)
const burst = new Map<string, { n: number; reset: number }>();

const clean = (v: unknown, max: number) => String(v ?? '').replace(/\u0000/g, '').trim().slice(0, max);
const json = (body: Record<string, unknown>, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'Invalid request.' }, 400);
  }

  // Honeypot: real visitors never see or fill this field.
  if (clean(body.website, 200)) return json({ ok: true });

  const name = clean(body.name, 100).replace(/\s+/g, ' ');
  const email = clean(body.email, 200).toLowerCase();
  const subject = clean(body.subject, 150).replace(/\s+/g, ' ');
  const message = clean(body.message, 5000).replace(/\r\n?/g, '\n');
  const pageUrl = clean(body.page, 300);

  if (name.length < 2) return json({ ok: false, error: 'Please enter your name.' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ ok: false, error: 'Please enter a valid email address.' }, 400);
  if (message.length < 5) return json({ ok: false, error: 'Please write your message.' }, 400);

  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const ipHash = (await sha256Hex(`cbt-contact:${ip}`)).slice(0, 32);
  const now = Date.now();
  if (burst.size > 5000) for (const [k, v] of burst) if (v.reset < now) burst.delete(k);
  const b = burst.get(ipHash);
  if (b && b.reset > now && b.n >= BURST_LIMIT) {
    return json({ ok: false, error: 'Too many messages. Please wait a few minutes and try again.' }, 429);
  }

  try {
    if ((await recentFromIp(ipHash, 60)) >= HOURLY_LIMIT) {
      return json({ ok: false, error: 'Too many messages from your network. Please try again later.' }, 429);
    }
    const id = await insertContact({
      name, email, subject, message, pageUrl,
      userAgent: clean(req.headers.get('user-agent'), 300),
      country: clean(req.headers.get('cf-ipcountry'), 8),
      ipHash,
    });
    burst.set(ipHash, b && b.reset > now ? { n: b.n + 1, reset: b.reset } : { n: 1, reset: now + 10 * 60_000 });

    // Email notification — never blocks or breaks the saved message.
    const notify = async () => {
      try {
        const msg = await getContact(id);
        if (!msg) return;
        const adminUrl = `${(pickContactEnv('ADMIN_PUBLIC_ORIGIN') || 'https://setup.cbtrank.com').replace(/\/+$/, '')}/messages?id=${id}`;
        const r = await sendContactNotification(msg, adminUrl);
        await setEmailResult(id, r.sent ? 'sent' : r.reason?.startsWith('not configured') ? 'skipped' : 'failed', r.reason || '');
      } catch (e) {
        try { await setEmailResult(id, 'failed', e instanceof Error ? e.message : 'error'); } catch { /* ignore */ }
      }
    };
    let waitUntil: ((p: Promise<unknown>) => void) | undefined;
    try {
      const ctx = getRequestContext().ctx as unknown as { waitUntil?: (p: Promise<unknown>) => void };
      if (ctx && typeof ctx.waitUntil === 'function') waitUntil = ctx.waitUntil.bind(ctx);
    } catch { /* not on Cloudflare */ }
    if (waitUntil) waitUntil(notify());
    else await notify();

    return json({ ok: true, id });
  } catch (e) {
    return json({ ok: false, error: e instanceof Error && /binding/i.test(e.message) ? 'Service unavailable.' : 'Could not save your message. Please try again.' }, 500);
  }
}
