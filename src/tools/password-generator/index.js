import { el, setStatus, clearStatus } from '../../core/dom.js';
import { formatNumber } from '../../core/i18n.js';
import { copyText } from '../../core/clipboard.js';
import { generatePassword, characterSets, entropyBits, strengthLabel } from './logic.js';

const MIN = 8;
const MAX = 64;

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  const options = { length: 20, lower: true, upper: true, digits: true, symbols: true, avoidSimilar: false };

  const output = el('input', {
    id: 'pw-output',
    class: 'input input--mono password-output',
    type: 'text',
    readonly: true,
    autocomplete: 'off',
    spellcheck: 'false',
  });
  const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const strength = el('p', { class: 'strength', 'aria-live': 'polite' });

  const copy = el('button', { type: 'button', class: 'btn btn--primary' }, k('copy'));
  const again = el('button', { type: 'button', class: 'btn btn--secondary' }, k('regenerate'));

  const lengthValue = el('span', { class: 'range-value' });
  const range = el('input', {
    id: 'pw-length',
    class: 'range',
    type: 'range',
    min: MIN,
    max: MAX,
    value: options.length,
  });

  const checks = ['lower', 'upper', 'digits', 'symbols', 'avoidSimilar'].map((name) => {
    const box = el('input', { type: 'checkbox', checked: options[name] || null });
    box.addEventListener('change', () => {
      options[name] = box.checked;
      generate();
    });
    return el('label', { class: 'check' }, box, k(name));
  });

  function generate() {
    clearStatus(status);
    const password = generatePassword(options);
    output.value = password;
    copy.disabled = !password;
    if (!password) {
      strength.textContent = '';
      setStatus(status, 'error', k('needOne'));
      return;
    }
    const bits = entropyBits(options.length, characterSets(options).join('').length);
    const label = strengthLabel(bits);
    strength.dataset.level = label;
    strength.textContent = `${k('strength')}: ${k('bits', { label: k(label), n: formatNumber(bits) })}`;
  }

  range.addEventListener('input', () => {
    options.length = Number(range.value);
    lengthValue.textContent = k('lengthValue', { n: options.length });
    generate();
  });
  again.addEventListener('click', generate);
  copy.addEventListener('click', async () => {
    const ok = await copyText(output.value);
    setStatus(status, ok ? 'success' : 'error', ok ? k('copied') : k('copyFailed'));
    if (!ok) output.select();
  });
  output.addEventListener('focus', () => output.select());

  lengthValue.textContent = k('lengthValue', { n: options.length });

  root.append(
    el(
      'section',
      { class: 'card calc-card' },
      el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'pw-output' }, k('output')), output),
      strength,
      el('div', { class: 'actions' }, copy, again),
      status,
    ),
    el(
      'section',
      { class: 'card calc-card' },
      el(
        'div',
        { class: 'field' },
        el('div', { class: 'range-head' }, el('label', { class: 'field__label', for: 'pw-length' }, k('length')), lengthValue),
        range,
      ),
      el('fieldset', { class: 'fieldset' }, el('legend', { class: 'field__label' }, k('options')), ...checks),
      el('p', { class: 'note' }, k('note')),
    ),
  );
  generate();
}
