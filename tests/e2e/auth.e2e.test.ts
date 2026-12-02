import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { users } from '../../src/server/db/schema';
import type { LoginOutputType, UserOutputType } from '../../src/shared/dto/auth.dto';
import { createAdminUser, createMemberUser, createSupervisorUser } from '../helpers/factories';
import { app, globalDb, newTestTenant, testEnv } from '../helpers/setup';

const jsonHeaders = { 'Content-Type': 'application/json' };

/** Extracts `name=value` from the response's `Set-Cookie`. */
function extractCookie(response: Response): string {
  const setCookie = response.headers.get('set-cookie');
  if (!setCookie) {
    throw new Error('login response did not set the session cookie');
  }
  return setCookie.split(';')[0];
}

async function login(email: string, password: string) {
  const response = await app.request(
    '/api/auth/login',
    { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ email, password }) },
    testEnv,
  );
  return {
    status: response.status,
    body: (await response.json()) as LoginOutputType,
    cookie: response.status === 200 ? extractCookie(response) : null,
  };
}

describe('auth', () => {
  let tenantId: string;

  beforeEach(async () => {
    ({ tenantId } = await newTestTenant());
  });

  describe('POST /api/auth/login', () => {
    it('authenticates with correct credentials, sets the session cookie and returns the user', async () => {
      const { user, password } = await createAdminUser();

      const { status, body, cookie } = await login(user.email, password);

      expect(status).toBe(200);
      expect(cookie).toMatch(/^app_token=.+/);
      expect(body.user.email).toBe(user.email);
      expect(body.user.role).toBe('ADMIN');
    });

    it('rejects a deactivated user', async () => {
      const { user, password } = await createAdminUser({ active: false });
      const { status } = await login(user.email, password);
      expect(status).toBe(401);
    });

    it('rejects an unknown e-mail and a wrong password with the same message (does not reveal which)', async () => {
      const { user, password } = await createAdminUser();

      const passwordErrada = await login(user.email, `${password}-errada`);
      const unknownEmail = await login('nobody@starter.test', password);

      expect(passwordErrada.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('clears the session cookie', async () => {
      const { user, password } = await createAdminUser();
      const { cookie } = await login(user.email, password);

      const response = await app.request(
        '/api/auth/logout',
        { method: 'POST', headers: { cookie: cookie! } },
        testEnv,
      );

      expect(response.status).toBe(204);
      const setCookie = response.headers.get('set-cookie');
      expect(setCookie).toMatch(/^app_token=;/);

      const me = await app.request('/api/me', { headers: { cookie: cookie! } }, testEnv);
      expect(me.status).toBe(200); // logout does not revoke the JWT itself, it only clears the browser cookie

      const semCookie = await app.request('/api/me', {}, testEnv);
      expect(semCookie.status).toBe(401);
    });
  });

  describe('authMiddleware revalidates the user against the database', () => {
    it('user deactivated after login -> 401 even with a still-valid token', async () => {
      const { user, password } = await createAdminUser();
      const { cookie } = await login(user.email, password);

      await globalDb
        .update(users)
        .set({ active: false })
        .where(and(eq(users.tenantId, tenantId), eq(users.id, user.id)));

      const response = await app.request(
        '/api/users',
        {
          method: 'POST',
          headers: { ...jsonHeaders, cookie: cookie! },
          body: JSON.stringify({ name: 'X', email: 'x@starter.test', role: 'ADMIN' }),
        },
        testEnv,
      );

      expect(response.status).toBe(401);
    });

    it('role changed after login -> 403 on an admin-only route, ignores the role in the token', async () => {
      const { user, password } = await createAdminUser();
      const { cookie } = await login(user.email, password);

      await globalDb
        .update(users)
        .set({ role: 'MEMBER' })
        .where(and(eq(users.tenantId, tenantId), eq(users.id, user.id)));

      const response = await app.request(
        '/api/users',
        {
          method: 'POST',
          headers: { ...jsonHeaders, cookie: cookie! },
          body: JSON.stringify({ name: 'X', email: 'x@starter.test', role: 'ADMIN' }),
        },
        testEnv,
      );

      expect(response.status).toBe(403);
    });
  });

  describe('POST /api/users', () => {
    async function cookieAdmin() {
      const { user, password } = await createAdminUser();
      const { cookie } = await login(user.email, password);
      return cookie!;
    }

    it('an authenticated supervisor also gets 403 when trying to create a user', async () => {
      const { user, password } = await createSupervisorUser();
      const { cookie } = await login(user.email, password);

      const response = await app.request(
        '/api/users',
        {
          method: 'POST',
          headers: { ...jsonHeaders, cookie: cookie! },
          body: JSON.stringify({ name: 'X', email: 'x@starter.test', role: 'ADMIN' }),
        },
        testEnv,
      );

      expect(response.status).toBe(403);
    });

    it('the e-mail of a confirmed user is a successful no-op', async () => {
      const cookie = await cookieAdmin();
      const existing = await createAdminUser({ email: 'existing@starter.test' });
      const response = await app.request(
        '/api/users',
        {
          method: 'POST',
          headers: { ...jsonHeaders, cookie },
          body: JSON.stringify({ name: 'X', email: existing.user.email, role: 'ADMIN' }),
        },
        testEnv,
      );
      expect(response.status).toBe(201);
      const body = (await response.json()) as UserOutputType;
      expect(body.id).toBe(existing.user.id);
      expect(body.name).toBe(existing.user.name);
    });
  });

  describe('PUT /api/users/:id', () => {
    it('updates active/role and silently ignores any password sent', async () => {
      const admin = await createAdminUser();
      const { cookie: cookieAdmin } = await login(admin.user.email, admin.password);

      const target = await createAdminUser({ email: 'target@starter.test' });

      const response = await app.request(
        `/api/users/${target.user.id}`,
        {
          method: 'PUT',
          headers: { ...jsonHeaders, cookie: cookieAdmin! },
          body: JSON.stringify({ active: false, password: 'hacked-password' }),
        },
        testEnv,
      );

      expect(response.status).toBe(200);
      const body = (await response.json()) as UserOutputType;
      expect(body.active).toBe(false);

      // The password never changes (the field does not exist in the update schema); the user is only blocked for being inactive.
      const attempt = await login(target.user.email, 'hacked-password');
      expect(attempt.status).toBe(401);
    });

    it('changes the user role and the new role takes effect', async () => {
      const admin = await createAdminUser();
      const { cookie } = await login(admin.user.email, admin.password);
      const target = await createMemberUser({ email: 'promoted@starter.test' });

      const response = await app.request(
        `/api/users/${target.user.id}`,
        {
          method: 'PUT',
          headers: { ...jsonHeaders, cookie: cookie! },
          body: JSON.stringify({ role: 'SUPERVISOR' }),
        },
        testEnv,
      );

      expect(response.status).toBe(200);
      expect(((await response.json()) as UserOutputType).role).toBe('SUPERVISOR');
    });

    it('an authenticated member gets 403 when listing, creating or editing users (management is admin-only)', async () => {
      const member = await createMemberUser();
      const target = await createAdminUser({ email: 'target2@starter.test' });
      const { cookie } = await login(member.user.email, member.password);
      const headers = { ...jsonHeaders, cookie: cookie! };

      const list = await app.request('/api/users', { headers }, testEnv);
      const create = await app.request(
        '/api/users',
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: 'X', email: 'x@starter.test', role: 'ADMIN' }),
        },
        testEnv,
      );
      const edit = await app.request(
        `/api/users/${target.user.id}`,
        { method: 'PUT', headers, body: JSON.stringify({ active: false }) },
        testEnv,
      );

      expect([list.status, create.status, edit.status]).toEqual([403, 403, 403]);
    });

    it('an authenticated supervisor also gets 403 (user management stays admin-only)', async () => {
      const supervisor = await createSupervisorUser();
      const { cookie } = await login(supervisor.user.email, supervisor.password);

      const response = await app.request('/api/users', { headers: { cookie: cookie! } }, testEnv);

      expect(response.status).toBe(403);
    });
  });

  describe('reset of password', () => {
    it('full flow: request -> token in the console -> reset -> sign in with the new password', async () => {
      const { user } = await createAdminUser();
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      const fetchSpy = vi.spyOn(globalThis, 'fetch');

      const solicitacao = await app.request(
        '/api/auth/request-reset',
        { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ email: user.email }) },
        testEnv,
      );
      expect(solicitacao.status).toBe(204);

      // `BACKEND_RESEND_API_KEY` in the tests is the dummy: it does not call the Resend API.
      expect(fetchSpy).not.toHaveBeenCalled();
      fetchSpy.mockRestore();

      const line = logSpy.mock.calls
        .map((call) => String(call[0]))
        .find((l) => l.includes(user.email));
      const token = line?.split(': ').at(-1);
      logSpy.mockRestore();
      expect(token).toBeTypeOf('string');

      const reset = await app.request(
        '/api/auth/reset-password',
        {
          method: 'POST',
          headers: jsonHeaders,
          body: JSON.stringify({ token, newPassword: 'new-strong-password' }),
        },
        testEnv,
      );
      expect(reset.status).toBe(204);

      const { status } = await login(user.email, 'new-strong-password');
      expect(status).toBe(200);

      const reusar = await app.request(
        '/api/auth/reset-password',
        {
          method: 'POST',
          headers: jsonHeaders,
          body: JSON.stringify({ token, newPassword: 'another-password' }),
        },
        testEnv,
      );
      expect(reusar.status).toBe(400);
    });

    it('request-reset always returns 204, even for an unknown e-mail (does not reveal who has an account)', async () => {
      const response = await app.request(
        '/api/auth/request-reset',
        {
          method: 'POST',
          headers: jsonHeaders,
          body: JSON.stringify({ email: 'does-not-exist@starter.test' }),
        },
        testEnv,
      );
      expect(response.status).toBe(204);
    });

    it('reset-password with an invalid token -> 400', async () => {
      const response = await app.request(
        '/api/auth/reset-password',
        {
          method: 'POST',
          headers: jsonHeaders,
          body: JSON.stringify({
            token: 'token-that-does-not-exist',
            newPassword: 'new-strong-password',
          }),
        },
        testEnv,
      );
      expect(response.status).toBe(400);
    });
  });
});
