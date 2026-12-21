// Option controls shared by the image tools.
import { el } from './dom.js';
import { t, formatPercent } from './i18n.js';

let counter = 0;

/** Quality slider 10–100 %. onChange(valueBetween0and1) */
export function qualitySlider(initial, onChange) {
  const id = `quality-${++counter}`;
  const value = el('span', { class: 'range-value' }, formatPercent(initial));
  const range = el('input', { id, class: 'range', type: 'range', min: 10, max: 100, step: 5, value: initial });
  range.addEventListener('input', () => {
    value.textContent = formatPercent(range.value);
    onChange(Number(range.value) / 100);
  });
  const wrap = el(
    'div',
    { class: 'field' },
    el('div', { class: 'range-head' }, el('label', { class: 'field__label', for: id }, t('images.quality')), value),
    range,
    el('p', { class: 'note' }, t('images.qualityHint')),
  );
  return { wrap, range };
}

/** Select for output format. choices: [['same', label], ['image/jpeg', 'JPG'], ...] */
export function formatSelect(label, choices, initial, onChange) {
  const id = `format-${++counter}`;
  const select = el(
    'select',
    { id, class: 'select' },
    choices.map(([value, text]) => el('option', { value, selected: value === initial || null }, text)),
  );
  select.addEventListener('change', () => onChange(select.value));
  return { wrap: el('div', { class: 'field field--inline' }, el('label', { class: 'field__label', for: id }, label), select), select };
}
