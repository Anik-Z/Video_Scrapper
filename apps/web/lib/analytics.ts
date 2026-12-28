import { readConsent } from './consent';

/**
 * Sends an event to the site's tag manager, but only with analytics consent.
 * Writes to window.dataLayer (the standard hook for GA4 and Google Tag Manager).
 * No third-party script is loaded here; the tag manager is added only when configured.
 */
export function track(name: string, params: Record<string, string | number | boolean> = {}): void {
  if (typeof window === 'undefined') return;
  if (!readConsent().analytics) return;
  const layer = ((window as unknown as { dataLayer?: unknown[] }).dataLayer ??= []);
  layer.push({ event: name, ...params });
}
