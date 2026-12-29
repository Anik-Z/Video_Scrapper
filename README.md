# Clipsave (working name)

Monorepo for the public video downloader described in `docs/`. Start with `docs/00-README.md`.
The product name is a placeholder; change it in `apps/web/app/layout.tsx` and `components/Header.tsx`.

## What the app does

- Paste a link: the platform is recognized instantly, then the video is checked.
- Choose a format (MP4 at 1080p, 720p, 480p, or MP3 audio). Each option shows its best use.
- Track progress through queued, fetching, preparing, and ready steps.
- Download with a countdown ring that shows how long the file lasts.
- Recent downloads are kept in your browser only (`/` page).
- `/status` is a live dashboard for the API, database, queue, extractor version, and each platform.
- Light and dark themes, with a toggle in the header.

If downloads stop working, read `docs/troubleshooting.md` first.

> The "lock profile" feature is out of scope and must not be added. See `docs/01-PRD.md`, section 3.

## Layout

| Path | What it is |
|---|---|
| `apps/api` | Fastify HTTP API (`docs/03-api-spec.md`) |
| `apps/worker` | Sandboxed yt-dlp job runner, cleanup scheduler |
| `apps/web` | Next.js 14 web app (App Router, Tailwind) |
| `packages/shared` | Error taxonomy, URL validation, job state machine, schemas, SSRF helpers |
| `packages/db` | Postgres pool, migrations, repositories (`docs/04-database-schema.md`) |
| `packages/storage` | S3-compatible object storage (RustFS locally, Cloudflare R2 in production) |
| `infra/` | Docker compose for local services; Terraform placeholder |
| `docs/` | Planning documents (PRD, architecture, security, legal drafts) and `troubleshooting.md` |

## Requirements

- Node.js 20 (`.nvmrc`), npm 10+
- Docker (for Postgres, Redis, RustFS object storage)
- `yt-dlp` and `ffmpeg` on your PATH for the worker (`brew install yt-dlp ffmpeg`, or `pip install yt-dlp`)

## First run

```bash
cp .env.example .env
# Replace SESSION_SECRET and IP_HASH_KEY:
#   openssl rand -hex 32

npm install                      # creates package-lock.json (commit it)
npm run infra:up                 # Postgres, Redis, RustFS, and the development bucket
npm run build -w @vd/shared -w @vd/db -w @vd/storage
npm run db:migrate               # applies migrations/001_init.sql

npm run typecheck
npm test
```

Run each service in its own terminal:

```bash
npm run dev:api      # http://localhost:4000/v1/health
npm run dev:worker
npm run dev:web      # http://localhost:3000
```

The root `dev:api`, `dev:worker`, and `dev:web` scripts load `.env` with Node's
built-in `--env-file` option, including in PowerShell. Postgres is published on
host port `55432` by default to avoid conflicts with a locally installed Postgres;
set `POSTGRES_HOST_PORT` and the `DATABASE_URL` port to the same value if you
change it.

An optional Instagram fallback can be enabled by setting `RAPIDAPI_KEY`,
`RAPIDAPI_HOST`, and optionally `RAPIDAPI_ENDPOINT` in `.env`. It is only attempted
when yt-dlp returns a generic extractor error; private/login-required and other
explicit errors do not use the fallback. The Instagram URL is sent to the configured
RapidAPI provider, which may charge for requests. Use a provider that only serves
public posts without login or cookies, and disclose this processing before enabling
it for other users. Fallback is disabled when `YTDLP_COOKIES_FILE` is set, and
provider-returned media URLs are not exposed by the API.

## Checks before a PR

```bash
npm run typecheck && npm test && npm run build
```

CI runs the same steps (`.github/workflows/ci.yml`).

## Production notes

- Set `TRUST_PROXY_HOPS` to the number of proxies in front of the API. Wrong values make rate limits trivially bypassable.
- Workers must run in a network that cannot reach private ranges or cloud metadata (`docs/05`, SEC-013).
- Never give worker containers database or admin credentials. The worker uses the database, Redis, and storage write keys only.
- Rotate `IP_HASH_KEY` every 30 days (`docs/05`, SEC-090). Rotation resets rate-limit history for the hashed IP column only.
- `apps/api/src/routes/reports.ts` returns the report status token once. Email delivery is a TODO.

## Operations

- **Email**: set `MAIL_DRIVER=smtp` and `SMTP_URL` in production. Report confirmations and DMCA decisions are emailed; the status code is never returned to the browser.
- **Copyright takedowns**: the internal admin API (set `ADMIN_API_TOKEN` to enable) lists open reports and applies `remove_media`, `reject`, or `restore`. Each action updates the blocklist, the audit log, and the reporter's email. Example:

  ```bash
  curl -H "Authorization: Bearer $ADMIN_API_TOKEN" "http://localhost:4000/admin/v1/reports?status=open"
  curl -X POST -H "Authorization: Bearer $ADMIN_API_TOKEN" -H 'content-type: application/json' \
       -d '{"action":"remove_media","actor":"moderator1"}' http://localhost:4000/admin/v1/reports/<id>/action
  ```

- **SEO and AEO**: see `docs/17-seo-aeo-monetization.md`. Sitemap, robots, llms.txt, JSON-LD, and generated OG images are built in.
- **Ads**: off by default. See the monetization section of `docs/17` before enabling.
- **Stalled jobs**: a worker that dies mid-job is recovered when BullMQ redelivers the job. The cleanup sweep fails jobs stuck in `processing` for 30 minutes.

## Quality gates

```bash
npm run lint && npm run typecheck && npm run db:migrate && npm test && npm run build
```

`npm test` includes database integration tests that need `DATABASE_URL` (CI provides it).

## Known gaps

Built and verified: API, worker, web app, shared rules, database, email, admin takedown API, SEO and AEO pages, consent and ad gating, lint, unit and integration tests.

Not finished, and why:

- **Terraform modules** (`infra/terraform`): not written. Writing cloud infrastructure that cannot be planned or applied here would be unverified. Next step: write and plan them in a sandbox account.
- **Admin web console**: operations use the admin API. A UI needs SSO and MFA first (docs/05, SEC-070).
- **Strict CSP (nonces)**: the CSP still allows inline scripts, because Next.js hydration needs them. Nonces require per-request rendering, which would stop static SEO pages from being prerendered. Decide the trade-off before launch.
- **Legal text**: the pages are drafts. Counsel must approve docs/07 to docs/10.
- **Platform regression tests**: real extraction on YouTube, Instagram, Facebook, and TikTok needs approved test links and a network that can reach them.
- **Penetration test and load test**: not run (docs/05, docs/13).
- **Analytics provider and Pro subscription**: not configured (docs/17, sections 4 and 5).
