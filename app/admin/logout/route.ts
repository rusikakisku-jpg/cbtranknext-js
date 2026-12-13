import { NextResponse } from 'next/server';
import { ADMIN_COOKIE } from '../_lib/auth';
import { basesForRequest, adminHref } from '../_lib/host';

export const runtime = 'edge';

export async function GET(req: Request) {
  const b = basesForRequest(req);
  const res = new NextResponse(null, { status: 303, headers: { Location: adminHref(b.base, '/login') } });
  res.cookies.set(ADMIN_COOKIE, '', { httpOnly: true, secure: true, sameSite: 'strict', path: b.cookiePath, maxAge: 0 });
  return res;
}
