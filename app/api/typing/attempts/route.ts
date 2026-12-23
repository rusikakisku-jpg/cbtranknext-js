export const runtime = 'edge';

import { NextResponse } from 'next/server';
import {
  ensureTypingSchema,
  getSessionUserFromRequest,
  getTypingD1,
} from '../../../typing/_lib/db';

export async function GET() {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: true, attempts: [] });
  }

  const user = await getSessionUserFromRequest(db);
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  try {
    await ensureTypingSchema(db);
    const res = await db
      .prepare(
        `SELECT id, exam_slug, exam_title, language, passage_title, net_wpm, gross_wpm, kdph, accuracy, error_percent, full_mistakes, half_mistakes, backspaces, duration_sec, passed, created_at
         FROM typing_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 5000`
      )
      .bind(user.id)
      .all();

    const attempts = (res.results || []).map(r => ({
      id: Number(r.id),
      slug: String(r.exam_slug || ''),
      examTitle: String(r.exam_title || ''),
      language: String(r.language || 'English'),
      passageTitle: String(r.passage_title || ''),
      netWpm: Number(r.net_wpm || 0),
      grossWpm: Number(r.gross_wpm || 0),
      kdph: Number(r.kdph || 0),
      accuracy: Number(r.accuracy || 0),
      errorPercent: Number(r.error_percent || 0),
      fullMistakes: Number(r.full_mistakes || 0),
      halfMistakes: Number(r.half_mistakes || 0),
      backspaces: Number(r.backspaces || 0),
      durationSec: Number(r.duration_sec || 0),
      passed: Number(r.passed || 0) === 1,
      at: String(r.created_at || ''),
    }));

    return NextResponse.json({ ok: true, attempts });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to fetch typing attempts.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database connection unavailable.' }, { status: 503 });
  }

  const user = await getSessionUserFromRequest(db);
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  let body: {
    slug?: string;
    examTitle?: string;
    language?: string;
    passageTitle?: string;
    netWpm?: number;
    grossWpm?: number;
    kdph?: number;
    accuracy?: number;
    errorPercent?: number;
    fullMistakes?: number;
    halfMistakes?: number;
    backspaces?: number;
    durationSec?: number;
    passed?: boolean;
  } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
  }

  const slug = String(body.slug || '').trim().slice(0, 120);
  if (!slug) {
    return NextResponse.json({ ok: false, error: 'Exam slug is required.' }, { status: 400 });
  }

  const now = new Date().toISOString();
  try {
    await ensureTypingSchema(db);
    await db
      .prepare(
        `INSERT INTO typing_attempts (
          user_id, exam_slug, exam_title, language, passage_title,
          net_wpm, gross_wpm, kdph, accuracy, error_percent,
          full_mistakes, half_mistakes, backspaces, duration_sec, passed, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        user.id,
        slug,
        String(body.examTitle || slug).slice(0, 160),
        String(body.language || 'English').slice(0, 32),
        String(body.passageTitle || '').slice(0, 160),
        Number(body.netWpm || 0),
        Number(body.grossWpm || 0),
        Math.round(Number(body.kdph || 0)),
        Number(body.accuracy || 0),
        Number(body.errorPercent || 0),
        Math.round(Number(body.fullMistakes || 0)),
        Math.round(Number(body.halfMistakes || 0)),
        Math.round(Number(body.backspaces || 0)),
        Math.max(1, Math.round(Number(body.durationSec || 60))),
        body.passed ? 1 : 0,
        now
      )
      .run();

    // Extra detail for the admin history; the test itself is already saved
    await db
      .prepare('UPDATE typing_attempts SET plan_tier = ? WHERE user_id = ? AND created_at = ?')
      .bind(user.plan, user.id, now)
      .run()
      .catch(() => undefined);

    return NextResponse.json({ ok: true, at: now });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to save attempt.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const db = getTypingD1();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database connection unavailable.' }, { status: 503 });
  }

  const user = await getSessionUserFromRequest(db);
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  try {
    await ensureTypingSchema(db);
    await db.prepare('DELETE FROM typing_attempts WHERE user_id = ?').bind(user.id).run();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to clear attempts.' },
      { status: 500 }
    );
  }
}
