import type { ErrorCode } from '@vd/shared/client';

/** What the user can do next, per error code. Shown under the error message. */
export const HINTS: Partial<Record<ErrorCode | 'NETWORK_ERROR', string>> = {
  INVALID_URL: 'Copy the full address from your browser, for example https://www.youtube.com/watch?v=…',
  UNSUPPORTED_URL: 'Paste a link from YouTube, Instagram, Facebook, or TikTok. Profile and search pages are not supported.',
  PRIVATE_CONTENT: 'Only videos anyone can view without signing in can be downloaded.',
  AGE_RESTRICTED: 'Age-restricted videos need a signed-in account, which we never use.',
  GEO_BLOCKED: 'The video is not available in the region our servers use.',
  NOT_FOUND: 'Check the link. The video may have been deleted or made private.',
  TOO_LONG: 'Videos up to 60 minutes are supported. Try a shorter clip.',
  TOO_LARGE: 'Pick a lower quality, such as 480p or audio only.',
  BLOCKED: 'This video was removed after a copyright notice.',
  RATE_LIMITED: 'Free downloads reset daily. You can still browse your history.',
  PLATFORM_RATE_LIMITED: 'The platform is limiting requests right now. Wait a few minutes, then try again.',
  EXTRACTOR_ERROR: 'Platforms change often and this can happen for a while. Check the system status page.',
  SERVICE_UNAVAILABLE: 'Downloads are paused for maintenance. Check the system status page.',
  INTERNAL_ERROR: 'This is on our side. Try again in a moment.',
  NETWORK_ERROR: 'Check your internet connection, then try again.',
};

export function hintFor(code: string): string | undefined {
  return HINTS[code as ErrorCode | 'NETWORK_ERROR'];
}
