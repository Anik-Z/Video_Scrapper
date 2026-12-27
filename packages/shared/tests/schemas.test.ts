import { describe, expect, it } from 'vitest';
import { reportCreateSchema, jobCreateRequestSchema } from '../src/client.js';

const baseReport = {
  report_type: 'copyright' as const,
  content_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  reporter: { name: 'Jane Doe', email: 'jane@example.com' },
  description: 'This video is my original work published on my channel.',
  good_faith_statement: true as const,
  accuracy_statement: true as const,
  signature: 'Jane Doe',
};

describe('reportCreateSchema', () => {
  it('requires address and relationship for copyright notices', () => {
    const result = reportCreateSchema.safeParse(baseReport);
    expect(result.success).toBe(false);
  });

  it('accepts a complete copyright notice', () => {
    const result = reportCreateSchema.safeParse({
      ...baseReport,
      reporter: { ...baseReport.reporter, address: '1 Example St', relationship: 'owner' },
    });
    expect(result.success).toBe(true);
  });

  it('requires both good-faith and accuracy statements to be true', () => {
    const result = reportCreateSchema.safeParse({ ...baseReport, good_faith_statement: false });
    expect(result.success).toBe(false);
  });
});

describe('jobCreateRequestSchema', () => {
  it('rejects unknown format ids (clients never send yt-dlp selectors)', () => {
    const result = jobCreateRequestSchema.safeParse({
      url: 'https://youtu.be/dQw4w9WgXcQ',
      format_id: 'bestvideo[height<=1080]',
    });
    expect(result.success).toBe(false);
  });
});
