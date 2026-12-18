// Registers the service worker (offline + install). Production only: in development it would
// serve stale files while editing.
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline support is a bonus: the site works without it.
    });
  });
}
