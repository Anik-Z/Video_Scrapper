-- Initial schema. Mirrors docs/04-database-schema.md.
-- Changes after launch go in new numbered files; never edit an applied migration.

CREATE TYPE job_status AS ENUM ('queued', 'processing', 'ready', 'failed', 'expired', 'cancelled');
CREATE TYPE platform_id AS ENUM ('youtube', 'instagram', 'facebook', 'tiktok');
CREATE TYPE report_type AS ENUM ('copyright', 'abuse', 'privacy', 'other');
CREATE TYPE report_status AS ENUM ('open', 'under_review', 'actioned', 'rejected', 'counter_notice_pending', 'restored', 'closed');
CREATE TYPE block_scope AS ENUM ('source_url', 'source_hash', 'host', 'channel_id');
CREATE TYPE platform_health AS ENUM ('operational', 'degraded', 'unavailable');

CREATE TABLE jobs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform          platform_id NOT NULL,
  source_url_hash   bytea NOT NULL,
  source_url        text,                        -- PII-adjacent; nulled after 30 days
  format_id         text NOT NULL,
  status            job_status NOT NULL DEFAULT 'queued',
  progress_percent  smallint NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  error_code        text,
  error_detail      text,                        -- internal only, never returned to users
  storage_key       text,
  file_bytes        bigint CHECK (file_bytes IS NULL OR file_bytes >= 0),
  duration_seconds  integer,
  attempts          smallint NOT NULL DEFAULT 0,
  client_ip_hash    bytea,                       -- keyed HMAC, PII
  session_id        uuid,                        -- anonymous session, PII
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
CREATE INDEX jobs_session_idx ON jobs (session_id, created_at DESC);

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

CREATE SEQUENCE report_ticket_seq START 1;

CREATE TABLE reports (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_ref            text NOT NULL UNIQUE,
  report_type           report_type NOT NULL,
  status                report_status NOT NULL DEFAULT 'open',
  content_url           text NOT NULL,
  content_url_hash      bytea NOT NULL,
  job_id                uuid REFERENCES jobs(id) ON DELETE SET NULL,
  reporter_name         text NOT NULL,
  reporter_email        text NOT NULL,
  reporter_org          text,
  reporter_address      text,
  reporter_relationship text,
  description           text NOT NULL,
  good_faith_statement  boolean NOT NULL CHECK (good_faith_statement),
  accuracy_statement    boolean NOT NULL CHECK (accuracy_statement),
  signature             text NOT NULL,
  status_token_hash     bytea NOT NULL,
  acknowledged_at       timestamptz,
  decided_at            timestamptz,
  decided_by            text,
  decision_notes        text,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reports_status_idx ON reports (status, created_at);

CREATE TABLE report_actions (
  id          bigserial PRIMARY KEY,
  report_id   uuid NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  action      text NOT NULL,
  actor       text NOT NULL,
  details     jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE blocklist (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope       block_scope NOT NULL,
  value_hash  bytea NOT NULL,
  reason      text NOT NULL,
  report_id   uuid REFERENCES reports(id) ON DELETE SET NULL,
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz,
  UNIQUE (scope, value_hash)
);

CREATE TABLE rate_limit_overrides (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_type  text NOT NULL CHECK (subject_type IN ('ip_hash', 'session_id', 'api_key')),
  subject_value bytea NOT NULL,
  daily_limit   integer NOT NULL CHECK (daily_limit >= 0),
  reason        text NOT NULL,
  expires_at    timestamptz,
  created_by    text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (
  id          bigserial PRIMARY KEY,
  actor_type  text NOT NULL CHECK (actor_type IN ('system', 'admin', 'user', 'api')),
  actor_id    text,
  action      text NOT NULL,
  target_type text,
  target_id   text,
  details     jsonb,
  ip_hash     bytea,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_target_idx ON audit_log (target_type, target_id, created_at);

CREATE TABLE extractor_versions (
  id             bigserial PRIMARY KEY,
  tool           text NOT NULL,
  version        text NOT NULL,
  deployed_at    timestamptz NOT NULL DEFAULT now(),
  rolled_back_at timestamptz,
  notes          text,
  UNIQUE (tool, version, deployed_at)
);

CREATE TABLE platform_status (
  platform    platform_id PRIMARY KEY,
  status      platform_health NOT NULL DEFAULT 'operational',
  note        text,
  updated_by  text NOT NULL DEFAULT 'system',
  updated_at  timestamptz NOT NULL DEFAULT now()
);

INSERT INTO platform_status (platform) VALUES ('youtube'), ('instagram'), ('facebook'), ('tiktok')
ON CONFLICT DO NOTHING;
