import { defineConfig } from 'vite';
import { readdirSync, existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { HEADERS } from './config/security-headers.js';
import { THIRD_PARTY } from './config/third-party.js';
import { resolve } from 'node:path';

// Every generated page (see scripts/build-pages.js) is its own entry point.
function pages() {
  const input = { home: resolve(import.meta.dirname, 'index.html') };
  if (existsSync(resolve(import.meta.dirname, '404.html'))) input.notFound = resolve(import.meta.dirname, '404.html');
  for (const page of ['privacy', 'terms', 'licenses']) {
    const file = resolve(import.meta.dirname, page, 'index.html');
    if (existsSync(file)) input[page] = file;
  }
  const toolsDir = resolve(import.meta.dirname, 'tools');
  if (existsSync(toolsDir)) {
    for (const id of readdirSync(toolsDir)) {
      input[id] = resolve(toolsDir, id, 'index.html');
    }
  }
  return input;
}

// Every npm package that ends up in the site, from the page bundles and the worker bundles.
// Used to check and print the open-source notices (config/third-party.js).
const shipped = new Set();
function collectPackages() {
  return {
    name: 'tiho-collect-packages',
    generateBundle(_, bundle) {
      for (const item of Object.values(bundle)) {
        const ids = item.type === 'chunk' ? item.moduleIds : (item.originalFileNames ?? []);
        for (const id of ids) {
          const m = /node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)/.exec(id);
          if (m) shipped.add(m[1].replace(/\\/g, '/'));
        }
      }
    },
  };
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

// Writes dist/third-party-licenses.txt (full texts) and fails the build if a shipped package
// is missing from config/third-party.js, so the notices page can never fall behind.
function notices() {
  return {
    name: 'tiho-notices',
    apply: 'build',
    writeBundle(options) {
      const listed = new Set(THIRD_PARTY.flatMap((c) => c.packages));
      const missing = [...shipped].filter((p) => !listed.has(p));
      if (missing.length) this.error(`Add to config/third-party.js (open-source notices): ${missing.join(', ')}`);
      const parts = [];
      for (const name of [...shipped].sort()) {
        const dir = resolve(import.meta.dirname, 'node_modules', name);
        const pkg = JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'));
        const file = readdirSync(dir).find((f) => /^(licen[cs]e|copying)(\.|$)/i.test(f));
        const text = file ? readFileSync(resolve(dir, file), 'utf8').trim() : `License: ${pkg.license}`;
        parts.push(`${'='.repeat(72)}\n${name} ${pkg.version} (${pkg.license})\n${pkg.homepage ?? ''}\n${'='.repeat(72)}\n\n${text}\n`);
      }
      parts.push(`${'='.repeat(72)}\nlibheif-js (LGPL-3.0), loaded separately: see /vendor/libheif/LICENSE and README.txt\n${'='.repeat(72)}\n`);
      const head = 'Open-source software shipped with tiho. Generated at build time from the packages in the site.\n\n';
      writeFileSync(resolve(options.dir, 'third-party-licenses.txt'), head + parts.join('\n'));
    },
  };
}

export default defineConfig({
  plugins: [collectPackages(), serviceWorker(), notices()],
  worker: { plugins: () => [collectPackages()] },
  build: {
    target: 'es2022',
    rollupOptions: { input: pages() },
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true, headers: HEADERS },
});
