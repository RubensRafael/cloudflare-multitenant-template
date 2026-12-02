import { AsyncLocalStorage } from 'node:async_hooks';

import type { Db } from '../db/drizzle';
import type { AuthContext } from '../types';
import type { FeatureKey } from '../../shared/features';

/**
 * Request state via `AsyncLocalStorage` (the same in Node and workerd thanks to `nodejs_compat`).
 * `tenantId` only exists after `tenantMiddleware` (sys-admin/health have none, on purpose).
 * Env does not live here: `../env` can be imported directly, no per-request context needed.
 */
export interface RequestContext {
  db: Db;
  tenantId?: string;
  features?: readonly FeatureKey[];
  user?: AuthContext;
}

const storage = new AsyncLocalStorage<RequestContext>();

export function runWithRequestContext<T>(context: RequestContext, fn: () => T): T {
  return storage.run(context, fn);
}

function requireRequestContext(): RequestContext {
  const context = storage.getStore();
  if (!context) {
    throw new Error('RequestContext unavailable -- route outside dbMiddleware?');
  }
  return context;
}

export function getDb(): Db {
  return requireRequestContext().db;
}

export function requireTenantId(): string {
  const { tenantId } = requireRequestContext();
  if (!tenantId) {
    throw new Error('tenantId unavailable -- route outside tenantMiddleware?');
  }
  return tenantId;
}

export function setTenantId(tenantId: string): void {
  requireRequestContext().tenantId = tenantId;
}

export function setTenantFeatures(features: readonly FeatureKey[]): void {
  requireRequestContext().features = features;
}

export function requireTenantFeatures(): readonly FeatureKey[] {
  const { features } = requireRequestContext();
  if (!features) {
    throw new Error('features unavailable -- route outside tenantMiddleware?');
  }
  return features;
}

export function setUser(user: AuthContext): void {
  requireRequestContext().user = user;
}

export function requireUser(): AuthContext {
  const { user } = requireRequestContext();
  if (!user) {
    throw new Error('user unavailable -- route outside authMiddleware?');
  }
  return user;
}
