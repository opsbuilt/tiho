import { el } from '../../core/dom.js';
import { mountImageBatch } from '../../core/image-batch.js';
import { formatBytes } from '../../core/i18n.js';
import { qualitySlider } from '../../core/image-options.js';
import { processImage } from '../../core/image-client.js';
import { outputName } from '../../core/image-math.js';
import { decodeHeic } from '../../core/heic-client.js';

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  const settings = { quality: 0.9 };
  const quality = qualitySlider(90, (q) => {
    settings.quality = q;
    batch.optionsChanged();
  });

  const batch = mountImageBatch(root, {
    accepts: tool.accepts,
    actionLabel: k('action'),
    zipName: 'tiho-jpg.zip',
    options: el('div', { class: 'card options' }, quality.wrap, el('p', { class: 'note' }, k('privacy'))),
    run: async (file) => {
      // Safari can read HEIC itself; other browsers use libheif.
      let result = await processImage(file, { type: 'image/jpeg', quality: settings.quality });
      if (!result.ok && result.code === 'unreadable') result = await decodeHeic(file, settings.quality);
      if (!result.ok) return result;
      return {
        ok: true,
        blob: result.blob,
        name: outputName(file.name, '', 'jpg'),
        info: `${result.width} × ${result.height} px · ${formatBytes(result.blob.size)}`,
      };
    },
    summary: (done) => k('summary', { n: done.length }),
  });
}
