import { HTTPException } from 'hono/http-exception';

import { env } from '../../env';
import { getDb } from '../../lib/request-context';
import * as tenantFeaturesRepo from '../../db/repos/tenant-features.repo';
import * as tenantsRepo from '../../db/repos/tenants.repo';
import { appSettings, users, type Tenant } from '../../db/schema';
import { sendEmailResetPassword } from '../../lib/email';
import { PASSWORD_PLACEHOLDER } from '../../lib/password';
import { generateToken, hashToken } from '../../lib/token';
import { FEATURE_KEYS, type FeatureKey } from '../../../shared/features';
import type {
  TenantCreateInputType,
  TenantOutputType,
  TenantUpdateInputType,
} from '../../../shared/dto';

const RESET_EXPIRATION_MS = 60 * 60 * 1000;

function toOutput(tenant: Tenant, featureKeys: readonly FeatureKey[]): TenantOutputType {
  return {
    id: tenant.id,
    slug: tenant.slug,
    name: tenant.name,
    status: tenant.status,
    createdAt: tenant.createdAt.toISOString(),
    updatedAt: tenant.updatedAt.toISOString(),
    features: [...featureKeys],
  };
}

function filtrarCatalog(featureKeys: string[]): FeatureKey[] {
  return featureKeys.filter((key): key is FeatureKey => (FEATURE_KEYS as string[]).includes(key));
}

function linkInvite(slug: string, token: string) {
  const protocol = env.BACKEND_ENVIRONMENT === 'production' ? 'https' : 'http';
  const url = new URL(`${protocol}://${slug}.${env.BACKEND_TENANT_BASE_DOMAIN}/reset-password`);
  url.searchParams.set('token', token);
  return url.toString();
}

/** The only place that builds `TenantOutputType` fetching the real grants (`createTenant` assumes an empty list). */
export async function fetchTenantOutput(id: string): Promise<TenantOutputType> {
  const tenant = await tenantsRepo.findById(id);
  if (!tenant) {
    throw new HTTPException(404, { message: 'Tenant not found.' });
  }
  const lines = await tenantFeaturesRepo.findManyForTenant(id);
  const featureKeys = filtrarCatalog(
    lines.filter((line) => line.enabled).map((line) => line.featureKey),
  );
  return toOutput(tenant, featureKeys);
}

export async function listTenants(): Promise<TenantOutputType[]> {
  const tenants = await tenantsRepo.findMany();
  const lines = await tenantFeaturesRepo.findManyEnabledForTenants(
    tenants.map((tenant) => tenant.id),
  );

  const featureKeysPorTenant = new Map<string, string[]>();
  for (const line of lines) {
    const current = featureKeysPorTenant.get(line.tenantId) ?? [];
    current.push(line.featureKey);
    featureKeysPorTenant.set(line.tenantId, current);
  }

  return tenants.map((tenant) =>
    toOutput(tenant, filtrarCatalog(featureKeysPorTenant.get(tenant.id) ?? [])),
  );
}

/** Writes `appSettings`/`users` directly: the only place that creates a tenant's data outside the `RequestContext`. */
export async function createTenant(input: TenantCreateInputType): Promise<TenantOutputType> {
  const existing = await tenantsRepo.findBySlug(input.slug);
  if (existing) {
    throw new HTTPException(409, { message: 'This slug is already in use.' });
  }

  const token = generateToken();
  const resetTokenHash = await hashToken(token);
  const resetTokenExpiresAt = new Date(Date.now() + RESET_EXPIRATION_MS);
  const tenant = await getDb().transaction(async (tx) => {
    const created = await tenantsRepo.create({ slug: input.slug, name: input.name }, { db: tx });
    await tx.insert(appSettings).values({ tenantId: created.id, companyName: input.name });
    await tx.insert(users).values({
      tenantId: created.id,
      name: input.administrator.name,
      email: input.administrator.email,
      role: 'ADMIN',
      passwordHash: PASSWORD_PLACEHOLDER,
      resetTokenHash,
      resetTokenExpiresAt,
    });
    return created;
  });

  await sendEmailResetPassword(
    env.BACKEND_RESEND_API_KEY,
    env.BACKEND_RESEND_FROM,
    input.administrator.email,
    linkInvite(tenant.slug, token),
    `invite-tenant-${tenant.id}-${resetTokenHash}`,
  );
  // A new tenant starts with no grants (fail closed).
  return toOutput(tenant, []);
}

export async function updateTenant(
  id: string,
  input: TenantUpdateInputType,
): Promise<TenantOutputType> {
  const existing = await tenantsRepo.findById(id);
  if (!existing) {
    throw new HTTPException(404, { message: 'Tenant not found.' });
  }
  await tenantsRepo.update(id, input);
  return fetchTenantOutput(id);
}
