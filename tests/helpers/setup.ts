import { randomUUID } from 'node:crypto';

import { createApp } from '../../src/server/app';
import { createDb } from '../../src/server/db/drizzle';
import { tenants } from '../../src/server/db/schema';
import { RESEND_DUMMY_API_KEY } from '../../src/server/lib/email';
import type { Bindings } from '../../src/server/types';

const testEnvVars = {
  GLOBAL_BASE_URL: 'http://localhost:5173',
  BACKEND_DATABASE_URL:
    process.env.BACKEND_DATABASE_URL ?? 'postgresql://starter:starter@localhost:54329/starter',
  BACKEND_ENVIRONMENT: 'development',
  BACKEND_TENANT_BASE_DOMAIN: 'localhost',
  BACKEND_SYS_ADMIN_HOST: 'admin.localhost',
  BACKEND_JWT_SECRET: 'test-secret-do-not-use-in-production',
  BACKEND_RESEND_API_KEY: RESEND_DUMMY_API_KEY,
  BACKEND_RESEND_FROM: 'Starter <onboarding@resend.dev>',
};

// `src/server/env.ts` reads from `process.env` (same mechanism as dev/production); the tests run in plain Node,
// without going through wrangler/tsx --env-file, so they must populate it by hand.
Object.assign(process.env, testEnvVars);

/** Third argument of `app.request` -- kept by the existing tests, even though the app no longer reads `c.env`. */
export const testEnv: Bindings = {
  ...testEnvVars,
  // API routes never reach the SPA fallback in the e2e tests.
  ASSETS: { fetch: async () => new Response(null, { status: 404 }) },
};

export const app = createApp();

/**
 * The "current" tenant of the running test — each e2e file runs isolated in its own module (Vitest
 * re-imports this file for every test file), so this variable is never shared between parallel
 * files, only between sequential tests of the same file. `newTestTenant()` is the only way to set it.
 */
let tenantIdCurrent: string | undefined;
let tenantSlugCurrent: string | undefined;

function tenantSlugOrThrow(): string {
  if (!tenantSlugCurrent) {
    throw new Error('No active test tenant -- call newTestTenant() in beforeEach.');
  }
  return tenantSlugCurrent;
}

/** Used by the factories when `tenantId` is not passed explicitly in the call. */
export function currentTestTenantId(): string {
  if (!tenantIdCurrent) {
    throw new Error('No active test tenant -- call newTestTenant() in beforeEach.');
  }
  return tenantIdCurrent;
}

const requestOriginal = app.request.bind(app);
app.request = ((input: string | Request | URL, init?: RequestInit, env?: Bindings) => {
  const tenantInput =
    typeof input === 'string' && input.startsWith('/')
      ? `http://${tenantSlugOrThrow()}.localhost${input}`
      : input;
  return requestOriginal(tenantInput, init, env ?? testEnv);
}) as typeof app.request;

export const { db: globalDb } = createDb(testEnv.BACKEND_DATABASE_URL);

/**
 * Creates a new tenant (random slug) and marks it as "the tenant" of the current request -- it is what
 * relative-path `app.request`, `getCookie` and the factories without an explicit `tenantId` use. Calling it
 * again switches the active tenant; two files running in parallel never fight over the same row, because each
 * one creates its own.
 */
export async function newTestTenant(
  prefixo = 't',
): Promise<{ tenantId: string; tenantSlug: string }> {
  const slug = `${prefixo}-${randomUUID().slice(0, 8)}`;
  const [tenant] = await globalDb
    .insert(tenants)
    .values({ slug, name: 'Tenant of test' })
    .returning();
  tenantIdCurrent = tenant.id;
  tenantSlugCurrent = tenant.slug;
  return { tenantId: tenant.id, tenantSlug: tenant.slug };
}
