import { and, eq } from 'drizzle-orm';

import { getDb, requireTenantId } from '../../lib/request-context';
import type { RepoOptions } from '../drizzle';
import { users } from '../schema';

/**
 * Every function applies the current request's `tenantId` (`requireTenantId`). `{ db }` is optional and only
 * exists to take part in a transaction opened by the service.
 */

export function findByEmail(email: string, { db = getDb() }: RepoOptions = {}) {
  const tenantId = requireTenantId();
  return db.query.users.findFirst({ where: { tenantId, email } }).then((r) => r ?? null);
}

export function findById(id: string, { db = getDb() }: RepoOptions = {}) {
  const tenantId = requireTenantId();
  return db.query.users.findFirst({ where: { tenantId, id } }).then((r) => r ?? null);
}

export function findByIdForSession(id: string, { db = getDb() }: RepoOptions = {}) {
  const tenantId = requireTenantId();
  return db.query.users
    .findFirst({
      where: { tenantId, id },
      columns: { active: true, role: true },
    })
    .then((r) => r ?? null);
}

export function findByResetTokenHash(resetTokenHash: string, { db = getDb() }: RepoOptions = {}) {
  const tenantId = requireTenantId();
  return db.query.users.findFirst({ where: { tenantId, resetTokenHash } }).then((r) => r ?? null);
}

export function findMany({ db = getDb() }: RepoOptions = {}) {
  const tenantId = requireTenantId();
  return db.query.users.findMany({ where: { tenantId }, orderBy: { name: 'asc' } });
}

export async function create(
  data: Omit<typeof users.$inferInsert, 'tenantId'>,
  { db = getDb() }: RepoOptions = {},
) {
  const tenantId = requireTenantId();
  const [user] = await db
    .insert(users)
    .values({ ...data, tenantId })
    .returning();
  return user;
}

export async function update(
  id: string,
  data: Partial<Omit<typeof users.$inferInsert, 'id' | 'tenantId'>>,
  { db = getDb() }: RepoOptions = {},
) {
  const tenantId = requireTenantId();
  const [user] = await db
    .update(users)
    .set(data)
    .where(and(eq(users.tenantId, tenantId), eq(users.id, id)))
    .returning();
  return user;
}
