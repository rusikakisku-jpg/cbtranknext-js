/**
 * Admin session auth — stateless, signed cookie (HMAC-SHA256, Web Crypto / edge-safe).
 * Changing ADMIN_USERNAME / ADMIN_PASSWORD / ADMIN_API_KEY instantly logs out every session.
 */
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { getAdminEnv, isAdminConfigured } from './env';
import { getAdminBases, adminHref, adminHostAllowed } from './host';

export const ADMIN_COOKIE = 'cbt_admin_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hmacHex(key: string, message: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', k, enc.encode(message)));
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function signingKey(): string {
  const { username, password, apiKey } = getAdminEnv();
  return `cbtrank-admin\u0000${username.toLowerCase()}\u0000${password}\u0000${apiKey}`;
}

export async function createSessionToken(): Promise<{ token: string; maxAge: number }> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const sig = await hmacHex(signingKey(), `v1.${exp}`);
  return { token: `v1.${exp}.${sig}`, maxAge: SESSION_TTL_SECONDS };
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token || !isAdminConfigured()) return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const exp = parseInt(parts[1], 10);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = await hmacHex(signingKey(), `v1.${exp}`);
  return safeEqual(parts[2], expected);
}

/** Constant-time credential check (compares HMAC digests, not raw strings). */
export async function checkCredentials(username: string, password: string): Promise<boolean> {
  if (!isAdminConfigured()) return false;
  const env = getAdminEnv();
  const key = 'cbtrank-admin-login-compare';
  const [u1, u2, p1, p2] = await Promise.all([
    hmacHex(key, username.trim().toLowerCase()),
    hmacHex(key, env.username.toLowerCase()),
    hmacHex(key, password),
    hmacHex(key, env.password),
  ]);
  const okUser = safeEqual(u1, u2);
  const okPass = safeEqual(p1, p2);
  return okUser && okPass;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifySessionToken(store.get(ADMIN_COOKIE)?.value);
}

/** Use at the top of every protected admin page and server action. */
export async function requireAdmin(): Promise<void> {
  if (!(await adminHostAllowed())) notFound(); // wrong host: plain 404, never reveal /admin/login
  if (!(await isAdminAuthenticated())) redirect(adminHref((await getAdminBases()).base, '/login'));
}
