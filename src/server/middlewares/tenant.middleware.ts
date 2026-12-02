import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

import { parseTenantHost } from '../../shared/tenant';
import { FEATURE_KEYS, type FeatureKey } from '../../shared/features';
import * as tenantFeaturesRepo from '../db/repos/tenant-features.repo';
import * as tenantsRepo from '../db/repos/tenants.repo';
import { env } from '../env';
import { setTenantFeatures, setTenantId } from '../lib/request-context';
import type { AppEnv } from '../types';

/** Resolves the tenant exclusively from the request's canonical hostname. */
export const tenantMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const host = parseTenantHost(new URL(c.req.url).hostname, {
    baseDomain: env.BACKEND_TENANT_BASE_DOMAIN,
    sysAdminHost: env.BACKEND_SYS_ADMIN_HOST,
  });

  if (host.kind !== 'tenant') {
    console.warn('[tenant] host does not resolve a tenant:', host.kind);
    throw new HTTPException(404, { message: 'Tenant not found.' });
  }

  const tenant = await tenantsRepo.findBySlug(host.slug);
  if (!tenant) {
    console.warn('[tenant] unknown slug:', host.slug);
    throw new HTTPException(404, { message: 'Tenant not found.' });
  }
  if (tenant.status !== 'ACTIVE') {
    // Same generic 404 as an unknown slug; only the log tells them apart (does not leak the tenant's existence).
    console.warn('[tenant] suspended tenant:', tenant.slug);
    throw new HTTPException(404, { message: 'Tenant not found.' });
  }

  // Must come before the features lookup: the repo called below also uses `requireTenantId()`.
  setTenantId(tenant.id);

  const enabled = await tenantFeaturesRepo.findManyEnabledForCurrentTenant();
  // Filters against the current catalog: a key removed from the catalog does not become access.
  const features: FeatureKey[] = enabled
    .map((line) => line.featureKey)
    .filter((key): key is FeatureKey => (FEATURE_KEYS as string[]).includes(key));

  setTenantFeatures(features);
  c.set('tenant', { ...tenant, features });
  await next();
});
