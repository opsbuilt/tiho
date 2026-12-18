import { el, setStatus } from '../../core/dom.js';
import { mountSinglePdf } from '../../core/pdf-single.js';
import { createPagePicker } from '../../core/page-picker.js';
import { formatSelect, qualitySlider } from '../../core/image-options.js';
import { zipFiles } from '../../core/zip.js';
import { downloadBlob } from '../../core/download.js';

const MAX_PIXELS = 40e6; // per page; about A4 at 600 dpi. Keeps phones from running out of memory.

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  const settings = { type: 'image/jpeg', dpi: '150', quality: 0.9 };

  mountSinglePdf(root, {
    accepts: tool.accepts,
    chooseLabel: k('choose'),
    anotherLabel: k('another'),
    build: ({ count, preview, base }, status) => {
      if (!preview) return { element: el('p', { class: 'status status--error' }, k('noPreview')) };
      const picker = createPagePicker({ count, preview, allSelected: true });

      const quality = qualitySlider(90, (q) => (settings.quality = q));
      const formats = [['image/jpeg', 'JPG'], ['image/png', 'PNG']];
      const format = formatSelect(k('format'), formats, settings.type, (value) => {
        settings.type = value;
        quality.wrap.hidden = value === 'image/png';
      });
      const resolution = formatSelect(
        k('resolution'),
        [['72', k('dpi72')], ['150', k('dpi150')], ['300', k('dpi300')]],
        settings.dpi,
        (value) => (settings.dpi = value),
      );

      const action = el('button', { type: 'button', class: 'btn btn--primary' }, k('action'));
      action.addEventListener('click', async () => {
        const parsed = picker.read();
        if (!parsed.ok) return setStatus(status, 'error', parsed.message);
        action.disabled = true;
        const ext = settings.type === 'image/png' ? 'png' : 'jpg';
        const files = [];
        let limited = false;
        try {
          for (const [i, index] of parsed.pages.entries()) {
            setStatus(status, 'success', k('progress', { i: i + 1, n: parsed.pages.length }));
            const page = await preview.renderPage(index, Number(settings.dpi), MAX_PIXELS);
            limited ||= page.limited;
            const blob = await new Promise((resolve) => page.canvas.toBlob(resolve, settings.type, settings.quality));
            page.canvas.width = page.canvas.height = 0; // free memory straight away
            if (!blob) throw new Error('failed');
            files.push({ name: `${base}-page-${index + 1}.${ext}`, blob });
          }
        } catch {
          action.disabled = false;
          return setStatus(status, 'error', t('pdf.reasons.failed'));
        }
        const note = limited ? ` ${k('limited')}` : '';
        if (files.length === 1) {
          downloadBlob(files[0].blob, files[0].name);
          setStatus(status, 'success', k('doneOne', { name: files[0].name }) + note);
        } else {
          downloadBlob(await zipFiles(files), `${base}-images.zip`);
          setStatus(status, 'success', k('doneMany', { n: files.length }) + note);
        }
        action.disabled = false;
      });

      const element = el(
        'div',
        { class: 'image-work' },
        picker.element,
        el('div', { class: 'card options' }, format.wrap, quality.wrap, resolution.wrap),
        el('div', { class: 'actions' }, action),
      );
      return { element, destroy: picker.destroy };
    },
  });
}
