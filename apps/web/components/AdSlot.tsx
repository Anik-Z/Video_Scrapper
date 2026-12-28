'use client';

import { useEffect, useRef, useState } from 'react';
import { CONSENT_EVENT, readConsent } from '@/lib/consent';

/**
 * Reserves space for one ad unit. Renders nothing unless ads are enabled in configuration
 * AND the visitor accepted advertising. Ad scripts are added by the network's own snippet
 * in NEXT_PUBLIC_AD_SNIPPET_ORIGIN; the CSP allows only that origin (see next.config.mjs).
 *
 * Placement rules (docs/06, section 5): never between the format picker and the download
 * button, always labelled, never styled like a download control.
 */
export function AdSlot({ label = 'Advertisement', minHeight = 250 }: { label?: string; minHeight?: number }) {
  const enabled = process.env.NEXT_PUBLIC_ADS_ENABLED === 'true';
  const [allowed, setAllowed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => setAllowed(enabled && readConsent().ads);
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, [enabled]);

  useEffect(() => {
    if (!allowed || !ref.current) return;
    // Push the ad request only after the slot is in the DOM. The network snippet is loaded
    // once by the app shell when configured; this call is a no-op without it.
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle ??= []).push({});
    } catch {
      /* ad network unavailable: leave the reserved space empty */
    }
  }, [allowed]);

  if (!allowed) return null;

  return (
    <aside aria-label={label} className="my-8">
      <p className="mb-1 text-center text-[11px] uppercase tracking-wider text-muted">{label}</p>
      <div ref={ref} style={{ minHeight }} className="mx-auto flex w-full max-w-3xl items-center justify-center rounded-xl border border-dashed border-line bg-surface2/40">
        <ins className="adsbygoogle block h-full w-full" data-ad-client={process.env.NEXT_PUBLIC_AD_CLIENT ?? ''} data-ad-format="auto" data-full-width-responsive="true" />
      </div>
    </aside>
  );
}
