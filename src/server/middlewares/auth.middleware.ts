import { deleteCookie, getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { verify } from 'hono/jwt';
import { z } from 'zod';

import { RoleEnum } from '../../shared/dto/enums';
import * as usersRepo from '../db/repos/users.repo';
import { env } from '../env';
import { setUser } from '../lib/request-context';
import type { AppEnv, AuthContext } from '../types';

/** Same origin (a single Worker): an `HttpOnly` cookie works without CORS and without exposing the token to JS. */
export const TOKEN_COOKIE_NAME = 'app_token';

const jwtPayloadSchema = z.object({
  sub: z.string(),
  tenantId: z.string(),
  role: RoleEnum,
});

/**
 * Injects the user into the `RequestContext` (`setUser`), re-reading `active` and `role` from the database on every request:
 * the token is valid for 7 days and the admin can deactivate the user or change the role before that.
 * Every 401 with a token present clears the cookie; a missing token and a 403 do not.
 */
export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, TOKEN_COOKIE_NAME);

  if (!token) {
    throw new HTTPException(401, { message: 'Your session is not valid. Please sign in again.' });
  }

  let payload: unknown;
  try {
    payload = await verify(token, env.BACKEND_JWT_SECRET, 'HS256');
  } catch {
    deleteCookie(c, TOKEN_COOKIE_NAME, { path: '/' });
    throw new HTTPException(401, { message: 'Your session is not valid. Please sign in again.' });
  }

  const parsed = jwtPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    deleteCookie(c, TOKEN_COOKIE_NAME, { path: '/' });
    throw new HTTPException(401, { message: 'Your session is not valid. Please sign in again.' });
  }

  if (parsed.data.tenantId !== c.get('tenant').id) {
    console.warn('[auth] JWT tenant does not match the host:', {
      tenantIdDoToken: parsed.data.tenantId,
      tenantIdDoHost: c.get('tenant').id,
    });
    deleteCookie(c, TOKEN_COOKIE_NAME, { path: '/' });
    throw new HTTPException(401, { message: 'Your session is not valid. Please sign in again.' });
  }

  const user = await usersRepo.findByIdForSession(parsed.data.sub);

  if (!user || !user.active) {
    deleteCookie(c, TOKEN_COOKIE_NAME, { path: '/' });
    throw new HTTPException(401, { message: 'Your session is not valid. Please sign in again.' });
  }

  const userResolvido: AuthContext = {
    id: parsed.data.sub,
    tenantId: parsed.data.tenantId,
    role: user.role,
  };
  setUser(userResolvido);

  await next();
});
