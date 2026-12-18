// Small building blocks for calculator-style tools (no files).
import { el } from './dom.js';

let counter = 0;

/** A labelled text field for numbers. Uses a text input (not type=number) so "12,5" works. */
export function numberField(label, { value = '', placeholder = '', suffix = '', id } = {}) {
  const inputId = id ?? `num-${++counter}`;
  const input = el('input', {
    id: inputId,
    class: 'input',
    type: 'text',
    inputmode: 'decimal',
    autocomplete: 'off',
    spellcheck: 'false',
    value,
    placeholder,
  });
  const wrap = el(
    'div',
    { class: 'field field--inline' },
    el('label', { class: 'field__label', for: inputId }, label),
    suffix ? el('div', { class: 'input-affix' }, input, el('span', { class: 'input-affix__text', 'aria-hidden': 'true' }, suffix)) : input,
  );
  return { wrap, input };
}

/** A result line: label + big value. Announced politely to screen readers. */
export function resultLine(label) {
  const value = el('output', { class: 'result__value', 'aria-live': 'polite' }, '–');
  const wrap = el('div', { class: 'result' }, el('span', { class: 'result__label' }, label), value);
  return { wrap, value };
}

export function calcCard(title, ...children) {
  const headingId = `calc-${++counter}`;
  return el('section', { class: 'card calc-card', 'aria-labelledby': headingId }, el('h2', { id: headingId }, title), ...children);
}
