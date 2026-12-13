/** robots.txt for the admin subdomain (setup.cbtrank.com/robots.txt is rewritten here): block everything. */
import { requestHostAllowed } from '../_lib/host';

export const runtime = 'edge';
export function GET(req: Request) {
  if (!requestHostAllowed(req)) return new Response('Not Found', { status: 404 });
  return new Response('User-agent: *\nDisallow: /\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  });
}
