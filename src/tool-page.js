// Tool page entry: sets up the header, then loads and mounts the tool named in <body data-tool="...">.
import { setupHeader } from './core/header.js';
import { registerServiceWorker } from './core/pwa.js';
import { getTool } from './core/registry.js';
import { t } from './core/i18n.js';
import { el, svgIcon } from './core/dom.js';
import { isFavourite, toggleFavourite, addRecent } from './core/prefs.js';
import { takeHandoff } from './core/handoff.js';

setupHeader();
registerServiceWorker();

const STAR = ['M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z'];

const id = document.body.dataset.tool;
const tool = getTool(id);
const root = document.getElementById('tool-root');

if (tool) {
  addRecent(id);
  // Favourite button next to the heading
  const star = el('button', { type: 'button', class: 'fav-toggle' }, svgIcon(STAR), el('span', {}));
  const show = (on) => {
    star.setAttribute('aria-pressed', on ? 'true' : 'false');
    star.lastChild.textContent = on ? t('tool.favOn') : t('tool.favOff');
  };
  show(isFavourite(id));
  star.addEventListener('click', () => show(toggleFavourite(id)));
  document.querySelector('.tool-intro')?.append(star);
}

if (tool?.load && root) {
  const module = await tool.load();
  root.replaceChildren();
  module.mount(root, { tool, t });

  // Files dropped on the home page for this tool
  const files = await takeHandoff(id);
  const zone = root.querySelector('.dropzone');
  if (files.length && zone && typeof DataTransfer === 'function') {
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    zone.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, bubbles: true, cancelable: true }));
  }
}
