import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Card, SectionTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Supported platforms' };

const PLATFORMS = [
  { name: 'YouTube', links: ['youtube.com/watch', 'youtu.be/…'], limits: 'Public videos up to 60 minutes. Shorts work too.' },
  { name: 'Instagram', links: ['instagram.com/reel/…', 'instagram.com/p/…'], limits: 'Public posts and reels. Private accounts are not supported.' },
  { name: 'Facebook', links: ['facebook.com/watch…', 'fb.watch/…'], limits: 'Public videos only.' },
  { name: 'TikTok', links: ['tiktok.com/@…/video/…', 'vm.tiktok.com/…'], limits: 'Public videos only.' },
];

export default function SupportedPage() {
  return (
    <div className="space-y-8">
      <SectionTitle eyebrow="Coverage" title="Supported platforms">
        Paste a link to a single public video. Profile pages, playlists, and search results are not supported.
      </SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        {PLATFORMS.map((p) => (
          <Card key={p.name} className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ink">{p.name}</h2>
              <Badge tone="brand">Supported</Badge>
            </div>
            <ul className="flex flex-wrap gap-2">
              {p.links.map((l) => (
                <li key={l}><code className="rounded-md bg-surface2 px-2 py-1 text-xs text-muted">{l}</code></li>
              ))}
            </ul>
            <p className="text-sm text-muted">{p.limits}</p>
          </Card>
        ))}
      </div>
      <p className="text-sm text-muted">
        Platforms change their sites often, which can briefly stop downloads from one of them. Check the{' '}
        <Link href="/status" className="font-medium text-brand underline">live status page</Link> before reporting a problem.
      </p>
    </div>
  );
}
