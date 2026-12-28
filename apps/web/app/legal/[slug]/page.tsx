import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Alert, SectionTitle } from '@/components/ui';

// Placeholder pages. Replace the body with counsel-approved text (docs/07 to docs/10).
const DOCS: Record<string, { title: string; source: string }> = {
  terms: { title: 'Terms of Service', source: 'docs/07-terms-of-service.md' },
  privacy: { title: 'Privacy Policy', source: 'docs/08-privacy-policy.md' },
  'acceptable-use': { title: 'Acceptable Use Policy', source: 'docs/legal/10-acceptable-use-policy.md' },
  dmca: { title: 'Copyright Policy', source: 'docs/legal/09-dmca-takedown-procedure.md' },
};

export function generateStaticParams() {
  return Object.keys(DOCS).map((slug) => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  return { title: DOCS[params.slug]?.title ?? 'Legal' };
}

export default function LegalPage({ params }: { params: { slug: string } }) {
  const doc = DOCS[params.slug];
  if (!doc) notFound();
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <SectionTitle eyebrow="Legal" title={doc.title} />
      <Alert tone="warn" title="Draft">
        <p>This text has not been approved by legal counsel and must not be published as-is. Source: <code>{doc.source}</code>.</p>
      </Alert>
    </article>
  );
}
