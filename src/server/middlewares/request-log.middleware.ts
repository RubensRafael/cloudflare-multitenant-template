import { createMiddleware } from 'hono/factory';

import type { AppEnv } from '../types';

/**
 * One JSON line per request (Workers Logs indexes by `tenantId`/`tenantSlug`). Never includes e-mail, cookie,
 * JWT, reset token or business data. `console.info`, not `console.log`: the e2e tests capture `console.log`
 * (token of invite/reset) via `mock.calls.at(-1)`.
 */
export const requestLogMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const requestId = crypto.randomUUID();
  const startedAt = Date.now();

  await next();

  console.info({
    requestId,
    tenantId: c.var.tenant?.id ?? null,
    tenantSlug: c.var.tenant?.slug ?? null,
    method: c.req.method,
    path: new URL(c.req.url).pathname,
    status: c.res.status,
    durationMs: Date.now() - startedAt,
  });
});
