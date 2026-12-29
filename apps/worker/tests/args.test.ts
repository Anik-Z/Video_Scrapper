import { describe, expect, it } from 'vitest';
import { downloadArgs, resolveArgs } from '../src/extractor/args.js';

const URL_ = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

describe('yt-dlp argument templates', () => {
  it('never includes cookie or credential options', () => {
    const all = [
      ...resolveArgs(URL_),
      ...downloadArgs({ url: URL_, formatId: 'mp4-720', outputTemplate: '/tmp/x/media.%(ext)s', maxFileBytes: 1, maxDurationSeconds: 1 }),
      ...downloadArgs({ url: URL_, formatId: 'mp4-source', outputTemplate: '/tmp/x/media.%(ext)s', maxFileBytes: 1, maxDurationSeconds: 1 }),
      ...downloadArgs({ url: URL_, formatId: 'mp3-192', outputTemplate: '/tmp/x/media.%(ext)s', maxFileBytes: 1, maxDurationSeconds: 1 }),
    ].join(' ');
    expect(all).not.toMatch(/cookie|username|password|netrc|--add-header|--proxy|--exec\s+\S/i);
  });

  it('places the user URL after "--" so it cannot be read as an option', () => {
    const args = resolveArgs('https://youtu.be/dQw4w9WgXcQ');
    expect(args[args.indexOf('--') + 1]).toBe('https://youtu.be/dQw4w9WgXcQ');
  });

  it('uses the audio branch for MP3 and the merge branch for MP4', () => {
    const mp3 = downloadArgs({ url: URL_, formatId: 'mp3-192', outputTemplate: 'o', maxFileBytes: 1, maxDurationSeconds: 1 });
    const mp4 = downloadArgs({ url: URL_, formatId: 'mp4-480', outputTemplate: 'o', maxFileBytes: 1, maxDurationSeconds: 1 });
    const source = downloadArgs({ url: URL_, formatId: 'mp4-source', outputTemplate: 'o', maxFileBytes: 1, maxDurationSeconds: 1 });
    expect(mp3).toContain('-x');
    expect(mp3).toContain('192K');
    expect(mp4).toContain('--merge-output-format');
    expect(mp4).not.toContain('-x');
    expect(source).toContain('bv*+ba/b');
    expect(source).toContain('--merge-output-format');
    expect(source).toContain('--remux-video');
    expect(source).not.toContain('-x');
  });

  it('enforces the size and duration caps as arguments', () => {
    const args = downloadArgs({ url: URL_, formatId: 'mp4-720', outputTemplate: 'o', maxFileBytes: 12345, maxDurationSeconds: 600 });
    expect(args[args.indexOf('--max-filesize') + 1]).toBe('12345');
    expect(args[args.indexOf('--match-filter') + 1]).toBe('duration <=? 600');
  });
});
