import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import * as tenantsService from '../../src/server/features/sys-admin/tenants.service';
import { runWithRequestContext } from '../../src/server/lib/request-context';
import { app, globalDb, newTestTenant } from '../helpers/setup';

/** `tenantsService` reads the `db` from the `RequestContext`, so tests that call it directly open that context by hand. */
function comContext<T>(fn: () => Promise<T>): Promise<T> {
  return runWithRequestContext({ db: globalDb }, fn);
}

describe('control plane of tenants', () => {
  it('creates the tenant, settings and a pending admin in a single transaction', async () => {
    const slug = `centro-${randomUUID().slice(0, 8)}`;
    const tenant = await comContext(() =>
      tenantsService.createTenant({
        name: 'Acme Workspace',
        slug,
        administrator: { name: 'Ana Admin', email: 'ana@example.test' },
      }),
    );

    expect(tenant.slug).toBe(slug);
    const [setting, admin] = await Promise.all([
      globalDb.query.appSettings.findFirst({ where: { tenantId: tenant.id } }),
      globalDb.query.users.findFirst({
        where: { tenantId: tenant.id, email: 'ana@example.test' },
      }),
    ]);
    expect(setting?.companyName).toBe('Acme Workspace');
    expect(admin?.role).toBe('ADMIN');
    expect(admin?.resetTokenHash).not.toBeNull();
  });

  it('rejects a duplicate slug and a suspension removes the tenant from host resolution', async () => {
    const slug = `centro-${randomUUID().slice(0, 8)}`;
    const tenant = await comContext(() =>
      tenantsService.createTenant({
        name: 'Acme Workspace',
        slug,
        administrator: { name: 'Ana', email: 'ana@example.test' },
      }),
    );
    await expect(
      comContext(() =>
        tenantsService.createTenant({
          name: 'Other',
          slug,
          administrator: { name: 'Bia', email: 'bia@example.test' },
        }),
      ),
    ).rejects.toMatchObject({ status: 409 });

    await comContext(() => tenantsService.updateTenant(tenant.id, { status: 'SUSPENDED' }));
    const response = await app.request(`http://${slug}.localhost/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ana@example.test', password: 'any' }),
    });
    expect(response.status).toBe(404);
  });

  it('does not expose the control plane on a tenant host', async () => {
    const { tenantSlug } = await newTestTenant();
    const response = await app.request(`http://${tenantSlug}.localhost/api/sys-admin/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.test', password: 'password' }),
    });
    expect(response.status).toBe(404);
  });
});
