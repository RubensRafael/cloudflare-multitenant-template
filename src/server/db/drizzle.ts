import { neonConfig, Pool as NeonPool } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-serverless';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import type { PgAsyncDatabase, PgAsyncTransaction, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { Pool as PgPool } from 'pg';

import { relations } from './relations';

/** workerd has no `ws`: it uses the native `WebSocket`; one-off queries go over fetch (HTTP). */
neonConfig.poolQueryViaFetch = true;

if (typeof WebSocket !== 'undefined') {
  neonConfig.webSocketConstructor = WebSocket;
}

/** Only workerd blocks raw TCP; in Node (`npm run dev`, e2e) `pg` talks to Postgres directly. */
function isCloudflareWorkers(): boolean {
  const runtime = globalThis as { navigator?: { userAgent?: string } };
  return runtime.navigator?.userAgent === 'Cloudflare-Workers';
}

export type Db = PgAsyncDatabase<PgQueryResultHKT, typeof relations>;

export type Transacao = PgAsyncTransaction<PgQueryResultHKT, typeof relations>;

export interface RepoOptions {
  db?: Db;
}

/** One client per request: the Worker keeps no reliable state between invocations. */
export function createDb(connectionString: string): { db: Db; close: () => Promise<void> } {
  if (isCloudflareWorkers()) {
    const pool = new NeonPool({ connectionString });
    return { db: drizzleNeon({ client: pool, relations }), close: () => pool.end() };
  }
  const pool = new PgPool({ connectionString });
  return { db: drizzlePg({ client: pool, relations }), close: () => pool.end() };
}
