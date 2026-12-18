export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  ensureTypingSchema,
  getTypingD1,
  hashPasswordPbkdf2,
} from '../../../../typing/_lib/db';

export async function POST(req: Request) {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database connection unavailable.' }, { status: 503 });
  }

  let body: { step?: 'verify' | 'reset'; email?: string; newPassword?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
  }

  const email = String(body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: 'Please enter a valid registered email address.' }, { status: 400 });
  }

  try {
    await ensureTypingSchema(db);
    const found = await db.prepare('SELECT id FROM typing_users WHERE email = ? LIMIT 1').bind(email).all();
    if (!found.results || found.results.length === 0) {
      return NextResponse.json({ ok: false, error: 'No registered account found with this email.' }, { status: 404 });
    }

    if (body.step === 'verify') {
      return NextResponse.json({ ok: true });
    }

    const newPassword = String(body.newPassword || '');
    if (newPassword.length < 6) {
      return NextResponse.json({ ok: false, error: 'New password must be at least 6 characters.' }, { status: 400 });
    }

    const passwordHash = await hashPasswordPbkdf2(newPassword);
    await db
      .prepare('UPDATE typing_users SET password_hash = ?, updated_at = ? WHERE email = ?')
      .bind(passwordHash, new Date().toISOString(), email)
      .run();

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to process password reset.' },
      { status: 500 }
    );
  }
}
