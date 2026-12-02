import { beforeEach, describe, expect, it } from 'vitest';

import type { HealthResponse } from '../../src/shared/dto';
import { app, newTestTenant, testEnv } from '../helpers/setup';

describe('GET /api/health', () => {
  // /api/health does not use a tenant (resolved before tenantMiddleware), but the relative path of the
  // app.request needs an active tenant to build the host -- see `tenantSlugOrThrow` in `setup.ts`.
  beforeEach(async () => {
    await newTestTenant();
  });

  it('responds 200 with the database up', async () => {
    const response = await app.request('/api/health', {}, testEnv);

    expect(response.status).toBe(200);

    const body = (await response.json()) as HealthResponse;
    expect(body.status).toBe('ok');
    expect(body.database.connected).toBe(true);
    expect(body.database.latencyMs).toBeGreaterThanOrEqual(0);
  });
});
