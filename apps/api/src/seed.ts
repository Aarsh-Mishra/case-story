import argon2 from 'argon2';
import { and, eq } from 'drizzle-orm';
import { db, pool } from './db/client.js';
import { communities, memberships, users } from './db/schema.js';

const demoPassword = process.env.DEMO_PASSWORD ?? 'case-story-demo';
const demoUsers = [
  { email: 'resident@case-story.local', role: 'resident' },
  { email: 'coordinator@case-story.local', role: 'coordinator' },
  { email: 'responder@case-story.local', role: 'responder' },
] as const;

async function seed() {
  const passwordHash = await argon2.hash(demoPassword, { type: argon2.argon2id });
  const found = await db.select().from(communities).where(eq(communities.name, 'Shanti Apartments')).limit(1);
  let community = found[0];
  if (!community) {
    const [coordinator] = await db.insert(users).values({ email: demoUsers[1].email, passwordHash }).onConflictDoUpdate({ target: users.email, set: { passwordHash } }).returning();
    [community] = await db.insert(communities).values({ name: 'Shanti Apartments', type: 'apartment_society', area: 'Pune', creatorUserId: coordinator.id }).returning();
  }
  for (const demoUser of demoUsers) {
    const [user] = await db.insert(users).values({ email: demoUser.email, passwordHash }).onConflictDoUpdate({ target: users.email, set: { passwordHash } }).returning();
    const existing = await db.select().from(memberships).where(and(eq(memberships.communityId, community.id), eq(memberships.userId, user.id))).limit(1);
    if (!existing[0]) await db.insert(memberships).values({ communityId: community.id, userId: user.id, role: demoUser.role });
  }
  console.log('Demo community is ready. Demo password is set by DEMO_PASSWORD.');
}

seed().catch((error) => { console.error('Demo seed failed:', error instanceof Error ? error.name : 'unknown'); process.exitCode = 1; }).finally(() => pool.end());
