// Single source of truth for site identity. Change the name and URL here only.
export const SITE = {
  name: 'Clipsave',
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
  tagline: 'Save public videos from YouTube, Instagram, Facebook, and TikTok',
  description:
    'Clipsave downloads public videos from YouTube, Instagram, Facebook, and TikTok as MP4 or MP3. Paste a link, pick a quality, and save. Files expire after 15 minutes.',
  locale: 'en_US',
  language: 'en',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'support@example.com',
  lastReviewed: '2026-12-27',
} as const;

export function absUrl(path = '/'): string {
  return `${SITE.url}${path.startsWith('/') ? path : `/${path}`}`;
}
