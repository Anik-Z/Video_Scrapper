'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';

type AspectRatio = '9:16' | '16:9' | '1:1';

interface FilterValues {
  brightness: number; // %
  contrast: number; // %
  saturate: number; // %
  sepia: number; // %
  grayscale: number; // %
  hueRotate: number; // deg
  blur: number; // px
}

const DEFAULT_FILTERS: FilterValues = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  sepia: 0,
  grayscale: 0,
  hueRotate: 0,
  blur: 0,
};

const FILTER_PRESETS: ReadonlyArray<{ name: string; values: FilterValues }> = [
  { name: 'Original', values: DEFAULT_FILTERS },
  { name: 'Vivid', values: { ...DEFAULT_FILTERS, contrast: 115, saturate: 135, brightness: 104 } },
  { name: 'Cinema', values: { ...DEFAULT_FILTERS, contrast: 120, saturate: 88, sepia: 12, brightness: 96 } },
  { name: 'Warm', values: { ...DEFAULT_FILTERS, sepia: 28, saturate: 120, brightness: 105 } },
  { name: 'Cool', values: { ...DEFAULT_FILTERS, hueRotate: 18, saturate: 110, brightness: 102 } },
  { name: 'Vintage', values: { ...DEFAULT_FILTERS, sepia: 45, contrast: 92, brightness: 95, saturate: 80 } },
  { name: 'B&W', values: { ...DEFAULT_FILTERS, grayscale: 100, contrast: 115 } },
  { name: 'Noir', values: { ...DEFAULT_FILTERS, grayscale: 100, contrast: 145, brightness: 88 } },
  { name: 'Fade', values: { ...DEFAULT_FILTERS, contrast: 82, brightness: 112, saturate: 85 } },
  { name: 'Dramatic', values: { ...DEFAULT_FILTERS, contrast: 135, brightness: 92, saturate: 125 } },
  { name: 'Sunset', values: { ...DEFAULT_FILTERS, sepia: 30, hueRotate: -15, saturate: 140, brightness: 106 } },
  { name: 'Emerald', values: { ...DEFAULT_FILTERS, hueRotate: 45, contrast: 112, saturate: 120 } },
];

const RATIO_CLASS: Record<AspectRatio, string> = {
  '9:16': 'aspect-[9/16] max-h-[500px]',
  '16:9': 'aspect-video w-full',
  '1:1': 'aspect-square max-h-[440px]',
};

function fmtTime(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = (s % 60).toFixed(1).padStart(4, '0');
  return `${m}:${r}`;
}

export default function EditorPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);

  // Trim
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(0);
  const [loopTrim, setLoopTrim] = useState<boolean>(true);

  // Visuals
  const [ratio, setRatio] = useState<AspectRatio>('9:16');
  const [activePreset, setActivePreset] = useState<string>('Original');
  const [filters, setFilters] = useState<FilterValues>(DEFAULT_FILTERS);
  const [speed, setSpeed] = useState<number>(1);
  const [videoVolume, setVideoVolume] = useState<number>(1);
  const [muted, setMuted] = useState<boolean>(false);

  // Music overlay
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [musicName, setMusicName] = useState<string>('');
  const [musicVolume, setMusicVolume] = useState<number>(0.6);

  // Text & export
  const [overlayText, setOverlayText] = useState<string>('');
  const [caption, setCaption] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string>('');

  const filterCss = useMemo(
    () =>
      `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) sepia(${filters.sepia}%) grayscale(${filters.grayscale}%) hue-rotate(${filters.hueRotate}deg) blur(${filters.blur}px)`,
    [filters],
  );

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (musicUrl) URL.revokeObjectURL(musicUrl);
    };
  }, [videoUrl, musicUrl]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = videoVolume;
      videoRef.current.muted = muted;
    }
  }, [videoVolume, muted]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = musicVolume;
      audioRef.current.playbackRate = speed;
    }
  }, [musicVolume, speed]);

  function handleFile(file: File | undefined) {
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setFileName(file.name);
    setDuration(0);
    setTrimStart(0);
    setTrimEnd(0);
    setStatusMsg('');
  }

  function handleMusic(file: File | undefined) {
    if (!file) return;
    if (musicUrl) URL.revokeObjectURL(musicUrl);
    const url = URL.createObjectURL(file);
    setMusicUrl(url);
    setMusicName(file.name);
  }

  function removeMusic() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (musicUrl) URL.revokeObjectURL(musicUrl);
    setMusicUrl(null);
    setMusicName('');
  }

  function onLoadedMetadata() {
    const d = videoRef.current?.duration ?? 0;
    if (Number.isFinite(d) && d > 0) {
      setDuration(d);
      setTrimStart(0);
      setTrimEnd(Number(d.toFixed(1)));
    }
  }

  function syncAudioToVideo(play: boolean) {
    const v = videoRef.current;
    const a = audioRef.current;
    if (!v || !a) return;
    a.playbackRate = v.playbackRate;
    if (Math.abs(a.currentTime - Math.max(0, v.currentTime - trimStart)) > 0.25) {
      a.currentTime = Math.max(0, v.currentTime - trimStart);
    }
    if (play) a.play().catch(() => {});
    else a.pause();
  }

  function handleTimeUpdate() {
    const v = videoRef.current;
    if (!v || duration <= 0) return;
    const effectiveEnd = trimEnd > trimStart ? trimEnd : duration;
    if (v.currentTime >= effectiveEnd) {
      if (loopTrim) {
        v.currentTime = trimStart;
        if (audioRef.current) audioRef.current.currentTime = 0;
        v.play().catch(() => {});
        if (audioRef.current) audioRef.current.play().catch(() => {});
      } else {
        v.pause();
        if (audioRef.current) audioRef.current.pause();
      }
    }
  }

  function handlePlaySelection() {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = trimStart;
    if (audioRef.current) audioRef.current.currentTime = 0;
    v.play().catch(() => {});
    if (audioRef.current) audioRef.current.play().catch(() => {});
  }

  function applyPreset(name: string, values: FilterValues) {
    setActivePreset(name);
    setFilters(values);
  }

  function updateFilter<K extends keyof FilterValues>(key: K, value: number) {
    setActivePreset('Custom');
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function applySpeed(next: number) {
    setSpeed(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  function handleQueueExport() {
    if (!videoUrl) {
      setStatusMsg('Please load a video file first.');
      return;
    }
    const musicNote = musicName ? `, music: ${musicName} (${Math.round(musicVolume * 100)}%)` : '';
    setStatusMsg(
      `Export preset ready (${ratio}, ${fmtTime(trimStart)}–${fmtTime(trimEnd)}, ${speed}x, filter: ${activePreset}${musicNote}). Server-side FFmpeg render worker will process this once enabled.`,
    );
  }

  const clipLength = Math.max(0, trimEnd - trimStart);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Video &amp; Reels Editor</h1>
          <p className="mt-1 text-sm text-muted">Customize filters, trim accurately, add background music, and prep for direct posting.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/connections" className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-surface2">
            Connect Socials
          </Link>
          <button
            type="button"
            onClick={handleQueueExport}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-fg transition hover:opacity-90"
          >
            Prepare Export
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Preview Stage */}
        <div className="flex min-h-[440px] flex-col items-center justify-center rounded-2xl border border-line bg-surface p-4">
          {!videoUrl ? (
            <label className="flex w-full max-w-md cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line p-10 text-center transition hover:bg-surface2">
              <span className="text-lg font-semibold text-ink">Load a downloaded video</span>
              <span className="mt-1 text-sm text-muted">Select any MP4 / WebM / MOV from your device</span>
              <input type="file" accept="video/*" className="sr-only" onChange={(e) => handleFile(e.target.files?.[0])} />
            </label>
          ) : (
            <div className="flex w-full flex-col items-center gap-3">
              <div className={`relative mx-auto overflow-hidden rounded-xl bg-black ${RATIO_CLASS[ratio]}`}>
                <video
                  ref={videoRef}
                  src={videoUrl}
                  controls
                  muted={muted}
                  onLoadedMetadata={onLoadedMetadata}
                  onTimeUpdate={handleTimeUpdate}
                  onPlay={() => syncAudioToVideo(true)}
                  onPause={() => syncAudioToVideo(false)}
                  onSeeked={() => syncAudioToVideo(!(videoRef.current?.paused ?? true))}
                  style={{ filter: filterCss }}
                  className="h-full w-full object-cover"
                />
                {overlayText ? (
                  <div className="pointer-events-none absolute inset-x-4 bottom-12 rounded-lg bg-black/55 px-3 py-1.5 text-center text-base font-bold text-white shadow">
                    {overlayText}
                  </div>
                ) : null}
              </div>

              {musicUrl ? <audio ref={audioRef} src={musicUrl} loop className="hidden" /> : null}

              <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span className="truncate font-medium text-ink">{fileName}</span>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={handlePlaySelection} className="font-medium text-brand hover:underline">
                    Play selection ({fmtTime(clipLength)})
                  </button>
                  <label className="cursor-pointer font-medium text-brand hover:underline">
                    Change video
                    <input type="file" accept="video/*" className="sr-only" onChange={(e) => handleFile(e.target.files?.[0])} />
                  </label>
                </div>
              </div>
            </div>
          )}

          {statusMsg ? (
            <div className="mt-4 w-full rounded-lg border border-brand/30 bg-brand/10 px-4 py-2.5 text-sm text-ink">
              {statusMsg}
            </div>
          ) : null}
        </div>

        {/* Controls Sidebar */}
        <aside className="max-h-[780px] space-y-5 overflow-y-auto rounded-2xl border border-line bg-surface p-5">
          {/* Aspect Ratio */}
          <div>
            <h2 className="text-sm font-semibold text-ink">Aspect Ratio</h2>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['9:16', '16:9', '1:1'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRatio(r)}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                    ratio === r ? 'border-brand bg-brand text-brand-fg' : 'border-line text-ink hover:bg-surface2'
                  }`}
                >
                  {r === '9:16' ? '9:16 Reel' : r === '16:9' ? '16:9 Wide' : '1:1 Square'}
                </button>
              ))}
            </div>
          </div>

          {/* Reliable Trim */}
          <div className="space-y-2 border-t border-line pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Trim ({fmtTime(clipLength)} clip)</h2>
              <button
                type="button"
                onClick={() => {
                  setTrimStart(0);
                  setTrimEnd(duration);
                }}
                className="text-xs text-brand hover:underline"
              >
                Reset
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-muted">
                Start (s)
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, trimEnd - 0.1)}
                  step={0.1}
                  value={trimStart}
                  onChange={(e) => setTrimStart(Math.max(0, Math.min(Number(e.target.value) || 0, Math.max(0, trimEnd - 0.1))))}
                  className="mt-1 w-full rounded-lg border border-line bg-canvas px-2 py-1 text-xs text-ink"
                />
              </label>
              <label className="text-xs text-muted">
                End (s)
                <input
                  type="number"
                  min={trimStart + 0.1}
                  max={duration || 100}
                  step={0.1}
                  value={trimEnd}
                  onChange={(e) => setTrimEnd(Math.max(trimStart + 0.1, Math.min(Number(e.target.value) || duration, duration || 100)))}
                  className="mt-1 w-full rounded-lg border border-line bg-canvas px-2 py-1 text-xs text-ink"
                />
              </label>
            </div>
            <input
              type="range"
              aria-label="Trim start"
              min={0}
              max={duration || 100}
              step={0.1}
              value={trimStart}
              onChange={(e) => {
                const v = Math.min(Number(e.target.value), Math.max(0, trimEnd - 0.1));
                setTrimStart(v);
                if (videoRef.current) videoRef.current.currentTime = v;
              }}
              className="w-full accent-brand"
            />
            <input
              type="range"
              aria-label="Trim end"
              min={0}
              max={duration || 100}
              step={0.1}
              value={trimEnd}
              onChange={(e) => {
                const v = Math.max(Number(e.target.value), trimStart + 0.1);
                setTrimEnd(v);
                if (videoRef.current) videoRef.current.currentTime = v;
              }}
              className="w-full accent-brand"
            />
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={loopTrim} onChange={(e) => setLoopTrim(e.target.checked)} className="accent-brand" />
              Loop trimmed section
            </label>
          </div>

          {/* Music / Audio */}
          <div className="space-y-2 border-t border-line pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Music / Audio</h2>
              {musicUrl ? (
                <button type="button" onClick={removeMusic} className="text-xs text-muted hover:text-ink">
                  Remove
                </button>
              ) : null}
            </div>
            <label className="flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-line bg-canvas px-3 py-2 text-xs font-medium text-ink transition hover:bg-surface2">
              {musicName ? `🎵 ${musicName}` : '+ Add any music (MP3, WAV, M4A, OGG)'}
              <input type="file" accept="audio/*" className="sr-only" onChange={(e) => handleMusic(e.target.files?.[0])} />
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs text-muted">
              <label>
                Video vol ({Math.round(videoVolume * 100)}%)
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={videoVolume}
                  onChange={(e) => setVideoVolume(Number(e.target.value))}
                  className="mt-1 w-full accent-brand"
                />
              </label>
              <label>
                Music vol ({Math.round(musicVolume * 100)}%)
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={musicVolume}
                  onChange={(e) => setMusicVolume(Number(e.target.value))}
                  disabled={!musicUrl}
                  className="mt-1 w-full accent-brand disabled:opacity-40"
                />
              </label>
            </div>
          </div>

          {/* Filter Presets & Custom Sliders */}
          <div className="space-y-3 border-t border-line pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Filters ({activePreset})</h2>
              <button
                type="button"
                onClick={() => applyPreset('Original', DEFAULT_FILTERS)}
                className="text-xs text-brand hover:underline"
              >
                Reset
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {FILTER_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => applyPreset(p.name, p.values)}
                  className={`rounded-lg border px-2 py-1 text-xs font-medium transition ${
                    activePreset === p.name ? 'border-brand bg-brand text-brand-fg' : 'border-line text-ink hover:bg-surface2'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
            <div className="space-y-1.5 text-xs text-muted">
              <label className="block">
                Brightness ({filters.brightness}%)
                <input type="range" min={50} max={180} value={filters.brightness} onChange={(e) => updateFilter('brightness', Number(e.target.value))} className="w-full accent-brand" />
              </label>
              <label className="block">
                Contrast ({filters.contrast}%)
                <input type="range" min={50} max={200} value={filters.contrast} onChange={(e) => updateFilter('contrast', Number(e.target.value))} className="w-full accent-brand" />
              </label>
              <label className="block">
                Saturation ({filters.saturate}%)
                <input type="range" min={0} max={220} value={filters.saturate} onChange={(e) => updateFilter('saturate', Number(e.target.value))} className="w-full accent-brand" />
              </label>
              <label className="block">
                Sepia ({filters.sepia}%)
                <input type="range" min={0} max={100} value={filters.sepia} onChange={(e) => updateFilter('sepia', Number(e.target.value))} className="w-full accent-brand" />
              </label>
              <label className="block">
                Grayscale ({filters.grayscale}%)
                <input type="range" min={0} max={100} value={filters.grayscale} onChange={(e) => updateFilter('grayscale', Number(e.target.value))} className="w-full accent-brand" />
              </label>
              <label className="block">
                Hue Rotate ({filters.hueRotate}°)
                <input type="range" min={-180} max={180} value={filters.hueRotate} onChange={(e) => updateFilter('hueRotate', Number(e.target.value))} className="w-full accent-brand" />
              </label>
              <label className="block">
                Blur ({filters.blur}px)
                <input type="range" min={0} max={10} step={0.5} value={filters.blur} onChange={(e) => updateFilter('blur', Number(e.target.value))} className="w-full accent-brand" />
              </label>
            </div>
          </div>

          {/* Speed & Mute */}
          <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Speed</h2>
              <select
                value={speed}
                onChange={(e) => applySpeed(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-sm text-ink"
              >
                <option value={0.5}>0.5x</option>
                <option value={0.75}>0.75x</option>
                <option value={1}>1x (Normal)</option>
                <option value={1.25}>1.25x</option>
                <option value={1.5}>1.5x</option>
                <option value={2}>2x</option>
              </select>
            </div>
            <div className="flex flex-col justify-end">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                  muted ? 'border-brand bg-brand text-brand-fg' : 'border-line text-ink hover:bg-surface2'
                }`}
              >
                {muted ? 'Video Muted' : 'Mute Video'}
              </button>
            </div>
          </div>

          {/* Text Overlay & Caption */}
          <div className="space-y-3 border-t border-line pt-4">
            <label className="block text-sm font-semibold text-ink">
              Text Overlay
              <input
                type="text"
                value={overlayText}
                onChange={(e) => setOverlayText(e.target.value)}
                placeholder="e.g., Watch till the end!"
                className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
              />
            </label>
            <label className="block text-sm font-semibold text-ink">
              Caption &amp; Hashtags
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a caption for Instagram, YouTube Shorts, or TikTok..."
                className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
              />
            </label>
          </div>
        </aside>
      </div>
    </section>
  );
}
