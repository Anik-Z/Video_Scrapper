# Local verification report (Phase 1)

**Date:** 2026-12-27 | **Scope:** scaffold in this repository, run natively (no Docker)

## Environment used

| Component | How it was run | Differences from production |
|---|---|---|
| PostgreSQL 16 | Ubuntu package, local cluster | None relevant |
| Redis 7 | Ubuntu package | None relevant |
| Object storage | `moto` S3 mock (`moto_server`) | Not MinIO or R2. Signed URLs are S3 SigV4 and work the same way. |
| yt-dlp | pip, version 2026.12.12 | Real binary for resolve/metadata paths |
| Extractor for end-to-end tests | **Stub script** (`fake-ytdlp.py`) | Performs no network I/O; writes a random 200 KB file |
| DNS for YouTube hosts | `/etc/hosts` pinned to a public IP | Sandbox has no route to youtube.com |

The real yt-dlp was not exercised against live platforms. Platform behavior (extraction, rate limits, regional blocks) is **not verified** by this report.

## Results

| Check | Result |
|---|---|
| Install, typecheck (all workspaces) | Pass |
| Unit tests (shared 57, API 6, worker 20 incl. config) | Pass |
| Full production build, including Next.js | Pass |
| Migration `001_init.sql` applies cleanly | Pass |
| API health, readiness, platforms | Pass |
| Unsupported host, IP literal, non-JSON content type rejected | Pass |
| Resolve → create job → worker → ready → signed 302 → file fetch (200, 200 KB) | Pass |
| Download header `Content-Disposition: attachment; filename="youtube-mp3-192.mp3"` | Pass |
| Other session gets `JOB_NOT_FOUND` for a job (SEC-041) | Pass |
| Malformed job ID rejected | Pass |
| Extractor "private video" maps to `PRIVATE_CONTENT`, failed job shows the public message | Pass |
| Idempotency-Key replay returns the same response | Pass |
| Rate limit: 429 after the daily limit (10) | Pass |
| Copyright report: missing address and relationship rejected; valid report gets ticket and status token | Pass |
| Report status: correct token 200, wrong token 404 | Pass |
| Blocklisted source: 451 on resolve and on job creation | Pass |
| DELETE on ready job: 204, object removed, job `expired`, download returns 410 | Pass |
| Job state audit trail records from/to status and worker ID | Pass |
| Cleanup sweep: expired job loses its storage key; job older than 30 days has its source URL removed | Pass |
| Web pages (/, /supported, /faq, /report, /legal/*) return 200; unknown route 404 | Pass |
| CSP, HSTS, X-Frame-Options, Referrer-Policy present | Pass |
| `/v1/*` through the web proxy works; `Set-Cookie` passes through | Pass |
| URL scrubbing in worker error logs (unit test) | Pass |

## Bugs found and fixed during this run

1. Geo-block error pattern missed yt-dlp's wording (fixed; regression test added).
2. Worker error details could log URLs with query strings. Now scrubbed before logging and storage (SEC-093).
3. The Next.js build needed React type packages.

## Not verified (must be before launch)

- Real extraction on all four platforms (regression suite, `docs/13`, needs approved test links).
- Real object storage (MinIO or R2) and its lifecycle rules.
- The Docker images. The yt-dlp pin in `apps/worker/Dockerfile` is unverified.
- Load behavior, concurrency limits, and the 15-minute expiry under real timing (only the sweep path was tested).
- SSRF defenses against DNS rebinding and redirect hops (documented limitation in `apps/worker/src/security/ssrf.ts`).
- Browser behavior of the web UI (only server responses were checked).
- The legal pages and the rights notice.

## How to reproduce

```bash
cp .env.example .env              # set SESSION_SECRET and IP_HASH_KEY (openssl rand -hex 32)
npm ci
npm run infra:up                  # Postgres, Redis, RustFS, and the development bucket
npm run build -w @vd/shared -w @vd/db -w @vd/storage
npm run db:migrate
npm run build
node apps/api/dist/index.js &
node apps/worker/dist/index.js &
```

For a credential-free run, set `YTDLP_PATH` to a stub that honors the same CLI contract as
`apps/worker/src/extractor/args.ts` (`--dump-single-json` for metadata; `-o <template>` for downloads).
