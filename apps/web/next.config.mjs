const API_INTERNAL_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

// SEC-101. 'unsafe-inline' is needed by Next.js hydration in this scaffold.
// Replace with nonce-based scripts before launch (tracked in docs/05).
// Ad network origin is allowed only when configured. Without it, no third-party script can run.
const AD_ORIGIN = process.env.NEXT_PUBLIC_AD_SNIPPET_ORIGIN ?? '';
const adSources = AD_ORIGIN ? ` ${AD_ORIGIN}` : '';
const devScriptSources = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${devScriptSources}${adSources}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' https: data: blob:${adSources}`,
  "media-src 'self' blob:",
  `connect-src 'self'${adSources}`,
  `frame-src${adSources || " 'none'"}`,
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Same-origin API: the browser talks only to this site, so cookies work without CORS.
  async rewrites() {
    return [{ source: '/v1/:path*', destination: `${API_INTERNAL_URL}/v1/:path*` }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
