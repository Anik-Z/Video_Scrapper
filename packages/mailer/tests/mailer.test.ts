import { describe, expect, it } from 'vitest';
import { createMailer, maskEmail } from '../src/index.js';

describe('mailer', () => {
  it('masks the local part of addresses', () => {
    expect(maskEmail('jane.doe@example.com')).toBe('j***@example.com');
  });

  it('log driver captures messages without the body unless logBody is set', async () => {
    const seen: Record<string, unknown>[] = [];
    const mailer = createMailer({ driver: 'log', from: 'x@example.com', logBody: false }, (f) => seen.push(f));
    await mailer.send({ to: 'jane@example.com', subject: 'Hi', text: 'secret-token' });
    expect(seen[0]).toMatchObject({ to: 'j***@example.com', subject: 'Hi' });
    expect(JSON.stringify(seen)).not.toContain('secret-token');
  });

  it('smtp driver refuses to start without SMTP_URL', () => {
    expect(() => createMailer({ driver: 'smtp', from: 'x@example.com', logBody: false }, () => undefined)).toThrow(/SMTP_URL/);
  });
});
