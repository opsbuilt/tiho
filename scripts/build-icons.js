// Generates the Tiho logo SVGs and PNG app icons.
// Run with: npm run icons   (Windows; uses Microsoft Edge in headless mode to turn SVG into PNG)
// Output is committed, so this only needs to run when the logo changes.

import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { symbol } from '../src/brand/symbol.js';

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'public', 'brand');
const iconsOut = join(root, 'public', 'icons');
mkdirSync(out, { recursive: true });
mkdirSync(iconsOut, { recursive: true });

const C = {
  hearth: '#B4472F',
  hearthLight: '#C8553D',
  night: '#1F2A36',
  linen: '#F7F3EE',
  white: '#FFFFFF',
  accentDark: '#E07A62',
};

const fontPath = join(root, 'node_modules', '@fontsource', 'bricolage-grotesque', 'files', 'bricolage-grotesque-latin-700-normal.woff2');
const fontData = readFileSync(fontPath).toString('base64');
const fontFace = `<style>@font-face{font-family:"TihoWordmark";font-weight:700;src:url(data:font/woff2;base64,${fontData}) format("woff2");}</style>`;

function lockup(iconColor, textColor, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 184 64" width="184" height="64" role="img" aria-labelledby="t">
  <title id="t">${title}</title>
  <defs>${fontFace}</defs>
  ${symbol(iconColor)}
  <text x="70" y="46" font-family="TihoWordmark, 'Bricolage Grotesque', sans-serif" font-weight="700" font-size="48" letter-spacing="-1.9" fill="${textColor}">tiho</text>
</svg>
`;
}

const iconOnly = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  ${symbol(C.hearthLight)}
</svg>
`;

// App icon: white symbol on a Hearth rounded square. "full" = square edge to edge (maskable / Apple).
function appIcon({ rounded }) {
  const bg = rounded
    ? `<rect width="512" height="512" rx="112" fill="${C.hearth}"/>`
    : `<rect width="512" height="512" fill="${C.hearth}"/>`;
  // Maskable icons need the symbol inside the central 80% safe zone.
  const scale = rounded ? 6 : 5;
  const offset = (512 - 64 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  ${bg}
  <g transform="translate(${offset} ${offset + scale}) scale(${scale})">${symbol(C.white)}</g>
</svg>
`;
}

const files = {
  'tiho-logo.svg': lockup(C.hearthLight, C.night, 'tiho'),
  'tiho-logo-reversed.svg': lockup(C.accentDark, C.linen, 'tiho'),
  'tiho-icon.svg': iconOnly,
  'tiho-app-icon.svg': appIcon({ rounded: true }),
  'tiho-app-icon-maskable.svg': appIcon({ rounded: false }),
};
for (const [name, svg] of Object.entries(files)) writeFileSync(join(out, name), svg);
writeFileSync(join(root, 'public', 'favicon.svg'), iconOnly);

// PNGs via headless Edge
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
if (!existsSync(edge)) {
  console.log('SVGs written. Edge not found, PNGs skipped.');
  process.exit(0);
}
const tmp = join(tmpdir(), 'tiho-icons');
mkdirSync(tmp, { recursive: true });

const pngs = [
  ['icon-192.png', 'tiho-app-icon.svg', 192],
  ['icon-512.png', 'tiho-app-icon.svg', 512],
  ['icon-maskable-512.png', 'tiho-app-icon-maskable.svg', 512],
  ['apple-touch-icon.png', 'tiho-app-icon-maskable.svg', 180],
];
for (const [name, src, size] of pngs) {
  const html = join(tmp, `${name}.html`);
  writeFileSync(html, `<!doctype html><html><body style="margin:0;background:transparent"><img src="${pathToFileURL(join(out, src))}" width="${size}" height="${size}" style="display:block"></body></html>`);
  execFileSync(edge, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--default-background-color=00000000',
    `--window-size=${size},${size}`,
    `--screenshot=${join(iconsOut, name)}`,
    pathToFileURL(html).href,
  ], { stdio: 'ignore' });
  console.log('wrote', name);
}
rmSync(tmp, { recursive: true, force: true });
console.log('Done.');
