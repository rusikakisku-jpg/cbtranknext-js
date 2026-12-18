/**
 * Dedicated Cloudflare D1 helper & Web Crypto auth for /typing.
 * Uses strictly isolated tables (`typing_users`, `typing_attempts`) so main
 * CBTRank tables and admin schema remain 100% untouched.
 */
import { cookies } from 'next/headers';
import { getRequestContext } from '@cloudflare/next-on-pages';

export interface D1Prepared {
  bind: (...values: unknown[]) => D1Prepared;
  all: () => Promise<{ results?: Record<string, unknown>[] }>;
  run: () => Promise<unknown>;
}

export interface D1DatabaseLike {
  prepare: (sql: string) => D1Prepared;
  batch?: (stmts: D1Prepared[]) => Promise<{ results?: Record<string, unknown>[] }[]>;
}

export type TypingPlanTier = 'free' | 'pro';

export interface TypingUserRow {
  id: string;
  name: string;
  email: string;
  plan: TypingPlanTier;
  targetExam: string;
  dailyGoalWpm: number;
  createdAt: string;
}

export const TYPING_SESSION_COOKIE = 'cbt_typing_session';
const SESSION_TTL_SEC = 30 * 24 * 60 * 60; // 30 days
const enc = new TextEncoder();

function getEnv(): Record<string, unknown> {
  try {
    return (getRequestContext().env as unknown as Record<string, unknown>) || {};
  } catch {
    return {};
  }
}

function getSecretKey(): string {
  const env = getEnv();
  for (const k of ['TYPING_AUTH_SECRET', 'ADMIN_API_KEY', 'ADMIN_PASSWORD']) {
    const val = env[k] ?? process.env[k];
    if (typeof val === 'string' && val.length >= 8) {
      return `cbt-typing-v1:${val}`;
    }
  }
  return 'cbt-typing-fallback-hmac-key-v1';
}

export function getTypingD1(): D1DatabaseLike | null {
  const env = getEnv();
  const db = env.DB as D1DatabaseLike | undefined;
  return db && typeof db.prepare === 'function' ? db : null;
}

let schemaBootstrapped = false;

export async function ensureTypingSchema(db: D1DatabaseLike): Promise<void> {
  if (schemaBootstrapped) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS typing_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      plan TEXT NOT NULL DEFAULT 'free',
      target_exam TEXT NOT NULL DEFAULT '',
      daily_goal_wpm INTEGER NOT NULL DEFAULT 35,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS typing_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      exam_slug TEXT NOT NULL,
      exam_title TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'English',
      passage_title TEXT NOT NULL DEFAULT '',
      net_wpm REAL NOT NULL,
      gross_wpm REAL NOT NULL,
      kdph INTEGER NOT NULL DEFAULT 0,
      accuracy REAL NOT NULL,
      error_percent REAL NOT NULL,
      full_mistakes INTEGER NOT NULL DEFAULT 0,
      half_mistakes INTEGER NOT NULL DEFAULT 0,
      backspaces INTEGER NOT NULL DEFAULT 0,
      duration_sec INTEGER NOT NULL,
      passed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_typing_attempts_user_date ON typing_attempts(user_id, created_at DESC)`,
  ];

  if (typeof db.batch === 'function') {
    await db.batch(statements.map(sql => db.prepare(sql)));
  } else {
    for (const sql of statements) {
      await db.prepare(sql).run();
    }
  }
  schemaBootstrapped = true;
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    out[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return out;
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function hashPasswordPbkdf2(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2_v1$${toHex(salt)}$${toHex(bits)}`;
}

export async function verifyPasswordPbkdf2(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2_v1') return false;
  try {
    const salt = fromHex(parts[1]);
    const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations: 100000, hash: 'SHA-256' },
      keyMaterial,
      256
    );
    return safeEqual(toHex(bits), parts[2]);
  } catch {
    return false;
  }
}

async function hmacSign(message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(getSecretKey()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
}

export async function createTypingSessionToken(userId: string): Promise<{ token: string; maxAge: number }> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const payload = `${userId}.${exp}`;
  const sig = await hmacSign(payload);
  return { token: `v1.${payload}.${sig}`, maxAge: SESSION_TTL_SEC };
}

export async function verifyTypingSessionToken(token: string | undefined | null): Promise<string | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return null;
  const [, userId, expStr, sig] = parts;
  const exp = parseInt(expStr, 10);
  if (!userId || !Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return null;
  const expectedSig = await hmacSign(`${userId}.${expStr}`);
  return safeEqual(sig, expectedSig) ? userId : null;
}

export async function getSessionUserFromRequest(db: D1DatabaseLike): Promise<TypingUserRow | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(TYPING_SESSION_COOKIE)?.value;
    const userId = await verifyTypingSessionToken(rawToken);
    if (!userId) return null;

    await ensureTypingSchema(db);
    const res = await db
      .prepare('SELECT id, name, email, plan, target_exam, daily_goal_wpm, created_at FROM typing_users WHERE id = ? LIMIT 1')
      .bind(userId)
      .all();
    const row = res.results?.[0];
    if (!row) return null;
    return mapUserRow(row);
  } catch {
    return null;
  }
}

export function mapUserRow(row: Record<string, unknown>): TypingUserRow {
  return {
    id: String(row.id || ''),
    name: String(row.name || ''),
    email: String(row.email || ''),
    plan: row.plan === 'pro' ? 'pro' : 'free',
    targetExam: String(row.target_exam || ''),
    dailyGoalWpm: Math.max(15, Math.min(100, Number(row.daily_goal_wpm ?? 35) || 35)),
    createdAt: String(row.created_at || ''),
  };
}

export function sessionCookieOptions(req: Request, maxAge: number) {
  const isHttps = req.url.startsWith('https://') || req.headers.get('x-forwarded-proto') === 'https';
  return {
    name: TYPING_SESSION_COOKIE,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttps,
    path: '/',
    maxAge,
  };
}
