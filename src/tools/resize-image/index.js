import { el, setStatus, clearStatus } from '../../core/dom.js';
import { processImage } from '../../core/image-client.js';
import { mountImageBatch } from '../../core/image-batch.js';
import { extensionForMime, mimeForName, outputName } from '../../core/image-math.js';
import { readResize } from './logic.js';

const QUALITY = 0.92; // resizing should not visibly lower quality

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  let mode = 'pixels';
  let batch;

  const field = (id, label, suffix) => {
    const input = el('input', { id, class: 'input', type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: k('auto') });
    input.addEventListener('input', () => batch.optionsChanged());
    return {
      input,
      wrap: el(
        'div',
        { class: 'field field--inline' },
        el('label', { class: 'field__label', for: id }, label),
        el('div', { class: 'input-affix' }, input, el('span', { class: 'input-affix__text', 'aria-hidden': 'true' }, suffix)),
      ),
    };
  };
  const width = field('rs-width', k('width'), 'px');
  const height = field('rs-height', k('height'), 'px');
  const percent = field('rs-percent', k('percent'), '%');
  percent.input.placeholder = '50';
  percent.input.value = '50';

  const keep = el('input', { type: 'checkbox', checked: true });
  keep.addEventListener('change', () => batch.optionsChanged());
  const pixelsBox = el(
    'div',
    { class: 'options' },
    el('div', { class: 'options-row' }, width.wrap, height.wrap),
    el('label', { class: 'check' }, keep, k('keepRatio')),
    el('p', { class: 'note' }, k('pixelsHint')),
  );
  const percentBox = el('div', { class: 'options', hidden: true }, percent.wrap);

  const modes = el(
    'fieldset',
    { class: 'fieldset fieldset--row' },
    el('legend', { class: 'field__label' }, k('modeLegend')),
    ...[
      ['pixels', k('modePixels')],
      ['percent', k('modePercent')],
    ].map(([value, label]) => {
      const radio = el('input', { type: 'radio', name: 'rs-mode', value, checked: value === mode || null });
      radio.addEventListener('change', () => {
        mode = value;
        pixelsBox.hidden = mode !== 'pixels';
        percentBox.hidden = mode !== 'percent';
        clearStatus(optionStatus);
        batch.optionsChanged();
      });
      return el('label', { class: 'check' }, radio, label);
    }),
  );
  const optionStatus = el('p', { class: 'status', role: 'alert' });

  function current() {
    return readResize({
      mode,
      width: width.input.value,
      height: height.input.value,
      percent: percent.input.value,
      keepRatio: keep.checked,
    });
  }

  batch = mountImageBatch(root, {
    accepts: tool.accepts,
    actionLabel: k('action'),
    zipName: 'tiho-resized.zip',
    options: el('div', { class: 'card options' }, modes, pixelsBox, percentBox, optionStatus),
    run: async (file) => {
      const settings = current();
      if (!settings.ok) return { ok: false, code: 'failed' };
      const type = mimeForName(file.name) ?? 'image/png';
      const result = await processImage(file, { type, quality: QUALITY, resize: settings.resize });
      if (!result.ok) return result;
      return {
        ok: true,
        blob: result.blob,
        name: outputName(file.name, `${result.width}x${result.height}`, extensionForMime(type)),
        info: k('info', { from: `${result.srcWidth} × ${result.srcHeight}`, to: `${result.width} × ${result.height}` }),
      };
    },
    summary: (done) => k('summary', { n: done.length }),
  });

  // Check the settings before the batch starts, and say what to fix.
  const action = root.querySelector('.image-work .actions .btn--primary');
  action.addEventListener(
    'click',
    (event) => {
      const settings = current();
      if (settings.ok) {
        clearStatus(optionStatus);
        return;
      }
      event.stopImmediatePropagation();
      setStatus(optionStatus, 'error', k(settings.code));
      (mode === 'percent' ? percent.input : width.input).focus();
    },
    { capture: true },
  );
}
