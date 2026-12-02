import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

import { env } from '../env';
import type { AppEnv } from '../types';

export const sysAdminHostMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const host = new URL(c.req.url).hostname.toLowerCase().replace(/\.$/, '');
  const expected = env.BACKEND_SYS_ADMIN_HOST.toLowerCase().replace(/\.$/, '');
  if (host !== expected) {
    throw new HTTPException(404, { message: 'Resource not found.' });
  }
  await next();
});
