import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, ADMIN_COOKIE_PATH } from '../_lib/auth';

export const runtime = 'edge';

export async function GET() {
  const res = new NextResponse(null, { status: 303, headers: { Location: '/admin/login' } });
  res.cookies.set(ADMIN_COOKIE, '', { httpOnly: true, secure: true, sameSite: 'strict', path: ADMIN_COOKIE_PATH, maxAge: 0 });
  return res;
}
