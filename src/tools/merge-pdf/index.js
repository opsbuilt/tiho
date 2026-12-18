import { el, setStatus, clearStatus } from '../../core/dom.js';
import { createDropZone } from '../../core/dropzone.js';
import { createOrderedFiles } from '../../core/ordered-files.js';
import { runPdf, readBytes } from '../../core/pdf-client.js';
import { downloadBlob } from '../../core/download.js';
import { formatBytes } from '../../core/i18n.js';
import { MB } from '../../core/files.js';

export const MAX_PDF_BYTES = 100 * MB;
const MAX_FILES = 50;

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const action = el('button', { type: 'button', class: 'btn btn--primary' }, k('action'));
  const clear = el('button', { type: 'button', class: 'btn btn--secondary' }, t('images.clear'));
  const result = el('div', { class: 'card result-card', hidden: true });

  const files = createOrderedFiles({
    describe: async (entry) => {
      entry.data = await readBytes(entry.file);
      const count = await runPdf('count', { file: entry.data });
      if (!count.ok) {
        entry.data = null;
        return { text: t(`pdf.reasons.${count.code}`), error: true };
      }
      entry.pages = count.result;
      return { text: `${count.result === 1 ? t('pdf.page1') : t('pdf.pages', { n: count.result })} · ${formatBytes(entry.file.size)}` };
    },
    onChange: (entries) => {
      result.hidden = true;
      work.hidden = entries.length === 0;
    },
  });

  const work = el('div', { class: 'image-work', hidden: true }, files.element, el('div', { class: 'actions' }, action, clear));

  const dropzone = createDropZone({
    accepts: tool.accepts,
    multiple: true,
    maxBytes: MAX_PDF_BYTES,
    onError: (message) => setStatus(status, 'error', message),
    onFiles: (chosen) => {
      clearStatus(status);
      const room = MAX_FILES - files.entries().length;
      if (chosen.length > room) setStatus(status, 'error', t('pdf.maxFiles', { n: MAX_FILES }));
      files.add(chosen.slice(0, Math.max(0, room)));
    },
  });

  action.addEventListener('click', async () => {
    const entries = files.entries();
    const usable = entries.filter((e) => e.data);
    if (entries.some((e) => !e.data && !e.error)) {
      setStatus(status, 'error', t('pdf.stillReading'));
      return;
    }
    if (usable.length < 2) {
      setStatus(status, 'error', k('needTwo'));
      return;
    }
    action.disabled = true;
    setStatus(status, 'success', t('pdf.working'));
    const merged = await runPdf('merge', { files: usable.map((e) => e.data) });
    action.disabled = false;
    if (!merged.ok) {
      setStatus(status, 'error', t(`pdf.reasons.${merged.code}`));
      return;
    }
    const blob = new Blob([merged.result], { type: 'application/pdf' });
    const pages = usable.reduce((sum, e) => sum + e.pages, 0);
    const skipped = entries.length - usable.length;
    setStatus(
      status,
      'success',
      k('done', { files: usable.length, pages, size: formatBytes(blob.size) }) + (skipped ? ` ${k('skipped', { n: skipped })}` : ''),
    );
    const download = el('button', { type: 'button', class: 'btn btn--primary' }, t('pdf.download', { name: 'merged.pdf' }));
    download.addEventListener('click', () => downloadBlob(blob, 'merged.pdf'));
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
