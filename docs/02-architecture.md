# 02: Technical Architecture

**Version:** 0.1 | **Last reviewed:** [date]

## 1. Design principles

1. **Isolate the risky part.** Extraction (yt-dlp) runs in sandboxed workers with no access to internal services or secrets.
2. **Asynchronous by default.** Downloads take seconds to minutes, so every job goes through a queue.
3. **Stateless web and API tiers** so they scale horizontally.
4. **Files are ephemeral.** Nothing downloaded is kept beyond its expiry window.
5. **Fail with specific reasons.** Every failure maps to a known error code.

## 2. System context

```
   Users (browser, mobile)
          │ HTTPS
          ▼
 ┌────────────────────┐        ┌──────────────────────┐
 │ Web app (Next.js)  │───────▶│ API (Fastify)        │
 │ CDN-hosted         │        │ stateless, N replicas│
 └────────────────────┘        └───────┬──────────────┘
                                       │
            ┌──────────────────────────┼────────────────────────┐
            ▼                          ▼                        ▼
   ┌─────────────────┐       ┌──────────────────┐     ┌──────────────────┐
   │ PostgreSQL      │       │ Redis + BullMQ   │     │ Object storage   │
   │ jobs, reports,  │       │ job queue, rate  │     │ (R2), signed URLs│
   │ audit           │       │ limit counters   │     │ 15-min lifecycle │
   └─────────────────┘       └────────┬─────────┘     └────────▲─────────┘
                                      │                        │
                                      ▼                        │ upload
                             ┌──────────────────────────────────┴──┐
                             │ Extraction workers (yt-dlp)         │
                             │ sandboxed containers, no internal   │
                             │ network, no secrets except storage  │
                             │ write credential (scoped)           │
                             └─────────────────────────────────────┘
```

## 3. Components

| Component | Responsibility | Tech | Scaling |
|---|---|---|---|
| Web app | Landing page, submit form, progress, download page, legal pages | Next.js (SSR for SEO pages, static for legal), Tailwind | CDN + serverless |
| API | Validation, metadata lookup, job creation, status, signed URL issue, complaint intake, rate limiting | Node.js 20, Fastify, TypeScript | Stateless containers, autoscale on CPU/RPS |
| Metadata service | Fast format/title lookup for a URL (runs as a short-lived yt-dlp `--dump-json` call, cached) | Part of worker pool, separate queue | Scales with worker pool |
| Worker | Consumes download jobs, runs yt-dlp, uploads output, updates job state | Node.js wrapper + yt-dlp binary, in Docker | Horizontal; concurrency per worker set by CPU/RAM |
| Cleanup job | Deletes expired objects and marks job rows expired (backup to R2 lifecycle rules) | Scheduled container | Single instance with lock |
| Reports service | Stores and processes copyright and abuse reports | Part of API + admin tool | Low volume |
| Admin console | Review reports, block sources, view job health (internal only, SSO-protected) | Next.js route group behind SSO | Single instance |

## 4. Core flows

### 4.1 Metadata lookup
1. Web sends `POST /v1/resolve` with URL.
2. API validates URL (document 05, SEC-010 to SEC-013), normalizes it, and checks the blocklist.
3. API checks cache (Redis, key = normalized URL, TTL 30 min).
4. On cache miss, API enqueues a `resolve` job and waits up to 8 seconds, then returns the result or a pending token.
5. Worker runs `yt-dlp --dump-json --no-playlist` with a strict timeout and returns sanitized metadata.

### 4.2 Download job
1. Web sends `POST /v1/jobs` with URL and format choice.
2. API creates a `jobs` row (status `queued`), enqueues it, returns the job ID.
3. Worker picks up the job, sets status `processing`, and runs yt-dlp with fixed argument templates (no user strings reach the shell).
4. Worker writes output to a temporary path, validates size and duration, uploads to R2 under a random key, sets status `ready`, and sets `expires_at = now + 15 min`.
5. Web polls `GET /v1/jobs/{id}` (or uses SSE in phase 2) until `ready`.
6. User requests `GET /v1/jobs/{id}/download`, which returns a 302 to a signed URL valid for 5 minutes.
7. Cleanup deletes the object and marks the job `expired` after `expires_at`.

### 4.3 Complaint handling
1. Complainant submits the DMCA form (`POST /v1/reports`).
2. Report is stored with status `open` and a ticket ID.
3. Admin reviews; if valid, admin action deletes all matching objects, adds the source to the blocklist, and sets report status `actioned`.
4. Audit log records every step.

## 5. Job state machine

```
 queued ──▶ processing ──▶ ready ──▶ expired
   │            │
   │            └──▶ failed (error_code set)
   └──────────────────▶ cancelled (user or system)
```

Transitions are enforced in code and in the database with a conditional update (`WHERE status = $expected`), so duplicate workers cannot double-process a job.

## 6. Queue design

| Queue | Purpose | Concurrency | Timeout | Retries |
|---|---|---|---|---|
| `resolve` | Metadata lookups | 20 per worker | 20 s | 1 (only for transient errors) |
| `download` | Media downloads | 2 per worker (CPU bound) | 10 min | 2 with backoff, only for transient errors |
| `cleanup` | Scheduled deletions | 1 | 5 min | 3 |

Priorities: paid users first (phase 2). Dead-letter queue for jobs failing after retries, reviewed in the runbook (document 14).

## 7. Error taxonomy

| Code | Meaning | User message (summary) |
|---|---|---|
| `UNSUPPORTED_URL` | Domain not in allowlist | "We support links from YouTube, Instagram, Facebook, and TikTok." |
| `INVALID_URL` | Not a valid URL | "This doesn't look like a video link. Check and try again." |
| `NOT_FOUND` | Video removed or never existed | "This video no longer exists." |
| `PRIVATE_CONTENT` | Requires login or is private | "This video is private, so we can't download it." |
| `AGE_RESTRICTED` | Requires sign-in to view | "This video needs sign-in, so we can't download it." |
| `GEO_BLOCKED` | Unavailable in our region | "This video isn't available from our location." |
| `TOO_LONG` | Exceeds duration cap | "This video is longer than 60 minutes." |
| `TOO_LARGE` | Exceeds size cap | "The file is too large for us to prepare." |
| `RATE_LIMITED` | Our limit reached | "You've reached today's limit. Try again later." |
| `PLATFORM_RATE_LIMITED` | Upstream throttled us | "The platform is busy. Try again in a few minutes." |
| `EXTRACTOR_ERROR` | Unknown extraction failure | "We couldn't process this video. We've been notified." |
| `INTERNAL_ERROR` | Our fault | "Something went wrong on our side. Please try again." |

Full error response format is in document 03.

## 8. Data flow and retention

| Data | Stored where | Retention |
|---|---|---|
| Downloaded media | R2 | 15 minutes after ready, then deleted |
| Job rows | PostgreSQL | 30 days, then anonymized (URL hashed) |
| Complaint reports | PostgreSQL | 3 years (legal record), contact details minimized |
| IP-based rate limit counters | Redis | 24 hours |
| Access logs | Log platform | 30 days |
| Error traces | Sentry | 90 days, PII scrubbed |

## 9. Scaling plan

| Stage | Load | Setup |
|---|---|---|
| Launch | < 50 concurrent jobs | 2 API containers, 4 worker containers (2 vCPU, 4 GB each), 1 Postgres, 1 Redis |
| Growth | 50–300 concurrent | Autoscale workers on queue depth; read replica for Postgres |
| Scale | > 300 concurrent | Region-split workers; move cache to dedicated Redis; consider dedicated egress IPs per region |

**Bottleneck analysis:**
- Worker CPU and disk I/O (transcoding, merging audio/video). Mitigation: cap concurrency, prefer pre-muxed formats when available, avoid re-encoding.
- Outbound bandwidth to platforms. Mitigation: per-worker rate limiting, respect upstream limits.
- Egress bandwidth to users. Mitigation: serve through CDN where legal and cost-effective.

## 10. Failure modes

| Failure | Detection | Behavior |
|---|---|---|
| Worker crash mid-job | Stalled job detection (BullMQ) | Job re-queued once; if it stalls again, marked `failed` with `INTERNAL_ERROR` |
| Redis down | Health check failure | API returns 503 for job creation; reads from DB still work |
| Postgres down | Health check failure | API returns 503; workers pause |
| R2 unavailable | Upload error | Job retried with backoff; after limit, `INTERNAL_ERROR` |
| yt-dlp broken by platform change | Regression suite + error rate alert | Pause that platform's queue, hotfix or pin version (runbook, doc 14) |
| Platform blocks our egress IP | Spike in `PLATFORM_RATE_LIMITED` or `EXTRACTOR_ERROR` | Rotate egress, reduce concurrency, show status banner |

## 11. Key architecture decisions (ADR summary)

| ADR | Decision | Reason | Alternatives rejected |
|---|---|---|---|
| ADR-001 | yt-dlp as extraction engine | Most actively maintained, covers all four platforms | Writing custom extractors (very high maintenance) |
| ADR-002 | Asynchronous job model | Downloads exceed request timeouts | Synchronous streaming (fragile, blocks workers) |
| ADR-003 | Object storage with lifecycle rules | Cheap, enforces expiry automatically | Local disk (not horizontally scalable) |
| ADR-004 | Separate worker tier with no internal network access | Limits blast radius of extractor compromise | Same process as API (unacceptable risk) |
| ADR-005 | Fastify over Express | Performance and schema validation built in | Express (fine, but slower and less structured) |
| ADR-006 | PostgreSQL for state | Transactions for state machine, mature tooling | MongoDB (weaker transactional guarantees here) |

## 12. Repository layout (monorepo)

```
video-downloader/
├── apps/
│   ├── web/              # Next.js frontend
│   ├── api/              # Fastify API
│   ├── worker/           # yt-dlp job runner
│   └── admin/            # internal console (phase 2)
├── packages/
│   ├── shared/           # types, error codes, URL validation
│   ├── db/               # migrations, query layer
│   └── config/           # shared lint, tsconfig
├── infra/                # IaC (Terraform), Dockerfiles
├── docs/                 # this documentation set
└── .github/workflows/    # CI/CD
```
