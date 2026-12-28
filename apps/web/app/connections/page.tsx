import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Social Connections',
  description: 'Connect your YouTube, Instagram, Facebook, and TikTok accounts to publish edited videos directly.',
};

const PLATFORMS = [
  {
    name: 'YouTube Shorts / Video',
    scope: 'YouTube Data API v3 (OAuth 2.0)',
    envVar: 'YOUTUBE_OAUTH_CLIENT_ID',
    description: 'Publish MP4 videos and Shorts straight to your channel with title, description, and tags.',
  },
  {
    name: 'Instagram Reels',
    scope: 'Meta Graph API (Business / Creator account)',
    envVar: 'META_APP_ID',
    description: 'Upload 9:16 Reels directly with captions to connected Instagram Business or Creator accounts.',
  },
  {
    name: 'Facebook Reels / Pages',
    scope: 'Meta Graph API (Pages Publish permission)',
    envVar: 'META_APP_ID',
    description: 'Post edited videos directly to Facebook Pages you manage.',
  },
  {
    name: 'TikTok',
    scope: 'TikTok Content Posting API (OAuth 2.0)',
    envVar: 'TIKTOK_CLIENT_KEY',
    description: 'Send edited videos directly as drafts or public posts to your TikTok account.',
  },
];

export default function ConnectionsPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">Social Connections</h1>
          <p className="mt-2 text-sm text-muted">
            Link your social accounts to publish videos straight from the <Link href="/editor" className="text-brand underline">Editor</Link>.
          </p>
        </div>
        <Link href="/editor" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-fg transition hover:opacity-90">
          Open Editor
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {PLATFORMS.map((p) => (
          <div key={p.name} className="flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-ink">{p.name}</h2>
                <p className="text-xs text-muted">{p.scope}</p>
              </div>
              <span className="rounded-full border border-line bg-surface2 px-2.5 py-0.5 text-xs font-medium text-muted">
                OAuth Ready
              </span>
            </div>
            <p className="mt-3 flex-1 text-sm text-muted">{p.description}</p>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
              <code className="text-xs text-muted">{p.envVar}</code>
              <span className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink">
                Connect (Coming Soon)
              </span>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-8 text-xs text-muted">
        Direct publishing requires registering OAuth apps with Google (YouTube), Meta (Instagram/Facebook), and TikTok and setting the corresponding client IDs/secrets in your server environment.
      </p>
    </section>
  );
}
