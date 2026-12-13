/** robots.txt for the admin subdomain (setup.cbtrank.com/robots.txt is rewritten here): block everything. */
export const runtime = 'edge';
export function GET() {
  return new Response('User-agent: *\nDisallow: /\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  });
}
