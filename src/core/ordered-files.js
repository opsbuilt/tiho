// A file list the person can reorder: drag rows (mouse), or use the up/down buttons (touch, keyboard).
import { el, svgIcon } from './dom.js';
import { t, formatBytes } from './i18n.js';
import { moveItem } from './page-ranges.js';

const UP = ['M12 19V5', 'M6 11l6-6 6 6'];
const DOWN = ['M12 5v14', 'M6 13l6 6 6-6'];
const CLOSE = ['M6 6l12 12', 'M18 6L6 18'];

/**
 * createOrderedFiles({ thumbnail?: (file) => url | null, describe?: async (entry) => string, onChange })
 * entry = { file, id, note, data }  (data: free slot for the tool, e.g. cached bytes)
 */
export function createOrderedFiles({ thumbnail, describe, onChange }) {
  let entries = [];
  let nextId = 1;
  const list = el('ol', { class: 'file-list file-list--ordered', 'aria-label': t('pdf.listLabel') });
  let dragId = null;

  function render(focusId, focusAction) {
    list.replaceChildren(
      ...entries.map((entry, index) => {
        const name = entry.file.name;
        const button = (action, icon, label, disabled) =>
          el(
            'button',
            {
              type: 'button',
              class: 'icon-btn',
              'aria-label': label,
              disabled: disabled || null,
              dataset: { action },
              onClick: () => {
                if (action === 'up') entries = moveItem(entries, index, index - 1);
                if (action === 'down') entries = moveItem(entries, index, index + 1);
                if (action === 'remove') {
                  if (entry.url) URL.revokeObjectURL(entry.url);
                  entries = entries.filter((e) => e !== entry);
                }
                render(action === 'remove' ? null : entry.id, action);
                onChange?.(entries);
              },
            },
            svgIcon(icon),
          );
        const row = el(
          'li',
          { class: 'file-row file-row--ordered', draggable: 'true', dataset: { id: entry.id } },
          entry.url
            ? el('img', { class: 'file-row__thumb', src: entry.url, alt: '', loading: 'lazy', decoding: 'async' })
            : el('span', { class: 'file-row__thumb file-row__thumb--doc', 'aria-hidden': 'true' }, String(index + 1)),
          el(
            'div',
            { class: 'file-row__text' },
            el('span', { class: 'file-row__name' }, name),
            el('span', { class: entry.error ? 'file-row__error' : 'file-row__info' }, entry.note ?? formatBytes(entry.file.size)),
          ),
          el(
            'div',
            { class: 'file-row__buttons' },
            button('up', UP, t('pdf.moveUp', { name }), index === 0),
            button('down', DOWN, t('pdf.moveDown', { name }), index === entries.length - 1),
            button('remove', CLOSE, t('pdf.remove', { name })),
          ),
        );
        row.addEventListener('dragstart', (event) => {
          dragId = entry.id;
          row.classList.add('is-dragging');
          event.dataTransfer.effectAllowed = 'move';
        });
        row.addEventListener('dragend', () => {
          dragId = null;
          row.classList.remove('is-dragging');
        });
        row.addEventListener('dragover', (event) => {
          if (dragId === null || dragId === entry.id) return;
          event.preventDefault();
          const from = entries.findIndex((e) => e.id === dragId);
          entries = moveItem(entries, from, index);
          render();
          onChange?.(entries);
        });
        return row;
      }),
    );
    if (focusId) {
      const row = list.querySelector(`[data-id="${focusId}"]`);
      const target = row?.querySelector(`[data-action="${focusAction}"]:not([disabled])`) ?? row?.querySelector('button:not([disabled])');
      target?.focus();
    }
  }

  return {
    element: list,
    async add(files) {
      const added = files.map((file) => ({ file, id: nextId++, url: thumbnail?.(file) ?? null, note: null, error: false, data: null }));
      entries = entries.concat(added);
      render();
      onChange?.(entries);
      if (describe) {
        for (const entry of added) {
          const result = await describe(entry);
          if (result) {
            entry.note = result.text;
            entry.error = result.error ?? false;
            render();
            onChange?.(entries);
          }
        }
      }
    },
    entries: () => entries,
    clear() {
      entries.forEach((e) => e.url && URL.revokeObjectURL(e.url));
      entries = [];
      render();
      onChange?.(entries);
    },
  };
}
