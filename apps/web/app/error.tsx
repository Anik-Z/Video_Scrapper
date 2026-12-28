'use client';

import { useEffect } from 'react';
import { Alert, Button } from '@/components/ui';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Logs the digest only. The message can contain internal details, so it is not shown to users.
    console.error('render error', error.digest);
  }, [error]);

  return (
    <div className="mx-auto max-w-md space-y-6 py-12">
      <Alert title="Something went wrong on this page">
        <p>Try again. If it keeps happening, check the status page.</p>
      </Alert>
      <div className="flex gap-3">
        <Button onClick={() => reset()}>Try again</Button>
        <a href="/status" className="inline-flex min-h-11 items-center rounded-xl px-4 font-medium text-brand hover:bg-brand/10">Status</a>
      </div>
    </div>
  );
}
