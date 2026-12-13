/** Helpers for admin POST route handlers (no Server Actions — see note in api/*). */
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from './auth';
import { basesForRequest, requestHostAllowed } from './host';

/** Same-origin guard (the session cookie is SameSite=Strict too). Compares the
 *  browser's Origin with the Host header the browser sent (works behind any proxy). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // some browsers omit Origin on same-origin form posts
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim().toLowerCase();
  try { return Boolean(host) && new URL(origin).host.toLowerCase() === host; } catch { return false; }
}

export function wantsJson(req: Request): boolean {
  return (req.headers.get('accept') || '').includes('application/json');
}

/** Map an internal '/admin/…' path to this host's admin URL ('/…' on setup.cbtrank.com). */
export function hostPath(req: Request, path: string): string {
  const safe = path.startsWith('/admin') ? path : '/admin';
  const { base } = basesForRequest(req);
  return base ? safe : (safe.replace(/^\/admin(?=\/|\?|$)/, '') || '/');
}

/** 303 redirect with a RELATIVE Location (always stays on the domain the admin is using). */
export function back(req: Request, path: string): NextResponse {
  return new NextResponse(null, { status: 303, headers: { Location: hostPath(req, path) } });
}

export async function guard(req: Request): Promise<NextResponse | null> {
  if (!requestHostAllowed(req)) return new NextResponse('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  if (!sameOrigin(req)) return new NextResponse('Forbidden', { status: 403 });
  if (!(await isAdminAuthenticated())) {
    return wantsJson(req)
      ? NextResponse.json({ error: 'Session expired — please log in again.', redirect: hostPath(req, '/admin/login') }, { status: 401 })
      : back(req, '/admin/login');
  }
  return null;
}

export function refreshPublic(paths: string[]) {
  for (const p of paths) { try { revalidatePath(p); } catch { /* best effort */ } }
}

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Unexpected error');
/** Browsers submit <textarea> line breaks as CRLF — store LF exactly like the existing data. */
export const field = (fd: FormData, k: string) => String(fd.get(k) ?? '').replace(/\r\n?/g, '\n');
export const checked = (fd: FormData, k: string) => fd.get(k) === 'on' || fd.get(k) === '1';
