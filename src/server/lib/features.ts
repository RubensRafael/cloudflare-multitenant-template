import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

import { requireTenantFeatures, requireTenantId } from './request-context';
import { hasFeature, type FeatureKey } from '../../shared/features';
import type { AppEnv } from '../types';

/** Stable code in `HTTPException.cause` so the front end can tell it apart from another 403 without reading the message. */
export const FEATURE_NOT_ENABLED_CODE = 'feature_not_enabled';

/** Throws the HTTP error if the feature is not enabled; serves services and snippets in the middle of a flow. */
export function assertFeature(key: FeatureKey): void {
  if (!hasFeature(requireTenantFeatures(), key)) {
    console.warn('[features] blocked:', { tenantId: requireTenantId(), feature: key });
    throw new HTTPException(403, {
      message: 'This feature is not available on your plan.',
      cause: { code: FEATURE_NOT_ENABLED_CODE },
    });
  }
}

/** Runs after `tenantMiddleware`/`authMiddleware`. */
export function requireFeature(key: FeatureKey) {
  return createMiddleware<AppEnv>(async (_c, next) => {
    assertFeature(key);
    await next();
  });
}
