// Security headers for every response. One source for both places that use them:
//   - scripts/build-pages.js writes public/_headers (Cloudflare Pages reads it at launch)
//   - vite.config.js sends them from `npm run preview`, so they are tested locally
// Not used by `npm run dev`: the dev server needs inline scripts and a websocket.

export const CSP = [
  "default-src 'self'",
  // 'wasm-unsafe-eval' lets the HEIC decoder (WebAssembly) start; it does not allow JavaScript eval.
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self'",
  // blob: = previews of the person's own files; data: = small built-in images
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "media-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

export const HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy':
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), hid=(), midi=(), display-capture=(), browsing-topics=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
};

/** Cloudflare Pages _headers file. */
export function headersFile() {
  const lines = ['/*', ...Object.entries(HEADERS).map(([k, v]) => `  ${k}: ${v}`)];
  lines.push('', '/assets/*', '  Cache-Control: public, max-age=31536000, immutable');
  lines.push('', '/sw.js', '  Cache-Control: no-cache');
  return lines.join('\n') + '\n';
}
