# 12: DevOps and Deployment

**Version:** 0.1 | **Owner:** DevOps / backend lead

## 1. Environments

| Environment | Purpose | Data | Deploy trigger |
|---|---|---|---|
| Local | Developer machine via Docker Compose | Synthetic | Manual |
| CI | Automated tests | Synthetic, ephemeral | Every PR |
| Staging | Pre-release testing, regression suite | Synthetic, no real user data | Merge to `main` |
| Production | Live service | Real | Manual approval after staging gate |

Production and staging are in separate cloud accounts or projects. No production credentials exist on developer machines.

## 2. Hosting layout

| Component | Platform (suggested) | Notes |
|---|---|---|
| Web (Next.js) | Vercel or Netlify | Static legal pages, SSR for SEO pages |
| API | Container platform (Fly.io, Render, AWS ECS/Fargate) | 2+ replicas, health checks |
| Workers | Container platform, separate service | Autoscale on queue depth; no inbound ports |
| PostgreSQL | Managed (RDS, Neon, Supabase, or equivalent) | Private network only; daily backups; PITR |
| Redis | Managed (Upstash, ElastiCache, or equivalent) | Private network only |
| Object storage | Cloudflare R2 or S3 | Lifecycle rule: delete after 1 day (safety net) |
| CDN and WAF | Cloudflare | Bot management, rate limiting at edge, TLS |
| Secrets | Provider secret store or vault | Injected at runtime |
| DNS | Cloudflare | DNSSEC enabled |

Network policy: workers can reach the public internet (platform hosts, through egress proxy), the object storage endpoint, and Redis/Postgres only if needed. They cannot reach VPC internal ranges or cloud metadata endpoints.

## 3. Infrastructure as code

- Terraform for all infrastructure, state stored in an encrypted remote backend with locking.
- Modules: `network`, `database`, `redis`, `storage`, `compute-api`, `compute-worker`, `edge`, `monitoring`.
- Environment differences only in variables files (`staging.tfvars`, `prod.tfvars`).
- Every infrastructure change goes through a plan in CI, reviewed before apply.
- Drift check runs nightly; drift creates a ticket.

## 4. Container images

| Image | Base | Contents |
|---|---|---|
| `api` | Distroless Node.js LTS | Compiled API |
| `worker` | Debian slim (pinned digest) | Node.js runtime, yt-dlp (pinned version), ffmpeg (pinned version), worker code |
| `cleanup` | Distroless Node.js LTS | Cleanup job |

Rules:
- Images tagged with the git SHA. `latest` is never deployed.
- Built once in CI, promoted between environments (same image, different config).
- Scanned for vulnerabilities; builds fail on critical findings with a fix available.
- Signed with a build provenance attestation.

## 5. CI/CD pipeline

```
PR opened
 ├─ Lint + type check
 ├─ Unit tests
 ├─ Integration tests (ephemeral Postgres + Redis)
 ├─ SAST, secret scan, dependency scan
 └─ Preview deploy (web) for review

Merge to main
 ├─ All PR checks
 ├─ Build images (tag: sha)
 ├─ Deploy to staging (IaC plan + apply, then app deploy)
 ├─ Run smoke tests
 ├─ Run extractor regression suite (nightly and on worker changes)
 └─ Wait for manual approval

Release to production
 ├─ Approval by a second engineer
 ├─ Database migrations (forward-compatible, see section 7)
 ├─ Canary: 10% traffic (API) for 15 minutes; metrics compared to baseline
 ├─ Full rollout
 └─ Post-deploy smoke tests + 60-minute watch
```

Pipeline definitions live in `.github/workflows/` and are reviewed like application code.

## 6. Configuration

Configuration comes from environment variables, validated at startup with a schema. The process refuses to start on invalid config.

| Variable | Example | Notes |
|---|---|---|
| `NODE_ENV` | `production` | |
| `APP_BASE_URL` | `https://[domain]` | Used in links and CORS |
| `DATABASE_URL` | secret | Application role |
| `REDIS_URL` | secret | |
| `STORAGE_ENDPOINT` | secret or config | |
| `STORAGE_BUCKET` | `vd-media-prod` | |
| `STORAGE_WRITE_KEY` | secret | Worker only |
| `STORAGE_READ_KEY` | secret | API only (for signing) |
| `SIGNED_URL_TTL_SECONDS` | `300` | |
| `JOB_TTL_SECONDS` | `900` | 15 minutes |
| `MAX_DURATION_SECONDS` | `3600` | |
| `MAX_FILE_BYTES` | `1073741824` | 1 GB |
| `RATE_LIMIT_FREE_JOBS_PER_DAY` | `10` | |
| `IP_HASH_KEY` | secret | Rotated every 30 days |
| `SENTRY_DSN` | secret | |
| `FEATURE_FLAGS_URL` | config | Optional |

Feature flags (for example, to disable one platform instantly) are stored in the database `platform_status` table and cached in Redis for 30 seconds.

## 7. Database migrations

- Tool: versioned SQL migrations in `packages/db/migrations`.
- Expand and contract pattern: add new columns or tables first, deploy code that writes both, backfill, switch reads, then remove old columns in a later release.
- Migrations run as a separate job before the new API version receives traffic.
- Every migration has a tested down path or a documented roll-forward fix.
- Long-running migrations (index creation) use `CREATE INDEX CONCURRENTLY`.

## 8. Release and rollback

| Action | Method | Time to execute |
|---|---|---|
| Roll back API or worker | Redeploy previous image SHA | Under 5 minutes |
| Disable a platform | Set `platform_status` to `unavailable` | Under 1 minute |
| Disable new downloads | Feature flag `downloads_enabled=false` | Under 1 minute |
| Roll back database | Not automatic; roll forward via fix migration | Varies |
| Pin yt-dlp to previous version | Rebuild worker image with previous pin, redeploy | 15–30 minutes |

Every production release has a named release owner and a written rollback trigger (for example, job failure rate above 15% for 10 minutes).

## 9. Observability

### Metrics (dashboards)
- Requests per second, latency p50/p95/p99 by endpoint
- Job counts by status; queue depth by queue; time in each state
- Success rate by platform and error code
- Worker CPU, memory, disk usage, container restarts
- Storage size and object count; expired objects not yet deleted
- Rate limit hits by type
- Cost per 1,000 completed jobs (daily)

### Alerts

| Alert | Condition | Severity |
|---|---|---|
| API error rate | 5xx > 2% for 5 min | SEV2 |
| Job failure rate | Failed > 15% of completed jobs for 10 min | SEV2 |
| Single platform failure | One platform success < 50% for 15 min | SEV3 (auto-banner) |
| Queue backlog | Depth > threshold for 10 min | SEV2 |
| Cleanup lag | Expired objects older than 20 min | SEV2 |
| Database storage | > 80% | SEV3 |
| Certificate expiry | < 14 days | SEV3 |
| Health check failure | 2 consecutive failures | SEV1 |
| Blocklist bulk change | > 50 entries in 1 hour | SEV2 (security review) |

Alerts route to on-call (PagerDuty, Opsgenie, or equivalent) and a team chat channel.

### Logs
- Structured JSON logs with `request_id`, `job_id`, `platform`, `error_code`.
- No raw URLs with query strings, no IPs, no emails in logs (SEC-093).

### Tracing
- OpenTelemetry spans across API → queue → worker → storage, with the job ID as a trace attribute.

## 10. Backups and disaster recovery

| Item | Backup | RPO | RTO |
|---|---|---|---|
| PostgreSQL | Daily snapshot + PITR (7 days) | 5 minutes | 4 hours |
| Redis | Not backed up (cache and queue state can be rebuilt; in-flight jobs re-queued) | N/A | 30 minutes |
| Object storage | Not backed up (ephemeral by design) | N/A | N/A |
| Infrastructure | Terraform state and code in version control | 0 | 2 hours to rebuild region |
| Secrets | Vault with versioning | 0 | 1 hour |

**DR drill:** restore database to a new instance quarterly and run smoke tests. Record results in the runbook.

## 11. Cost controls

- Budget alerts at 50%, 80%, and 100% of monthly budget.
- Worker autoscaling caps (maximum replicas per environment).
- Egress and storage dashboards reviewed weekly.
- Non-production environments scale to zero outside working hours where practical.

## 12. Maintenance windows

- Planned maintenance announced 48 hours in advance on the status page.
- Preferred window: Tuesday–Thursday, 02:00–04:00 UTC.
- Maximum planned downtime: 15 minutes (target is zero-downtime deploys).

## 13. Status page

Public status page (for example, Better Stack or Statuspage) showing: web, API, each platform's download status, and scheduled maintenance. Linked from the footer.
