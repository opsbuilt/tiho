// Entry for plain text pages (privacy, terms, notices, 404): header and offline support only.
import { setupHeader } from './core/header.js';
import { registerServiceWorker } from './core/pwa.js';

setupHeader();
registerServiceWorker();
