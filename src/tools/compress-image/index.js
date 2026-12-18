// Compress image: re-encode at a lower quality, optionally as JPG or WebP.
// If the result is not smaller, the original is kept (and we say so).
import { el } from '../../core/dom.js';
import { processImage } from '../../core/image-client.js';
import { mountImageBatch, sizeInfo } from '../../core/image-batch.js';
import { qualitySlider, formatSelect } from '../../core/image-options.js';
import { extensionForMime, mimeForName, outputName, percentSmaller } from '../../core/image-math.js';

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  const settings = { quality: 0.75, format: 'same' };
  let batch;

  const quality = qualitySlider(75, (q) => {
    settings.quality = q;
    batch.optionsChanged();
  });
  const format = formatSelect(
    k('format'),
    [
      ['same', k('formatSame')],
      ['image/jpeg', 'JPG'],
      ['image/webp', 'WebP'],
    ],
    'same',
    (value) => {
      settings.format = value;
      batch.optionsChanged();
    },
  );

  batch = mountImageBatch(root, {
    accepts: tool.accepts,
    actionLabel: k('action'),
    zipName: 'tiho-compressed.zip',
    options: el('div', { class: 'card options' }, el('div', { class: 'options-row' }, quality.wrap, format.wrap), el('p', { class: 'note' }, k('pngNote'))),
    run: async (file) => {
      const type = settings.format === 'same' ? (mimeForName(file.name) ?? 'image/jpeg') : settings.format;
      const result = await processImage(file, { type, quality: settings.quality });
      if (!result.ok) return result;
      if (result.blob.size >= file.size && type === mimeForName(file.name)) {
        return { ok: true, blob: file, name: file.name, info: k('kept'), before: file.size, after: file.size };
      }
      const percent = percentSmaller(file.size, result.blob.size);
      return {
        ok: true,
        blob: result.blob,
        name: outputName(file.name, 'compressed', extensionForMime(type)),
        info: sizeInfo(file.size, result.blob.size, percent),
        before: file.size,
        after: result.blob.size,
      };
    },
    summary: (done) => {
      const before = done.reduce((sum, d) => sum + d.before, 0);
      const after = done.reduce((sum, d) => sum + d.after, 0);
      const percent = percentSmaller(before, after);
      return percent > 0 ? k('summary', { n: done.length, percent }) : k('summaryNone');
    },
  });
}
