import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { and, desc, eq, gt, isNull, or } from 'drizzle-orm';
import { z } from 'zod';
import { db, pool } from './db/client.js';
import { communities, invitations, issueEvents, issues, memberships, users } from './db/schema.js';
import { clearSession, currentUserId, requireUser, setSession } from './auth.js';

const app = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'warn',
    redact: ['req.headers.authorization', 'req.headers.cookie', 'req.headers.set-cookie', 'password', 'passwordHash', 'token', 'invitationCode', 'description', 'message'],
  },
  disableRequestLogging: true,
});
if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
}
const webOrigin = process.env.WEB_ORIGIN ?? 'http://localhost:5173';
await app.register(cookie);
await app.register(cors, { origin: webOrigin, credentials: true });
await app.register(rateLimit, { max: 120, timeWindow: '1 minute' });
app.decorateRequest('userId', null);

const emailSchema = z.string().email().max(254).transform((v) => v.toLowerCase());
const signSchema = z.object({ email: emailSchema, password: z.string().min(10).max(128) });
const communitySchema = z.object({ name: z.string().trim().min(2).max(100), type: z.enum(['apartment_society', 'housing_group', 'village_community']), area: z.string().trim().max(100).optional() });
const roleSchema = z.enum(['resident', 'coordinator', 'responder']);
const statusSchema = z.enum(['submitted', 'acknowledged', 'in_progress', 'needs_info', 'resolved']);

app.addHook('onRequest', async (request, reply) => {
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method)) {
    const origin = request.headers.origin;
    if (origin && origin !== webOrigin) return reply.code(403).send({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'This request could not be verified.' } });
  }
});

function fail(reply: import('fastify').FastifyReply, code: string, message: string, status = 400) {
  return reply.code(status).send({ error: { code, message } });
}

async function membershipFor(userId: string, communityId: string) {
  const rows = await db.select({ id: memberships.id, role: memberships.role, communityId: memberships.communityId })
    .from(memberships).where(and(eq(memberships.userId, userId), eq(memberships.communityId, communityId), eq(memberships.state, 'active'))).limit(1);
  return rows[0] ?? null;
}

async function issueAccess(userId: string, issueId: string) {
  const [issue] = await db.select().from(issues).where(eq(issues.id, issueId)).limit(1);
  if (!issue) return null;
  const member = await membershipFor(userId, issue.communityId);
  if (!member) return null;
  const permitted = member.role === 'coordinator' || issue.reporterMembershipId === member.id || (member.role === 'responder' && issue.assignedResponderMembershipId === member.id);
  return permitted ? { issue, member } : null;
}

async function detail(issueId: string) {
  const [issue] = await db.select().from(issues).where(eq(issues.id, issueId)).limit(1);
  if (!issue) return null;
  const events = await db.select({ id: issueEvents.id, type: issueEvents.eventType, message: issueEvents.message, oldStatus: issueEvents.oldStatus, newStatus: issueEvents.newStatus, createdAt: issueEvents.createdAt, actorRole: memberships.role })
    .from(issueEvents).leftJoin(memberships, eq(issueEvents.actorMembershipId, memberships.id)).where(eq(issueEvents.issueId, issueId)).orderBy(issueEvents.createdAt);
  return { ...issue, events };
}

app.get('/health', async () => ({ status: 'ok' }));

app.post('/api/v1/auth/signup', { config: { rateLimit: { max: 8, timeWindow: '15 minutes' } } }, async (request, reply) => {
  const parsed = signSchema.safeParse(request.body);
  if (!parsed.success) return fail(reply, 'VALIDATION_ERROR', 'Enter a valid email and a password with at least 10 characters.');
  const passwordHash = await argon2.hash(parsed.data.password, { type: argon2.argon2id });
  try {
    const [user] = await db.insert(users).values({ email: parsed.data.email, passwordHash }).returning({ id: users.id, email: users.email });
    setSession(reply, user.id);
    return reply.code(201).send({ user, expiresInSeconds: 86400 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') return fail(reply, 'EMAIL_IN_USE', 'An account with this email already exists.', 409);
    throw error;
  }
});

app.post('/api/v1/auth/login', { config: { rateLimit: { max: 8, timeWindow: '15 minutes' } } }, async (request, reply) => {
  const parsed = z.object({ email: emailSchema, password: z.string().min(1).max(128) }).safeParse(request.body);
  if (!parsed.success) return fail(reply, 'INVALID_CREDENTIALS', 'Check your email and password.', 401);
  const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
  const matches = user ? await argon2.verify(user.passwordHash, parsed.data.password).catch(() => false) : false;
  if (!matches || !user) return fail(reply, 'INVALID_CREDENTIALS', 'Check your email and password.', 401);
  setSession(reply, user.id);
  return { user: { id: user.id, email: user.email }, expiresInSeconds: 86400 };
});

app.get('/api/v1/auth/me', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const [user] = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.id, request.userId)).limit(1);
  if (!user) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const memberRows = await db.select({ communityId: communities.id, communityName: communities.name, communityType: communities.type, role: memberships.role })
    .from(memberships).innerJoin(communities, eq(memberships.communityId, communities.id)).where(and(eq(memberships.userId, user.id), eq(memberships.state, 'active')));
  return { user, memberships: memberRows };
});

app.post('/api/v1/auth/logout', async (_request, reply) => { clearSession(reply); return reply.code(204).send(); });

app.get('/api/v1/communities', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const rows = await db.select({ id: communities.id, name: communities.name, type: communities.type, role: memberships.role })
    .from(memberships).innerJoin(communities, eq(memberships.communityId, communities.id)).where(and(eq(memberships.userId, request.userId), eq(memberships.state, 'active')));
  return { communities: rows };
});

app.post('/api/v1/communities', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const parsed = communitySchema.safeParse(request.body);
  if (!parsed.success) return fail(reply, 'VALIDATION_ERROR', 'Enter a community name and type.');
  const result = await db.transaction(async (tx) => {
    const [community] = await tx.insert(communities).values({ ...parsed.data, creatorUserId: request.userId! }).returning();
    const [membership] = await tx.insert(memberships).values({ userId: request.userId!, communityId: community.id, role: 'coordinator' }).returning();
    return { community, membership };
  });
  return reply.code(201).send(result);
});

app.post('/api/v1/communities/:communityId/invitations', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const member = await membershipFor(request.userId, (request.params as { communityId: string }).communityId);
  if (!member || member.role !== 'coordinator') return fail(reply, 'FORBIDDEN', 'Only a community coordinator can invite members.', 403);
  const parsed = z.object({ role: z.enum(['resident', 'responder']), expiresInHours: z.number().int().min(1).max(720).default(72) }).safeParse(request.body);
  if (!parsed.success) return fail(reply, 'VALIDATION_ERROR', 'Choose a resident or responder invitation.');
  const code = randomBytes(18).toString('base64url');
  const codeHash = createHash('sha256').update(code).digest('hex');
  const expiresAt = new Date(Date.now() + parsed.data.expiresInHours * 3600000);
  await db.insert(invitations).values({ communityId: member.communityId, codeHash, role: parsed.data.role, createdBy: request.userId, expiresAt });
  return reply.code(201).send({ invitationCode: code, role: parsed.data.role, expiresAt });
});

app.post('/api/v1/invitations/accept', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const parsed = z.object({ code: z.string().min(10).max(100) }).safeParse(request.body);
  if (!parsed.success) return fail(reply, 'INVALID_INVITATION', 'This invitation is invalid, expired, or already used.');
  const codeHash = createHash('sha256').update(parsed.data.code).digest('hex');
  const result = await db.transaction(async (tx) => {
    const [invite] = await tx.select().from(invitations).where(and(eq(invitations.codeHash, codeHash), isNull(invitations.acceptedAt), gt(invitations.expiresAt, new Date()))).limit(1);
    if (!invite) return null;
    const existing = await tx.select().from(memberships).where(and(eq(memberships.userId, request.userId!), eq(memberships.communityId, invite.communityId))).limit(1);
    if (existing[0]) return null;
    const [membership] = await tx.insert(memberships).values({ userId: request.userId!, communityId: invite.communityId, role: invite.role }).returning();
    const [community] = await tx.select({ id: communities.id, name: communities.name }).from(communities).where(eq(communities.id, invite.communityId)).limit(1);
    await tx.update(invitations).set({ acceptedAt: new Date() }).where(eq(invitations.id, invite.id));
    return { membership, community };
  });
  if (!result) return fail(reply, 'INVALID_INVITATION', 'This invitation is invalid, expired, or already used.');
  return reply.code(201).send(result);
});

app.get('/api/v1/communities/:communityId/members', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const { communityId } = request.params as { communityId: string };
  const member = await membershipFor(request.userId, communityId);
  if (!member || member.role !== 'coordinator') return fail(reply, 'FORBIDDEN', 'Only coordinators can view the team list.', 403);
  const rows = await db.select({ id: memberships.id, role: memberships.role }).from(memberships)
    .where(and(eq(memberships.communityId, communityId), eq(memberships.role, 'responder'), eq(memberships.state, 'active')));
  return { members: rows.map((row, index) => ({ ...row, label: index === 0 ? 'Maintenance' : `Responder ${index + 1}` })) };
});

app.get('/api/v1/communities/:communityId/issues', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const { communityId } = request.params as { communityId: string };
  const member = await membershipFor(request.userId, communityId);
  if (!member) return fail(reply, 'NOT_FOUND', 'Community not found.', 404);
  const query = request.query as { status?: string; assignedToMe?: string; limit?: string };
  const conditions = [eq(issues.communityId, communityId)];
  if (member.role === 'resident') conditions.push(eq(issues.reporterMembershipId, member.id));
  if (member.role === 'responder') conditions.push(eq(issues.assignedResponderMembershipId, member.id));
  if (query.status && statusSchema.safeParse(query.status).success) conditions.push(eq(issues.status, query.status));
  const rows = await db.select().from(issues).where(and(...conditions)).orderBy(desc(issues.updatedAt)).limit(Math.min(Math.max(Number(query.limit) || 50, 1), 100));
  return { issues: rows, nextCursor: null };
});

app.post('/api/v1/communities/:communityId/issues', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const { communityId } = request.params as { communityId: string };
  const member = await membershipFor(request.userId, communityId);
  if (!member || member.role !== 'resident') return fail(reply, 'FORBIDDEN', 'Only a community resident can report an issue.', 403);
  const parsed = z.object({ category: z.enum(['water_supply', 'cleaning_waste', 'electrical_lighting', 'lift_maintenance', 'general_repair', 'other']), title: z.string().trim().min(4).max(120), description: z.string().trim().min(4).max(1200), location: z.string().trim().min(2).max(180), language: z.enum(['Hindi', 'Hinglish', 'English']), shareWithCommunityTeam: z.literal(true) }).safeParse(request.body);
  if (!parsed.success) return fail(reply, 'VALIDATION_ERROR', 'Review the issue details before sharing.');
  const result = await db.transaction(async (tx) => {
    const { shareWithCommunityTeam: _confirmed, ...report } = parsed.data;
    const [issue] = await tx.insert(issues).values({ ...report, communityId, reporterMembershipId: member.id }).returning();
    await tx.insert(issueEvents).values({ issueId: issue.id, actorMembershipId: member.id, eventType: 'created', newStatus: 'submitted', message: 'Issue shared with the community team.' });
    return issue;
  });
  return reply.code(201).send({ issue: result });
});

app.get('/api/v1/issues/:issueId', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const access = await issueAccess(request.userId, (request.params as { issueId: string }).issueId);
  if (!access) return fail(reply, 'NOT_FOUND', 'Issue not found.', 404);
  return await detail(access.issue.id);
});

app.patch('/api/v1/issues/:issueId/assignment', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const issueId = (request.params as { issueId: string }).issueId;
  const access = await issueAccess(request.userId, issueId);
  if (!access || access.member.role !== 'coordinator') return fail(reply, 'NOT_FOUND', 'Issue not found.', 404);
  const parsed = z.object({ responderMembershipId: z.string().uuid().nullable() }).safeParse(request.body);
  if (!parsed.success) return fail(reply, 'VALIDATION_ERROR', 'Choose a responder from this community.');
  if (parsed.data.responderMembershipId) {
    const [responder] = await db.select().from(memberships).where(and(eq(memberships.id, parsed.data.responderMembershipId), eq(memberships.communityId, access.issue.communityId), eq(memberships.role, 'responder'), eq(memberships.state, 'active'))).limit(1);
    if (!responder) return fail(reply, 'VALIDATION_ERROR', 'Choose a responder from this community.');
  }
  await db.transaction(async (tx) => {
    await tx.update(issues).set({ assignedResponderMembershipId: parsed.data.responderMembershipId, updatedAt: new Date() }).where(eq(issues.id, issueId));
    await tx.insert(issueEvents).values({ issueId, actorMembershipId: access.member.id, eventType: 'assignment_changed', message: parsed.data.responderMembershipId ? 'Issue assigned to a responder.' : 'Responder assignment cleared.' });
  });
  return await detail(issueId);
});

const allowedTransitions: Record<string, string[]> = {
  submitted: ['acknowledged', 'in_progress', 'needs_info'],
  acknowledged: ['in_progress', 'needs_info', 'resolved'],
  in_progress: ['needs_info', 'resolved'],
  needs_info: ['acknowledged', 'in_progress'],
  resolved: [],
};

app.patch('/api/v1/issues/:issueId/status', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const issueId = (request.params as { issueId: string }).issueId;
  const access = await issueAccess(request.userId, issueId);
  if (!access || !['coordinator', 'responder'].includes(access.member.role) || (access.member.role === 'responder' && access.issue.assignedResponderMembershipId !== access.member.id)) return fail(reply, 'NOT_FOUND', 'Issue not found.', 404);
  const parsed = z.object({ status: statusSchema, message: z.string().trim().max(500).optional() }).safeParse(request.body);
  if (!parsed.success) return fail(reply, 'VALIDATION_ERROR', 'Enter a valid status update.');
  if (!allowedTransitions[access.issue.status]?.includes(parsed.data.status)) return fail(reply, 'INVALID_STATUS_TRANSITION', 'That status change is not available.', 409);
  const resolvedAt = parsed.data.status === 'resolved' ? new Date() : null;
  await db.transaction(async (tx) => {
    await tx.update(issues).set({ status: parsed.data.status, updatedAt: new Date(), resolvedAt }).where(eq(issues.id, issueId));
    await tx.insert(issueEvents).values({ issueId, actorMembershipId: access.member.id, eventType: 'status_changed', oldStatus: access.issue.status, newStatus: parsed.data.status, message: parsed.data.message ?? null });
  });
  return await detail(issueId);
});

app.post('/api/v1/issues/:issueId/updates', { preHandler: requireUser }, async (request, reply) => {
  if (!request.userId) return fail(reply, 'UNAUTHORIZED', 'Please sign in to continue.', 401);
  const issueId = (request.params as { issueId: string }).issueId;
  const access = await issueAccess(request.userId, issueId);
  if (!access) return fail(reply, 'NOT_FOUND', 'Issue not found.', 404);
  const parsed = z.object({ message: z.string().trim().min(1).max(500) }).safeParse(request.body);
  if (!parsed.success) return fail(reply, 'VALIDATION_ERROR', 'Enter a short update.');
  await db.insert(issueEvents).values({ issueId, actorMembershipId: access.member.id, eventType: 'message_added', message: parsed.data.message });
  return reply.code(201).send(await detail(issueId));
});

app.setErrorHandler((error: unknown, _request, reply) => {
  const statusCode = typeof error === 'object' && error !== null && 'statusCode' in error && typeof error.statusCode === 'number' ? error.statusCode : 500;
  const errName = error instanceof Error ? error.name : 'unknown';
  app.log.error({ errName, statusCode }, 'Request failed');
  reply.code(statusCode < 500 ? statusCode : 500).send({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' } });
});

const port = Number(process.env.API_PORT ?? 3000);
try {
  await app.listen({ port, host: '0.0.0.0' });
  app.log.info({ port }, 'Case Story API started');
} catch (error) {
  app.log.error({ errName: error instanceof Error ? error.name : 'unknown' }, 'API startup failed');
  await pool.end();
  process.exit(1);
}

process.on('SIGTERM', async () => { await app.close(); await pool.end(); });
