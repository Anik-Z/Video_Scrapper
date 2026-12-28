'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { FORMAT_IDS, FORMATS, type FormatId, type ResolveData } from '@vd/shared/client';
import { apiFetch, messageOf } from '@/lib/api';

const POLL_ATTEMPTS = 15;

/** Resolves a URL, polling if the API returns 202 (docs/03, section 2.1). */
async function resolveUrl(url: string): Promise<ResolveData> {
  const first = await apiFetch<ResolveData | { pending_token: string; retry_after_seconds: number }>('/v1/resolve', {
    method: 'POST',
    body: JSON.stringify({ url }),
  });
  if (first.status === 200) return first.body as ResolveData;

  const token = (first.body as { pending_token: string }).pending_token;
  for (let i = 0; i < POLL_ATTEMPTS; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const next = await apiFetch<ResolveData | { pending_token: string }>(`/v1/resolve/${token}`);
    if (next.status === 200) return next.body as ResolveData;
  }
  throw new Error('This is taking longer than usual. Please try again.');
}

export function UrlForm() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<ResolveData | null>(null);
  const [format, setFormat] = useState<FormatId>('mp4-720');

  async function onLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const data = await resolveUrl(url.trim());
      setMeta(data);
      setFormat(data.formats[0]?.id ?? 'mp4-720');
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function onPrepare() {
    if (!meta) return;
    setBusy(true);
    setError(null);
    try {
      const { body } = await apiFetch<{ job_id: string }>('/v1/jobs', {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ url: meta.normalized_url, format_id: format, resolve_id: meta.resolve_id }),
      });
      router.push(`/download/${body.job_id}`);
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  }

  if (!meta) {
    return (
      <form onSubmit={onLookup} className="space-y-3" noValidate>
        <label htmlFor="video-url" className="block text-sm font-medium text-neutral-800">Video link</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="video-url"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="off"
            required
            placeholder="https://www.youtube.com/watch?v=…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'url-error' : undefined}
            className="min-h-11 flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-base"
          />
          <button
            type="submit"
            disabled={busy || url.trim().length === 0}
            className="min-h-11 rounded-lg bg-brand-600 px-5 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? 'Checking link…' : 'Get video'}
          </button>
        </div>
        {error && <p id="url-error" role="alert" className="text-sm text-red-700">{error}</p>}
      </form>
    );
  }

  return (
    <section aria-labelledby="choose-heading" className="space-y-5 rounded-xl border border-neutral-200 p-5">
      <div className="flex gap-4">
        {meta.thumbnail_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={meta.thumbnail_url} alt="" width={160} height={90} className="h-[90px] w-[160px] rounded object-cover" />
        )}
        <div>
          <h2 id="choose-heading" className="font-semibold text-neutral-900">{meta.title ?? 'Video found'}</h2>
          {meta.duration_seconds !== null && (
            <p className="text-sm text-neutral-600">{Math.floor(meta.duration_seconds / 60)} min {meta.duration_seconds % 60} s</p>
          )}
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium text-neutral-800">Choose a format</legend>
        {meta.formats.map((f) => (
          <label key={f.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-neutral-200 px-3 py-2 has-[:checked]:border-brand-600">
            <input
              type="radio"
              name="format"
              value={f.id}
              checked={format === f.id}
              onChange={() => setFormat(f.id)}
              className="h-4 w-4"
            />
            <span>{f.label}</span>
          </label>
        ))}
      </fieldset>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onPrepare}
          disabled={busy}
          className="min-h-11 rounded-lg bg-brand-600 px-5 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? 'Starting…' : 'Prepare download'}
        </button>
        <button type="button" onClick={() => setMeta(null)} className="min-h-11 rounded-lg px-4 py-2 text-neutral-700 underline">
          Use a different link
        </button>
      </div>
      <p className="sr-only">Available formats: {FORMAT_IDS.map((id) => FORMATS[id].label).join(', ')}</p>
    </section>
  );
}
