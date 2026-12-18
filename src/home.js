// Home page entry. The category grid is static HTML (scripts/build-pages.js); this adds behaviour:
// "drop any file" suggestions and the person's favourites and recently used tools.
import { setupHeader } from './core/header.js';
import { registerServiceWorker } from './core/pwa.js';
import { el, setStatus, clearStatus, svgIcon } from './core/dom.js';
import { t, getLocale } from './core/i18n.js';
import { tools, getTool, toolUrl } from './core/registry.js';
import { createDropZone } from './core/dropzone.js';
import { suggestTools } from './core/suggest.js';
import { putHandoff, clearHandoff } from './core/handoff.js';
import { getFavourites, getRecent, clearRecent } from './core/prefs.js';
import { MB } from './core/files.js';

setupHeader();
registerServiceWorker();
clearHandoff(); // a file dropped on an earlier visit and never picked up is removed

const ARROW = ['M5 12h14', 'M13 6l6 6-6 6'];
const name = (id) => t(`tools.${id}.name`);

// ---------- Drop any file
const dropRoot = document.getElementById('home-drop');
if (dropRoot) {
  const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const results = el('div', { class: 'card suggest', hidden: true });

  function show(files) {
    clearStatus(status);
    const found = suggestTools(files.map((f) => f.name), tools);
    const list = new Intl.ListFormat(getLocale(), { type: 'conjunction' });
    const label = files.length === 1 ? files[0].name : t('home.dropMany', { n: files.length });
    if (!found.length) {
      results.hidden = true;
      const exts = new Set(files.map((f) => f.name.split('.').pop().toLowerCase()));
      setStatus(status, 'error', exts.size > 1 ? t('home.dropMixed') : t('home.dropNone', { name: label }));
      return;
    }
    const heading = el('h2', { id: 'suggest-heading', tabindex: '-1' }, t('home.dropFor', { name: label }));
    results.setAttribute('aria-labelledby', 'suggest-heading');
    results.replaceChildren(
      heading,
      el(
        'ul',
        { class: 'suggest__list' },
        ...found.map((tool) =>
          el(
            'li',
            {},
            el(
              'a',
              {
                href: toolUrl(tool.id),
                class: 'suggest__link',
                onClick: async (event) => {
                  event.preventDefault();
                  await putHandoff(tool.id, files); // if storage is blocked the tool opens empty
                  location.href = toolUrl(tool.id);
                },
              },
              el('span', { class: 'suggest__name' }, name(tool.id)),
              el('span', { class: 'suggest__desc' }, t(`tools.${tool.id}.description`)),
              svgIcon(ARROW),
            ),
          ),
        ),
      ),
      el('p', { class: 'note' }, t('home.dropNote', { names: list.format(files.slice(0, 3).map((f) => f.name)) })),
    );
    results.hidden = false;
    heading.focus();
  }

  const zone = createDropZone({
    multiple: true,
    maxBytes: 100 * MB,
    label: t('home.dropTitle'),
    hint: t('home.dropHint'),
    onError: (message) => setStatus(status, 'error', message),
    onFiles: show,
  });
  dropRoot.replaceChildren(zone, status, results); // swaps the same-sized placeholder from the HTML
}

// ---------- Favourites and recently used
const personal = document.getElementById('home-personal');
if (personal) {
  function render() {
    const fav = getFavourites().filter((id) => getTool(id)?.ready);
    const recent = getRecent().filter((id) => getTool(id)?.ready);
    const card = (id, title, ids, extra) =>
      el(
        'section',
        { class: 'card category-card', 'aria-labelledby': id },
        el('h2', { id }, title),
        el('ul', { class: 'tool-list' }, ...ids.map((tool) => el('li', {}, el('a', { href: toolUrl(tool) }, name(tool))))),
        extra,
      );
    const cards = [];
    if (fav.length) cards.push(card('fav-heading', t('home.favourites'), fav));
    if (recent.length) {
      const clear = el('button', { type: 'button', class: 'btn btn--secondary btn--small' }, t('home.clearRecent'));
      clear.addEventListener('click', () => {
        clearRecent();
        render();
        document.querySelector('.hero h1')?.focus?.();
      });
      cards.push(card('recent-heading', t('home.recent'), recent, clear));
    }
    personal.replaceChildren(...cards);
    personal.hidden = cards.length === 0;
  }
  render();
}
