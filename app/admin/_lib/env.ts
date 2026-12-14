/**
 * Admin panel environment access (Cloudflare Pages via @cloudflare/next-on-pages).
 * Secrets are read at request time — never hard-coded, never logged.
 *
 * Required (Cloudflare Pages → Settings → Variables and Secrets):
 *   ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_API_KEY
 * Required binding (wrangler.toml):
 *   [[d1_databases]] binding = "DB"
 */
import { getRequestContext } from '@cloudflare/next-on-pages';

export interface D1PreparedLike {
  bind: (...values: unknown[]) => D1PreparedLike;
  all: () => Promise<{ results?: Record<string, unknown>[] }>;
  run: () => Promise<unknown>;
}
export interface D1Like {
  prepare: (sql: string) => D1PreparedLike;
  /** Runs several statements in ONE round-trip (atomic transaction). */
  batch?: (stmts: D1PreparedLike[]) => Promise<{ results?: Record<string, unknown>[] }[]>;
}

type AnyEnv = Record<string, unknown>;

function getCfEnv(): AnyEnv {
  try {
    return (getRequestContext().env as unknown as AnyEnv) || {};
  } catch {
    return {};
  }
}

function pick(env: AnyEnv, key: string): string {
  const v = env[key] ?? process.env[key];
  return typeof v === 'string' ? v : '';
}

export function getAdminEnv() {
  const env = getCfEnv();
  return {
    username: pick(env, 'ADMIN_USERNAME').trim(),
    password: pick(env, 'ADMIN_PASSWORD'),
    apiKey: pick(env, 'ADMIN_API_KEY'),
    r2PublicDomain: (pick(env, 'R2_PUBLIC_DOMAIN') || 'https://upload.cbtrank.com').replace(/\/+$/, ''),
  };
}

/** Admin login is only possible when BOTH username and password secrets exist. */
export function isAdminConfigured(): boolean {
  const { username, password } = getAdminEnv();
  return Boolean(username && password && password.length >= 8);
}

export function getD1(): D1Like | null {
  const env = getCfEnv();
  const db = env.DB as D1Like | undefined;
  return db && typeof db.prepare === 'function' ? db : null;
}

/** Optional plain variable (non-secret settings such as RECALC_API_URL). */
export function getAdminVar(key: string): string {
  return pick(getCfEnv(), key).trim();
}
