import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Free daily downloads per platform, monthly Pro plan ($2/month for 200 videos per IP), and custom plans.',
};

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    highlight: false,
    description: 'Great for occasional everyday downloads.',
    features: [
      '5 downloads per platform per day',
      'YouTube, Instagram, Facebook & TikTok (20/day total)',
      'MP4 (up to 1080p) and MP3 audio',
      'Resets automatically every day (UTC)',
    ],
    cta: 'Start Downloading',
    href: '/',
  },
  {
    name: 'Pro',
    price: '$2',
    period: '/ month per IP',
    highlight: true,
    description: 'For regular creators and heavy daily downloaders.',
    features: [
      '200 video downloads per month per IP',
      'All supported platforms included',
      'MP4 (up to 1080p) and MP3 audio',
      'Priority queue & fewer interruptions',
    ],
    cta: 'Subscribe (Coming Soon)',
    href: '/report',
  },
  {
    name: 'Custom',
    price: 'Custom',
    period: 'tailored quota',
    highlight: false,
    description: 'Need higher monthly limits, API access, or team IPs?',
    features: [
      'Custom monthly download limits',
      'Multiple IP allowlists supported',
      'Flexible billing cycles',
      'Direct support & SLA options',
    ],
    cta: 'Contact Us',
    href: '/report',
  },
];

export default function PricingPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Simple, transparent pricing</h1>
        <p className="mt-3 text-base text-muted">
          Get 5 free downloads per platform every day. Upgrade to Pro for 200 videos a month per IP, or ask for a custom plan.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`flex flex-col rounded-2xl border bg-surface p-6 shadow-sm transition hover:shadow-md ${
              plan.highlight ? 'border-brand ring-2 ring-brand/20' : 'border-line'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-ink">{plan.name}</h2>
              {plan.highlight ? (
                <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-medium text-brand-fg">Popular</span>
              ) : null}
            </div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-bold text-ink">{plan.price}</span>
              <span className="text-sm text-muted">{plan.period}</span>
            </div>
            <p className="mt-2 text-sm text-muted">{plan.description}</p>
            <ul className="mt-6 flex-1 space-y-2.5 text-sm text-ink">
              {plan.features.map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <span className="font-bold text-brand">✓</span>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <Link
              href={plan.href}
              className={`mt-8 block w-full rounded-lg px-4 py-2.5 text-center text-sm font-medium transition ${
                plan.highlight
                  ? 'bg-brand text-brand-fg hover:opacity-90'
                  : 'border border-line text-ink hover:bg-surface2'
              }`}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>

      <p className="mt-8 text-center text-xs text-muted">
        Online checkout (Stripe / bKash / SSLCommerz) will be enabled once payment credentials are configured.
      </p>
    </section>
  );
}
