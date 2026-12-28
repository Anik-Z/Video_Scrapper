import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GuideView } from '@/components/GuideView';
import { GUIDES, guideBySlug } from '@/lib/content/guides';
import { buildMetadata } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const guide = guideBySlug(params.slug);
  if (!guide) return {};
  return buildMetadata({
    title: guide.title,
    description: guide.description,
    path: `/guides/${guide.slug}`,
    type: 'article',
    publishedAt: guide.published,
    modifiedAt: guide.modified,
  });
}

export default function GuidePage({ params }: { params: { slug: string } }) {
  const guide = guideBySlug(params.slug);
  if (!guide) notFound();
  return <GuideView guide={guide} />;
}
