import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Required for Cloudflare Workers deployment via @cloudflare/next-on-pages
  experimental: {
    // Enable Edge Runtime compatibility
  },
  images: {
    // Allow external images from CDN & Cloudflare R2
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'upload.cbtrank.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn-icons-png.flaticon.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  // ── Admin subdomain (setup.cbtrank.com) ─────────────────────────────────────
  // Same behaviour as setup.odishaaspirants.com: the admin console is served at the
  // ROOT of the subdomain and public pages are NOT served there. These rules only
  // match requests whose Host is setup.cbtrank.com — cbtrank.com is untouched.
  async rewrites() {
    const adminHost = [{ type: 'host' as const, value: 'setup.cbtrank.com' }];
    return {
      beforeFiles: [
        { source: '/', has: adminHost, destination: '/admin' },
        { source: '/robots.txt', has: adminHost, destination: '/admin/robots.txt' },
        {
          source: '/:path((?!_next/|admin(?:/|$)|favicon\\.ico$|favicon\\.png$|apple-touch-icon\\.png$).+)',
          has: adminHost,
          destination: '/admin/:path',
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      {
        source: '/result',
        destination: '/scorecard',
        permanent: true,
      },
      {
        source: '/answerkey/:slug',
        destination: '/:slug/answerkey',
        permanent: true,
      },
      {
        source: '/index.php',
        destination: '/',
        permanent: true,
      },
      {
        source: '/:path*.php',
        destination: '/:path*',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
