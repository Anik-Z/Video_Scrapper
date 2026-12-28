# 17. SEO, AEO, and monetization

**Owner:** Growth and engineering | **Last reviewed:** 2026-12-27

Clipsave earns reach from search engines and AI answer engines, then monetizes that traffic.
This document describes what is built, how it is measured, and what must happen before ads go live.

## 1. Definitions

- **SEO** (search engine optimization): making pages rank in Google and Bing results.
- **AEO** (answer engine optimization): making pages quotable by AI assistants (ChatGPT, Claude, Perplexity, Gemini) and featured snippets.
- **Monetization**: advertising today, optional Pro subscription later (docs/11, phase 8).

## 2. What is built

### Technical SEO
| Item | Where |
|---|---|
| Canonical URL on every public page | `apps/web/lib/seo.ts`, `alternates.canonical` |
| Open Graph and Twitter cards, dynamic OG image | `app/opengraph-image.tsx`, `lib/seo.ts` |
| XML sitemap generated from content | `app/sitemap.ts` |
| robots.txt that blocks `/v1/`, `/admin/`, per-user `/download/`, and report status | `app/robots.ts` |
| Web app manifest and generated icon | `app/manifest.ts`, `app/icon.tsx` |
| Static prerendering of all content pages | `generateStaticParams` on `/tools/[slug]`, `/guides/[slug]` |
| `noindex` on private pages | `/download/[jobId]` (via robots), `/report/status` (metadata) |
| Language, `metadataBase`, `applicationName`, theme color | `app/layout.tsx` |

### Structured data (schema.org JSON-LD)
| Page | Types |
|---|---|
| Home | Organization, WebSite, WebApplication, FAQPage |
| Tool pages | WebApplication, HowTo (steps), FAQPage, BreadcrumbList |
| Guides | Article (with datePublished and dateModified), FAQPage, BreadcrumbList |

`components/JsonLd.tsx` escapes `<` so content cannot break out of the script tag.

### AEO
- Every tool and guide opens with a labelled **short answer** paragraph (`data-answer="true"`), written to be quoted as-is.
- Questions are real user questions, answered in one or two sentences, marked up as FAQPage.
- `/llms.txt` (https://llmstxt.org) lists the pages worth citing, each with its short answer.
- robots.txt explicitly allows the main AI crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, PerplexityBot, Google-Extended) on public pages only.

### Content
| Type | Pages | Purpose |
|---|---|---|
| Tool landing pages | YouTube video, YouTube to MP3, Instagram reel, Facebook video, TikTok video | Transactional searches ("youtube video downloader") |
| Guides | Legality, why downloads fail, MP4 vs MP3, saving on a phone | Informational searches, trust, and links back to tools |
| Support pages | FAQ, supported platforms, system status | Reduces support load, earns long-tail queries |

Each tool page links to related tools. Each guide links to the relevant tools. The home page links to
the four most important tools.

## 3. Content rules (keep them)

1. **Accuracy over reach.** Never claim watermark removal, "any video", bypassing private content, or "legal to download anything". Every page states the permission requirement.
2. **One intent per page.** Do not stuff a page with unrelated keywords.
3. **Visible dates.** Show "Last reviewed" and publish/update dates. Update them when content changes.
4. **No thin pages.** Add a new tool or guide only when it answers a distinct question with real content.
5. **Review by counsel** for any new claim about legality or platform terms.

## 4. Measurement (set up before launch)

| Metric | Source | Target (90 days) |
|---|---|---|
| Organic sessions | Search Console + analytics (consent-gated) | Growth month over month |
| Indexed pages | Search Console coverage | All tool and guide pages indexed |
| Rich result errors | Search Console enhancements | Zero structured data errors |
| Job success rate by landing page | `job_daily_stats` view (no PII) | At least 85% |
| Download rate per landing page | `track()` events (`download_started`) | Tracked, compared per page |
| AI citations | Manual monthly check of 20 target queries | Presence on at least 5 |

Events use `lib/analytics.ts`, which writes to `window.dataLayer` only with analytics consent. Connect
Google Tag Manager or another tag manager there when a provider is approved. Do not add a tracker before the privacy policy lists it.

## 5. Monetization

### Advertising (phase 1)
- Ads are off by default (`NEXT_PUBLIC_ADS_ENABLED=false`).
- `components/AdSlot.tsx` renders nothing unless ads are enabled **and** the visitor accepted advertising. The consent banner offers "Accept all" and "Essential only" with equal prominence.
- The CSP allows an ad origin only when `NEXT_PUBLIC_AD_SNIPPET_ORIGIN` is set.
- Placement rules (docs/06, section 5): one slot on tool pages below the steps and one on the home page below the popular tools. Never between the format picker and the download button. Always labelled "Advertisement".

**Before enabling ads:**
1. Choose a network whose policy allows download-related sites. Many refuse them (docs/01, risk table). Confirm in writing.
2. Counsel reviews the privacy policy (docs/08) for the ad vendor, cookies, and consent flow.
3. Set `NEXT_PUBLIC_ADS_ENABLED=true`, `NEXT_PUBLIC_AD_CLIENT`, and `NEXT_PUBLIC_AD_SNIPPET_ORIGIN`.
4. Verify the CSP in a browser console (no violations), and check that ads do not move the download button (Cumulative Layout Shift under 0.1).

### Subscription (phase 2, not built)
Pro removes ads, raises limits, and enables bulk downloads (docs/11, phase 8). Requires a payment provider, a subscription terms section in docs/07, and account management. Not started.

## 6. Reach levers outside the code

- Submit the sitemap in Google Search Console and Bing Webmaster Tools.
- Ask for links from relevant, legitimate sources: tech and education communities, and creators who share public-domain or licensed content. Do not buy links.
- Keep the status page current. Operators and journalists cite it, which builds trust.
- Update guides when platforms change. Stale guides lose rankings.

## 7. Known gaps

- Social share images are generic; per-tool images can follow.
- Analytics and tag manager are not configured (see section 4).
- Translations: English only. Add `hreflang` when a second language is added.
- The `/download/[jobId]` page is noindexed by robots.txt. Add a `noindex` meta tag as well if it ever becomes linkable.
