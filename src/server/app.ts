import { Hono } from 'hono';

import '../shared/zod-locale';

import { onError } from './middlewares/error.middleware';
import { requestLogMiddleware } from './middlewares/request-log.middleware';
import { apiRoutes } from './routes';
import type { AppEnv } from './types';

/** Outside `/api/*`, assets and the SPA fallback are handled by Cloudflare's native config (`wrangler.jsonc`). */
export function createApp() {
  const app = new Hono<AppEnv>();

  app.use('*', requestLogMiddleware);
  app.onError(onError);

  app.route('/api', apiRoutes);

  return app;
}

export type AppType = ReturnType<typeof createApp>;
