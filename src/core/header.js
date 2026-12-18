// Behaviour for the shared header: search dialog (Ctrl K / Cmd K or "/") and theme toggle.
// The header markup itself is static HTML written by scripts/build-pages.js.
import { el, svgIcon } from './dom.js';
import { t } from './i18n.js';
import { readyTools, toolUrl } from './registry.js';
import { searchTools } from './search.js';
import { toggleTheme, currentTheme, onThemeChange } from './theme.js';

const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

function toolEntries() {
  return readyTools().map((tool) => ({
    id: tool.id,
    name: t(`tools.${tool.id}.name`),
    description: t(`tools.${tool.id}.description`),
    keywords: t(`tools.${tool.id}.keywords`),
  }));
}

function setupSearch() {
  const trigger = document.querySelector('[data-search-open]');
  if (!trigger) return;
  if (isMac) {
    const kbd = trigger.querySelector('.kbd');
    if (kbd) kbd.textContent = t('header.shortcutMac');
    trigger.setAttribute('aria-keyshortcuts', 'Meta+K');
  }

  const entries = toolEntries();
  let results = [];
  let active = 0;

  const input = el('input', {
    type: 'text',
    enterkeyhint: 'go',
    class: 'search-dialog__input',
    placeholder: t('header.searchPlaceholder'),
    'aria-label': t('header.search'),
    role: 'combobox',
    'aria-expanded': 'true',
    'aria-controls': 'search-results',
    'aria-autocomplete': 'list',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  const list = el('ul', {
    id: 'search-results',
    class: 'search-dialog__results',
    role: 'listbox',
    'aria-label': t('header.searchResultsLabel'),
  });
  const empty = el('p', { class: 'search-dialog__empty', hidden: true }, t('header.searchNoResults'));
  const closeBtn = el(
    'button',
    { type: 'button', class: 'icon-btn', 'aria-label': t('header.searchClose') },
    svgIcon(['M6 6l12 12', 'M18 6L6 18']),
  );
  const dialog = el(
    'dialog',
    { class: 'search-dialog', 'aria-label': t('header.search') },
    el('div', { class: 'search-dialog__bar' }, svgIcon(['M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14z', 'M20 20l-4-4']), input, closeBtn),
    list,
    empty,
  );
  document.body.append(dialog);

  function render() {
    results = searchTools(input.value, entries);
    active = 0;
    list.replaceChildren(
      ...results.map((entry, i) =>
        el(
          'li',
          {
            id: `search-option-${entry.id}`,
            role: 'option',
            'aria-selected': i === active ? 'true' : 'false',
          },
          el(
            'a',
            { class: 'search-result', href: toolUrl(entry.id), tabindex: '-1' },
            el('span', { class: 'search-result__name' }, entry.name),
            el('span', { class: 'search-result__desc' }, entry.description),
          ),
        ),
      ),
    );
    empty.hidden = results.length > 0;
    updateActive();
  }

  function updateActive() {
    const options = list.querySelectorAll('[role="option"]');
    options.forEach((option, i) => {
      const selected = i === active;
      option.setAttribute('aria-selected', selected ? 'true' : 'false');
      option.firstChild.setAttribute('aria-selected', selected ? 'true' : 'false');
      if (selected) {
        input.setAttribute('aria-activedescendant', option.id);
        option.scrollIntoView({ block: 'nearest' });
      }
    });
    if (!options.length) input.removeAttribute('aria-activedescendant');
  }

  function open() {
    if (dialog.open) return;
    input.value = '';
    render();
    dialog.showModal();
    input.focus();
  }

  function close() {
    dialog.close();
  }

  trigger.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && results.length) {
      e.preventDefault();
      active = (active + 1) % results.length;
      updateActive();
    } else if (e.key === 'ArrowUp' && results.length) {
      e.preventDefault();
      active = (active - 1 + results.length) % results.length;
      updateActive();
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      window.location.href = toolUrl(results[active].id);
    }
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close(); // click on the dimmed backdrop
  });
  dialog.addEventListener('close', () => trigger.focus());

  document.addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      dialog.open ? close() : open();
    } else if (e.key === '/' && !typing && !dialog.open) {
      e.preventDefault();
      open();
    }
  });
}

function setupThemeToggle() {
  const button = document.querySelector('[data-theme-toggle]');
  if (!button) return;
  const label = () =>
    button.setAttribute('aria-label', currentTheme() === 'dark' ? t('header.themeToLight') : t('header.themeToDark'));
  label();
  button.addEventListener('click', () => {
    toggleTheme();
    label();
  });
  onThemeChange(label);
}

export function setupHeader() {
  setupSearch();
  setupThemeToggle();
}
