// Privacy and safety check of the built site: `npm run check` (builds first).
// Live site: `node scripts/check-site.js --url https://tiho.pages.dev` (pages taken from its sitemap).
// Serves dist/ with the real security headers, opens every page in headless Microsoft Edge and fails if:
//   - any request goes to another website (the privacy promise),
//   - the security policy blocks anything, or a page logs an error or a failed request,
//   - a page is missing the security headers.
// Windows: uses the Edge that ships with Windows. Elsewhere set EDGE_PATH or CHROME_PATH.

import { spawn } from 'node:child_process';
import { readdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { preview } from 'vite';
import { HEADERS } from '../config/security-headers.js';

const root = resolve(import.meta.dirname, '..');
const PORT = 4179;
const DEBUG_PORT = 9339;
const TABS = 4; // pages checked at the same time; each still gets its full settling time
const urlArg = process.argv.indexOf('--url');
const LIVE = urlArg > 0 ? new URL(process.argv[urlArg + 1]).origin : null;
const BASE = LIVE ?? `http://localhost:${PORT}`;
const browserPath =
  process.env.EDGE_PATH ?? process.env.CHROME_PATH ?? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
if (!existsSync(browserPath)) {
  console.error(`Browser not found at ${browserPath}. Set EDGE_PATH or CHROME_PATH.`);
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = LIVE ? { close: async () => {} } : await preview({ root, preview: { port: PORT, strictPort: true, open: false }, logLevel: 'silent' });
const profile = mkdtempSync(join(tmpdir(), 'tiho-check-'));
const browser = spawn(browserPath, ['--headless=new', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });

let exitCode = 1;
try {
  let targets;
  for (let i = 0; i < 60 && !targets; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`)).json();
      if (list.some((t) => t.type === 'page')) targets = list;
      else await sleep(250);
    } catch {
      await sleep(250);
    }
  }
  const paths = LIVE
    ? [...(await (await fetch(`${LIVE}/sitemap.xml`)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).concat('/404.html')
    : readdirSync(join(root, 'dist'), { recursive: true })
        .map((file) => `/${file.replaceAll('\\', '/')}`)
        .filter((file) => /\/(index|404)\.html$/.test(file))
        .map((file) => file.replace(/index\.html$/, ''));
  const problems = [];
  const outside = new Set();
  let requests = 0;

  const queue = [...paths];

  // One tab: takes pages from the queue until it is empty.
  async function runTab() {
    const target = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));
    let id = 0;
    const waiting = new Map();
    const events = [];
    ws.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id && waiting.has(msg.id)) {
        waiting.get(msg.id)(msg);
        waiting.delete(msg.id);
      } else if (msg.method) events.push(msg);
    };
    const send = (method, params = {}) =>
      new Promise((r) => {
        const n = ++id;
        waiting.set(n, r);
        ws.send(JSON.stringify({ id: n, method, params }));
      });

    for (const domain of ['Page', 'Network', 'Runtime', 'Log']) await send(`${domain}.enable`);
    await send('Page.addScriptToEvaluateOnNewDocument', {
      source: `document.addEventListener('securitypolicyviolation', e => console.error('Blocked by security policy: ' + e.violatedDirective + ' ' + e.blockedURI));`,
    });

    for (let path = queue.shift(); path; path = queue.shift()) {
      events.length = 0;
      await send('Page.navigate', { url: BASE + path });
      await sleep(2500);
      const urls = new Map();
      for (const e of events) {
        const p = e.params;
        if (e.method === 'Network.requestWillBeSent') {
          requests++;
          urls.set(p.requestId, p.request.url);
          const url = new URL(p.request.url);
          if (!['data:', 'blob:'].includes(url.protocol) && url.origin !== BASE) outside.add(`${path} → ${url.origin}`);
        }
        if (e.method === 'Network.responseReceived' && p.type === 'Document') {
          const got = Object.fromEntries(Object.entries(p.response.headers).map(([k, v]) => [k.toLowerCase(), v]));
          for (const [name, value] of Object.entries(HEADERS)) {
            if (got[name.toLowerCase()] !== value) problems.push(`${path}: header ${name} missing or different`);
          }
        }
        if (e.method === 'Network.responseReceived' && p.response.status >= 400 && !path.endsWith('/404.html')) {
          problems.push(`${path}: HTTP ${p.response.status} for ${p.response.url}`);
        }
        if (e.method === 'Network.loadingFailed' && !p.canceled) problems.push(`${path}: request failed ${urls.get(p.requestId)} ${p.errorText}`);
        if (e.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) {
          problems.push(`${path}: console ${p.args.map((a) => a.value ?? a.description).join(' ')}`);
        }
        if (e.method === 'Runtime.exceptionThrown') problems.push(`${path}: error ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`);
        if (e.method === 'Log.entryAdded' && p.entry.level === 'error') problems.push(`${path}: ${p.entry.text}`);
      }
    }
    ws.close();
  }
  await Promise.all(Array.from({ length: TABS }, runTab));
  if (paths.length < 2) problems.push('No pages found to check.');

  console.log(`Checked ${paths.length} pages, ${requests} requests.`);
  console.log(outside.size ? `Requests to other websites:\n  ${[...outside].join('\n  ')}` : 'Requests to other websites: none.');
  console.log(problems.length ? `Problems:\n  ${problems.join('\n  ')}` : 'Problems: none.');
  exitCode = outside.size || problems.length ? 1 : 0;
} finally {
  // Ask the browser to close: killing the launcher alone leaves Edge running on Windows.
  try {
    const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`)).json();
    const control = new WebSocket(webSocketDebuggerUrl);
    await new Promise((r) => (control.onopen = r));
    const closed = new Promise((r) => (control.onclose = r));
    control.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
    await Promise.race([closed, sleep(5000)]);
  } catch {
    // the browser never started or is already gone
  }
  browser.kill();
  await server.close();
  await sleep(500);
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  } catch {
    console.warn(`Could not remove the temporary folder ${profile} (still in use).`); // does not affect the result
  }
}
process.exit(exitCode);
