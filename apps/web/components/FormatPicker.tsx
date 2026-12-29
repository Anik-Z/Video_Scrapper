'use client';

import type { FormatOption, FormatId } from '@vd/shared/client';
import { IconAudio, IconVideo } from './Icons';

const HINT: Partial<Record<FormatId, string>> = {
  'mp4-1080': 'Sharpest picture. Largest file.',
  'mp4-720': 'Good balance for most screens.',
  'mp4-480': 'Smallest video. Best on slow connections.',
  'mp4-source': 'Uses the quality provided by the fallback source.',
  'mp3-192': 'Audio only. Music, podcasts, talks.',
};

export function FormatPicker({
  formats,
  value,
  onChange,
  disabled,
}: {
  formats: FormatOption[];
  value: FormatId;
  onChange: (id: FormatId) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className="mb-3 text-sm font-semibold text-ink">Choose a format</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {formats.map((f) => {
          const selected = value === f.id;
          const Icon = f.type === 'audio' ? IconAudio : IconVideo;
          return (
            <label
              key={f.id}
              className={[
                'group relative flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition',
                selected ? 'border-brand bg-brand/5 shadow-glow' : 'border-line bg-surface hover:border-brand/50',
                disabled ? 'cursor-not-allowed opacity-60' : '',
              ].join(' ')}
            >
              <input
                type="radio"
                name="format"
                value={f.id}
                checked={selected}
                onChange={() => onChange(f.id)}
                className="sr-only"
              />
              <span className={['flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', selected ? 'bg-brand text-brand-fg' : 'bg-surface2 text-muted'].join(' ')}>
                <Icon aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-ink">{f.label}</span>
                <span className="block text-sm text-muted">{HINT[f.id] ?? ''}</span>
              </span>
              <span
                aria-hidden="true"
                className={['ml-auto mt-1 h-5 w-5 shrink-0 rounded-full border-2', selected ? 'border-brand bg-brand shadow-[inset_0_0_0_3px_rgb(var(--surface))]' : 'border-line'].join(' ')}
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
