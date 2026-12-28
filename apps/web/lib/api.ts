import type { ApiErrorBody, ErrorCode } from '@vd/shared/client';

export class ApiError extends Error {
  readonly code: ErrorCode | 'NETWORK_ERROR';
  readonly status: number;
  readonly retryable: boolean;

  constructor(code: ErrorCode | 'NETWORK_ERROR', message: string, status: number, retryable: boolean) {
    super(message);
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

/** Calls the same-origin API (Next.js rewrites /v1/* to the API). */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<{ status: number; body: T }> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', "We can't reach the service. Check your connection and try again.", 0, true);
  }

  const text = await res.text();
  let body: unknown = {};
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = {};
  }
  if (!res.ok && res.status !== 202) {
    const err = (body as ApiErrorBody).error;
    throw new ApiError(err?.code ?? 'INTERNAL_ERROR', err?.message ?? 'Something went wrong.', res.status, err?.retryable ?? true);
  }
  return { status: res.status, body: body as T };
}

export function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}
