export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  createTypingSessionToken,
  ensureTypingSchema,
  getTypingD1,
  hashTokenSha256,
  mapUserRow,
  sessionCookieOptions,
} from '../../../../typing/_lib/db';

async function verifyToken(req: Request, rawToken: string) {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database connection unavailable.' }, { status: 503 });
  }

  const token = rawToken.trim();
  if (!token) {
    return NextResponse.json({ ok: false, error: 'Verification token is missing.' }, { status: 400 });
  }

  try {
    await ensureTypingSchema(db);
    const tokenHash = await hashTokenSha256(token);
    let found = await db
      .prepare('SELECT id, name, email, plan, target_exam, daily_goal_wpm, email_verified, created_at FROM typing_users WHERE verification_token = ? LIMIT 1')
      .bind(tokenHash)
      .all();
    // Backward-compatibility only for in-flight pre-hash links (never accepts a stored sha256_v1$ hash directly)
    if ((!found.results || found.results.length === 0) && !token.startsWith('sha256_v1$')) {
      found = await db
        .prepare('SELECT id, name, email, plan, target_exam, daily_goal_wpm, email_verified, created_at FROM typing_users WHERE verification_token = ? LIMIT 1')
        .bind(token)
        .all();
    }
    const row = found.results?.[0];
    if (!row) {
      return NextResponse.json({ ok: false, error: 'Verification link is invalid or already used.' }, { status: 404 });
    }

    const userId = String(row.id || '');
    await db
      .prepare('UPDATE typing_users SET email_verified = 1, verification_token = ?, updated_at = ? WHERE id = ?')
      .bind('', new Date().toISOString(), userId)
      .run();

    const user = { ...mapUserRow(row), emailVerified: true };
    const { token: sessionToken, maxAge } = await createTypingSessionToken(user.id);
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set({ ...sessionCookieOptions(req, maxAge), value: sessionToken });
    return res;
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to verify email.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  let body: { token?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
  }
  return verifyToken(req, String(body.token || ''));
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  return verifyToken(req, url.searchParams.get('token') || '');
}
