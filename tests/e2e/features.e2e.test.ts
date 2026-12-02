import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import * as featuresService from '../../src/server/features/sys-admin/features.service';
import * as tenantsService from '../../src/server/features/sys-admin/tenants.service';
import { runWithRequestContext } from '../../src/server/lib/request-context';
import { globalDb } from '../helpers/setup';

function withContext<T>(fn: () => Promise<T>): Promise<T> {
  return runWithRequestContext({ db: globalDb }, fn);
}

const SYS_ADMIN_ID = '00000000-0000-4000-8000-0000000000aa';

/** Random suffix: the prefix only documents the test's intent, the suffix is what guarantees uniqueness. */
async function createTestTenant(slugPrefix: string) {
  const slug = `${slugPrefix}-${randomUUID().slice(0, 8)}`;
  return withContext(() =>
    tenantsService.createTenant({
      name: 'Workspace of Test',
      slug,
      administrator: { name: 'Ana', email: `ana-${slug}@test.test` },
    }),
  );
}

describe('control plane of features', () => {
  it('the catalog returns CSV_EXPORT with name/description', () => {
    const catalog = featuresService.listCatalog();
    expect(catalog).toEqual([
      expect.objectContaining({
        key: 'CSV_EXPORT',
        name: expect.any(String),
        description: expect.any(String),
      }),
    ]);
  });

  it('a new tenant starts with no grants', async () => {
    const tenant = await createTestTenant('no-features');
    expect(tenant.features).toEqual([]);
  });

  it('enables and then revokes a feature, keeping who changed it last', async () => {
    const tenant = await createTestTenant('with-toggle');

    const enabledTenant = await withContext(() =>
      featuresService.toggleFeatureTenant(tenant.id, 'CSV_EXPORT', true, SYS_ADMIN_ID),
    );
    expect(enabledTenant.features).toEqual(['CSV_EXPORT']);

    const [line] = await globalDb.query.tenantFeatures.findMany({
      where: { tenantId: tenant.id, featureKey: 'CSV_EXPORT' },
    });
    expect(line.enabled).toBe(true);
    expect(line.updatedBySysAdminId).toBe(SYS_ADMIN_ID);

    const revokedTenant = await withContext(() =>
      featuresService.toggleFeatureTenant(tenant.id, 'CSV_EXPORT', false, SYS_ADMIN_ID),
    );
    expect(revokedTenant.features).toEqual([]);

    // The row keeps existing (only `enabled: false`): it preserves the audit trail.
    const [lineRevoked] = await globalDb.query.tenantFeatures.findMany({
      where: { tenantId: tenant.id, featureKey: 'CSV_EXPORT' },
    });
    expect(lineRevoked.enabled).toBe(false);
    expect(lineRevoked.updatedBySysAdminId).toBe(SYS_ADMIN_ID);
  });

  it('rejects an unknown feature key with 400', async () => {
    const tenant = await createTestTenant('invalid-key');

    await expect(
      withContext(() =>
        featuresService.toggleFeatureTenant(
          tenant.id,
          'FEATURE_THAT_DOES_NOT_EXIST',
          true,
          SYS_ADMIN_ID,
        ),
      ),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('rejects a nonexistent tenant with 404', async () => {
    await expect(
      withContext(() =>
        featuresService.toggleFeatureTenant(
          '00000000-0000-4000-8000-000000000000',
          'CSV_EXPORT',
          true,
          SYS_ADMIN_ID,
        ),
      ),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("listTenants reflects each tenant's grants", async () => {
    const tenantA = await createTestTenant('list-a');
    const tenantB = await createTestTenant('list-b');
    await withContext(() =>
      featuresService.toggleFeatureTenant(tenantA.id, 'CSV_EXPORT', true, SYS_ADMIN_ID),
    );

    const tenants = await withContext(() => tenantsService.listTenants());
    const porId = new Map(tenants.map((t) => [t.id, t]));
    expect(porId.get(tenantA.id)?.features).toEqual(['CSV_EXPORT']);
    expect(porId.get(tenantB.id)?.features).toEqual([]);
  });
});
