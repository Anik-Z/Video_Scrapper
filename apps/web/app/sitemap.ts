import type { MetadataRoute } from 'next';
import { GUIDES } from '@/lib/content/guides';
import { TOOLS } from '@/lib/content/tools';
import { absUrl, SITE } from '@/lib/site';

// Public, indexable pages only. Downloads, reports, and API paths are excluded (see robots.ts).
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date(SITE.lastReviewed);
  return [
    { url: absUrl('/'), lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: absUrl('/tools'), lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: absUrl('/guides'), lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: absUrl('/supported'), lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: absUrl('/status'), lastModified: now, changeFrequency: 'hourly', priority: 0.5 },
    { url: absUrl('/faq'), lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: absUrl('/report'), lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
    ...TOOLS.map((t) => ({ url: absUrl(`/tools/${t.slug}`), lastModified: new Date(t.updated), changeFrequency: 'weekly' as const, priority: 0.9 })),
    ...GUIDES.map((g) => ({ url: absUrl(`/guides/${g.slug}`), lastModified: new Date(g.modified), changeFrequency: 'monthly' as const, priority: 0.7 })),
    { url: absUrl('/legal/terms'), lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
    { url: absUrl('/legal/privacy'), lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
    { url: absUrl('/legal/acceptable-use'), lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
    { url: absUrl('/legal/dmca'), lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
  ];
}
