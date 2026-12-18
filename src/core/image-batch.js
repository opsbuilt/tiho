// Shared page for image tools that work on a list of files:
// drop zone → file list with thumbnails → tool options → action button → results with downloads.
import { el, svgIcon, setStatus, clearStatus } from './dom.js';
import { t, formatBytes } from './i18n.js';
import { createDropZone } from './dropzone.js';
import { MB } from './files.js';
import { downloadBlob } from './download.js';
import { zipFiles } from './zip.js';

export const MAX_FILES = 20;
export const MAX_IMAGE_BYTES = 50 * MB;

/**
 * mountImageBatch(root, {
 *   accepts, actionLabel, options (Node or null), zipName,
 *   run: async (file) => ({ ok: true, blob, name, info }) | ({ ok: false, code }),
 *   summary: (results) => string   // results = successful run() outputs with the original file
 * })
 */
export function mountImageBatch(root, { accepts, actionLabel, options, zipName = 'tiho-images.zip', run, summary }) {
  let items = []; // { file, url, row, result }

  const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const list = el('ul', { class: 'file-list', 'aria-label': t('images.listLabel') });
  const action = el('button', { type: 'button', class: 'btn btn--primary' }, actionLabel);
  const clear = el('button', { type: 'button', class: 'btn btn--secondary' }, t('images.clear'));
  const downloadAll = el('button', { type: 'button', class: 'btn btn--primary', hidden: true }, t('images.downloadAll'));
  const workArea = el('div', { class: 'image-work', hidden: true });

  const dropzone = createDropZone({
    accepts,
    multiple: true,
    maxBytes: MAX_IMAGE_BYTES,
    onError: (message) => setStatus(status, 'error', message),
    onFiles: (files) => {
      clearStatus(status);
      const room = MAX_FILES - items.length;
      if (files.length > room) setStatus(status, 'error', t('images.maxFiles', { n: MAX_FILES }));
      files.slice(0, Math.max(0, room)).forEach(addItem);
      refresh();
    },
  });

  function addItem(file) {
    const url = URL.createObjectURL(file);
    const info = el('span', { class: 'file-row__info' }, formatBytes(file.size));
    const result = el('div', { class: 'file-row__result' });
    const remove = el(
      'button',
      { type: 'button', class: 'icon-btn icon-btn--small', 'aria-label': t('images.remove', { name: file.name }) },
      svgIcon(['M6 6l12 12', 'M18 6L6 18']),
    );
    const row = el(
      'li',
      { class: 'file-row' },
      el('img', { class: 'file-row__thumb', src: url, alt: '', loading: 'lazy', decoding: 'async' }),
      el('div', { class: 'file-row__text' }, el('span', { class: 'file-row__name' }, file.name), info),
      result,
      remove,
    );
    const item = { file, url, row, info, result, output: null };
    remove.addEventListener('click', () => {
      URL.revokeObjectURL(url);
      items = items.filter((i) => i !== item);
      row.remove();
      refresh();
      action.focus();
    });
    items.push(item);
    list.append(row);
  }

  function resetResults() {
    for (const item of items) {
      item.output = null;
      item.result.replaceChildren();
    }
    downloadAll.hidden = true;
  }

  function refresh() {
    workArea.hidden = items.length === 0;
    action.disabled = items.length === 0;
    resetResults();
  }

  action.addEventListener('click', async () => {
    resetResults();
    action.disabled = clear.disabled = true;
    const done = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      setStatus(status, 'success', t('images.working', { done: i + 1, total: items.length }));
      item.result.replaceChildren(el('span', { class: 'file-row__busy' }, t('images.busy')));
      let output;
      try {
        output = await run(item.file);
      } catch {
        output = { ok: false, code: 'failed' };
      }
      if (output.ok) {
        item.output = output;
        done.push({ ...output, file: item.file });
        const download = el(
          'button',
          { type: 'button', class: 'btn btn--secondary btn--small', 'aria-label': t('images.downloadName', { name: output.name }) },
          t('images.download'),
        );
        download.addEventListener('click', () => downloadBlob(output.blob, output.name));
        item.result.replaceChildren(el('span', { class: 'file-row__outcome' }, output.info), download);
      } else {
        item.result.replaceChildren(
          el('span', { class: 'file-row__error' }, t(`images.reasons.${output.code}`) ?? t('images.reasons.failed')),
        );
      }
    }
    action.disabled = clear.disabled = false;
    const failed = items.length - done.length;
    if (!done.length) {
      setStatus(status, 'error', t('images.noneDone'));
    } else {
      const text = summary(done) + (failed ? ` ${t('images.someFailed', { n: failed })}` : '');
      setStatus(status, 'success', text);
    }
    downloadAll.hidden = done.length < 2;
    if (done.length === 1) done[0] && list.querySelector('.file-row__result .btn')?.focus();
    else if (done.length > 1) downloadAll.focus();
  });

  downloadAll.addEventListener('click', async () => {
    const files = items.filter((i) => i.output).map((i) => ({ name: i.output.name, blob: i.output.blob }));
    downloadBlob(await zipFiles(files), zipName);
  });

  clear.addEventListener('click', () => {
    items.forEach((i) => URL.revokeObjectURL(i.url));
    items = [];
    list.replaceChildren();
    clearStatus(status);
    refresh();
  });

  workArea.append(list, options ?? '', el('div', { class: 'actions' }, action, downloadAll, clear));
  root.append(dropzone, status, workArea);
  refresh();

  return {
    /** Call when an option changes: old results no longer match the options. */
    optionsChanged() {
      resetResults();
      clearStatus(status);
    },
  };
}

/** "1.2 MB → 430 KB · 64% smaller" */
export function sizeInfo(before, after, percent) {
  const change =
    percent > 0
      ? t('images.smaller', { n: percent })
      : percent < 0
        ? t('images.larger', { n: -percent })
        : t('images.sameSize');
  return `${formatBytes(before)} → ${formatBytes(after)} · ${change}`;
}
