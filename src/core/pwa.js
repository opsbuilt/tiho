// Registers the service worker (offline + install). Production only: in development it would
// serve stale files while editing.
import { getLocale } from './i18n.js';

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      // English is saved by default; other languages are saved when someone uses them.
      .then((registration) => getLocale() !== 'en' && registration.active?.postMessage({ saveLanguage: getLocale() }))
      .catch(() => {
        // Offline support is a bonus: the site works without it.
      });
  });
}
