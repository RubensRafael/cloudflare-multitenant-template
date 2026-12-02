import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

const resolvePath = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': resolvePath('./src'),
      '@client': resolvePath('./src/client'),
      '@server': resolvePath('./src/server'),
      '@shared': resolvePath('./src/shared'),
    },
  },

  test: {
    include: ['tests/e2e/**/*.e2e.test.ts', 'tests/unit/**/*.test.ts'],
    environment: 'node',
    // Each test creates its own tenant (random slug): without truncation, the files can run in parallel.
    maxWorkers: 4,
    hookTimeout: 20_000,
    testTimeout: 20_000,
  },
});
