import { sql } from 'drizzle-orm';
import { Hono } from 'hono';

import type { Db } from '../db/drizzle';
import { backendEnvSchema, env, parseEnv } from '../env';
import { getDb } from '../lib/request-context';
import type { ConfigHealth, DatabaseHealth, HealthResponse } from '../../shared/dto';
import type { AppEnv } from '../types';

/** The only place that validates the runtime envs; the detail only goes to `console.error`. Runs a real `SELECT 1` through the adapter. */
export const healthRoute = new Hono<AppEnv>().get('/', async (c) => {
  const db = getDb();
  const config = checkConfig();
  const database = await checkDatabase(db);

  const healthy = config.ok && database.connected;

  const body: HealthResponse = {
    status: healthy ? 'ok' : 'degraded',
    runtime: 'cloudflare-workers',
    environment: env.BACKEND_ENVIRONMENT,
    timestamp: new Date().toISOString(),
    database,
    config,
    commit: env.WORKERS_CI_COMMIT_SHA ?? null,
    buildId: env.WORKERS_CI_BUILD_UUID ?? null,
  };

  return c.json(body, healthy ? 200 : 503);
});

function checkConfig(): ConfigHealth {
  try {
    parseEnv(backendEnvSchema, env);
    return { ok: true };
  } catch (error) {
    console.error('[health] invalid settings:', error instanceof Error ? error.message : error);
    return { ok: false };
  }
}

async function checkDatabase(db: Db): Promise<DatabaseHealth> {
  const startedAt = Date.now();

  try {
    await db.execute(sql`SELECT 1`);
    return { connected: true, latencyMs: Date.now() - startedAt, error: null };
  } catch (error) {
    return {
      connected: false,
      latencyMs: null,
      error: error instanceof Error ? error.message : 'Unknown error while querying the database.',
    };
  }
}
