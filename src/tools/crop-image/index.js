import { el, setStatus, clearStatus } from '../../core/dom.js';
import { createDropZone } from '../../core/dropzone.js';
import { processImage } from '../../core/image-client.js';
import { MAX_IMAGE_BYTES } from '../../core/image-batch.js';
import { downloadBlob } from '../../core/download.js';
import { centeredRect, dragRect, extensionForMime, mimeForName, outputName } from '../../core/image-math.js';
import { RATIOS, resolveRatio, nudge } from './logic.js';

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);

  let file = null;
  let url = null;
  let natural = { w: 0, h: 0 };
  let rect = null;
  let ratioKey = 'free';

  const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const img = el('img', { class: 'crop-stage__img', alt: '', draggable: 'false' });
  const handles = ['nw', 'ne', 'sw', 'se'].map((corner) =>
    el('span', { class: `crop-handle crop-handle--${corner}`, dataset: { handle: corner }, 'aria-hidden': 'true' }),
  );
  const box = el(
    'div',
    { class: 'crop-box', tabindex: '0', role: 'group', 'aria-label': k('areaLabel'), dataset: { handle: 'move' } },
    ...handles,
  );
  const stage = el('div', { class: 'crop-stage' }, img, box);
  const size = el('output', { class: 'crop-size', 'aria-live': 'polite' });
  const chips = el('div', { class: 'choice-row', role: 'group', 'aria-labelledby': 'crop-ratio-label' });
  const action = el('button', { type: 'button', class: 'btn btn--primary' }, k('action'));
  const another = el('button', { type: 'button', class: 'btn btn--secondary' }, k('another'));

  const editor = el(
    'div',
    { class: 'crop-editor', hidden: true },
    el('div', { class: 'crop-frame' }, stage),
    el(
      'div',
      { class: 'card options' },
      el('div', { class: 'field' }, el('span', { id: 'crop-ratio-label', class: 'field__label' }, k('ratio')), chips),
      el('div', { class: 'range-head' }, el('span', { class: 'field__label' }, k('sizeLabel')), size),
    ),
    el('div', { class: 'actions' }, action, another),
  );

  const dropzone = createDropZone({
    accepts: tool.accepts,
    maxBytes: MAX_IMAGE_BYTES,
    label: k('choose'),
    onError: (message) => setStatus(status, 'error', message),
    onFiles: ([chosen]) => load(chosen),
  });

  /** The largest box of the chosen shape, shrunk to 90% so the handles sit inside the picture. */
  function startRect() {
    const full = centeredRect(natural.w, natural.h, ratio());
    const width = Math.max(1, Math.round(full.width * 0.9));
    const height = Math.max(1, Math.round(full.height * 0.9));
    return { x: Math.round((natural.w - width) / 2), y: Math.round((natural.h - height) / 2), width, height };
  }

  function ratio() {
    return resolveRatio(RATIOS.find(([key]) => key === ratioKey)[1], natural.w, natural.h);
  }

  function renderChips() {
    chips.replaceChildren(
      ...RATIOS.map(([key]) =>
        el(
          'button',
          {
            type: 'button',
            class: 'chip',
            'aria-pressed': key === ratioKey ? 'true' : 'false',
            onClick: () => {
              ratioKey = key;
              rect = startRect();
              renderChips();
              draw();
            },
          },
          key === 'free' ? k('free') : key === 'original' ? k('original') : key,
        ),
      ),
    );
  }

  function draw() {
    box.style.left = `${(rect.x / natural.w) * 100}%`;
    box.style.top = `${(rect.y / natural.h) * 100}%`;
    box.style.width = `${(rect.width / natural.w) * 100}%`;
    box.style.height = `${(rect.height / natural.h) * 100}%`;
    size.textContent = k('size', { w: rect.width, h: rect.height });
  }

  function load(chosen) {
    clearStatus(status);
    if (url) URL.revokeObjectURL(url);
    file = chosen;
    url = URL.createObjectURL(chosen);
    img.onload = () => {
      natural = { w: img.naturalWidth, h: img.naturalHeight };
      ratioKey = 'free';
      rect = startRect();
      renderChips();
      draw();
      dropzone.hidden = true;
      editor.hidden = false;
      box.focus();
    };
    img.onerror = () => setStatus(status, 'error', t('images.reasons.unreadable'));
    img.src = url;
  }

  // Dragging with mouse, pen or finger.
  let drag = null;
  stage.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('[data-handle]')?.dataset.handle;
    if (!handle) return;
    event.preventDefault();
    try {
      stage.setPointerCapture(event.pointerId);
    } catch {
      // Some browsers refuse capture for synthetic or pen events: dragging still works.
    }
    drag = { handle, startX: event.clientX, startY: event.clientY, start: { ...rect }, scale: natural.w / img.clientWidth };
  });
  stage.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const dx = (event.clientX - drag.startX) * drag.scale;
    const dy = (event.clientY - drag.startY) * drag.scale;
    rect = dragRect(drag.start, drag.handle, dx, dy, natural.w, natural.h, ratio());
    draw();
  });
  const endDrag = () => (drag = null);
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  // Keyboard.
  box.addEventListener('keydown', (event) => {
    const next = nudge(rect, event.key, event.shiftKey, natural.w, natural.h, ratio());
    if (!next) return;
    event.preventDefault();
    rect = next;
    draw();
  });

  action.addEventListener('click', async () => {
    action.disabled = true;
    const type = mimeForName(file.name) ?? 'image/png';
    const result = await processImage(file, { type, quality: 0.92, crop: rect });
    action.disabled = false;
    if (!result.ok) {
      setStatus(status, 'error', t(`images.reasons.${result.code}`));
      return;
    }
    const name = outputName(file.name, 'cropped', extensionForMime(type));
    downloadBlob(result.blob, name);
    setStatus(status, 'success', k('done', { name, w: result.width, h: result.height }));
  });

  another.addEventListener('click', () => {
    if (url) URL.revokeObjectURL(url);
    url = null;
    file = null;
    clearStatus(status);
    editor.hidden = true;
    dropzone.hidden = false;
    dropzone.querySelector('button')?.focus();
  });

  root.append(dropzone, editor, status);
}
