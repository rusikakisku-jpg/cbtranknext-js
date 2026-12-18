export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  ensureTypingSchema,
  generateVerificationToken,
  getTypingD1,
  hashPasswordPbkdf2,
  hashTokenSha256,
} from '../../../../typing/_lib/db';
import { getPublicOrigin, sendTypingConfirmationEmail } from '../../../../typing/_lib/email';

export async function POST(req: Request) {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database connection unavailable.' }, { status: 503 });
  }

  let body: { name?: string; email?: string; password?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
  }

  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: 'Please enter your full name (at least 2 characters).' }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ ok: false, error: 'Password must be at least 6 characters.' }, { status: 400 });
  }

  try {
    await ensureTypingSchema(db);
    const existing = await db
      .prepare('SELECT id, email_verified FROM typing_users WHERE email = ? LIMIT 1')
      .bind(email)
      .all();
    const existingRow = existing.results?.[0];

    if (existingRow) {
      if (Number(existingRow.email_verified || 0) === 1) {
        return NextResponse.json(
          { ok: false, error: 'An account with this email already exists. Please login instead.' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          ok: false,
          pendingVerification: true,
          email,
          error: 'This email is registered and awaiting email confirmation. Please check your inbox or resend the confirmation email.',
        },
        { status: 409 }
      );
    }

    const id = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const now = new Date().toISOString();
    const passwordHash = await hashPasswordPbkdf2(password);
    const verifyToken = generateVerificationToken();
    const verifyTokenHash = await hashTokenSha256(verifyToken);

    await db
      .prepare(
        `INSERT INTO typing_users (
           id, name, email, password_hash, plan, target_exam, daily_goal_wpm,
           email_verified, verification_token, verification_sent_at, created_at, updated_at
         ) VALUES (?, ?, ?, ?, 'free', '', 35, 0, ?, ?, ?, ?)`
      )
      .bind(id, name, email, passwordHash, verifyTokenHash, now, now, now)
      .run();

    const origin = getPublicOrigin(req);
    const verifyUrl = `${origin}/typing/verify-email?token=${encodeURIComponent(verifyToken)}`;
    const emailResult = await sendTypingConfirmationEmail({ to: email, name, verifyUrl });

    // Strict Email Activation: do NOT set session cookie until verification link is confirmed.
    return NextResponse.json({
      ok: true,
      pendingVerification: true,
      email,
      emailSent: emailResult.sent,
      emailReason: emailResult.reason,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to create account.' },
      { status: 500 }
    );
  }
}
