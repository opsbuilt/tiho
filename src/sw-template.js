// Service worker: makes tiho work offline and installable. Generated into dist/sw.js at build time
// (vite.config.js fills in VERSION and PRECACHE). Only same-origin GET requests are handled;
// nothing is ever sent anywhere, and files people open in tools never pass through here.
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const LANGUAGES = __LANGUAGES__; // extra pages per language, saved when that language is used
const CACHE = `tiho-${VERSION}`;

/** Start page in the language of the address: /sl/tools/x/ → /sl/ */
function startPage(url) {
  const code = url.pathname.split('/')[1];
  return code in LANGUAGES ? `/${code}/` : '/';
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('tiho-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  const files = LANGUAGES[event.data?.saveLanguage];
  if (!files) return;
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      const saved = new Set((await cache.keys()).map((request) => new URL(request.url).pathname));
      await cache.addAll(files.filter((file) => !saved.has(file)));
    }),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Pages: try the network first so updates show up, fall back to the saved copy offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone(); // before the page reads it
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(request, { ignoreSearch: true, ignoreVary: true })) ?? (await caches.match(startPage(url))) ?? (await caches.match('/'))),
    );
    return;
  }

  // Everything else has a content hash in its name or is fixed: saved copy first.
  // (ignoreVary: some servers add a Vary header, which would hide files saved during install.)
  // Big libraries (PDF engine, HEIC decoder) are saved the first time a tool uses them.
  event.respondWith(
    caches.match(request, { ignoreVary: true }).then(
      (hit) =>
        hit ??
        fetch(request).then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
