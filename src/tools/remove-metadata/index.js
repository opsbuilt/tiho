import { el } from '../../core/dom.js';
import { mountImageBatch } from '../../core/image-batch.js';
import { outputName } from '../../core/image-math.js';
import { getLocale } from '../../core/i18n.js';
import { stripMetadata } from './logic.js';

const TYPES = { jpeg: ['image/jpeg', 'jpg'], png: ['image/png', 'png'], webp: ['image/webp', 'webp'] };

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  const list = new Intl.ListFormat(getLocale(), { type: 'conjunction' });

  mountImageBatch(root, {
    accepts: tool.accepts,
    actionLabel: k('action'),
    zipName: 'tiho-clean-photos.zip',
    options: el('p', { class: 'note' }, k('howItWorks')),
    run: async (file) => {
      let result;
      try {
        result = stripMetadata(new Uint8Array(await file.arrayBuffer()));
      } catch (error) {
        return { ok: false, code: error.message === 'unsupported' ? 'notSupported' : 'unreadable' };
      }
      const [type, ext] = TYPES[result.format];
      const original = file.name.split('.').pop();
      if (!result.found.length) {
        return { ok: true, blob: file, name: file.name, info: k('nothingFound'), hadLocation: false };
      }
      return {
        ok: true,
        blob: new Blob([result.bytes], { type }),
        name: outputName(file.name, 'clean', original.toLowerCase() === 'jpeg' ? 'jpeg' : ext),
        info: k('found', { items: list.format(result.found.map((c) => k(c))) }),
        hadLocation: result.found.includes('location'),
      };
    },
    summary: (done) => {
      const g = done.filter((d) => d.hadLocation).length;
      return g ? k('summaryLocation', { n: done.length, g }) : k('summary', { n: done.length });
    },
  });
}
