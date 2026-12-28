import { randomUUID } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import '@fastify/cookie';
import type { Config } from '../config.js';
import { UUID_RE } from './util.js';

export const SESSION_COOKIE = 'sid';
const SESSION_MAX_AGE_SECONDS = 24 * 60 * 60;

/** Returns the session id from a valid, signed cookie, or null. */
export function readSession(req: FastifyRequest): string | null {
  const raw = req.cookies[SESSION_COOKIE];
  if (!raw) return null;
  const unsigned = req.unsignCookie(raw);
  if (!unsigned.valid || !unsigned.value || !UUID_RE.test(unsigned.value)) return null;
  return unsigned.value;
}

/** Returns the existing session id or creates an anonymous one (SEC-102 cookie attributes). */
export function getOrCreateSession(req: FastifyRequest, reply: FastifyReply, config: Config): string {
  const existing = readSession(req);
  if (existing) return existing;
  const sid = randomUUID();
  reply.setCookie(SESSION_COOKIE, sid, {
    signed: true,
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return sid;
}
