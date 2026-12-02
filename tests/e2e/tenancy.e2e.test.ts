import { randomUUID } from 'node:crypto';

import { beforeEach, describe, expect, it } from 'vitest';

import { appSettings, tenants, users } from '../../src/server/db/schema';
import { hashPassword } from '../../src/server/lib/password';
import { createAdminUser } from '../helpers/factories';
import { app, globalDb, newTestTenant } from '../helpers/setup';

const jsonHeaders = { 'content-type': 'application/json' };

describe('tenant isolation', () => {
  let tenantId: string;

  beforeEach(async () => {
    ({ tenantId } = await newTestTenant());
  });

  it('allows the same e-mail on different hosts and does not accept the crossed cookie', async () => {
    const passwordA = 'password-tenant-a';
    const passwordB = 'password-tenant-b';
    await createAdminUser({ email: 'admin@example.test', password: passwordA });

    const slugB = `tenant-b-${randomUUID().slice(0, 8)}`;
    const [tenantB] = await globalDb
      .insert(tenants)
      .values({ slug: slugB, name: 'Tenant B' })
      .returning();
    await globalDb.insert(appSettings).values({ tenantId: tenantB.id, companyName: 'Tenant B' });
    await globalDb.insert(users).values({
      tenantId: tenantB.id,
      name: 'Admin B',
      email: 'admin@example.test',
      role: 'ADMIN',
      passwordHash: await hashPassword(passwordB),
    });

    const loginA = await app.request('/api/auth/login', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ email: 'admin@example.test', password: passwordA }),
    });
    expect(loginA.status).toBe(200);
    const cookieA = loginA.headers.get('set-cookie')?.split(';')[0];

    const loginB = await app.request(`http://${slugB}.localhost/api/auth/login`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ email: 'admin@example.test', password: passwordB }),
    });
    expect(loginB.status).toBe(200);

    const crossed = await app.request(`http://${slugB}.localhost/api/me`, {
      headers: { cookie: cookieA ?? '' },
    });
    expect(crossed.status).toBe(401);

    const [userA] = await globalDb.query.users.findMany({
      where: { tenantId, email: 'admin@example.test' },
    });
    const [userB] = await globalDb.query.users.findMany({
      where: { tenantId: tenantB.id, email: 'admin@example.test' },
    });
    expect(userA.id).not.toBe(userB.id);
  });
});
