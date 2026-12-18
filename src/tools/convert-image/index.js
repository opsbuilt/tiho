import { el } from '../../core/dom.js';
import { processImage } from '../../core/image-client.js';
import { mountImageBatch } from '../../core/image-batch.js';
import { qualitySlider } from '../../core/image-options.js';
import { outputName, MIME } from '../../core/image-math.js';

/** Safari cannot save WebP from a canvas: check once, then hide that option. */
function canWriteWebp() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  return canvas.toDataURL('image/webp').startsWith('data:image/webp');
}

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  const targets = [
    ['jpg', 'JPG'],
    ['png', 'PNG'],
    ...(canWriteWebp() ? [['webp', 'WebP']] : []),
  ];
  const settings = { ext: 'jpg', quality: 0.9 };
  const label = (ext) => targets.find(([e]) => e === ext)[1];
  let batch;

  const quality = qualitySlider(90, (q) => {
    settings.quality = q;
    batch.optionsChanged();
  });
  const jpgNote = el('p', { class: 'note' }, k('jpgNote'));

  function update() {
    quality.wrap.hidden = settings.ext === 'png';
    jpgNote.hidden = settings.ext !== 'jpg';
  }

  const choices = el(
    'fieldset',
    { class: 'fieldset fieldset--row' },
    el('legend', { class: 'field__label' }, k('to')),
    ...targets.map(([ext, label]) => {
      const radio = el('input', { type: 'radio', name: 'cv-to', value: ext, checked: ext === settings.ext || null });
      radio.addEventListener('change', () => {
        settings.ext = ext;
        update();
        batch.optionsChanged();
      });
      return el('label', { class: 'check' }, radio, label);
    }),
  );

  batch = mountImageBatch(root, {
    accepts: tool.accepts,
    actionLabel: k('action'),
    zipName: 'tiho-converted.zip',
    options: el('div', { class: 'card options' }, choices, quality.wrap, jpgNote),
    run: async (file) => {
      const result = await processImage(file, { type: MIME[settings.ext], quality: settings.quality });
      if (!result.ok) return result;
      return {
        ok: true,
        blob: result.blob,
        name: outputName(file.name, '', settings.ext),
        info: `${label(settings.ext)} · ${result.width} × ${result.height} px`,
      };
    },
    summary: (done) => k('summary', { n: done.length, format: label(settings.ext) }),
  });
  update();
}
