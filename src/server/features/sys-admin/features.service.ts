import { HTTPException } from 'hono/http-exception';

import * as tenantFeaturesRepo from '../../db/repos/tenant-features.repo';
import * as tenantsRepo from '../../db/repos/tenants.repo';
import { FEATURE_KEYS, FEATURES, type FeatureKey } from '../../../shared/features';
import type { FeatureCatalogItemOutputType, TenantOutputType } from '../../../shared/dto';
import { fetchTenantOutput } from './tenants.service';

export function listCatalog(): FeatureCatalogItemOutputType[] {
  return Object.entries(FEATURES).map(([key, meta]) => ({ key: key as FeatureKey, ...meta }));
}

/** `featureKey` arrives raw from the path param: an unknown key becomes a readable 400, never a raw database error. */
export async function toggleFeatureTenant(
  tenantId: string,
  featureKey: string,
  enabled: boolean,
  sysAdminId: string,
): Promise<TenantOutputType> {
  if (!(FEATURE_KEYS as string[]).includes(featureKey)) {
    throw new HTTPException(400, { message: 'Unknown feature.' });
  }

  const tenant = await tenantsRepo.findById(tenantId);
  if (!tenant) {
    throw new HTTPException(404, { message: 'Tenant not found.' });
  }

  await tenantFeaturesRepo.upsert(tenantId, featureKey, enabled, sysAdminId);
  return fetchTenantOutput(tenantId);
}
