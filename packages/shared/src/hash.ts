import { createHash } from 'node:crypto';

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function sha256Bytes(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}
