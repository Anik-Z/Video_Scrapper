'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { JobView } from '@vd/shared/client';
import { apiFetch, messageOf } from '@/lib/api';
import { updateHistory } from '@/lib/history';
import { formatClock } from '@/lib/format';
import { hintFor } from '@/lib/hints';
import { Alert, Badge, Button, Card, Spinner } from './ui';
import { IconCheck, IconDownload, IconAlert } from './Icons';
import { useToast } from './Toast';

const TERMINAL = new Set(['ready', 'failed', 'expired', 'cancelled']);
const FILE_TTL_SECONDS = 900; // docs/03: files live 15 minutes after ready
const STEPS = ['Queued', 'Fetching', 'Preparing', 'Ready'] as const;

function currentStep(view: JobView): number {
  if (view.status === 'ready') return 3;
  if (view.status === 'queued') return 0;
  return view.progress_percent >= 50 ? 2 : 1;
}

export function JobTracker({ jobId }: { jobId: string }) {
  const toast = useToast();
  const [view, setView] = useState<JobView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [cancelling, setCancelling] = useState(false);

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
        updateHistory(jobId, { status: body.status });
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

  async function cancel() {
    setCancelling(true);
    try {
      await apiFetch(`/v1/jobs/${jobId}`, { method: 'DELETE' });
      toast.show('Download cancelled.', 'info');
      window.location.href = '/';
    } catch (err) {
      toast.show(messageOf(err), 'bad');
      setCancelling(false);
    }
  }

  async function copyPageLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.show('Page link copied. It works only in this browser session.', 'ok');
    } catch {
      toast.show('Copy failed. Select the address bar URL instead.', 'bad');
    }
  }

  if (error) {
    return (
      <Alert title="We couldn't load this download">
        <p>{error}</p>
        <p className="mt-2"><Link className="font-semibold underline" href="/">Start a new download</Link></p>
      </Alert>
    );
  }

  if (!view) {
    return (
      <Card className="space-y-4" aria-busy="true">
        <div className="skeleton h-6 w-1/2" />
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-24 w-full" />
      </Card>
    );
  }

  const step = currentStep(view);

  if (view.status === 'queued' || view.status === 'processing') {
    return (
      <Card className="animate-fade-up space-y-6">
        <div className="flex items-center gap-3">
          <Spinner className="h-5 w-5 text-brand" />
          <div>
            <h2 className="text-lg font-semibold text-ink">
              {view.status === 'queued' ? 'Waiting for a free worker' : 'Preparing your file'}
            </h2>
            <p className="text-sm text-muted" role="status">
              {view.status === 'queued' ? 'This usually takes a few seconds.' : `${view.progress_percent}% complete`}
            </p>
          </div>
        </div>

        <ol className="grid grid-cols-4 gap-2" aria-label="Progress">
          {STEPS.map((label, i) => (
            <li key={label} className="space-y-2">
              <div className={['h-1.5 rounded-full transition-colors', i <= step ? 'bg-brand' : 'bg-line'].join(' ')} />
              <p className={['text-xs font-medium', i === step ? 'text-ink' : 'text-muted'].join(' ')} aria-current={i === step ? 'step' : undefined}>
                {label}
              </p>
            </li>
          ))}
        </ol>

        <div className="flex justify-end">
          <Button variant="ghost" onClick={cancel} disabled={cancelling}>
            {cancelling ? 'Cancelling…' : 'Cancel download'}
          </Button>
        </div>
      </Card>
    );
  }

  if (view.status === 'ready' && view.download_url && view.expires_at) {
    const secondsLeft = Math.max(0, Math.floor((Date.parse(view.expires_at) - now) / 1000));
    const fraction = Math.min(1, secondsLeft / FILE_TTL_SECONDS);
    const radius = 22;
    const circumference = 2 * Math.PI * radius;
    const expired = secondsLeft === 0;
    return (
      <Card className="animate-fade-up space-y-6 border-ok/40">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ok/15 text-ok">
            <IconCheck aria-hidden="true" width={28} height={28} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-ink">Your file is ready</h2>
            <p className="text-sm text-muted">Save it now. The link expires and the file is deleted automatically.</p>
          </div>
          <div className="flex items-center gap-3" aria-live="off">
            <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true" className="-rotate-90">
              <circle cx="27" cy="27" r={radius} fill="none" stroke="rgb(var(--line))" strokeWidth="4" />
              <circle
                cx="27"
                cy="27"
                r={radius}
                fill="none"
                stroke={expired ? 'rgb(var(--bad))' : 'rgb(var(--ok))'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - fraction)}
              />
            </svg>
            <div>
              <p className="text-xs text-muted">Expires in</p>
              <p className="font-mono text-lg font-semibold text-ink" aria-label={`${formatClock(secondsLeft)} remaining`}>
                {formatClock(secondsLeft)}
              </p>
            </div>
          </div>
        </div>

        {expired ? (
          <Alert tone="warn" title="This link has expired">
            <p>Start the download again to get a new copy.</p>
          </Alert>
        ) : (
          <a
            href={view.download_url}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-base font-semibold text-brand-fg shadow-sm transition hover:brightness-110 sm:w-auto"
          >
            <IconDownload aria-hidden="true" /> Download file
          </a>
        )}

        <div className="flex flex-wrap gap-3 text-sm">
          <Button variant="secondary" onClick={copyPageLink}>Copy page link</Button>
          <Link href="/" className="inline-flex min-h-11 items-center rounded-xl px-4 font-medium text-brand hover:bg-brand/10">
            Download another
          </Link>
          <Link href="/report" className="inline-flex min-h-11 items-center rounded-xl px-4 font-medium text-muted hover:bg-surface2 hover:text-ink">
            Report this content
          </Link>
        </div>
      </Card>
    );
  }

  // failed, expired, or cancelled
  const isExpired = view.status === 'expired';
  const message = isExpired ? 'This file expired' : view.error?.message ?? "We couldn't prepare this file.";
  const hint = view.error ? hintFor(view.error.code) : undefined;
  return (
    <Card className="animate-fade-up space-y-4 border-bad/40">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bad/15 text-bad">
          <IconAlert aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-ink">{message}</h2>
          {isExpired ? (
            <p className="text-sm text-muted">Files are deleted automatically after 15 minutes. Start again to prepare a new copy.</p>
          ) : (
            hint && <p className="text-sm text-muted">{hint}</p>
          )}
          {view.error && <Badge tone="bad">{view.error.code.replace(/_/g, ' ').toLowerCase()}</Badge>}
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-5 font-semibold text-brand-fg hover:brightness-110">
          {view.error?.retryable ? 'Try another link' : 'Start a new download'}
        </Link>
        <Link href="/status" className="inline-flex min-h-11 items-center rounded-xl px-4 font-medium text-muted hover:bg-surface2 hover:text-ink">
          System status
        </Link>
      </div>
    </Card>
  );
}
