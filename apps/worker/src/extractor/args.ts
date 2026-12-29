// Fixed argument templates for yt-dlp (docs/05, SEC-030 and SEC-031).
// Users never supply yt-dlp options. The only user-derived value is the validated URL,
// passed after "--" so it cannot be parsed as an option.
// Cookies are optional and disabled by default; only enabled when YTDLP_COOKIES_FILE is set.

import { FORMATS, type FormatId } from '@vd/shared';

const SELECTORS: Readonly<Record<FormatId, string>> = {
  'mp4-1080': 'bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080][ext=mp4]/b[height<=1080]/b',
  'mp4-720': 'bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/b[height<=720]/b',
  'mp4-480': 'bv*[height<=480][ext=mp4]+ba[ext=m4a]/b[height<=480][ext=mp4]/b[height<=480]/b',
  'mp4-source': 'bv*+ba/b',
  'mp3-192': 'bestaudio/best',
};

export function resolveArgs(url: string, cookiesFile?: string): string[] {
  const args = [
    '--ignore-config',
    '--no-playlist',
    '--skip-download',
    '--dump-single-json',
    '--no-warnings',
    '--no-cache-dir',
    '--no-exec',
    '--socket-timeout',
    '20',
  ];
  if (cookiesFile) args.push('--cookies', cookiesFile);
  args.push('--', url);
  return args;
}

export interface DownloadArgsInput {
  url: string;
  formatId: FormatId;
  outputTemplate: string;
  maxFileBytes: number;
  maxDurationSeconds: number;
  cookiesFile?: string;
}

export function downloadArgs(input: DownloadArgsInput): string[] {
  const format = FORMATS[input.formatId];
  const args = [
    '--ignore-config',
    '--no-playlist',
    '--no-warnings',
    '--no-cache-dir',
    '--no-exec',
    '--no-part',
    '--no-mtime',
    '--no-overwrites',
    '--socket-timeout',
    '20',
    '--max-filesize',
    String(input.maxFileBytes),
    '--match-filter',
    `duration <=? ${input.maxDurationSeconds}`,
    '-f',
    SELECTORS[input.formatId],
    '-o',
    input.outputTemplate,
  ];
  if (format.type === 'audio') {
    args.push('-x', '--audio-format', 'mp3', '--audio-quality', `${format.bitrateKbps}K`);
  } else {
    args.push('--merge-output-format', 'mp4');
    if (input.formatId === 'mp4-source') args.push('--remux-video', 'mp4');
  }
  if (input.cookiesFile) args.push('--cookies', input.cookiesFile);
  args.push('--', input.url);
  return args;
}
