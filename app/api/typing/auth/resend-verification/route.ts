export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  ensureTypingSchema,
  generateVerificationToken,
  getSessionUserFromRequest,
  getTypingD1,
  hashTokenSha256,
} from '../../../../typing/_lib/db';
import { getPublicOrigin, sendTypingConfirmationEmail } from '../../../../typing/_lib/email';

export async function POST(req: Request) {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database connection unavailable.' }, { status: 503 });
  }

  let requestedEmail = '';
  try {
    const body = (await req.json()) as { email?: string };
    requestedEmail = String(body.email || '').trim().toLowerCase();
  } catch {
    requestedEmail = '';
  }

  const sessionUser = await getSessionUserFromRequest(db);
  const targetEmail = requestedEmail || sessionUser?.email || '';

  if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
    return NextResponse.json({ ok: false, error: 'Please provide a valid email address.' }, { status: 400 });
  }

  try {
    await ensureTypingSchema(db);
    const res = await db
      .prepare('SELECT id, name, email, email_verified FROM typing_users WHERE email = ? LIMIT 1')
      .bind(targetEmail)
      .all();
    const row = res.results?.[0];
    if (!row) {
      return NextResponse.json({ ok: false, error: 'No account found with this email.' }, { status: 404 });
    }

    if (Number(row.email_verified || 0) === 1) {
      return NextResponse.json({ ok: true, alreadyVerified: true, emailSent: false });
    }

    const verifyToken = generateVerificationToken();
    const verifyTokenHash = await hashTokenSha256(verifyToken);
    const now = new Date().toISOString();
    await db
      .prepare('UPDATE typing_users SET verification_token = ?, verification_sent_at = ?, updated_at = ? WHERE id = ?')
      .bind(verifyTokenHash, now, now, String(row.id))
      .run();

    const origin = getPublicOrigin(req);
    const verifyUrl = `${origin}/typing/verify-email?token=${encodeURIComponent(verifyToken)}`;
    const emailResult = await sendTypingConfirmationEmail({
      to: String(row.email),
      name: String(row.name || 'Aspirant'),
      verifyUrl,
    });

    return NextResponse.json({
      ok: true,
      emailSent: emailResult.sent,
      emailReason: emailResult.reason,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to send confirmation email.' },
      { status: 500 }
    );
  }
}
