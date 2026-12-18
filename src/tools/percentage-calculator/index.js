import { el } from '../../core/dom.js';
import { getLocale } from '../../core/i18n.js';
import { parseDecimal, formatDecimal } from '../../core/numbers.js';
import { numberField, resultLine, calcCard } from '../../core/calc-ui.js';
import { percentOf, whatPercent, percentChange, addPercent, subtractPercent } from './logic.js';

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  const fmt = (n) => formatDecimal(n, getLocale());

  /** Wires inputs to a compute function that returns [[outputNode, text], ...]. */
  function wire(inputs, outputs, compute) {
    const run = () => {
      const raw = inputs.map((i) => i.value.trim());
      if (raw.some((v) => v === '')) {
        outputs.forEach((o) => show(o, '–'));
        return;
      }
      const nums = raw.map(parseDecimal);
      if (nums.some(Number.isNaN)) {
        outputs.forEach((o) => show(o, k('notANumber'), true));
        return;
      }
      compute(...nums).forEach(([o, text]) => show(o, text, text === k('undefined')));
    };
    inputs.forEach((i) => i.addEventListener('input', run));
    run();
  }

  function show(output, text, isError = false) {
    output.textContent = text;
    output.classList.toggle('is-error', isError);
  }

  const safe = (n, render) => (Number.isFinite(n) ? render(n) : k('undefined'));

  // 1. What is p% of y?
  const a1 = numberField(k('percent'), { suffix: '%', placeholder: '15' });
  const a2 = numberField(k('of'), { placeholder: '80' });
  const aOut = resultLine(k('result'));
  wire([a1.input, a2.input], [aOut.value], (p, y) => [[aOut.value, fmt(percentOf(p, y))]]);

  // 2. x is what % of y?
  const b1 = numberField(k('value'), { placeholder: '12' });
  const b2 = numberField(k('total'), { placeholder: '80' });
  const bOut = resultLine(k('percentResult'));
  wire([b1.input, b2.input], [bOut.value], (x, y) => [[bOut.value, safe(whatPercent(x, y), (n) => `${fmt(n)}%`)]]);

  // 3. % change from a to b
  const c1 = numberField(k('from'), { placeholder: '80' });
  const c2 = numberField(k('to'), { placeholder: '100' });
  const cOut = resultLine(k('change'));
  wire([c1.input, c2.input], [cOut.value], (from, to) => [
    [
      cOut.value,
      safe(percentChange(from, to), (n) =>
        n === 0 ? k('noChange') : n > 0 ? k('increase', { n: fmt(n) }) : k('decrease', { n: fmt(-n) }),
      ),
    ],
  ]);

  // 4. Add or subtract p%
  const d1 = numberField(k('amount'), { placeholder: '200' });
  const d2 = numberField(k('percent'), { suffix: '%', placeholder: '10' });
  const dPlus = resultLine(k('plus'));
  const dMinus = resultLine(k('minus'));
  wire([d1.input, d2.input], [dPlus.value, dMinus.value], (y, p) => [
    [dPlus.value, fmt(addPercent(y, p))],
    [dMinus.value, fmt(subtractPercent(y, p))],
  ]);

  root.append(
    el(
      'div',
      { class: 'calc-grid' },
      calcCard(k('percentOfTitle'), el('div', { class: 'calc-fields' }, a1.wrap, a2.wrap), aOut.wrap),
      calcCard(k('whatPercentTitle'), el('div', { class: 'calc-fields' }, b1.wrap, b2.wrap), bOut.wrap),
      calcCard(k('changeTitle'), el('div', { class: 'calc-fields' }, c1.wrap, c2.wrap), cOut.wrap),
      calcCard(k('addSubtractTitle'), el('div', { class: 'calc-fields' }, d1.wrap, d2.wrap), dPlus.wrap, dMinus.wrap),
    ),
  );
}
