// Error taxonomy from docs/02-architecture.md section 7 and docs/03-api-spec.md.
// Messages here are the ONLY text users see for these codes.

export const ERROR_CODES = [
  'UNSUPPORTED_URL',
  'INVALID_URL',
  'INVALID_REQUEST',
  'JOB_NOT_FOUND',
  'JOB_EXPIRED',
  'JOB_NOT_READY',
  'REPORT_NOT_FOUND',
  'NOT_FOUND',
  'PRIVATE_CONTENT',
  'AGE_RESTRICTED',
  'GEO_BLOCKED',
  'TOO_LONG',
  'TOO_LARGE',
  'BLOCKED',
  'RATE_LIMITED',
  'PLATFORM_RATE_LIMITED',
  'SERVICE_UNAVAILABLE',
  'EXTRACTOR_ERROR',
  'INTERNAL_ERROR',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

interface ErrorSpec {
  readonly status: number;
  readonly retryable: boolean;
  readonly message: string;
}

export const ERROR_CATALOG: Readonly<Record<ErrorCode, ErrorSpec>> = {
  UNSUPPORTED_URL: { status: 400, retryable: false, message: 'We support links from YouTube, Instagram, Facebook, and TikTok.' },
  INVALID_URL: { status: 400, retryable: false, message: "This doesn't look like a video link. Check the link and try again." },
  INVALID_REQUEST: { status: 400, retryable: false, message: 'Some information is missing or invalid.' },
  JOB_NOT_FOUND: { status: 404, retryable: false, message: "We couldn't find that download. It may have expired." },
  JOB_EXPIRED: { status: 410, retryable: false, message: 'This file has expired. Start the download again.' },
  JOB_NOT_READY: { status: 409, retryable: false, message: "This file isn't ready yet." },
  REPORT_NOT_FOUND: { status: 404, retryable: false, message: "We couldn't find that report." },
  NOT_FOUND: { status: 422, retryable: false, message: 'This video no longer exists.' },
  PRIVATE_CONTENT: { status: 422, retryable: false, message: "This post is private or requires login on the platform. Only public videos that open without signing in can be downloaded." },
  AGE_RESTRICTED: { status: 422, retryable: false, message: "This video is age-restricted or requires sign-in on the platform, so we can't download it." },
  GEO_BLOCKED: { status: 422, retryable: false, message: "This video isn't available from our server's region (geo-blocked by the platform)." },
  TOO_LONG: { status: 422, retryable: false, message: 'This video is longer than our 60-minute limit.' },
  TOO_LARGE: { status: 422, retryable: false, message: 'The file is too large for us to prepare.' },
  BLOCKED: { status: 451, retryable: false, message: 'This content is unavailable following a copyright notice.' },
  RATE_LIMITED: { status: 429, retryable: true, message: "You've reached today's limit. Try again later." },
  PLATFORM_RATE_LIMITED: { status: 429, retryable: true, message: 'The platform is busy. Try again in a few minutes.' },
  SERVICE_UNAVAILABLE: { status: 503, retryable: true, message: 'Downloads are temporarily paused. Please try again shortly.' },
  EXTRACTOR_ERROR: { status: 502, retryable: true, message: "We couldn't fetch this video right now. The platform may have blocked this request, changed its format, or the link may not have a playable video. Try another quality or retry shortly." },
  INTERNAL_ERROR: { status: 500, retryable: true, message: 'Something went wrong while preparing your file on our server. Please try again in a moment.' },
};

export interface PublicError {
  code: ErrorCode;
  message: string;
  retryable: boolean;
}

export function toPublicError(code: ErrorCode): PublicError {
  const spec = ERROR_CATALOG[code];
  return { code, message: spec.message, retryable: spec.retryable };
}

/**
 * Typed error that carries a catalog code. `detail` is for internal logs only
 * and is never serialized to clients.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly retryable: boolean;
  readonly detail: string | undefined;

  constructor(code: ErrorCode, detail?: string) {
    super(ERROR_CATALOG[code].message);
    this.name = 'AppError';
    this.code = code;
    this.status = ERROR_CATALOG[code].status;
    this.retryable = ERROR_CATALOG[code].retryable;
    this.detail = detail;
  }
}
