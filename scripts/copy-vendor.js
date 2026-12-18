// Copies LGPL code into public/vendor/ as separate, unchanged files (LGPL-3.0 section 4).
// They are loaded at runtime, never bundled or minified with our own code, so anyone can swap
// in their own build of libheif. Runs before dev and build; output is not committed.
import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const pkg = JSON.parse(readFileSync('node_modules/libheif-js/package.json', 'utf8'));
const from = 'node_modules/libheif-js/libheif-wasm/';
const to = 'public/vendor/libheif/';
mkdirSync(to, { recursive: true });
for (const file of ['libheif-bundle.mjs', 'LICENSE']) copyFileSync(from + file, to + file);
copyFileSync('node_modules/libheif-js/LICENSE', `${to}LICENSE-libheif-js`);
const sha = createHash('sha256').update(readFileSync(`${to}libheif-bundle.mjs`)).digest('hex');
writeFileSync(
  `${to}README.txt`,
  `libheif-js ${pkg.version} (LGPL-3.0), unchanged copy of libheif-wasm/libheif-bundle.mjs from the npm package.
Contains libheif and libde265 (LGPL-3.0). Source: https://github.com/catdad-experiments/libheif-js
and https://github.com/strukturag/libheif. License texts: LICENSE, LICENSE-libheif-js.
To use your own build, replace libheif-bundle.mjs with a compatible file of the same name.
SHA-256: ${sha}
`,
);
console.log(`Vendor files copied: libheif-js ${pkg.version}`);
