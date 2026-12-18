import { el, setStatus, clearStatus } from '../../core/dom.js';
import { createDropZone } from '../../core/dropzone.js';
import { runPdf, readBytes } from '../../core/pdf-client.js';
import { MAX_PDF_BYTES } from '../../core/pdf-single.js';
import { percentSmaller } from '../../core/image-math.js';
import { downloadBlob } from '../../core/download.js';
import { formatBytes } from '../../core/i18n.js';

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  let file = null;
  let level = 'recommended';

  const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const info = el('p', { class: 'pdf-info', tabindex: '-1' });
  const action = el('button', { type: 'button', class: 'btn btn--primary' }, k('action'));
  const another = el('button', { type: 'button', class: 'btn btn--secondary' }, k('another'));
  const result = el('div', { class: 'card result-card', hidden: true });

  const levels = el(
    'fieldset',
    { class: 'fieldset' },
    el('legend', { class: 'field__label' }, k('level')),
    ...['light', 'recommended', 'strong'].map((value) => {
      const radio = el('input', { type: 'radio', name: 'cp-level', value, checked: value === level || null });
      radio.addEventListener('change', () => {
        level = value;
        result.hidden = true;
      });
      return el('label', { class: 'check check--stacked' }, radio, el('span', {}, el('strong', {}, k(`level_${value}`)), el('span', { class: 'note' }, k(`level_${value}_hint`))));
    }),
  );

  const editor = el(
    'div',
    { class: 'image-work', hidden: true },
    info,
    el('div', { class: 'card options' }, levels, el('p', { class: 'note' }, k('howItWorks'))),
    el('div', { class: 'actions' }, action, another),
    result,
  );

  const dropzone = createDropZone({
    accepts: tool.accepts,
    maxBytes: MAX_PDF_BYTES,
    label: k('choose'),
    onError: (message) => setStatus(status, 'error', message),
    onFiles: ([chosen]) => {
      clearStatus(status);
      file = chosen;
      info.textContent = `${chosen.name} · ${formatBytes(chosen.size)}`;
      result.hidden = true;
      dropzone.hidden = true;
      editor.hidden = false;
      info.focus();
    },
  });

  action.addEventListener('click', async () => {
    action.disabled = true;
    result.hidden = true;
    setStatus(status, 'success', k('working'));
    const done = await runPdf('compress', { file: await readBytes(file), level });
    action.disabled = false;
    if (!done.ok) return setStatus(status, 'error', t(`pdf.reasons.${done.code}`));
    const { bytes, before, after, images, changed } = done.result;
    if (after >= before * 0.97) {
      setStatus(status, 'success', images ? k('noGainImages') : k('noGainText'));
      return;
    }
    const name = file.name.replace(/\.pdf$/i, '') + '-compressed.pdf';
    const blob = new Blob([bytes], { type: 'application/pdf' });
    setStatus(
      status,
      'success',
      k('done', { before: formatBytes(before), after: formatBytes(after), percent: percentSmaller(before, after), n: changed }),
    );
    const download = el('button', { type: 'button', class: 'btn btn--primary' }, t('pdf.download', { name }));
    download.addEventListener('click', () => downloadBlob(blob, name));
    result.replaceChildren(download);
    result.hidden = false;
    download.focus();
  });

  another.addEventListener('click', () => {
    file = null;
    clearStatus(status);
    editor.hidden = true;
    dropzone.hidden = false;
    dropzone.querySelector('button')?.focus();
  });

  root.append(dropzone, editor, status);
}
