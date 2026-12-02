import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

import { requireUser } from '../lib/request-context';
import type { AppEnv } from '../types';

/** After `authMiddleware`. ADMIN and SUPERVISOR pass; MEMBER gets 403. */
export const requireAdminOrSupervisor = createMiddleware<AppEnv>(async (_c, next) => {
  const role = requireUser().role;
  if (role !== 'ADMIN' && role !== 'SUPERVISOR') {
    throw new HTTPException(403, {
      message: 'Only administrators or supervisors can access this resource.',
    });
  }

  await next();
});
