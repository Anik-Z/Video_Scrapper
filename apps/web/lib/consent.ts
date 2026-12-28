// Consent for advertising and analytics. Nothing non-essential runs until the visitor says yes.
export type ConsentState = { decided: boolean; ads: boolean; analytics: boolean };

const KEY = 'vd.consent.v1';
const EVENT = 'vd:consent';
export const DEFAULT_CONSENT: ConsentState = { decided: false, ads: false, analytics: false };

export function readConsent(): ConsentState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_CONSENT;
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    return { decided: Boolean(parsed.decided), ads: Boolean(parsed.ads), analytics: Boolean(parsed.analytics) };
  } catch {
    return DEFAULT_CONSENT;
  }
}

export function writeConsent(state: ConsentState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage blocked: consent applies for this page view only */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: state }));
}

export const CONSENT_EVENT = EVENT;
