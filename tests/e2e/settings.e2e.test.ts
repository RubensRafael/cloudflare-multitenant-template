import { beforeEach, describe, expect, it } from 'vitest';

import type { LoginOutputType, UserOutputType } from '../../src/shared/dto';
import { authHeader, getCookie } from '../helpers/auth';
import { createAdminUser, createMemberUser } from '../helpers/factories';
import { app, newTestTenant, testEnv } from '../helpers/setup';

const jsonHeaders = { 'Content-Type': 'application/json' };

describe('company settings', () => {
  beforeEach(async () => {
    await newTestTenant();
  });

  it('uses Starter on login and on GET /me when the singleton does not exist yet', async () => {
    const { user, password } = await createAdminUser();
    const login = await app.request(
      '/api/auth/login',
      {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({ email: user.email, password }),
      },
      testEnv,
    );
    expect(login.status).toBe(200);
    const loginBody = (await login.json()) as LoginOutputType;
    expect(loginBody.user.companyName).toBe('Starter');

    const cookie = await getCookie(user.email, password);
    const me = await app.request('/api/me', { headers: authHeader(cookie) }, testEnv);
    expect(me.status).toBe(200);
    expect(((await me.json()) as LoginOutputType['user']).companyName).toBe('Starter');
  });

  it('admin saves the name via upsert and new authenticated responses receive the value', async () => {
    const { user, password } = await createAdminUser();
    const cookie = await getCookie(user.email, password);

    const update = await app.request(
      '/api/settings/company',
      {
        method: 'PUT',
        headers: { ...jsonHeaders, ...authHeader(cookie) },
        body: JSON.stringify({ companyName: '  Acme Workspace  ' }),
      },
      testEnv,
    );
    expect(update.status).toBe(200);
    expect(await update.json()).toEqual({ companyName: 'Acme Workspace' });

    const me = await app.request('/api/me', { headers: authHeader(cookie) }, testEnv);
    expect(((await me.json()) as LoginOutputType['user']).companyName).toBe('Acme Workspace');

    const newLogin = await app.request(
      '/api/auth/login',
      {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({ email: user.email, password }),
      },
      testEnv,
    );
    expect(((await newLogin.json()) as LoginOutputType).user.companyName).toBe('Acme Workspace');
  });

  it('a member cannot change the company name', async () => {
    const { user, password } = await createMemberUser();
    const cookie = await getCookie(user.email, password);
    const response = await app.request(
      '/api/settings/company',
      {
        method: 'PUT',
        headers: { ...jsonHeaders, ...authHeader(cookie) },
        body: JSON.stringify({ companyName: 'Another name' }),
      },
      testEnv,
    );
    expect(response.status).toBe(403);
  });

  it('rejects an empty name or one longer than 80 characters', async () => {
    const { user, password } = await createAdminUser();
    const cookie = await getCookie(user.email, password);

    for (const companyName of ['   ', 'x'.repeat(81)]) {
      const response = await app.request(
        '/api/settings/company',
        {
          method: 'PUT',
          headers: { ...jsonHeaders, ...authHeader(cookie) },
          body: JSON.stringify({ companyName }),
        },
        testEnv,
      );
      expect(response.status).toBe(400);
    }
  });

  it('GET /users keeps using UserOutput without repeating companyName', async () => {
    const { user, password } = await createAdminUser();
    const cookie = await getCookie(user.email, password);
    const response = await app.request('/api/users', { headers: authHeader(cookie) }, testEnv);
    const users = (await response.json()) as (UserOutputType & { companyName?: string })[];
    expect(users[0]?.companyName).toBeUndefined();
  });
});
