import { defineConfig } from 'vite';
import { readdirSync, existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { HEADERS } from './config/security-headers.js';
import { resolve } from 'node:path';

// Every generated page (see scripts/build-pages.js) is its own entry point.
function pages() {
  const input = { home: resolve(import.meta.dirname, 'index.html') };
  if (existsSync(resolve(import.meta.dirname, '404.html'))) input.notFound = resolve(import.meta.dirname, '404.html');
  const toolsDir = resolve(import.meta.dirname, 'tools');
  if (existsSync(toolsDir)) {
    for (const id of readdirSync(toolsDir)) {
      input[id] = resolve(toolsDir, id, 'index.html');
    }
  }
  return input;
}

// Writes dist/sw.js with the list of files to save for offline use.
// Files over 300 KB (PDF engine, pdf.js, HEIC decoder) are left out: they are saved on first use.
function serviceWorker() {
  return {
    name: 'tiho-service-worker',
    apply: 'build',
    writeBundle(options, bundle) {
      const LIMIT = 300 * 1024;
      const files = Object.values(bundle)
        .filter((item) => {
          const size = statSync(resolve(options.dir, item.fileName)).size; // final files on disk
          return size <= LIMIT && !/\.(map|woff)$/.test(item.fileName); // browsers that run this use woff2
        })
        .map((item) => '/' + item.fileName.replace(/index\.html$/, ''));
      const publicFiles = ['/favicon.svg', '/theme-init.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/apple-touch-icon.png'];
      const list = [...new Set([...files, ...publicFiles])].sort();
      const version = createHash('sha256').update(list.join('\n') + Object.values(bundle).map((i) => i.fileName).join()).digest('hex').slice(0, 12);
      const source = readFileSync(resolve(import.meta.dirname, 'src/sw-template.js'), 'utf8')
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(list, null, 2));
      writeFileSync(resolve(options.dir, 'sw.js'), source);
    },
  };
}

export default defineConfig({
  plugins: [serviceWorker()],
  build: {
    target: 'es2022',
    rollupOptions: { input: pages() },
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true, headers: HEADERS },
});
