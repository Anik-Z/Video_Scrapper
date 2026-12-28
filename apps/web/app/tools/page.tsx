import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, SectionTitle } from '@/components/ui';
import { JsonLd } from '@/components/JsonLd';
import { TOOLS } from '@/lib/content/tools';
import { buildMetadata } from '@/lib/seo';
import { breadcrumbSchema } from '@/lib/schema';

export const metadata: Metadata = buildMetadata({
  title: 'Video and Audio Download Tools',
  description: 'Free tools to save public YouTube, Instagram, Facebook, and TikTok videos as MP4 or MP3. Choose a platform and start downloading.',
  path: '/tools',
});

export default function ToolsIndex() {
  return (
    <div className="space-y-8">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Tools', path: '/tools' }])} />
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Tools', path: '/tools' }]} />
      <SectionTitle eyebrow="Tools" title="Choose a downloader">
        Each tool is for one platform or one format. Pick the one that matches your link.
      </SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        {TOOLS.map((t) => (
          <Link key={t.slug} href={`/tools/${t.slug}`} className="group">
            <Card className="h-full transition group-hover:border-brand/50">
              <p className="font-semibold text-ink group-hover:text-brand">{t.h1}</p>
              <p className="mt-1 text-sm text-muted">{t.description}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
