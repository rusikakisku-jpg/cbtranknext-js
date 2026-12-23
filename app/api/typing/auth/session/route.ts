export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  ensureTypingSchema,
  getSessionUserFromRequest,
  getTypingD1,
  mapUserRow,
} from '../../../../typing/_lib/db';

export async function GET() {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: true, user: null, dbAvailable: false });
  }

  const user = await getSessionUserFromRequest(db);
  return NextResponse.json({ ok: true, user, dbAvailable: true });
}

export async function PATCH(req: Request) {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database connection unavailable.' }, { status: 503 });
  }

  const user = await getSessionUserFromRequest(db);
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  let body: { name?: string; plan?: 'free' | 'pro'; targetExam?: string; dailyGoalWpm?: number } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
  }

  const nextName = typeof body.name === 'string' && body.name.trim().length >= 2 ? body.name.trim() : user.name;
  // Pro can never be set from the browser; it needs a confirmed payment
  const nextPlan = body.plan === 'free' ? body.plan : user.plan;
  const nextTargetExam = typeof body.targetExam === 'string' ? body.targetExam.trim().slice(0, 80) : user.targetExam;
  const nextGoal = typeof body.dailyGoalWpm === 'number' && Number.isFinite(body.dailyGoalWpm)
    ? Math.max(15, Math.min(100, Math.round(body.dailyGoalWpm)))
    : user.dailyGoalWpm;

  try {
    await ensureTypingSchema(db);
    await db
      .prepare('UPDATE typing_users SET name = ?, plan = ?, target_exam = ?, daily_goal_wpm = ?, updated_at = ? WHERE id = ?')
      .bind(nextName, nextPlan, nextTargetExam, nextGoal, new Date().toISOString(), user.id)
      .run();

    const updatedRes = await db
      .prepare('SELECT id, name, email, plan, target_exam, daily_goal_wpm, email_verified, created_at FROM typing_users WHERE id = ? LIMIT 1')
      .bind(user.id)
      .all();
    const row = updatedRes.results?.[0];
    return NextResponse.json({ ok: true, user: row ? mapUserRow(row) : { ...user, name: nextName, plan: nextPlan, targetExam: nextTargetExam, dailyGoalWpm: nextGoal } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to update profile.' },
      { status: 500 }
    );
  }
}
