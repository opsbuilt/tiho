import { el, setStatus } from '../../core/dom.js';
import { mountSinglePdf } from '../../core/pdf-single.js';
import { createPagePicker } from '../../core/page-picker.js';
import { formatPageRanges } from '../../core/page-ranges.js';
import { runPdf } from '../../core/pdf-client.js';
import { zipFiles } from '../../core/zip.js';
import { downloadBlob } from '../../core/download.js';

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);

  mountSinglePdf(root, {
    accepts: tool.accepts,
    chooseLabel: k('choose'),
    anotherLabel: k('another'),
    build: ({ bytes, count, preview, base }, status) => {
      let mode = 'one';
      const picker = createPagePicker({ count, preview });
      const action = el('button', { type: 'button', class: 'btn btn--primary' }, k('action'));

      const output = el(
        'fieldset',
        { class: 'fieldset' },
        el('legend', { class: 'field__label' }, k('outputLegend')),
        ...[
          ['one', k('outputOne')],
          ['each', k('outputEach')],
        ].map(([value, label]) => {
          const radio = el('input', { type: 'radio', name: 'split-mode', value, checked: value === mode || null });
          radio.addEventListener('change', () => (mode = value));
          return el('label', { class: 'check' }, radio, label);
        }),
      );

      action.addEventListener('click', async () => {
        const parsed = picker.read();
        if (!parsed.ok) return setStatus(status, 'error', parsed.message);
        action.disabled = true;
        setStatus(status, 'success', t('pdf.working'));
        if (mode === 'one') {
          const done = await runPdf('extract', { file: bytes, pages: parsed.pages });
          action.disabled = false;
          if (!done.ok) return setStatus(status, 'error', t(`pdf.reasons.${done.code}`));
          const name = `${base}-pages-${formatPageRanges(parsed.pages).replace(/, /g, '_')}.pdf`.slice(-120);
          downloadBlob(new Blob([done.result], { type: 'application/pdf' }), name);
          setStatus(status, 'success', k('doneOne', { name, n: parsed.pages.length }));
        } else {
          const done = await runPdf('splitEach', { file: bytes, pages: parsed.pages });
          if (!done.ok) {
            action.disabled = false;
            return setStatus(status, 'error', t(`pdf.reasons.${done.code}`));
          }
          const zip = await zipFiles(done.result.map((pdf, i) => ({ name: `${base}-page-${parsed.pages[i] + 1}.pdf`, blob: new Blob([pdf]) })));
          action.disabled = false;
          downloadBlob(zip, `${base}-pages.zip`);
          setStatus(status, 'success', k('doneEach', { n: parsed.pages.length }));
        }
      });

      const element = el('div', { class: 'image-work' }, picker.element, el('div', { class: 'card options' }, output), el('div', { class: 'actions' }, action));
      return { element, destroy: picker.destroy };
    },
  });
}
