// Job state machine from docs/02-architecture.md section 5.

export const JOB_STATUSES = ['queued', 'processing', 'ready', 'failed', 'expired', 'cancelled'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

const TRANSITIONS: Readonly<Record<JobStatus, readonly JobStatus[]>> = {
  queued: ['processing', 'cancelled', 'failed'],
  processing: ['queued', 'ready', 'failed', 'cancelled'], // queued = retry after transient failure
  ready: ['expired'],
  failed: [],
  expired: [],
  cancelled: [],
};

export function canTransition(from: JobStatus, to: JobStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function isTerminal(status: JobStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
