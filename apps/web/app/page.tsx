import type { Metadata } from 'next';
import Link from 'next/link';
import { DownloadForm } from '@/components/DownloadForm';
import { History } from '@/components/History';
import { AdSlot } from '@/components/AdSlot';
import { Card, SectionTitle } from '@/components/ui';
import { IconClock, IconShield, IconDownload } from '@/components/Icons';
import { JsonLd } from '@/components/JsonLd';
import { TOOLS } from '@/lib/content/tools';
import { GUIDES } from '@/lib/content/guides';
import { buildMetadata } from '@/lib/seo';
import { SITE } from '@/lib/site';
import { faqSchema, organizationSchema, webApplicationSchema, websiteSchema } from '@/lib/schema';

export const metadata: Metadata = {
  ...buildMetadata({ title: `${SITE.name}: Save Public Videos as MP4 or MP3`, description: SITE.description, path: '/' }),
  title: { absolute: `${SITE.name}: Save Public Videos as MP4 or MP3` },
};

const PILLARS = [
  { icon: IconDownload, title: 'Four platforms', text: 'YouTube, Instagram, Facebook, and TikTok in one place. Paste a link and go.' },
  { icon: IconClock, title: 'Gone in 15 minutes', text: 'Files are deleted automatically. We never keep your downloads.' },
  { icon: IconShield, title: 'Private by design', text: 'No account. Your history stays in your browser, and we never use login cookies.' },
];

const HOME_FAQ = [
  { q: 'What is Clipsave?', a: 'Clipsave is a free web tool that saves public videos from YouTube, Instagram, Facebook, and TikTok as MP4 video or MP3 audio.' },
  { q: 'Is Clipsave free?', a: 'Yes. Free downloads have a daily limit.' },
  { q: 'Do I need to create an account?', a: 'No. Clipsave works without an account, and we do not ask for social media logins.' },
  { q: 'How long are files kept?', a: 'Files are deleted about 15 minutes after they are prepared.' },
];

export default function HomePage() {
  return (
    <div className="space-y-14">
      <JsonLd
        data={[
          organizationSchema(),
          websiteSchema(),
          webApplicationSchema({
            name: SITE.name,
            description: SITE.description,
            path: '/',
            featureList: ['Download public YouTube videos', 'Download public Instagram reels', 'Download public Facebook videos', 'Download public TikTok videos', 'MP3 audio extraction'],
          }),
          faqSchema(HOME_FAQ),
        ]}
      />

      <section className="space-y-6 pt-2">
        <SectionTitle eyebrow="Video downloader" title="Save public videos in seconds">
          Paste a link from YouTube, Instagram, Facebook, or TikTok. Pick a quality, then download. Only save content you have permission to use.
        </SectionTitle>
        <DownloadForm />
      </section>

      <section aria-labelledby="about" className="space-y-3">
        <h2 id="about" className="text-xl font-semibold text-ink">What is Clipsave?</h2>
        <p className="rounded-xl bg-brand/5 p-4 leading-relaxed text-ink" data-answer="true">
          <strong>Short answer: </strong>
          {HOME_FAQ[0]!.a} Files are ready in seconds and deleted after 15 minutes. Clipsave never uses your social media accounts.
        </p>
      </section>

      <section aria-labelledby="pillars" className="grid gap-4 sm:grid-cols-3">
        <h2 id="pillars" className="sr-only">Why Clipsave</h2>
        {PILLARS.map(({ icon: Icon, title, text }) => (
          <Card key={title} className="space-y-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon aria-hidden="true" /></span>
            <h3 className="font-semibold text-ink">{title}</h3>
            <p className="text-sm text-muted">{text}</p>
          </Card>
        ))}
      </section>

      <section aria-labelledby="tools-home" className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2 id="tools-home" className="text-xl font-semibold text-ink">Popular downloaders</h2>
          <Link href="/tools" className="text-sm font-medium text-brand hover:underline">All tools</Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {TOOLS.slice(0, 4).map((t) => (
            <li key={t.slug}>
              <Link href={`/tools/${t.slug}`} className="group block">
                <Card className="h-full transition group-hover:border-brand/50">
                  <p className="font-semibold text-ink group-hover:text-brand">{t.h1}</p>
                  <p className="mt-1 text-sm text-muted">{t.shortAnswer}</p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <AdSlot />

      <section aria-labelledby="how" className="space-y-4">
        <h2 id="how" className="text-xl font-semibold text-ink">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            ['Paste', 'Copy a public video link and paste it above. We recognize the platform instantly.'],
            ['Choose', 'Pick a video quality or audio only. Smaller files finish faster.'],
            ['Download', 'We prepare your file. Save it before the timer runs out.'],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-brand-fg">{i + 1}</span>
              <div>
                <p className="font-semibold text-ink">{t}</p>
                <p className="text-sm text-muted">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq-home" className="space-y-4">
        <h2 id="faq-home" className="text-xl font-semibold text-ink">Questions</h2>
        <dl className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {HOME_FAQ.map((f) => (
            <div key={f.q} className="p-5">
              <dt className="font-semibold text-ink">{f.q}</dt>
              <dd className="mt-2 text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted">
          More answers in the <Link href="/faq" className="text-brand underline">FAQ</Link> and{' '}
          <Link href="/guides" className="text-brand underline">guides</Link>, such as{' '}
          <Link href={`/guides/${GUIDES[0]!.slug}`} className="text-brand underline">{GUIDES[0]!.title}</Link>.
        </p>
      </section>

      <section aria-labelledby="recent" className="space-y-4">
        <h2 id="recent" className="sr-only">Your recent downloads</h2>
        <History />
      </section>
    </div>
  );
}
