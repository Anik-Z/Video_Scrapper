import { platformForHost, type Platform } from '@vd/shared/client';

/** Detects the platform from pasted text, for instant feedback before any network call. */
export function detectPlatform(input: string): Platform | null {
  try {
    const url = new URL(input.trim());
    return url.protocol === 'https:' ? platformForHost(url.hostname) : null;
  } catch {
    return null;
  }
}
