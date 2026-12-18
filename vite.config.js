import { defineConfig } from 'vite';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Every generated page (see scripts/build-pages.js) is its own entry point.
function pages() {
  const input = { home: resolve(import.meta.dirname, 'index.html') };
  const toolsDir = resolve(import.meta.dirname, 'tools');
  if (existsSync(toolsDir)) {
    for (const id of readdirSync(toolsDir)) {
      input[id] = resolve(toolsDir, id, 'index.html');
    }
  }
  return input;
}

export default defineConfig({
  build: {
    target: 'es2022',
    rollupOptions: { input: pages() },
  },
  server: { port: 5173, strictPort: true },
});
