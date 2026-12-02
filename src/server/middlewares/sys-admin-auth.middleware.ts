import { deleteCookie, getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { verify } from 'hono/jwt';
import { z } from 'zod';

import * as sysAdminRepo from '../db/repos/sys-admin.repo';
import { env } from '../env';
import type { AppEnv } from '../types';

/** Cookie separate from `app_token` (same `BACKEND_JWT_SECRET`, different payload shape). */
export const SYS_ADMIN_TOKEN_COOKIE_NAME = 'sysadmin_token';

const jwtPayloadSchema = z.object({
  sub: z.string(),
  type: z.literal('sysadmin'),
});

export const sysAdminAuthMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, SYS_ADMIN_TOKEN_COOKIE_NAME);

  if (!token) {
    throw new HTTPException(401, { message: 'Your session is not valid. Please sign in again.' });
  }

  let payload: unknown;
  try {
    payload = await verify(token, env.BACKEND_JWT_SECRET, 'HS256');
  } catch {
    deleteCookie(c, SYS_ADMIN_TOKEN_COOKIE_NAME, { path: '/' });
    throw new HTTPException(401, { message: 'Your session is not valid. Please sign in again.' });
  }

  const parsed = jwtPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    deleteCookie(c, SYS_ADMIN_TOKEN_COOKIE_NAME, { path: '/' });
    throw new HTTPException(401, { message: 'Your session is not valid. Please sign in again.' });
  }

  const sysAdmin = await sysAdminRepo.findByIdForSession(parsed.data.sub);

  if (!sysAdmin) {
    deleteCookie(c, SYS_ADMIN_TOKEN_COOKIE_NAME, { path: '/' });
    throw new HTTPException(401, { message: 'Your session is not valid. Please sign in again.' });
  }

  c.set('sysAdminId', sysAdmin.id);

  await next();
});
