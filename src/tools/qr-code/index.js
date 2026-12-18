import { el, setStatus, clearStatus } from '../../core/dom.js';
import { downloadBlob } from '../../core/download.js';
import { encode, svgDocument, drawToCanvas } from './logic.js';

const SIZES = [256, 512, 1024, 2048];
const PREVIEW_PIXELS = 320;

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);

  const text = el('textarea', {
    id: 'qr-text',
    class: 'textarea textarea--short',
    placeholder: k('placeholder'),
    spellcheck: 'false',
    autocomplete: 'off',
  });
  const size = el(
    'select',
    { id: 'qr-size', class: 'select' },
    SIZES.map((px) => el('option', { value: px, selected: px === 1024 || null }, `${px} × ${px} px`)),
  );
  const canvas = el('canvas', { class: 'qr-preview__canvas', role: 'img', 'aria-label': k('preview') });
  const empty = el('p', { class: 'qr-preview__empty' }, k('empty'));
  const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const png = el('button', { type: 'button', class: 'btn btn--primary', disabled: true }, k('downloadPng'));
  const svg = el('button', { type: 'button', class: 'btn btn--secondary', disabled: true }, k('downloadSvg'));

  let matrix = null;

  function render() {
    clearStatus(status);
    const value = text.value;
    matrix = null;
    if (value.trim() === '') {
      canvas.hidden = true;
      empty.hidden = false;
    } else {
      try {
        matrix = encode(value);
        drawToCanvas(canvas, matrix, PREVIEW_PIXELS * (window.devicePixelRatio || 1));
        canvas.hidden = false;
        empty.hidden = true;
      } catch {
        canvas.hidden = true;
        empty.hidden = true;
        setStatus(status, 'error', k('tooLong'));
      }
    }
    png.disabled = svg.disabled = !matrix;
  }

  png.addEventListener('click', () => {
    if (!matrix) return;
    const out = document.createElement('canvas');
    drawToCanvas(out, matrix, Number(size.value));
    out.toBlob((blob) => {
      downloadBlob(blob, 'qr-code.png');
      setStatus(status, 'success', k('downloaded', { name: 'qr-code.png' }));
    }, 'image/png');
  });
  svg.addEventListener('click', () => {
    if (!matrix) return;
    downloadBlob(new Blob([svgDocument(matrix)], { type: 'image/svg+xml' }), 'qr-code.svg');
    setStatus(status, 'success', k('downloaded', { name: 'qr-code.svg' }));
  });

  let timer = 0;
  text.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(render, 120);
  });

  root.append(
    el(
      'div',
      { class: 'qr-layout' },
      el(
        'div',
        { class: 'card calc-card' },
        el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'qr-text' }, k('textLabel')), text),
        el('div', { class: 'field field--inline' }, el('label', { class: 'field__label', for: 'qr-size' }, k('size')), size),
        el('div', { class: 'actions' }, png, svg),
        status,
      ),
      el('div', { class: 'card qr-preview' }, canvas, empty),
    ),
  );
  render();
}
