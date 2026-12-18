export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { sessionCookieOptions } from '../../../../typing/_lib/db';

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ ...sessionCookieOptions(req, 0), value: '' });
  return res;
}
