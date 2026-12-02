import { getDb } from '../../lib/request-context';
import type { RepoOptions } from '../drizzle';
import { sysAdmins } from '../schema';

export function findByEmail(email: string, { db = getDb() }: RepoOptions = {}) {
  return db.query.sysAdmins.findFirst({ where: { email } }).then((r) => r ?? null);
}

export function findById(id: string, { db = getDb() }: RepoOptions = {}) {
  return db.query.sysAdmins.findFirst({ where: { id } }).then((r) => r ?? null);
}

export function findByIdForSession(id: string, { db = getDb() }: RepoOptions = {}) {
  return db.query.sysAdmins
    .findFirst({ where: { id }, columns: { id: true } })
    .then((r) => r ?? null);
}

export function findMany({ db = getDb() }: RepoOptions = {}) {
  return db.query.sysAdmins.findMany({ orderBy: { createdAt: 'asc' } });
}

export async function create(
  data: typeof sysAdmins.$inferInsert,
  { db = getDb() }: RepoOptions = {},
) {
  const [sysAdmin] = await db.insert(sysAdmins).values(data).returning();
  return sysAdmin;
}
