import type { Metadata } from 'next';
import { SITE, absUrl } from './site';

interface PageMeta {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  type?: 'website' | 'article';
  publishedAt?: string;
  modifiedAt?: string;
}

/** Builds canonical, Open Graph, and Twitter metadata for one page. */
export function buildMetadata(page: PageMeta): Metadata {
  const url = absUrl(page.path);
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url },
    robots: page.noindex ? { index: false, follow: false } : { index: true, follow: true, 'max-image-preview': 'large' },
    openGraph: {
      title: page.title,
      description: page.description,
      url,
      siteName: SITE.name,
      locale: SITE.locale,
      type: page.type ?? 'website',
      ...(page.type === 'article' && page.publishedAt ? { publishedTime: page.publishedAt, modifiedTime: page.modifiedAt } : {}),
    },
    twitter: { card: 'summary_large_image', title: page.title, description: page.description },
  };
}
