import { randomUUID } from 'node:crypto';

import { tenants } from '../../src/server/db/schema';
import { globalDb } from './setup';

/** Created from scratch in each test, with a random slug -- never collides with the "current" tenant or with another file running in parallel. */
export async function createAuxiliaryTenant() {
  const slug = `tb-${randomUUID().slice(0, 8)}`;
  const [tenant] = await globalDb.insert(tenants).values({ slug, name: 'Tenant B' }).returning();
  return { id: tenant.id, slug: tenant.slug, host: `${tenant.slug}.localhost` };
}
