import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, SectionTitle } from '@/components/ui';
import { JsonLd } from '@/components/JsonLd';
import { GUIDES } from '@/lib/content/guides';
import { buildMetadata } from '@/lib/seo';
import { breadcrumbSchema } from '@/lib/schema';

export const metadata: Metadata = buildMetadata({
  title: 'Guides: Downloading Videos Safely and Legally',
  description: 'Practical guides on video downloads: legality, MP4 vs MP3, saving on a phone, and fixing failed downloads.',
  path: '/guides',
});

export default function GuidesIndex() {
  return (
    <div className="space-y-8">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides' }])} />
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides' }]} />
      <SectionTitle eyebrow="Guides" title="Guides" />
      <div className="grid gap-4">
        {GUIDES.map((g) => (
          <Link key={g.slug} href={`/guides/${g.slug}`} className="group">
            <Card className="transition group-hover:border-brand/50">
              <p className="font-semibold text-ink group-hover:text-brand">{g.title}</p>
              <p className="mt-1 text-sm text-muted">{g.description}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
