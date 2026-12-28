import Link from 'next/link';
import { Breadcrumbs } from './Breadcrumbs';
import { JsonLd } from './JsonLd';
import { SectionTitle, Card } from './ui';
import { TOOLS } from '@/lib/content/tools';
import type { Guide } from '@/lib/content/guides';
import { absUrl } from '@/lib/site';
import { articleSchema, breadcrumbSchema, faqSchema } from '@/lib/schema';

export function GuideView({ guide }: { guide: Guide }) {
  const path = `/guides/${guide.slug}`;
  const tools = guide.relatedTools.map((slug) => TOOLS.find((t) => t.slug === slug)).filter((t): t is (typeof TOOLS)[number] => Boolean(t));

  return (
    <article className="mx-auto max-w-3xl space-y-10">
      <JsonLd
        data={[
          articleSchema({ title: guide.title, description: guide.description, path, published: guide.published, modified: guide.modified }),
          faqSchema(guide.faqs),
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Guides', path: '/guides' },
            { name: guide.title, path },
          ]),
        ]}
      />
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides' }, { name: guide.title, path }]} />
      <header className="space-y-4">
        <SectionTitle eyebrow="Guide" title={guide.title} />
        <p className="text-sm text-muted">
          Published <time dateTime={guide.published}>{guide.published}</time> · Updated <time dateTime={guide.modified}>{guide.modified}</time>
        </p>
        <p className="rounded-xl bg-brand/5 p-4 text-base leading-relaxed text-ink" data-answer="true">
          <strong className="font-semibold">Short answer: </strong>
          {guide.shortAnswer}
        </p>
      </header>

      {guide.sections.map((s) => (
        <section key={s.heading} aria-labelledby={`h-${s.heading}`} className="space-y-3">
          <h2 id={`h-${s.heading}`} className="text-xl font-semibold text-ink">{s.heading}</h2>
          {s.paragraphs.map((p) => (
            <p key={p.slice(0, 50)} className="leading-relaxed text-muted">{p}</p>
          ))}
        </section>
      ))}

      <section aria-labelledby="faq" className="space-y-3">
        <h2 id="faq" className="text-xl font-semibold text-ink">Questions</h2>
        {guide.faqs.map((f) => (
          <div key={f.q}>
            <h3 className="font-semibold text-ink">{f.q}</h3>
            <p className="text-muted">{f.a}</p>
          </div>
        ))}
      </section>

      {tools.length > 0 && (
        <section aria-labelledby="tools-h" className="space-y-3">
          <h2 id="tools-h" className="text-xl font-semibold text-ink">Try the tools</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {tools.map((t) => (
              <li key={t.slug}>
                <Link href={`/tools/${t.slug}`} className="block">
                  <Card className="transition hover:border-brand/50">
                    <p className="font-semibold text-ink">{t.h1}</p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-xs text-muted">Canonical: <span>{absUrl(path)}</span></p>
    </article>
  );
}
