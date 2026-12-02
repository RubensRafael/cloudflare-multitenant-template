import { eq } from 'drizzle-orm';

import { getDb } from '../../lib/request-context';
import type { RepoOptions } from '../drizzle';
import { tenants } from '../schema';

export function findMany({ db = getDb() }: RepoOptions = {}) {
  return db.query.tenants.findMany({ orderBy: { name: 'asc' } });
}

export function findBySlug(slug: string, { db = getDb() }: RepoOptions = {}) {
  return db.query.tenants.findFirst({ where: { slug } }).then((r) => r ?? null);
}

export function findById(id: string, { db = getDb() }: RepoOptions = {}) {
  return db.query.tenants.findFirst({ where: { id } }).then((r) => r ?? null);
}

export async function create(
  data: typeof tenants.$inferInsert,
  { db = getDb() }: RepoOptions = {},
) {
  const [tenant] = await db.insert(tenants).values(data).returning();
  return tenant;
}

export async function update(
  id: string,
  data: Partial<Omit<typeof tenants.$inferInsert, 'id'>>,
  { db = getDb() }: RepoOptions = {},
) {
  const [tenant] = await db.update(tenants).set(data).where(eq(tenants.id, id)).returning();
  return tenant;
}
