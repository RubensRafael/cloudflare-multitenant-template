import { Hono } from 'hono';
import { deleteCookie, setCookie } from 'hono/cookie';

import { env } from '../../env';
import { requireUser } from '../../lib/request-context';
import { validate } from '../../lib/validator';
import { TOKEN_COOKIE_NAME } from '../../middlewares/auth.middleware';
import { requireAdmin } from '../../middlewares/require-admin.middleware';
import type { AppEnv } from '../../types';
import {
  LoginInput,
  ResetPasswordInput,
  RequestResetInput,
  UserCreateInput,
  UserUpdateInput,
} from '../../../shared/dto/auth.dto';
import * as authService from './auth.service';

/** `/auth/*` — public, never goes through `authMiddleware`. */
export const authRoutes = new Hono<AppEnv>()
  .post('/login', validate('json', LoginInput), async (c) => {
    const input = c.req.valid('json');
    const { token, user } = await authService.authenticate(input);

    setCookie(c, TOKEN_COOKIE_NAME, token, {
      httpOnly: true,
      // `Secure` requires HTTPS; in local dev (http) the browser would drop the cookie.
      secure: env.BACKEND_ENVIRONMENT === 'production',
      sameSite: 'Strict',
      path: '/',
      maxAge: authService.SEVEN_DAYS_IN_SECONDS,
    });

    return c.json({ user });
  })

  .post('/logout', async (c) => {
    deleteCookie(c, TOKEN_COOKIE_NAME, { path: '/' });
    return c.body(null, 204);
  })

  .post('/request-reset', validate('json', RequestResetInput), async (c) => {
    const input = c.req.valid('json');
    await authService.requestReset(input);
    return c.body(null, 204);
  })

  .post('/reset-password', validate('json', ResetPasswordInput), async (c) => {
    const input = c.req.valid('json');
    await authService.resetPassword(input);
    return c.body(null, 204);
  });

export const meRoute = new Hono<AppEnv>().get('/', async (c) => {
  const user = await authService.currentUser(requireUser().id);
  return c.json(user);
});

export const usersRoutes = new Hono<AppEnv>()
  .get('/', requireAdmin, async (c) => {
    const users = await authService.listUsers();
    return c.json(users);
  })

  .post('/', requireAdmin, validate('json', UserCreateInput), async (c) => {
    const input = c.req.valid('json');
    const user = await authService.createUser(input);
    return c.json(user, 201);
  })

  .put('/:id', requireAdmin, validate('json', UserUpdateInput), async (c) => {
    const input = c.req.valid('json');
    const user = await authService.updateUser(c.req.param('id'), input);
    return c.json(user);
  });
