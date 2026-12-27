// Public API contract types, shared by the API, the worker, and the web app.
import type { ErrorCode } from './errors.js';
import type { FormatId } from './formats.js';
import type { JobStatus } from './job-state.js';
import type { Platform } from './platforms.js';

export interface FormatOption {
  id: FormatId;
  label: string;
  type: 'video' | 'audio';
  container: 'mp4' | 'mp3';
}

export interface ResolveData {
  platform: Platform;
  normalized_url: string;
  resolve_id: string;
  title: string | null;
  duration_seconds: number | null;
  thumbnail_url: string | null;
  formats: FormatOption[];
}

export type ResolveResult = { status: 'ok'; data: ResolveData } | { status: 'error'; code: ErrorCode };

export interface JobView {
  job_id: string;
  status: JobStatus;
  progress_percent: number;
  created_at: string;
  ready_at: string | null;
  expires_at: string | null;
  error: { code: ErrorCode; message: string; retryable: boolean } | null;
  download_url: string | null;
}

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    request_id?: string;
    retryable: boolean;
    fields?: { path: string; message: string }[];
  };
}

export interface ExtractorStatus {
  tool: 'yt-dlp';
  version: string | null;
  released_on: string | null;
  age_days: number | null;
  checked_at: string;
  outdated: boolean;
}

export interface StatusView {
  status: 'ok' | 'degraded' | 'down';
  checked_at: string;
  components: {
    api: 'ok';
    database: 'ok' | 'down';
    redis: 'ok' | 'down';
    queue: { waiting: number; active: number; failed: number } | null;
  };
  extractor: ExtractorStatus | null;
  platforms: { id: Platform; name: string; status: 'operational' | 'degraded' | 'unavailable'; note?: string }[];
}
