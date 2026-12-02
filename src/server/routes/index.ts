import { Hono } from 'hono';

import type { ApiError } from '../../shared/dto';
import { dbMiddleware } from '../db/db.middleware';
import { authMiddleware } from '../middlewares/auth.middleware';
import { tenantMiddleware } from '../middlewares/tenant.middleware';
import { authRoutes, meRoute, usersRoutes } from '../features/auth/auth.routes';
import { settingsRoutes } from '../features/settings/settings.routes';
import { notesRoutes } from '../features/notes/notes.routes';
import { sysAdminRoutes } from '../features/sys-admin/sys-admin.routes';
import type { AppEnv } from '../types';
import { healthRoute } from './health.route';

export const apiRoutes = new Hono<AppEnv>();

apiRoutes.use('*', dbMiddleware);

apiRoutes.route('/health', healthRoute);
apiRoutes.route('/sys-admin', sysAdminRoutes);
apiRoutes.use('*', tenantMiddleware);

apiRoutes.route('/auth', authRoutes);

apiRoutes.use('*', authMiddleware);

apiRoutes.route('/me', meRoute);
apiRoutes.route('/users', usersRoutes);
apiRoutes.route('/settings', settingsRoutes);
apiRoutes.route('/notes', notesRoutes);

/** A registered route (not `apiRoutes.notFound`): in a sub-app the not-found handler is not consulted and `/api/x` would fall through to the SPA fallback with HTML. */
apiRoutes.all('*', (c) => {
  const body: ApiError = {
    error: 'not_found',
    message: 'Resource not found.',
  };
  return c.json(body, 404);
});
