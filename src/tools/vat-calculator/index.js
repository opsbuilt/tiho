import { el, setStatus, clearStatus } from '../../core/dom.js';
import { getLocale } from '../../core/i18n.js';
import { parseDecimal, formatDecimal } from '../../core/numbers.js';
import { numberField, resultLine } from '../../core/calc-ui.js';
import data from '../../data/vat-rates.json' with { type: 'json' };
import { addVat, removeVat, toCents, ratesFor, isValidRate } from './logic.js';

/** Picks a starting country from the browser language (e.g. sl-SI → SI), else the first in the list. */
function guessCountry(codes) {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const region = tag.split('-')[1]?.toUpperCase();
    if (region && codes.includes(region)) return region;
  }
  return null;
}

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);
  const locale = getLocale();
  const names = new Intl.DisplayNames([locale], { type: 'region' });
  const money = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtRate = (r) => `${formatDecimal(r, locale, 1)}%`;

  const codes = Object.keys(data.countries).sort((a, b) => names.of(a).localeCompare(names.of(b), locale));
  let country = guessCountry(codes) ?? codes[0];
  let rate = data.countries[country].standard;
  let mode = 'net';

  // Country
  const select = el(
    'select',
    { id: 'vat-country', class: 'select' },
    codes.map((code) => el('option', { value: code, selected: code === country || null }, names.of(code))),
  );

  // Rate chips + custom rate
  const chips = el('div', { class: 'choice-row', role: 'group', 'aria-labelledby': 'vat-rate-label' });
  const custom = numberField(k('customRate'), { suffix: '%', placeholder: '' });

  function renderChips() {
    const c = data.countries[country];
    chips.replaceChildren(
      ...ratesFor(c).map((r) =>
        el(
          'button',
          {
            type: 'button',
            class: 'chip',
            'aria-pressed': r === rate && custom.input.value.trim() === '' ? 'true' : 'false',
            title: r === c.standard ? k('standard') : k('reduced'),
            onClick: () => {
              rate = r;
              custom.input.value = '';
              renderChips();
              calculate();
            },
          },
          fmtRate(r),
        ),
      ),
    );
  }

  select.addEventListener('change', () => {
    country = select.value;
    rate = data.countries[country].standard;
    custom.input.value = '';
    renderChips();
    calculate();
  });
  custom.input.addEventListener('input', () => {
    renderChips();
    calculate();
  });

  // Mode
  const modes = el(
    'fieldset',
    { class: 'fieldset' },
    el('legend', { class: 'field__label' }, k('modeLegend')),
    ...[
      ['net', k('modeNet')],
      ['gross', k('modeGross')],
    ].map(([value, label]) => {
      const radio = el('input', { type: 'radio', name: 'vat-mode', value, checked: value === mode || null });
      radio.addEventListener('change', () => {
        mode = value;
        calculate();
      });
      return el('label', { class: 'check' }, radio, label);
    }),
  );

  // Amount + results
  const amount = numberField(k('amount'), { placeholder: '100.00' });
  amount.wrap.classList.remove('field--inline');
  amount.input.classList.add('input--large');
  amount.input.addEventListener('input', calculate);
  const outNet = resultLine(k('net'));
  const outVat = resultLine(k('vat'));
  const outGross = resultLine(k('gross'));
  const outputs = [outNet.value, outVat.value, outGross.value];

  const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });

  function show(texts, error = '') {
    outputs.forEach((o, i) => (o.textContent = texts[i]));
    if (error) setStatus(status, 'error', error);
    else clearStatus(status);
  }

  function calculate() {
    const customRaw = custom.input.value.trim();
    const activeRate = customRaw === '' ? rate : parseDecimal(customRaw);
    custom.input.setAttribute('aria-invalid', customRaw !== '' && !isValidRate(activeRate) ? 'true' : 'false');
    outVat.wrap.firstChild.textContent = isValidRate(activeRate) ? `${k('vat')} ${fmtRate(activeRate)}` : k('vat');

    const raw = amount.input.value.trim();
    if (raw === '') return show(['–', '–', '–']);
    if (!isValidRate(activeRate)) return show(['–', '–', '–'], k('rateInvalid'));
    const cents = toCents(parseDecimal(raw));
    if (Number.isNaN(cents)) return show(['–', '–', '–'], k('notANumber'));
    const r = mode === 'net' ? addVat(cents, activeRate) : removeVat(cents, activeRate);
    show([r.net, r.vat, r.gross].map((c) => money.format(c / 100)));
  }

  root.append(
    el(
      'section',
      { class: 'card calc-card' },
      el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'vat-country' }, k('country')), select),
      el('div', { class: 'field' }, el('span', { id: 'vat-rate-label', class: 'field__label' }, k('rate')), chips),
      custom.wrap,
      modes,
      amount.wrap,
      status,
      el('div', { class: 'vat-results' }, outNet.wrap, outVat.wrap, outGross.wrap),
      el('p', { class: 'note' }, k('ratesAsOf', { date: new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(...data.checked.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0)))) })),
    ),
  );
  renderChips();
  calculate();
}
