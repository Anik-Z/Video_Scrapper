'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { JobView } from '@vd/shared/client';
import { apiFetch, messageOf } from '@/lib/api';

const TERMINAL = new Set(['ready', 'failed', 'expired', 'cancelled']);

export function JobStatus({ jobId }: { jobId: string }) {
  const [view, setView] = useState<JobView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Poll every 2 s for the first 30 s, then every 4 s (docs/03, section 2.3).
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;

    async function poll() {
      try {
        const { body } = await apiFetch<JobView>(`/v1/jobs/${jobId}`);
        if (cancelled) return;
        setView(body);
        if (TERMINAL.has(body.status)) return;
      } catch (err) {
        if (!cancelled) setError(messageOf(err));
        return;
      }
      attempts += 1;
      timer = setTimeout(poll, attempts < 15 ? 2000 : 4000);
    }

    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [jobId]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (error) {
    return (
      <section className="space-y-3">
        <h1 className="text-2xl font-bold text-neutral-900">We couldn&apos;t load this download</h1>
        <p role="alert" className="text-red-700">{error}</p>
        <Link className="underline" href="/">Start again</Link>
      </section>
    );
  }
  if (!view) return <p role="status" className="text-neutral-600">Loading…</p>;

  if (view.status === 'queued' || view.status === 'processing') {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-bold text-neutral-900">Preparing your file</h1>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={view.progress_percent} aria-label="Preparing your file" className="h-3 w-full overflow-hidden rounded bg-neutral-200">
          <div className="h-full bg-brand-600 transition-all" style={{ width: `${view.progress_percent}%` }} />
        </div>
        <p role="status" className="text-sm text-neutral-600">
          {view.status === 'queued' ? 'Waiting for a free worker…' : `${view.progress_percent}% complete`}
        </p>
        <button
          type="button"
          className="min-h-11 rounded-lg px-4 py-2 text-neutral-700 underline"
          onClick={() => void apiFetch(`/v1/jobs/${jobId}`, { method: 'DELETE' }).then(() => (window.location.href = '/'))}
        >
          Cancel
        </button>
      </section>
    );
  }

  if (view.status === 'ready' && view.download_url) {
    const secondsLeft = view.expires_at ? Math.max(0, Math.floor((Date.parse(view.expires_at) - now) / 1000)) : 0;
    const minutes = Math.floor(secondsLeft / 60);
    const seconds = String(secondsLeft % 60).padStart(2, '0');
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-bold text-green-800">Your file is ready</h1>
        <a
          href={view.download_url}
          className="inline-flex min-h-11 items-center rounded-lg bg-brand-600 px-5 py-2 font-medium text-white hover:bg-brand-700"
        >
          Download now
        </a>
        <p className="text-sm text-neutral-700">
          Link expires in {minutes}:{seconds}. The file is deleted after that.
        </p>
        <p className="text-sm"><Link className="underline" href="/report">Report this content</Link></p>
      </section>
    );
  }

  if (view.status === 'expired') {
    return (
      <section className="space-y-3">
        <h1 className="text-2xl font-bold text-neutral-900">This file expired</h1>
        <p className="text-neutral-700">Files are deleted automatically. Start again to prepare a new copy.</p>
        <Link className="underline" href="/">Start again</Link>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold text-neutral-900">{view.error?.message ?? "We couldn't prepare this file."}</h1>
      {view.error?.retryable && <p className="text-neutral-700">You can try again in a few minutes.</p>}
      <Link className="underline" href="/">Try another link</Link>
    </section>
  );
}
