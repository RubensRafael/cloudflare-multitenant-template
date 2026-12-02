import { Hono } from 'hono';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { requestLogMiddleware } from '../../src/server/middlewares/request-log.middleware';
import type { AppEnv, TenantContext } from '../../src/server/types';

function appComRoute(tenant?: TenantContext) {
  const app = new Hono<AppEnv>();
  app.use('*', requestLogMiddleware);
  if (tenant) {
    app.use('*', async (c, next) => {
      c.set('tenant', tenant);
      await next();
    });
  }
  app.get('/route', (c) => c.json({ ok: true }, 201));
  return app;
}

const tenant: TenantContext = {
  id: 'tenant-1',
  slug: 'demo',
  name: 'Demo',
  status: 'ACTIVE',
  features: [],
};

describe('request log middleware', () => {
  afterEach(() => vi.restoreAllMocks());

  it('logs a structured line with null tenantId/slug when the tenant has not been resolved yet', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);

    const response = await appComRoute().request('/route');

    expect(response.status).toBe(201);
    expect(info).toHaveBeenCalledTimes(1);
    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: expect.any(String),
        tenantId: null,
        tenantSlug: null,
        method: 'GET',
        path: '/route',
        status: 201,
        durationMs: expect.any(Number),
      }),
    );
  });

  it('includes tenantId/slug once `tenantMiddleware` has run', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);

    await appComRoute(tenant).request('/route');

    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({ tenantId: 'tenant-1', tenantSlug: 'demo' }),
    );
  });

  it('never uses console.log, to avoid colliding with tests that capture the token through a spy', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    await appComRoute().request('/route');

    expect(log).not.toHaveBeenCalled();
  });
});
