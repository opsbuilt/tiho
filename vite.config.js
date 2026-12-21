import { defineConfig } from 'vite';
import { readdirSync, existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { HEADERS } from './config/security-headers.js';
import { THIRD_PARTY } from './config/third-party.js';
import { resolve } from 'node:path';
import { languages } from './src/i18n/languages.js';

// Every generated page (see scripts/build-pages.js) is its own entry point.
function pages() {
  const input = {};
  for (const { code } of languages) {
    const base = code === 'en' ? import.meta.dirname : resolve(import.meta.dirname, code);
    const prefix = code === 'en' ? '' : `${code}-`;
    const add = (name, ...path) => {
      const file = resolve(base, ...path);
      if (existsSync(file)) input[prefix + name] = file;
    };
    add('home', 'index.html');
    add('notFound', '404.html');
    for (const page of ['privacy', 'terms', 'licenses']) add(page, page, 'index.html');
    const toolsDir = resolve(base, 'tools');
    if (existsSync(toolsDir)) for (const id of readdirSync(toolsDir)) add(id, 'tools', id, 'index.html');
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
      const all = [...new Set([...files, ...publicFiles])].sort();
      // Other languages are kept apart, so nobody downloads a language they do not use.
      const codes = languages.map((lang) => lang.code).filter((code) => code !== 'en');
      const languageOf = (file) => codes.find((code) => file.startsWith(`/${code}/`) || file.startsWith(`/assets/use-${code}-`));
      const list = all.filter((file) => !languageOf(file));
      const extra = Object.fromEntries(
        codes.map((code) => [code, all.filter((file) => languageOf(file) === code)]).filter(([, own]) => own.length),
      );
      // The version follows the content, not only the names: a changed text also refreshes saved pages.
      const hash = createHash('sha256').update(Object.values(bundle).map((i) => i.fileName).join());
      for (const file of all) hash.update(readFileSync(resolve(options.dir, '.' + file.replace(/\/$/, '/index.html'))));
      const version = hash.digest('hex').slice(0, 12);
      const source = readFileSync(resolve(import.meta.dirname, 'src/sw-template.js'), 'utf8')
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(list, null, 2))
        .replace('__LANGUAGES__', JSON.stringify(extra, null, 2));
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
