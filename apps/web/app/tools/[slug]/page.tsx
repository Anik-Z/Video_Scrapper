import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/ToolPageView';
import { TOOLS, toolBySlug } from '@/lib/content/tools';
import { buildMetadata } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const tool = toolBySlug(params.slug);
  if (!tool) return {};
  return buildMetadata({ title: tool.title, description: tool.description, path: `/tools/${tool.slug}` });
}

export default function ToolPage({ params }: { params: { slug: string } }) {
  const tool = toolBySlug(params.slug);
  if (!tool) notFound();
  return <ToolPageView tool={tool} />;
}
