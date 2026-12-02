import { Hono } from 'hono';
import { deleteCookie, setCookie } from 'hono/cookie';

import { env } from '../../env';
import { validate } from '../../lib/validator';
import {
  SYS_ADMIN_TOKEN_COOKIE_NAME,
  sysAdminAuthMiddleware,
} from '../../middlewares/sys-admin-auth.middleware';
import { sysAdminHostMiddleware } from '../../middlewares/sys-admin-host.middleware';
import type { AppEnv } from '../../types';
import {
  FeatureToggleInput,
  SysAdminCreateInput,
  SysAdminLoginInput,
  TenantCreateInput,
  TenantUpdateInput,
} from '../../../shared/dto';
import * as featuresService from './features.service';
import * as sysAdminService from './sys-admin.service';
import * as tenantsService from './tenants.service';

/** Separate mode from the app: its own cookie and table, no `authMiddleware`/`User`. The first sys admin is created only via `npm run sys-admin:create`. */
export const sysAdminRoutes = new Hono<AppEnv>()
  .use('*', sysAdminHostMiddleware)
  .post('/login', validate('json', SysAdminLoginInput), async (c) => {
    const input = c.req.valid('json');
    const { token, sysAdmin } = await sysAdminService.authenticateSysAdmin(input);

    setCookie(c, SYS_ADMIN_TOKEN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: env.BACKEND_ENVIRONMENT === 'production',
      sameSite: 'Strict',
      path: '/',
      maxAge: sysAdminService.SEVEN_DAYS_IN_SECONDS,
    });

    return c.json({ sysAdmin });
  })

  .post('/logout', async (c) => {
    deleteCookie(c, SYS_ADMIN_TOKEN_COOKIE_NAME, { path: '/' });
    return c.body(null, 204);
  })

  .get('/me', sysAdminAuthMiddleware, async (c) => {
    const sysAdmin = await sysAdminService.sysAdminCurrent(c.get('sysAdminId'));
    return c.json(sysAdmin);
  })

  .get('/users', sysAdminAuthMiddleware, async (c) => {
    const sysAdmins = await sysAdminService.listSysAdmins();
    return c.json(sysAdmins);
  })

  .post('/users', sysAdminAuthMiddleware, validate('json', SysAdminCreateInput), async (c) => {
    const input = c.req.valid('json');
    const sysAdmin = await sysAdminService.createSysAdmin(input);
    return c.json(sysAdmin, 201);
  })

  .get('/tenants', sysAdminAuthMiddleware, async (c) => {
    return c.json(await tenantsService.listTenants());
  })

  .post('/tenants', sysAdminAuthMiddleware, validate('json', TenantCreateInput), async (c) => {
    const tenant = await tenantsService.createTenant(c.req.valid('json'));
    return c.json(tenant, 201);
  })

  .put('/tenants/:id', sysAdminAuthMiddleware, validate('json', TenantUpdateInput), async (c) => {
    const tenant = await tenantsService.updateTenant(c.req.param('id'), c.req.valid('json'));
    return c.json(tenant);
  })

  .get('/features', sysAdminAuthMiddleware, async (c) => {
    return c.json(featuresService.listCatalog());
  })

  .put(
    '/tenants/:id/features/:key',
    sysAdminAuthMiddleware,
    validate('json', FeatureToggleInput),
    async (c) => {
      const tenant = await featuresService.toggleFeatureTenant(
        c.req.param('id'),
        c.req.param('key'),
        c.req.valid('json').enabled,
        c.get('sysAdminId'),
      );
      return c.json(tenant);
    },
  );
