// Server-defined format IDs. Clients send only these IDs, never yt-dlp selectors (docs/03, section 2.1).

export const FORMAT_IDS = ['mp4-1080', 'mp4-720', 'mp4-480', 'mp4-source', 'mp3-192'] as const;
export type FormatId = (typeof FORMAT_IDS)[number];

export interface FormatSpec {
  readonly id: FormatId;
  readonly label: string;
  readonly type: 'video' | 'audio';
  readonly container: 'mp4' | 'mp3';
  readonly height?: number;
  readonly bitrateKbps?: number;
}

export const FORMATS: Readonly<Record<FormatId, FormatSpec>> = {
  'mp4-1080': { id: 'mp4-1080', label: 'MP4 1080p', type: 'video', container: 'mp4', height: 1080 },
  'mp4-720': { id: 'mp4-720', label: 'MP4 720p', type: 'video', container: 'mp4', height: 720 },
  'mp4-480': { id: 'mp4-480', label: 'MP4 480p', type: 'video', container: 'mp4', height: 480 },
  'mp4-source': { id: 'mp4-source', label: 'MP4 (source quality)', type: 'video', container: 'mp4' },
  'mp3-192': { id: 'mp3-192', label: 'MP3 audio, 192 kbps', type: 'audio', container: 'mp3', bitrateKbps: 192 },
};

export function isFormatId(value: unknown): value is FormatId {
  return typeof value === 'string' && (FORMAT_IDS as readonly string[]).includes(value);
}
