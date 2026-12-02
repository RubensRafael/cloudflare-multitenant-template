import { serve } from '@hono/node-server';

import { createApp } from './app';
import { backendEnvSchema, parseEnv } from './env';

parseEnv(backendEnvSchema, process.env);

const port = 51730;
const app = createApp();

serve({ fetch: app.fetch, port }, ({ port }) => {
  console.log(`API at http://localhost:${port}`);
});
