import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const resolvePath = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

const useDockerFilePolling = process.env.DOCKER_DEV === 'true';

export default defineConfig({
  // No front-end env today: deliberately blocks any `VITE_*` variable from reaching the bundle without an explicit decision.
  envPrefix: [],

  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      '@': resolvePath('./src'),
      '@client': resolvePath('./src/client'),
      '@server': resolvePath('./src/server'),
      '@shared': resolvePath('./src/shared'),
    },
  },

  build: {
    outDir: 'dist/client',
    emptyOutDir: true,
    sourcemap: true,
  },

  server: {
    host: useDockerFilePolling ? '0.0.0.0' : undefined,
    port: 5173,
    // Docker Desktop's bind mount on Windows does not deliver native file events: polling keeps HMR working (off in the normal flow, it uses CPU).
    watch: useDockerFilePolling ? { interval: 250, usePolling: true } : undefined,
    proxy: {
      // An object instead of a string: the short form turns on `changeOrigin` and changes the Host, which is what resolves the tenant.
      '/api': { target: 'http://localhost:51730' },
    },
  },
});
