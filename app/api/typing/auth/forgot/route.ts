export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  ensureTypingSchema,
  getTypingD1,
  hashPasswordPbkdf2,
  hashTokenSha256,
  type D1DatabaseLike,
} from '../../../../typing/_lib/db';
import {
  getPublicOrigin,
  sendTypingPasswordResetEmail,
} from '../../../../typing/_lib/email';

const RESET_TTL_MS = 30 * 60 * 1000;

async function findUserByResetToken(db: D1DatabaseLike, token: string): Promise<Record<string, unknown> | undefined> {
  const tokenHash = await hashTokenSha256(token);
  let found = await db
    .prepare('SELECT id, email, reset_expires_at FROM typing_users WHERE reset_token = ? LIMIT 1')
    .bind(tokenHash)
    .all();
  // Backward-compatibility only for in-flight pre-hash links (never accepts a stored sha256_v1$ hash directly)
  if ((!found.results || found.results.length === 0) && !token.startsWith('sha256_v1$')) {
    found = await db
      .prepare('SELECT id, email, reset_expires_at FROM typing_users WHERE reset_token = ? LIMIT 1')
      .bind(token)
      .all();
  }
  return found.results?.[0];
}

export async function POST(req: Request) {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database connection unavailable.' }, { status: 503 });
  }

  let body: {
    step?: 'request' | 'verify_token' | 'reset';
    email?: string;
    token?: string;
    newPassword?: string;
  } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
  }

  try {
    await ensureTypingSchema(db);

    if (body.step === 'request') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json(
          { ok: false, error: 'Please enter a valid registered email address.' },
          { status: 400 }
        );
      }

      const found = await db
        .prepare('SELECT id, name, email FROM typing_users WHERE email = ? LIMIT 1')
        .bind(email)
        .all();
      const row = found.results?.[0];
      if (!row) {
        return NextResponse.json(
          { ok: false, error: 'No registered account found with this email.' },
          { status: 404 }
        );
      }

      const now = new Date();
      const resetToken = `${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '')}`;
      const resetTokenHash = await hashTokenSha256(resetToken);
      const expiresAt = new Date(now.getTime() + RESET_TTL_MS).toISOString();

      await db
        .prepare('UPDATE typing_users SET reset_token = ?, reset_expires_at = ?, updated_at = ? WHERE id = ?')
        .bind(resetTokenHash, expiresAt, now.toISOString(), String(row.id || ''))
        .run();

      const resetUrl = `${getPublicOrigin(req)}/typing/forgot-password?resetToken=${encodeURIComponent(resetToken)}`;
      const emailResult = await sendTypingPasswordResetEmail({
        to: String(row.email || email),
        name: String(row.name || 'Aspirant'),
        resetUrl,
      });

      if (!emailResult.sent) {
        const reasonDetail = emailResult.reason ? ` [${emailResult.reason}]` : '';
        return NextResponse.json(
          {
            ok: false,
            emailSent: false,
            emailReason: emailResult.reason,
            error: `Could not send password reset email${reasonDetail}. Ensure Cloudflare Email Service secrets are saved in Production and retry deployment.`,
          },
          { status: 503 }
        );
      }

      return NextResponse.json({
        ok: true,
        emailSent: true,
        email: String(row.email || email),
      });
    }

    if (body.step === 'verify_token') {
      const token = String(body.token || '').trim();
      if (token.length < 20) {
        return NextResponse.json(
          { ok: false, error: 'Invalid or expired password reset link.' },
          { status: 400 }
        );
      }

      const row = await findUserByResetToken(db, token);
      if (!row || !(Date.parse(String(row.reset_expires_at || '')) > Date.now())) {
        return NextResponse.json(
          { ok: false, error: 'Invalid or expired password reset link. Please request a fresh reset email.' },
          { status: 400 }
        );
      }

      return NextResponse.json({
        ok: true,
        email: String(row.email || ''),
      });
    }

    if (body.step === 'reset') {
      const token = String(body.token || '').trim();
      const newPassword = String(body.newPassword || '');
      if (token.length < 20) {
        return NextResponse.json(
          { ok: false, error: 'Email verification is required before setting a new password.' },
          { status: 403 }
        );
      }
      if (newPassword.length < 6) {
        return NextResponse.json(
          { ok: false, error: 'New password must be at least 6 characters.' },
          { status: 400 }
        );
      }

      const row = await findUserByResetToken(db, token);
      if (!row || !(Date.parse(String(row.reset_expires_at || '')) > Date.now())) {
        return NextResponse.json(
          { ok: false, error: 'Password reset link is invalid or expired. Please verify your email again.' },
          { status: 403 }
        );
      }

      const passwordHash = await hashPasswordPbkdf2(newPassword);
      await db
        .prepare(
          `UPDATE typing_users
           SET password_hash = ?, reset_token = '', reset_expires_at = '', email_verified = 1, verification_token = '', updated_at = ?
           WHERE id = ?`
        )
        .bind(passwordHash, new Date().toISOString(), String(row.id || ''))
        .run();

      return NextResponse.json({ ok: true, email: String(row.email || '') });
    }

    return NextResponse.json({ ok: false, error: 'Unsupported password reset step.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to process password reset.' },
      { status: 500 }
    );
  }
}
