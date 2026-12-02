import { createMiddleware } from 'hono/factory';

import { env } from '../env';
import { runWithRequestContext } from '../lib/request-context';
import type { AppEnv } from '../types';
import { createDb } from './drizzle';

/** Closing the pool at the end of the request avoids leaking a `pg` connection (dev/tests) per request. */
export const dbMiddleware = createMiddleware<AppEnv>(async (_c, next) => {
  const { db, close } = createDb(env.BACKEND_DATABASE_URL);
  try {
    await runWithRequestContext({ db }, () => next());
  } finally {
    await close();
  }
});
