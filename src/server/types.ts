import type { FeatureKey } from '../shared/features';

/**
 * Declared by hand (without inheriting `Env` from `worker-configuration.d.ts`) so the shared contract
 * does not drag in the workerd runtime. No validation here: only `GET /health` validates (`routes/health.route.ts`).
 */
export interface Bindings extends Record<string, unknown> {
  GLOBAL_BASE_URL: string;
  BACKEND_DATABASE_URL: string;
  BACKEND_ENVIRONMENT: string;
  BACKEND_TENANT_BASE_DOMAIN: string;
  BACKEND_SYS_ADMIN_HOST: string;
  BACKEND_JWT_SECRET: string;
  BACKEND_RESEND_API_KEY: string;
  BACKEND_RESEND_FROM: string;
  /** Passed along by `scripts/deploy.sh`; absent in local dev/tests. */
  WORKERS_CI_COMMIT_SHA?: string;
  WORKERS_CI_BUILD_UUID?: string;
  ASSETS: { fetch(input: Request | URL | string): Promise<Response> };
}

export interface AuthContext {
  id: string;
  tenantId: string;
  role: 'ADMIN' | 'SUPERVISOR' | 'MEMBER';
}

export interface TenantContext {
  id: string;
  slug: string;
  name: string;
  status: 'ACTIVE' | 'SUSPENDED';
  features: readonly FeatureKey[];
}

export interface Variables {
  tenant: TenantContext;
  sysAdminId: string;
}

export interface AppEnv {
  Bindings: Bindings;
  Variables: Variables;
}
