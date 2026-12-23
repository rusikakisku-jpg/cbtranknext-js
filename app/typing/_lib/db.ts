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
  emailVerified: boolean;
  createdAt: string;
  /** When the active Pro Pass ends (ISO); missing for free users and plans without an end date */
  proUntil?: string;
}

export const TYPING_SESSION_COOKIE = 'cbt_typing_session';
const SESSION_TTL_SEC = 30 * 24 * 60 * 60; // 30 days
const enc = new TextEncoder();

export function getTypingEnv(): Record<string, unknown> {
  try {
    return (getRequestContext().env as unknown as Record<string, unknown>) || {};
  } catch {
    return {};
  }
}

export function pickTypingEnv(key: string): string {
  const env = getTypingEnv();
  const val = env[key] ?? process.env[key];
  return typeof val === 'string' ? val.trim() : '';
}

function getSecretKey(): string {
  for (const k of ['TYPING_AUTH_SECRET', 'ADMIN_API_KEY', 'ADMIN_PASSWORD']) {
    const val = pickTypingEnv(k);
    if (val.length >= 8) {
      return `cbt-typing-v1:${val}`;
    }
  }
  return 'cbt-typing-fallback-hmac-key-v1';
}

export function getTypingD1(): D1DatabaseLike | null {
  const env = getTypingEnv();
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
      email_verified INTEGER NOT NULL DEFAULT 0,
      verification_token TEXT NOT NULL DEFAULT '',
      verification_sent_at TEXT NOT NULL DEFAULT '',
      reset_token TEXT NOT NULL DEFAULT '',
      reset_expires_at TEXT NOT NULL DEFAULT '',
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
    `CREATE TABLE IF NOT EXISTS typing_transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      plan_code TEXT NOT NULL,
      plan_name TEXT NOT NULL,
      amount_inr INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'INR',
      payment_method TEXT NOT NULL DEFAULT 'Preview Checkout',
      status TEXT NOT NULL DEFAULT 'completed',
      reference_id TEXT NOT NULL DEFAULT '',
      valid_until TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_typing_tx_user_date ON typing_transactions(user_id, created_at DESC)`,
  ];

  if (typeof db.batch === 'function') {
    await db.batch(statements.map(sql => db.prepare(sql)));
  } else {
    for (const sql of statements) {
      await db.prepare(sql).run();
    }
  }

  // Safely add verification columns if table existed from earlier deployment
  try {
    const info = await db.prepare('PRAGMA table_info(typing_users)').all();
    const cols = new Set((info.results || []).map(r => String(r.name || '')));
    const alters: string[] = [];
    if (!cols.has('email_verified')) {
      alters.push(`ALTER TABLE typing_users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0`);
    }
    if (!cols.has('verification_token')) {
      alters.push(`ALTER TABLE typing_users ADD COLUMN verification_token TEXT NOT NULL DEFAULT ''`);
    }
    if (!cols.has('verification_sent_at')) {
      alters.push(`ALTER TABLE typing_users ADD COLUMN verification_sent_at TEXT NOT NULL DEFAULT ''`);
    }
    if (!cols.has('reset_token')) {
      alters.push(`ALTER TABLE typing_users ADD COLUMN reset_token TEXT NOT NULL DEFAULT ''`);
    }
    if (!cols.has('reset_expires_at')) {
      alters.push(`ALTER TABLE typing_users ADD COLUMN reset_expires_at TEXT NOT NULL DEFAULT ''`);
    }
    for (const sql of alters) {
      await db.prepare(sql).run();
    }
  } catch { /* ignore if PRAGMA unsupported */ }

  // Plan the student had when the test was given ('' = older test, not recorded)
  try {
    const info = await db.prepare('PRAGMA table_info(typing_attempts)').all();
    if (!(info.results || []).some(r => r.name === 'plan_tier')) {
      await db.prepare("ALTER TABLE typing_attempts ADD COLUMN plan_tier TEXT NOT NULL DEFAULT ''").run();
    }
  } catch { /* added by another request at the same moment */ }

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

export function generateVerificationToken(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(24)));
}

export async function hashTokenSha256(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(token));
  return `sha256_v1$${toHex(digest)}`;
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
      .prepare('SELECT id, name, email, plan, target_exam, daily_goal_wpm, email_verified, created_at FROM typing_users WHERE id = ? LIMIT 1')
      .bind(userId)
      .all();
    const row = res.results?.[0];
    if (!row) return null;
    return await applyPlanExpiry(db, mapUserRow(row));
  } catch {
    return null;
  }
}

/**
 * Ends a Pro Pass whose paid period is over. Called on login and on every signed-in request, so no
 * scheduled job is needed. The longest valid purchase counts. A Pro account without any purchase
 * record (set by hand) or with an empty end date (lifetime) never expires.
 */
export async function applyPlanExpiry(db: D1DatabaseLike, user: TypingUserRow): Promise<TypingUserRow> {
  if (user.plan !== 'pro') return user;
  try {
    const res = await db
      .prepare(
        `SELECT MAX(CASE WHEN valid_until = '' THEN '9999' ELSE valid_until END) AS until
         FROM typing_transactions WHERE user_id = ? AND plan_code <> 'free' AND status = 'completed'`
      )
      .bind(user.id)
      .all();
    const until = String(res.results?.[0]?.until || '');
    if (!until || until === '9999') return user;
    const nowIso = new Date().toISOString();
    if (until > nowIso) return { ...user, proUntil: until };
    // Re-checked inside the UPDATE, so a renewal paid at this very moment is never undone
    await db
      .prepare(
        `UPDATE typing_users SET plan = 'free', updated_at = ?
         WHERE id = ? AND plan = 'pro' AND NOT EXISTS (
           SELECT 1 FROM typing_transactions t
           WHERE t.user_id = typing_users.id AND t.plan_code <> 'free' AND t.status = 'completed'
             AND (t.valid_until = '' OR t.valid_until > ?)
         )`
      )
      .bind(nowIso, user.id, nowIso)
      .run();
    return { ...user, plan: 'free' };
  } catch {
    return user; // a database hiccup must not sign out or downgrade a paying student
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
    emailVerified: Number(row.email_verified || 0) === 1,
    createdAt: String(row.created_at || ''),
  };
}

export interface TypingTransactionRow {
  id: string;
  planCode: string;
  planName: string;
  amountInr: number;
  currency: string;
  paymentMethod: string;
  status: string;
  referenceId: string;
  validUntil: string;
  createdAt: string;
}

export function mapTransactionRow(row: Record<string, unknown>): TypingTransactionRow {
  return {
    id: String(row.id || ''),
    planCode: String(row.plan_code || ''),
    planName: String(row.plan_name || ''),
    amountInr: Number(row.amount_inr || 0),
    currency: String(row.currency || 'INR'),
    paymentMethod: String(row.payment_method || 'Preview Checkout'),
    status: String(row.status || 'completed'),
    referenceId: String(row.reference_id || ''),
    validUntil: String(row.valid_until || ''),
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
