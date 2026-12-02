import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

import { requireUser } from '../lib/request-context';
import type { AppEnv } from '../types';

/** After `authMiddleware`. Only ADMIN passes; the others get 403 (not a silent cut): user management is sensitive data. */
export const requireAdmin = createMiddleware<AppEnv>(async (_c, next) => {
  if (requireUser().role !== 'ADMIN') {
    throw new HTTPException(403, { message: 'Only administrators can access this resource.' });
  }

  await next();
});
