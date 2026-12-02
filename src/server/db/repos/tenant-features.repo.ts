import { getDb, requireTenantId } from '../../lib/request-context';
import type { RepoOptions } from '../drizzle';
import { tenantFeatures } from '../schema';

export function findManyEnabledForCurrentTenant({ db = getDb() }: RepoOptions = {}) {
  const tenantId = requireTenantId();
  return db.query.tenantFeatures.findMany({
    where: { tenantId, enabled: true },
    columns: { featureKey: true },
  });
}

export function findManyForTenant(tenantId: string, { db = getDb() }: RepoOptions = {}) {
  return db.query.tenantFeatures.findMany({ where: { tenantId } });
}

export function findManyEnabledForTenants(tenantIds: string[], { db = getDb() }: RepoOptions = {}) {
  return db.query.tenantFeatures.findMany({
    where: { tenantId: { in: tenantIds }, enabled: true },
  });
}

export async function upsert(
  tenantId: string,
  featureKey: string,
  enabled: boolean,
  updatedBySysAdminId: string,
  { db = getDb() }: RepoOptions = {},
) {
  const [tenantFeature] = await db
    .insert(tenantFeatures)
    .values({ tenantId, featureKey, enabled, updatedBySysAdminId })
    .onConflictDoUpdate({
      target: [tenantFeatures.tenantId, tenantFeatures.featureKey],
      set: { enabled, updatedBySysAdminId },
    })
    .returning();
  return tenantFeature;
}
