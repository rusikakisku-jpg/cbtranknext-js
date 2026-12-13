/**
 * Admin host handling — same idea as odishaaspirants src/utils/adminHost.js:
 *  - On the dedicated admin subdomain (setup.cbtrank.com) the console lives at the ROOT
 *    ("/", "/exams", "/blogs" …) and public pages are not served there.
 *  - Everywhere else (cbtrank.com) it stays under "/admin".
 * The host → path mapping itself is done by the host-conditioned rewrites in next.config.ts.
 */
import { headers } from 'next/headers';
import { getRequestContext } from '@cloudflare/next-on-pages';

export const ADMIN_SUBDOMAIN = (process.env.ADMIN_SUBDOMAIN || 'setup.cbtrank.com').trim().toLowerCase();
export const PUBLIC_SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://cbtrank.com').replace(/\/+$/, '');

export interface AdminBases {
  /** '' on setup.cbtrank.com, '/admin' everywhere else */
  base: string;
  /** 'https://cbtrank.com' on setup.cbtrank.com (public pages live there), '' elsewhere */
  pub: string;
  /** cookie path for the admin session on this host */
  cookiePath: string;
}

export function hostFromHeaders(h: { get(name: string): string | null }): string {
  return (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].split(':')[0].trim().toLowerCase();
}

export function isAdminSubdomain(host: string): boolean {
  return Boolean(host) && host === ADMIN_SUBDOMAIN;
}

export function basesForHost(host: string): AdminBases {
  return isAdminSubdomain(host)
    ? { base: '', pub: PUBLIC_SITE_URL, cookiePath: '/' }
    : { base: '/admin', pub: '', cookiePath: '/admin' };
}

/** Server components / route handlers using next/headers. */
export async function getAdminBases(): Promise<AdminBases> {
  return basesForHost(hostFromHeaders(await headers()));
}

/** Route handlers that have the Request object. */
export function basesForRequest(req: Request): AdminBases {
  return basesForHost(hostFromHeaders(req.headers));
}

/**
 * The admin console is served ONLY on the admin subdomain. On any other host
 * (cbtrank.com/admin, *.pages.dev previews …) every admin URL returns a normal 404,
 * so nobody can discover the console from the main domain.
 * ADMIN_EXTRA_HOSTS (comma separated, optional) is only for local testing.
 */
export function isAdminHostAllowed(host: string): boolean {
  if (isAdminSubdomain(host)) return true;
  let extra = process.env.ADMIN_EXTRA_HOSTS || '';
  try {
    const env = getRequestContext().env as unknown as Record<string, unknown>;
    if (typeof env.ADMIN_EXTRA_HOSTS === 'string') extra = env.ADMIN_EXTRA_HOSTS;
  } catch { /* not on Cloudflare */ }
  return extra.split(',').map(s => s.trim().toLowerCase()).filter(Boolean).includes(host);
}

export async function adminHostAllowed(): Promise<boolean> {
  return isAdminHostAllowed(hostFromHeaders(await headers()));
}

export function requestHostAllowed(req: Request): boolean {
  return isAdminHostAllowed(hostFromHeaders(req.headers));
}

/** Build an admin link: adminHref('', '/exams') → '/exams'; adminHref('/admin', '/') → '/admin'. */
export function adminHref(base: string, path = '/'): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  if (p === '/' || p === '') return base || '/';
  return `${base}${p}`;
}
