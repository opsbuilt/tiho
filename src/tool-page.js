// Tool page entry: sets up the header, then loads and mounts the tool named in <body data-tool="...">.
import { setupHeader } from './core/header.js';
import { registerServiceWorker } from './core/pwa.js';
import { getTool } from './core/registry.js';
import { t } from './core/i18n.js';
import { isFavourite, toggleFavourite, addRecent } from './core/prefs.js';
import { takeHandoff } from './core/handoff.js';

setupHeader();
registerServiceWorker();

const id = document.body.dataset.tool;
const tool = getTool(id);
const root = document.getElementById('tool-root');

if (tool) {
  addRecent(id);
  // Favourite button next to the heading (in the page HTML, so nothing jumps)
  const star = document.querySelector('.fav-toggle');
  const show = (on) => {
    if (!star) return;
    star.setAttribute('aria-pressed', on ? 'true' : 'false');
    star.lastChild.textContent = on ? t('tool.favOn') : t('tool.favOff');
  };
  show(isFavourite(id));
  star?.addEventListener('click', () => show(toggleFavourite(id)));
}

// The side box and footer wait until the tool is in place, so they do not jump down (see layout.css).
const ready = () => document.body.classList.add('is-ready');

if (tool?.load && root) {
  try {
    const module = await tool.load();
    root.replaceChildren();
    module.mount(root, { tool, t });
  } finally {
    ready();
  }

  // Files dropped on the home page for this tool
  const files = await takeHandoff(id);
  const zone = root.querySelector('.dropzone');
  if (files.length && zone && typeof DataTransfer === 'function') {
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    zone.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, bubbles: true, cancelable: true }));
  }
} else {
  ready();
}
