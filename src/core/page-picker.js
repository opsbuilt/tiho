// Page selection for one-PDF tools: a ranges box ("1-3, 7") kept in sync with clickable thumbnails.
import { el } from './dom.js';
import { t } from './i18n.js';
import { createPageGrid } from './page-grid.js';
import { parsePageRanges, formatPageRanges } from './page-ranges.js';

let counter = 0;

/** createPagePicker({ count, preview, allSelected }) → { element, grid, read() → parse result, destroy } */
export function createPagePicker({ count, preview, allSelected = false }) {
  const id = `pages-${++counter}`;
  const selected = new Set(allSelected ? Array.from({ length: count }, (_, i) => i) : []);
  const buttons = [];
  const input = el('input', { id, class: 'input', type: 'text', inputmode: 'numeric', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': `${id}-hint ${id}-count` });
  const counterOut = el('output', { id: `${id}-count`, class: 'note', 'aria-live': 'polite' });

  function sync(fromInput) {
    if (!fromInput) input.value = formatPageRanges([...selected]);
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', selected.has(i) ? 'true' : 'false'));
    counterOut.textContent = t('pdf.selected', { n: selected.size, total: count });
  }

  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    const parsed = parsePageRanges(input.value, count);
    if (!parsed.ok) return; // explained when the person presses the action button
    selected.clear();
    parsed.pages.forEach((p) => selected.add(p));
    sync(true);
  });

  const grid = createPageGrid({
    count,
    preview,
    tile: (index, thumb) => {
      const button = el(
        'button',
        {
          type: 'button',
          class: 'page-pick',
          'aria-pressed': 'false',
          'aria-label': t('pdf.pageToggle', { n: index + 1 }),
          onClick: () => {
            if (selected.has(index)) selected.delete(index);
            else selected.add(index);
            sync(false);
          },
        },
        thumb,
      );
      buttons.push(button);
      return button;
    },
  });

  const small = (label, onClick) => {
    const b = el('button', { type: 'button', class: 'btn btn--secondary btn--small' }, label);
    b.addEventListener('click', onClick);
    return b;
  };
  const controls = el(
    'div',
    { class: 'card options' },
    el(
      'div',
      { class: 'field' },
      el('label', { class: 'field__label', for: id }, t('pdf.rangesLabel')),
      input,
      el('p', { id: `${id}-hint`, class: 'note' }, t('pdf.rangesHint')),
    ),
    el(
      'div',
      { class: 'toolbar' },
      small(t('pdf.all'), () => {
        for (let i = 0; i < count; i++) selected.add(i);
        sync(false);
      }),
      small(t('pdf.none'), () => {
        selected.clear();
        sync(false);
      }),
      counterOut,
    ),
  );

  sync(false);

  return {
    element: el('div', { class: 'image-work' }, controls, grid.element),
    /** → { ok: true, pages } or { ok: false, message } (and marks the box invalid) */
    read() {
      const parsed = parsePageRanges(input.value, count);
      if (parsed.ok) return parsed;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return { ok: false, message: t(`pdf.ranges.${parsed.code}`, { part: parsed.part, total: count }) };
    },
    destroy: grid.destroy,
  };
}
