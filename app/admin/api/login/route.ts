/**
 * POST /admin/api/login — plain form post (Server Actions with redirect() crash on
 * @cloudflare/next-on-pages: "Invariant: Missing initURL"), so classic route handlers are used.
 */
import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, checkCredentials, createSessionToken } from '../../_lib/auth';
import { basesForRequest, requestHostAllowed } from '../../_lib/host';
import { isAdminConfigured } from '../../_lib/env';
import { back, sameOrigin } from '../../_lib/http';

export const runtime = 'edge';

export async function POST(req: Request) {
  if (!requestHostAllowed(req)) return new NextResponse('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  if (!sameOrigin(req)) return new NextResponse('Forbidden', { status: 403 });
  if (!isAdminConfigured()) return back(req, '/admin/login?error=config');
  const fd = await req.formData();
  const ok = await checkCredentials(String(fd.get('username') || ''), String(fd.get('password') || ''));
  if (!ok) {
    await new Promise(r => setTimeout(r, 900)); // slow down password guessing
    return back(req, '/admin/login?error=invalid');
  }
  const { token, maxAge } = await createSessionToken();
  const res = back(req, '/admin');
  res.cookies.set(ADMIN_COOKIE, token, { httpOnly: true, secure: true, sameSite: 'strict', path: basesForRequest(req).cookiePath, maxAge });
  return res;
}
