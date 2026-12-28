'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState, type FormEvent } from 'react';
import { PLATFORM_NAMES, FORMATS, type FormatId, type ResolveData } from '@vd/shared/client';
import { apiFetch, ApiError, messageOf } from '@/lib/api';
import { detectPlatform } from '@/lib/platform';
import { hintFor } from '@/lib/hints';
import { addHistory } from '@/lib/history';
import { formatDuration } from '@/lib/format';
import { Alert, Button, Card, Spinner, Badge } from './ui';
import { FormatPicker } from './FormatPicker';
import { IconClock, IconLink, IconPaste, IconX } from './Icons';
import { useToast } from './Toast';

const POLL_ATTEMPTS = 15;
const POLL_INTERVAL_MS = 2000;

/** Resolves a link, polling while the API returns 202 (docs/03, section 2.1). */
async function resolveUrl(url: string, onPending: () => void): Promise<ResolveData> {
  const first = await apiFetch<ResolveData | { pending_token: string }>('/v1/resolve', {
    method: 'POST',
    body: JSON.stringify({ url }),
  });
  if (first.status === 200) return first.body as ResolveData;

  onPending();
  const token = (first.body as { pending_token: string }).pending_token;
  for (let i = 0; i < POLL_ATTEMPTS; i++) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    const next = await apiFetch<ResolveData | { pending_token: string }>(`/v1/resolve/${token}`);
    if (next.status === 200) return next.body as ResolveData;
  }
  throw new ApiError('EXTRACTOR_ERROR', 'This is taking longer than usual. Try again in a moment.', 504, true);
}

type Phase = 'idle' | 'looking' | 'slow' | 'choose' | 'starting';

export function DownloadForm() {
  const router = useRouter();
  const toast = useToast();
  const [url, setUrl] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<{ code: string; message: string; retryable: boolean } | null>(null);
  const [meta, setMeta] = useState<ResolveData | null>(null);
  const [format, setFormat] = useState<FormatId>('mp4-720');

  const detected = useMemo(() => (url ? detectPlatform(url) : null), [url]);
  const busy = phase === 'looking' || phase === 'slow' || phase === 'starting';

  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      setUrl(text.trim());
      setError(null);
    } catch {
      toast.show('Clipboard access was blocked. Paste the link with Ctrl or Cmd + V.', 'bad');
    }
  }

  function reset() {
    setMeta(null);
    setPhase('idle');
    setError(null);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void lookup();
  }

  async function lookup() {
    if (busy || url.trim().length === 0) return;
    setError(null);
    setPhase('looking');
    try {
      const data = await resolveUrl(url.trim(), () => setPhase('slow'));
      setMeta(data);
      setFormat(data.formats.find((f) => f.id === 'mp4-720')?.id ?? data.formats[0]?.id ?? 'mp4-720');
      setPhase('choose');
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError('INTERNAL_ERROR', messageOf(err), 500, true);
      setError({ code: e.code, message: e.message, retryable: e.retryable });
      setPhase('idle');
    }
  }

  async function onStart() {
    if (!meta) return;
    setPhase('starting');
    setError(null);
    try {
      const { body } = await apiFetch<{ job_id: string }>('/v1/jobs', {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ url: meta.normalized_url, format_id: format, resolve_id: meta.resolve_id }),
      });
      addHistory({
        jobId: body.job_id,
        title: meta.title ?? 'Untitled video',
        platform: meta.platform,
        formatLabel: FORMATS[format].label,
        createdAt: new Date().toISOString(),
        status: 'queued',
      });
      toast.show('Download started. We will keep you posted.', 'ok');
      router.push(`/download/${body.job_id}`);
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError('INTERNAL_ERROR', messageOf(err), 500, true);
      setError({ code: e.code, message: e.message, retryable: e.retryable });
      setPhase('choose');
    }
  }

  if (phase === 'choose' || (phase === 'starting' && meta)) {
    if (!meta) return null;
    return (
      <Card className="animate-fade-up space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row">
          {meta.thumbnail_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={meta.thumbnail_url}
              alt=""
              referrerPolicy="no-referrer"
              className="aspect-video w-full rounded-xl object-cover sm:w-56"
            />
          ) : (
            <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-surface2 text-muted sm:w-56">No preview</div>
          )}
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap gap-2">
              <Badge tone="brand">{PLATFORM_NAMES[meta.platform]}</Badge>
              {meta.duration_seconds !== null && (
                <Badge>
                  <IconClock aria-hidden="true" width={12} height={12} /> {formatDuration(meta.duration_seconds)}
                </Badge>
              )}
            </div>
            <h2 className="line-clamp-2 text-lg font-semibold text-ink">{meta.title ?? 'Video found'}</h2>
            <p className="break-all text-xs text-muted">{meta.normalized_url}</p>
          </div>
        </div>

        <FormatPicker formats={meta.formats} value={format} onChange={setFormat} disabled={phase === 'starting'} />

        {error && (
          <Alert title={error.message}>
            {hintFor(error.code) && <p>{hintFor(error.code)}</p>}
          </Alert>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="ghost" onClick={reset} disabled={phase === 'starting'}>
            <IconX aria-hidden="true" width={16} height={16} /> Use a different link
          </Button>
          <Button onClick={onStart} disabled={phase === 'starting'} className="sm:min-w-56">
            {phase === 'starting' ? <><Spinner /> Starting…</> : `Prepare ${FORMATS[format].label}`}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <form onSubmit={onSubmit} className="space-y-3" noValidate>
        <label htmlFor="video-url" className="text-sm font-semibold text-ink">
          Paste a video link
        </label>
        <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-2 shadow-sm focus-within:border-brand focus-within:shadow-glow sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
            <IconLink aria-hidden="true" className="shrink-0 text-muted" />
            <input
              id="video-url"
              name="url"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              required
              placeholder="https://www.youtube.com/watch?v=…"
              value={url}
              disabled={busy}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby="url-help"
              className="min-h-11 w-full min-w-0 bg-transparent text-base text-ink placeholder:text-muted focus:outline-none"
            />
            {url && !busy && (
              <button type="button" aria-label="Clear link" onClick={() => setUrl('')} className="rounded-lg p-1.5 text-muted hover:bg-surface2 hover:text-ink">
                <IconX aria-hidden="true" width={16} height={16} />
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={paste} disabled={busy} className="flex-1 sm:flex-none">
              <IconPaste aria-hidden="true" width={16} height={16} /> Paste
            </Button>
            <Button type="submit" disabled={busy || url.trim().length === 0} className="flex-1 sm:flex-none sm:min-w-36">
              {busy ? <><Spinner /> {phase === 'slow' ? 'Still working…' : 'Checking…'}</> : 'Get video'}
            </Button>
          </div>
        </div>
        <p id="url-help" className="flex min-h-5 flex-wrap items-center gap-2 px-1 text-sm text-muted">
          {detected ? (
            <Badge tone="ok">Recognized: {PLATFORM_NAMES[detected]}</Badge>
          ) : url ? (
            <span>We support YouTube, Instagram, Facebook, and TikTok links.</span>
          ) : (
            <span>Public videos only. You need the right to download what you save.</span>
          )}
        </p>
      </form>

      {phase === 'slow' && (
        <Alert tone="warn" title="Still checking this link">
          <p>Some platforms take longer to respond. We will keep trying for a little longer.</p>
        </Alert>
      )}
      {error && (
        <Alert title={error.message}>
          {hintFor(error.code) && <p>{hintFor(error.code)}</p>}
          {error.retryable && (
            <button type="button" onClick={() => void lookup()} className="mt-2 font-semibold underline">
              Try again
            </button>
          )}
        </Alert>
      )}
    </div>
  );
}
