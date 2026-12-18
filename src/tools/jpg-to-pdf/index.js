import { el, setStatus, clearStatus } from '../../core/dom.js';
import { createDropZone } from '../../core/dropzone.js';
import { createOrderedFiles } from '../../core/ordered-files.js';
import { runPdf, readBytes } from '../../core/pdf-client.js';
import { processImage } from '../../core/image-client.js';
import { MAX_IMAGE_BYTES } from '../../core/image-batch.js';
import { formatSelect } from '../../core/image-options.js';
import { mimeForName } from '../../core/image-math.js';
import { downloadBlob } from '../../core/download.js';
import { formatBytes } from '../../core/i18n.js';
import { MARGINS, jpegOrientation, preparation } from './logic.js';

const MAX_FILES = 50;

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  const settings = { pageSize: 'a4', margin: 'small' };

  const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const action = el('button', { type: 'button', class: 'btn btn--primary' }, k('action'));
  const clear = el('button', { type: 'button', class: 'btn btn--secondary' }, t('images.clear'));
  const result = el('div', { class: 'card result-card', hidden: true });

  const files = createOrderedFiles({
    thumbnail: (file) => URL.createObjectURL(file),
    onChange: (entries) => {
      result.hidden = true;
      work.hidden = entries.length === 0;
    },
  });

  const pageSize = formatSelect(
    k('pageSize'),
    [['a4', k('sizeA4')], ['letter', k('sizeLetter')], ['fit', k('sizeFit')]],
    settings.pageSize,
    (value) => (settings.pageSize = value),
  );
  const margin = formatSelect(
    k('margin'),
    [['none', k('marginNone')], ['small', k('marginSmall')], ['large', k('marginLarge')]],
    settings.margin,
    (value) => (settings.margin = value),
  );

  const work = el(
    'div',
    { class: 'image-work', hidden: true },
    files.element,
    el('div', { class: 'card options' }, pageSize.wrap, margin.wrap),
    el('div', { class: 'actions' }, action, clear),
  );

  const dropzone = createDropZone({
    accepts: tool.accepts,
    multiple: true,
    maxBytes: MAX_IMAGE_BYTES,
    onError: (message) => setStatus(status, 'error', message),
    onFiles: (chosen) => {
      clearStatus(status);
      const room = MAX_FILES - files.entries().length;
      if (chosen.length > room) setStatus(status, 'error', t('pdf.maxFiles', { n: MAX_FILES }));
      files.add(chosen.slice(0, Math.max(0, room)));
    },
  });

  /** Bytes the PDF can hold: JPG or PNG, upright. */
  async function prepare(file) {
    const type = mimeForName(file.name) ?? file.type;
    const bytes = await readBytes(file);
    const orientation = type === 'image/jpeg' ? jpegOrientation(bytes) : 1;
    if (preparation(type, orientation) === 'as-is') return { ok: true, image: { bytes, type } };
    const redrawn = await processImage(file, { type: 'image/jpeg', quality: 0.92 });
    if (!redrawn.ok) return redrawn;
    return { ok: true, image: { bytes: await readBytes(redrawn.blob), type: 'image/jpeg' } };
  }

  action.addEventListener('click', async () => {
    const entries = files.entries();
    if (!entries.length) {
      setStatus(status, 'error', k('needOne'));
      return;
    }
    action.disabled = true;
    setStatus(status, 'success', t('pdf.working'));
    const images = [];
    for (const entry of entries) {
      const prepared = await prepare(entry.file);
      if (!prepared.ok) {
        action.disabled = false;
        setStatus(status, 'error', `${entry.file.name}: ${t(`pdf.reasons.${prepared.code}`)}`);
        return;
      }
      images.push(prepared.image);
    }
    const made = await runPdf('images', { images, options: { pageSize: settings.pageSize, margin: MARGINS[settings.margin] } });
    action.disabled = false;
    if (!made.ok) {
      setStatus(status, 'error', t(`pdf.reasons.${made.code}`));
      return;
    }
    const blob = new Blob([made.result], { type: 'application/pdf' });
    const name = entries.length === 1 ? entries[0].file.name.replace(/\.[^.]+$/, '') + '.pdf' : k('fileName');
    setStatus(status, 'success', k('done', { n: entries.length, size: formatBytes(blob.size) }));
    const download = el('button', { type: 'button', class: 'btn btn--primary' }, t('pdf.download', { name }));
    download.addEventListener('click', () => downloadBlob(blob, name));
    result.replaceChildren(download);
    result.hidden = false;
    download.focus();
  });

  clear.addEventListener('click', () => {
    files.clear();
    clearStatus(status);
  });

  root.append(dropzone, status, work, result);
}
