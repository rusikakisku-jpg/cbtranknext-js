export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  ensureTypingSchema,
  generateVerificationToken,
  getSessionUserFromRequest,
  getTypingD1,
} from '../../../../typing/_lib/db';
import { getPublicOrigin, sendTypingConfirmationEmail } from '../../../../typing/_lib/email';

export async function POST(req: Request) {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database connection unavailable.' }, { status: 503 });
  }

  const user = await getSessionUserFromRequest(db);
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Please sign in first.' }, { status: 401 });
  }

  if (user.emailVerified) {
    return NextResponse.json({ ok: true, alreadyVerified: true, emailSent: false });
  }

  try {
    await ensureTypingSchema(db);
    const verifyToken = generateVerificationToken();
    const now = new Date().toISOString();
    await db
      .prepare('UPDATE typing_users SET verification_token = ?, verification_sent_at = ?, updated_at = ? WHERE id = ?')
      .bind(verifyToken, now, now, user.id)
      .run();

    const origin = getPublicOrigin(req);
    const verifyUrl = `${origin}/typing/verify-email?token=${encodeURIComponent(verifyToken)}`;
    const emailResult = await sendTypingConfirmationEmail({ to: user.email, name: user.name, verifyUrl });

    return NextResponse.json({
      ok: true,
      emailSent: emailResult.sent,
      emailReason: emailResult.reason,
      directVerifyPath: !emailResult.sent ? `/typing/verify-email?token=${encodeURIComponent(verifyToken)}` : undefined,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to send confirmation email.' },
      { status: 500 }
    );
  }
}
