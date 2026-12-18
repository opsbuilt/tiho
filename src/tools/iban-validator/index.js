import { el, setStatus, clearStatus } from '../../core/dom.js';
import { getLocale } from '../../core/i18n.js';
import { copyText } from '../../core/clipboard.js';
import { validateIban, formatIban, normalizeIban } from './logic.js';

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  const regionNames = new Intl.DisplayNames([getLocale()], { type: 'region' });
  const countryName = (code) => {
    try {
      return regionNames.of(code) ?? code;
    } catch {
      return code;
    }
  };

  const input = el('input', {
    id: 'iban-input',
    class: 'input input--mono iban-input',
    type: 'text',
    placeholder: k('placeholder'),
    autocomplete: 'off',
    autocapitalize: 'characters',
    spellcheck: 'false',
    'aria-describedby': 'iban-status',
  });
  const status = el('p', { id: 'iban-status', class: 'status', role: 'status', 'aria-live': 'polite' });
  const details = el('dl', { class: 'details', hidden: true });
  const copyStatus = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const copyFormatted = el('button', { type: 'button', class: 'btn btn--primary' }, k('copy'));
  const copyPlain = el('button', { type: 'button', class: 'btn btn--secondary' }, k('copyElectronic'));
  const actions = el('div', { class: 'actions', hidden: true }, copyFormatted, copyPlain);

  let current = null;

  function row(label, value, mono = false) {
    return [el('dt', {}, label), el('dd', { class: mono ? 'mono' : null }, value)];
  }

  function message(result) {
    const country = result.country ? countryName(result.country) : '';
    return k(result.code, { ...result, country, code: result.country });
  }

  function check({ typing }) {
    clearStatus(copyStatus);
    const result = validateIban(input.value);
    current = result.valid ? result : null;
    details.hidden = actions.hidden = !result.valid;

    if (result.code === 'empty') {
      clearStatus(status);
      input.removeAttribute('aria-invalid');
      return;
    }
    if (result.valid) {
      setStatus(status, 'success', k('valid'));
      input.setAttribute('aria-invalid', 'false');
      details.replaceChildren(
        ...row(k('country'), `${countryName(result.country)} (${result.country})`),
        ...row(k('formatted'), formatIban(result.iban), true),
        ...row(k('electronic'), result.iban, true),
        ...row(k('checkDigits'), result.checkDigits, true),
        ...row(k('bban'), result.bban, true),
      );
      return;
    }
    // While the person is still typing, "too short" is not an error yet.
    if (typing && result.code === 'tooShort') {
      clearStatus(status);
      input.removeAttribute('aria-invalid');
      return;
    }
    setStatus(status, 'error', message(result));
    input.setAttribute('aria-invalid', 'true');
  }

  input.addEventListener('input', () => check({ typing: true }));
  input.addEventListener('blur', () => {
    if (normalizeIban(input.value)) check({ typing: false });
  });
  input.addEventListener('paste', () => setTimeout(() => check({ typing: false })));

  async function copy(text) {
    const ok = await copyText(text);
    setStatus(copyStatus, ok ? 'success' : 'error', ok ? k('copied') : k('copyFailed'));
  }
  copyFormatted.addEventListener('click', () => current && copy(formatIban(current.iban)));
  copyPlain.addEventListener('click', () => current && copy(current.iban));

  root.append(
    el(
      'section',
      { class: 'card calc-card' },
      el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'iban-input' }, k('label')), input),
      status,
      details,
      actions,
      copyStatus,
      el('p', { class: 'note' }, k('note')),
    ),
  );
}
