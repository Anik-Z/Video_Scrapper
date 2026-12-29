import type { ErrorCode } from '@vd/shared';

// Ordered: first match wins. Order matters, e.g. "Sign in to confirm your age" must map to
// AGE_RESTRICTED before the generic sign-in rule maps it to PRIVATE_CONTENT.
const RULES: ReadonlyArray<readonly [RegExp, ErrorCode]> = [
  [/confirm your age|age[- ]restricted/i, 'AGE_RESTRICTED'],
  [/instagram sent an empty media response/i, 'EXTRACTOR_ERROR'],
  [/private video|this video is private|login required|members[- ]only|sign in to|empty media response|use --cookies|without being logged[- ]in|isn't available to everyone|can't be seen by certain audiences/i, 'PRIVATE_CONTENT'],
  [/not (?:been )?(?:made )?available in your country|available in your country|geo[- ]?restricted|blocked in your country/i, 'GEO_BLOCKED'],
  [/HTTP Error 429|too many requests/i, 'PLATFORM_RATE_LIMITED'],
  [/unsupported url/i, 'UNSUPPORTED_URL'],
  [/video unavailable|has been removed|does not exist|HTTP Error 404/i, 'NOT_FOUND'],
  [/larger than max-filesize|max-filesize/i, 'TOO_LARGE'],
];

/** Maps yt-dlp stderr to a catalog code. Unknown output becomes EXTRACTOR_ERROR. */
export function mapYtDlpError(stderr: string): ErrorCode {
  for (const [pattern, code] of RULES) {
    if (pattern.test(stderr)) return code;
  }
  return 'EXTRACTOR_ERROR';
}
