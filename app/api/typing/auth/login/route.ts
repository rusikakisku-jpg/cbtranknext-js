export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  applyPlanExpiry,
  createTypingSessionToken,
  ensureTypingSchema,
  getTypingD1,
  mapUserRow,
  sessionCookieOptions,
  verifyPasswordPbkdf2,
} from '../../../../typing/_lib/db';

export async function POST(req: Request) {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database connection unavailable.' }, { status: 503 });
  }

  let body: { email?: string; password?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
  }

  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!email || !password) {
    return NextResponse.json({ ok: false, error: 'Email and password are required.' }, { status: 400 });
  }

  try {
    await ensureTypingSchema(db);
    const res = await db
      .prepare('SELECT id, name, email, password_hash, plan, target_exam, daily_goal_wpm, email_verified, created_at FROM typing_users WHERE email = ? LIMIT 1')
      .bind(email)
      .all();
    const row = res.results?.[0];
    if (!row) {
      return NextResponse.json({ ok: false, error: 'Invalid email or password.' }, { status: 401 });
    }

    const valid = await verifyPasswordPbkdf2(password, String(row.password_hash || ''));
    if (!valid) {
      return NextResponse.json({ ok: false, error: 'Invalid email or password.' }, { status: 401 });
    }

    if (Number(row.email_verified || 0) !== 1) {
      return NextResponse.json(
        {
          ok: false,
          pendingVerification: true,
          email,
          error: 'Account inactive. Please confirm your email using the verification link sent to your inbox.',
        },
        { status: 403 }
      );
    }

    const user = await applyPlanExpiry(db, mapUserRow(row));
    const { token, maxAge } = await createTypingSessionToken(user.id);
    const response = NextResponse.json({ ok: true, user });
    response.cookies.set({ ...sessionCookieOptions(req, maxAge), value: token });
    return response;
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to sign in.' },
      { status: 500 }
    );
  }
}
