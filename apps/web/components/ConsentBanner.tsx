'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CONSENT_EVENT, readConsent, writeConsent, type ConsentState } from '@/lib/consent';
import { Button } from './ui';

/** Asks once before any advertising or analytics runs. Essential features work without a choice. */
export function ConsentBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    setShow(!readConsent().decided);
    const onChange = () => setShow(false);
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  if (!show) return null;

  function decide(state: Omit<ConsentState, 'decided'>) {
    writeConsent({ decided: true, ...state });
    setShow(false);
  }

  return (
    <div role="region" aria-label="Cookie and advertising choices" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 p-4 shadow-2xl backdrop-blur sm:bottom-4 sm:left-auto sm:right-4 sm:max-w-md sm:rounded-2xl sm:border">
      <p className="text-sm text-ink">
        We use cookies to keep the service running. With your permission, we also show ads and measure how the site is used.{' '}
        <Link href="/legal/privacy" className="font-medium text-brand underline">Privacy policy</Link>
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Button className="min-h-10 flex-1" onClick={() => decide({ ads: true, analytics: true })}>Accept all</Button>
        <Button variant="secondary" className="min-h-10 flex-1" onClick={() => decide({ ads: false, analytics: false })}>Essential only</Button>
      </div>
    </div>
  );
}
