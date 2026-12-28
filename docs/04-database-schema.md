# 04: Database Schema

**Engine:** PostgreSQL 16 | **Migrations:** versioned SQL files managed by the migration tool in `packages/db` | **Version:** 0.1

## 1. Conventions

- Primary keys: `uuid` (generated with `gen_random_uuid()`).
- Timestamps: `timestamptz`, UTC.
- Naming: snake_case, plural table names.
- Soft delete is not used for media records; `status` fields handle lifecycle.
- Personal data columns are documented with a `-- PII` comment and covered by the retention job.

## 2. Entity overview

```
jobs ─────────< job_events
  │
  └── (source_hash) ──▶ blocklist
reports ──────< report_actions
audit_log (standalone, append-only)
extractor_versions (standalone)
```

## 3. Tables

### 3.1 `jobs`

```sql
CREATE TYPE job_status AS ENUM ('queued','processing','ready','failed','expired','cancelled');
CREATE TYPE platform_id AS ENUM ('youtube','instagram','facebook','tiktok');

CREATE TABLE jobs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform          platform_id NOT NULL,
  source_url_hash   bytea NOT NULL,              -- SHA-256 of normalized URL
  source_url        text,                         -- PII-adjacent; nulled after 30 days
  format_id         text NOT NULL,
  status            job_status NOT NULL DEFAULT 'queued',
  progress_percent  smallint NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  error_code        text,
  error_detail      text,                         -- internal only, never returned to users
  storage_key       text,                         -- random object key, null until ready
  file_bytes        bigint CHECK (file_bytes IS NULL OR file_bytes >= 0),
  duration_seconds  integer,
  attempts          smallint NOT NULL DEFAULT 0,
  client_ip_hash    bytea,                        -- HMAC-SHA256 with rotating key, PII
  session_id        uuid,                         -- anonymous session, PII
  idempotency_key   uuid UNIQUE,
  extractor_version text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  started_at        timestamptz,
  ready_at          timestamptz,
  expires_at        timestamptz,
  finished_at       timestamptz,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ready_requires_key CHECK (status <> 'ready' OR (storage_key IS NOT NULL AND expires_at IS NOT NULL))
);

CREATE INDEX jobs_status_created_idx ON jobs (status, created_at);
CREATE INDEX jobs_expires_idx ON jobs (expires_at) WHERE status = 'ready';
CREATE INDEX jobs_source_hash_idx ON jobs (source_url_hash, created_at DESC);
CREATE INDEX jobs_ip_hash_created_idx ON jobs (client_ip_hash, created_at DESC);
```

### 3.2 `job_events`

Append-only log of state transitions (useful for debugging and disputes).

```sql
CREATE TABLE job_events (
  id          bigserial PRIMARY KEY,
  job_id      uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  from_status job_status,
  to_status   job_status NOT NULL,
  reason      text,
  worker_id   text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX job_events_job_idx ON job_events (job_id, created_at);
```

Retention: 90 days, then deleted by the cleanup job.

### 3.3 `blocklist`

```sql
CREATE TYPE block_scope AS ENUM ('source_url','source_hash','host','channel_id');

CREATE TABLE blocklist (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope        block_scope NOT NULL,
  value_hash   bytea NOT NULL,                  -- SHA-256 of normalized value
  reason       text NOT NULL,                   -- e.g., "DMCA-2026-0042"
  report_id    uuid REFERENCES reports(id),
  created_by   text NOT NULL,                   -- admin user id
  created_at   timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz,                     -- null = permanent
  UNIQUE (scope, value_hash)
);
```

Blocklist stores hashes so that a database leak does not reveal the list of blocked content in plain text.

### 3.4 `reports`

```sql
CREATE TYPE report_type AS ENUM ('copyright','abuse','privacy','other');
CREATE TYPE report_status AS ENUM ('open','under_review','actioned','rejected','counter_notice_pending','restored','closed');

CREATE TABLE reports (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_ref            text NOT NULL UNIQUE,     -- e.g., RPT-2026-000123, public
  report_type           report_type NOT NULL,
  status                report_status NOT NULL DEFAULT 'open',
  content_url           text NOT NULL,
  content_url_hash      bytea NOT NULL,
  job_id                uuid REFERENCES jobs(id) ON DELETE SET NULL,
  reporter_name         text NOT NULL,           -- PII
  reporter_email        text NOT NULL,           -- PII
  reporter_org          text,                    -- PII
  reporter_address      text,                    -- PII, required for DMCA
  reporter_relationship text,
  description           text NOT NULL,
  good_faith_statement  boolean NOT NULL CHECK (good_faith_statement),
  accuracy_statement    boolean NOT NULL CHECK (accuracy_statement),
  signature             text NOT NULL,
  status_token_hash     bytea NOT NULL,          -- for reporter status checks
  acknowledged_at       timestamptz,
  decided_at            timestamptz,
  decided_by            text,
  decision_notes        text,                    -- internal only
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX reports_status_idx ON reports (status, created_at);
```

### 3.5 `report_actions`

```sql
CREATE TABLE report_actions (
  id          bigserial PRIMARY KEY,
  report_id   uuid NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  action      text NOT NULL,                    -- remove_media, block_source, reject, notify_reporter, notify_user, restore
  actor       text NOT NULL,
  details     jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);
```

### 3.6 `rate_limit_overrides`

```sql
CREATE TABLE rate_limit_overrides (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_type text NOT NULL CHECK (subject_type IN ('ip_hash','session_id','api_key')),
  subject_value bytea NOT NULL,
  daily_limit  integer NOT NULL CHECK (daily_limit >= 0),
  reason       text NOT NULL,
  expires_at   timestamptz,
  created_by   text NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
```

Normal rate counters live in Redis, not Postgres. This table is for manual exceptions (e.g., a partner, or to block an abusive IP).

### 3.7 `audit_log`

```sql
CREATE TABLE audit_log (
  id          bigserial PRIMARY KEY,
  actor_type  text NOT NULL CHECK (actor_type IN ('system','admin','user','api')),
  actor_id    text,
  action      text NOT NULL,
  target_type text,
  target_id   text,
  details     jsonb,
  ip_hash     bytea,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_log_target_idx ON audit_log (target_type, target_id, created_at);
```

Access: insert-only role for the application. Only the DBA role can delete, and deletes are logged externally.

### 3.8 `extractor_versions`

```sql
CREATE TABLE extractor_versions (
  id           bigserial PRIMARY KEY,
  tool         text NOT NULL,                  -- 'yt-dlp'
  version      text NOT NULL,
  deployed_at  timestamptz NOT NULL DEFAULT now(),
  rolled_back_at timestamptz,
  notes        text,
  UNIQUE (tool, version, deployed_at)
);
```

Used to correlate failure spikes with deployments.

### 3.9 `platform_status`

```sql
CREATE TYPE platform_health AS ENUM ('operational','degraded','unavailable');

CREATE TABLE platform_status (
  platform     platform_id PRIMARY KEY,
  status       platform_health NOT NULL DEFAULT 'operational',
  note         text,
  updated_by   text NOT NULL,
  updated_at   timestamptz NOT NULL DEFAULT now()
);
```

## 4. Retention and cleanup job

Runs every 5 minutes.

| Target | Rule | Action |
|---|---|---|
| Ready/expired media in storage | `expires_at < now()` | Delete object, set status `expired`, clear `storage_key` |
| `jobs.source_url` | `created_at < now() - 30 days` | Set to NULL |
| `jobs` rows | `created_at < now() - 180 days` | Delete (after anonymized aggregate written) |
| `job_events` | `created_at < now() - 90 days` | Delete |
| `jobs.client_ip_hash`, `session_id` | `created_at < now() - 30 days` | Set to NULL |
| `reports` contact fields | Closed + 3 years | Retain per legal requirement, then delete |
| `audit_log` | 2 years | Delete |

Object storage lifecycle rules act as a second safety net (delete all objects older than 1 day).

## 5. Data access

- Application role: SELECT, INSERT, UPDATE on operational tables; INSERT only on `audit_log`, `job_events`, `report_actions`.
- Worker role: UPDATE on `jobs` rows it owns; no access to `reports`, `blocklist`, or `audit_log`.
- Read-only analytics role: SELECT on aggregated views only, no PII columns.
- Migrations run from CI with a separate migration role.

## 6. Backups

- Automated daily snapshots, 14-day retention.
- Point-in-time recovery enabled, 7-day window.
- Quarterly restore test documented in the runbook (document 14).
- Media files are not backed up (intentionally ephemeral).

## 7. Analytics view (no PII)

```sql
CREATE VIEW job_daily_stats AS
SELECT
  date_trunc('day', created_at) AS day,
  platform,
  status,
  error_code,
  count(*) AS job_count,
  avg(EXTRACT(EPOCH FROM (ready_at - started_at))) AS avg_seconds_to_ready
FROM jobs
GROUP BY 1, 2, 3, 4;
```
