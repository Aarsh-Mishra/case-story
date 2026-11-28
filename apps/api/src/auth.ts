import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';

const cookieName = 'case_story_session';
const localSigningSecret = randomBytes(32).toString('base64url');
const secret = () => process.env.JWT_SECRET ?? localSigningSecret;

function sign(part: string) {
  return createHmac('sha256', secret()).update(part).digest('base64url');
}

export function makeToken(userId: string) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub: userId, iat: now, exp: now + 86400 })).toString('base64url');
  const body = `${header}.${payload}`;
  return `${body}.${sign(body)}`;
}

export function verifyToken(token?: string): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const body = `${parts[0]}.${parts[1]}`;
  const expected = Buffer.from(sign(body));
  const received = Buffer.from(parts[2]);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString()) as { sub?: string; exp?: number };
    if (!payload.sub || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

export function setSession(reply: FastifyReply, userId: string) {
  reply.setCookie(cookieName, makeToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 86400,
  });
}

export function clearSession(reply: FastifyReply) {
  reply.clearCookie(cookieName, { path: '/', sameSite: 'lax', secure: process.env.NODE_ENV === 'production', httpOnly: true });
}

export function currentUserId(request: FastifyRequest) {
  return verifyToken(request.cookies?.[cookieName]);
}

export async function requireUser(request: FastifyRequest, reply: FastifyReply) {
  const userId = currentUserId(request);
  if (!userId) return reply.code(401).send({ error: { code: 'UNAUTHORIZED', message: 'Please sign in to continue.' } });
  request.userId = userId;
}

declare module 'fastify' {
  interface FastifyRequest { userId: string | null }
}
