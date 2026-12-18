// Shared start for one-PDF tools (Split, Rotate): drop zone → read → page count → previews.
import { el, setStatus, clearStatus } from './dom.js';
import { createDropZone } from './dropzone.js';
import { runPdf, readBytes } from './pdf-client.js';
import { openPreview } from './pdf-preview.js';
import { formatBytes, t } from './i18n.js';
import { MB } from './files.js';

export const MAX_PDF_BYTES = 100 * MB;

/**
 * mountSinglePdf(root, { accepts, chooseLabel, anotherLabel, build(pdf, status) → { element, destroy? } })
 * pdf = { file, bytes, count, preview, base }  (base = file name without .pdf)
 */
export function mountSinglePdf(root, { accepts, chooseLabel, anotherLabel, build }) {
  const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const info = el('p', { class: 'pdf-info' });
  const another = el('button', { type: 'button', class: 'btn btn--secondary' }, anotherLabel);
  const body = el('div', { class: 'image-work' });
  const editor = el('div', { class: 'image-work', hidden: true }, info, body, el('div', { class: 'actions' }, another));
  let current = null;

  const dropzone = createDropZone({
    accepts,
    maxBytes: MAX_PDF_BYTES,
    label: chooseLabel,
    onError: (message) => setStatus(status, 'error', message),
    onFiles: ([file]) => load(file),
  });

  async function load(file) {
    clearStatus(status);
    setStatus(status, 'success', t('pdf.loadingPages'));
    const bytes = await readBytes(file);
    const counted = await runPdf('count', { file: bytes });
    if (!counted.ok) {
      setStatus(status, 'error', t(`pdf.reasons.${counted.code}`));
      return;
    }
    clearStatus(status);
    const preview = await openPreview(bytes);
    if (!preview) setStatus(status, 'success', t('pdf.previewFailed'));
    const count = counted.result;
    info.textContent = `${file.name} · ${count === 1 ? t('pdf.page1') : t('pdf.pages', { n: count })} · ${formatBytes(file.size)}`;
    current = build({ file, bytes, count, preview, base: file.name.replace(/\.pdf$/i, '') }, status);
    body.replaceChildren(current.element);
    dropzone.hidden = true;
    editor.hidden = false;
    info.setAttribute('tabindex', '-1');
    info.focus();
  }

  another.addEventListener('click', () => {
    current?.destroy?.();
    current = null;
    body.replaceChildren();
    clearStatus(status);
    editor.hidden = true;
    dropzone.hidden = false;
    dropzone.querySelector('button')?.focus();
  });

  root.append(dropzone, editor, status);
}
