import { describe, expect, it } from 'vitest';
import { canTransition, isTerminal, type JobStatus } from '../src/client.js';

describe('job state machine', () => {
  it.each([
    ['queued', 'processing'],
    ['processing', 'ready'],
    ['processing', 'queued'],
    ['ready', 'expired'],
    ['queued', 'cancelled'],
  ] as const)('allows %s -> %s', (from, to) => {
    expect(canTransition(from as JobStatus, to as JobStatus)).toBe(true);
  });

  it.each([
    ['ready', 'processing'],
    ['expired', 'ready'],
    ['failed', 'queued'],
    ['cancelled', 'processing'],
    ['queued', 'ready'],
  ] as const)('forbids %s -> %s', (from, to) => {
    expect(canTransition(from as JobStatus, to as JobStatus)).toBe(false);
  });

  it('marks failed, expired and cancelled as terminal', () => {
    expect(isTerminal('failed')).toBe(true);
    expect(isTerminal('expired')).toBe(true);
    expect(isTerminal('cancelled')).toBe(true);
    expect(isTerminal('ready')).toBe(false);
  });
});
