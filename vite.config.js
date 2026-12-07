import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Two pages: the planner she uses (/) and the tracker you use (/progress.html).
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        progress: resolve(import.meta.dirname, 'progress.html'),
      },
    },
  },
});
