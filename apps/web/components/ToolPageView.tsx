import Link from 'next/link';
import { DownloadForm } from './DownloadForm';
import { AdSlot } from './AdSlot';
import { Breadcrumbs } from './Breadcrumbs';
import { Card, SectionTitle } from './ui';
import { TOOLS, type ToolPage } from '@/lib/content/tools';
import { JsonLd } from './JsonLd';
import { breadcrumbSchema, faqSchema, howToSchema, webApplicationSchema } from '@/lib/schema';

export function ToolPageView({ tool }: { tool: ToolPage }) {
  const path = `/tools/${tool.slug}`;
  const related = tool.related.map((slug) => TOOLS.find((t) => t.slug === slug)).filter((t): t is ToolPage => Boolean(t));

  return (
    <article className="space-y-12">
      <JsonLd
        data={[
          webApplicationSchema({ name: tool.title, description: tool.description, path, featureList: tool.featureList }),
          howToSchema({ name: tool.h1, description: tool.shortAnswer, steps: tool.steps }),
          faqSchema(tool.faqs),
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Tools', path: '/tools' },
            { name: tool.h1, path },
          ]),
        ]}
      />

      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Tools', path: '/tools' }, { name: tool.h1, path }]} />

      <section className="space-y-5">
        <SectionTitle eyebrow={tool.kind === 'audio' ? 'Audio' : 'Video'} title={tool.h1} />
        {/* AEO: a direct answer in the first paragraph, quotable by search and AI assistants. */}
        <p className="rounded-xl bg-brand/5 p-4 text-base leading-relaxed text-ink" data-answer="true">
          <strong className="font-semibold">Short answer: </strong>
          {tool.shortAnswer}
        </p>
        <DownloadForm />
        <p className="text-xs text-muted">Last reviewed {tool.updated}. Only download content you have permission to use.</p>
      </section>

      <section aria-labelledby="how-heading" className="space-y-5">
        <h2 id="how-heading" className="text-xl font-semibold text-ink">How to {tool.kind === 'audio' ? 'convert' : 'download'} it</h2>
        <ol className="space-y-3">
          {tool.steps.map((step, i) => (
            <li key={step.name} className="flex gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-brand-fg">{i + 1}</span>
              <div>
                <p className="font-semibold text-ink">{step.name}</p>
                <p className="text-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <AdSlot />

      <section aria-labelledby="about-heading" className="prose-section space-y-4 text-muted">
        <h2 id="about-heading" className="text-xl font-semibold text-ink">About this tool</h2>
        {tool.intro.map((p) => (
          <p key={p.slice(0, 40)}>{p}</p>
        ))}
      </section>

      <section aria-labelledby="faq-heading" className="space-y-4">
        <h2 id="faq-heading" className="text-xl font-semibold text-ink">Frequently asked questions</h2>
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {tool.faqs.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="space-y-4">
          <h2 id="related-heading" className="text-xl font-semibold text-ink">Related tools</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {related.map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`} className="group">
                <Card className="h-full transition group-hover:border-brand/50">
                  <p className="font-semibold text-ink group-hover:text-brand">{t.h1}</p>
                  <p className="mt-1 text-sm text-muted">{t.description}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
