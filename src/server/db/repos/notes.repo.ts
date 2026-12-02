import { and, eq } from 'drizzle-orm';

import { getDb, requireTenantId } from '../../lib/request-context';
import type { RepoOptions } from '../drizzle';
import { notes } from '../schema';

/**
 * Repo pattern: every function applies the request's `tenantId` (`requireTenantId`). The per-user scope
 * (`userId`) comes EXPLICITLY from the service: `null` = no filter (ADMIN/SUPERVISOR), string = only that person's notes.
 */

export function findMany(scopeUserId: string | null, { db = getDb() }: RepoOptions = {}) {
  const tenantId = requireTenantId();
  return db.query.notes.findMany({
    where: scopeUserId ? { tenantId, userId: scopeUserId } : { tenantId },
    orderBy: { createdAt: 'desc' },
  });
}

export function findById(
  id: string,
  scopeUserId: string | null,
  { db = getDb() }: RepoOptions = {},
) {
  const tenantId = requireTenantId();
  return db.query.notes
    .findFirst({
      where: scopeUserId ? { tenantId, id, userId: scopeUserId } : { tenantId, id },
    })
    .then((r) => r ?? null);
}

export async function create(
  data: Omit<typeof notes.$inferInsert, 'tenantId'>,
  { db = getDb() }: RepoOptions = {},
) {
  const tenantId = requireTenantId();
  const [note] = await db
    .insert(notes)
    .values({ ...data, tenantId })
    .returning();
  return note;
}

export async function update(
  id: string,
  data: Partial<Pick<typeof notes.$inferInsert, 'title' | 'content'>>,
  { db = getDb() }: RepoOptions = {},
) {
  const tenantId = requireTenantId();
  const [note] = await db
    .update(notes)
    .set(data)
    .where(and(eq(notes.tenantId, tenantId), eq(notes.id, id)))
    .returning();
  return note ?? null;
}

export async function remove(id: string, { db = getDb() }: RepoOptions = {}) {
  const tenantId = requireTenantId();
  await db.delete(notes).where(and(eq(notes.tenantId, tenantId), eq(notes.id, id)));
}
