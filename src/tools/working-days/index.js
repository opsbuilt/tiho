import { el } from '../../core/dom.js';
import { getLocale } from '../../core/i18n.js';
import { numberField, resultLine } from '../../core/calc-ui.js';
import { HOLIDAYS, CHECKED } from '../../data/holidays.js';
import { countries, parseIso, toIso, toDay, countWorkingDays, addWorkingDays, MIN_YEAR, MAX_YEAR } from './logic.js';

const DAY = 86400000;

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
  const longDate = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const shortDate = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const num = new Intl.NumberFormat(locale);
  const fmtLong = (day) => longDate.format(new Date(day * DAY));
  const fmtShort = (day) => shortDate.format(new Date(day * DAY));

  const codes = countries().sort((a, b) => names.of(a).localeCompare(names.of(b), locale));
  const now = new Date();
  const today = toDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const state = { country: guessCountry(codes) ?? 'DE', mode: 'between', countPartial: false };

  // Inputs
  const country = el(
    'select',
    { id: 'wd-country', class: 'select' },
    codes.map((code) => el('option', { value: code, selected: code === state.country || null }, names.of(code))),
  );
  const dateInput = (id, value) =>
    el('input', { id, class: 'input', type: 'date', value: toIso(value), min: `${MIN_YEAR}-01-01`, max: `${MAX_YEAR}-12-31` });
  const start = dateInput('wd-start', today);
  const end = dateInput('wd-end', today + 30);
  const amount = numberField(k('amount'), { value: '10', id: 'wd-amount' });
  amount.input.setAttribute('inputmode', 'numeric');

  const modes = el(
    'fieldset',
    { class: 'fieldset fieldset--row' },
    el('legend', { class: 'field__label' }, k('mode')),
    ...[
      ['between', k('modeBetween')],
      ['add', k('modeAdd')],
    ].map(([value, label]) => {
      const radio = el('input', { type: 'radio', name: 'wd-mode', value, checked: value === state.mode || null });
      radio.addEventListener('change', () => {
        state.mode = value;
        update();
      });
      return el('label', { class: 'check' }, radio, label);
    }),
  );

  const partialBox = el('input', { type: 'checkbox', id: 'wd-partial' });
  const partialLabel = el('span');
  const partialWrap = el('label', { class: 'check', for: 'wd-partial' }, partialBox, partialLabel);
  partialBox.addEventListener('change', () => {
    state.countPartial = partialBox.checked;
    update();
  });

  const endField = el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'wd-end' }, k('end')), end);

  // Results
  const main = resultLine(k('working'));
  const detail = el('p', { class: 'note', 'aria-live': 'polite' });
  const message = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const listTitle = el('h3', { class: 'field__label' });
  const list = el('ul', { class: 'holiday-list' });
  const listWrap = el('div', { class: 'holiday-block' }, listTitle, list);

  function showList(title, holidays) {
    listWrap.hidden = holidays.length === 0;
    listTitle.textContent = title;
    list.replaceChildren(
      ...holidays.map((h) =>
        el(
          'li',
          {},
          el('span', { class: 'holiday-list__date' }, fmtShort(h.day)),
          el('span', {}, h.substitute ? k('inLieu', { name: h.name }) : h.name),
        ),
      ),
    );
  }

  function update() {
    const code = country.value;
    const partial = (HOLIDAYS[code] ?? []).filter(([, , o]) => o?.partial).map(([, name]) => name);
    partialWrap.hidden = partial.length === 0;
    partialLabel.textContent = k('countPartial', { names: new Intl.ListFormat(locale, { type: 'conjunction' }).format(partial) });

    endField.hidden = state.mode !== 'between';
    amount.wrap.hidden = state.mode !== 'add';
    message.textContent = '';
    message.className = 'status';

    const startDay = parseIso(start.value);
    const fail = (text) => {
      main.value.textContent = '–';
      detail.textContent = '';
      showList('', []);
      message.className = 'status status--error';
      message.textContent = text;
    };
    if (startDay === null) return fail(k('badDate', { min: MIN_YEAR, max: MAX_YEAR }));

    if (state.mode === 'between') {
      main.wrap.querySelector('.result__label').textContent = k('working');
      const endDay = parseIso(end.value);
      if (endDay === null) return fail(k('badDate', { min: MIN_YEAR, max: MAX_YEAR }));
      const r = countWorkingDays(code, startDay, endDay, { countPartial: state.countPartial });
      main.value.textContent = num.format(r.working);
      detail.textContent = k('breakdown', { calendar: num.format(r.calendar), weekend: num.format(r.weekend), holidays: num.format(r.holidays.length) });
      showList(k('holidaysInRange'), r.holidays);
    } else {
      main.wrap.querySelector('.result__label').textContent = k('resultDate');
      const text = amount.input.value.trim().replace(/^\+/, '').replace('−', '-');
      if (!/^-?\d{1,5}$/.test(text)) return fail(k('badAmount'));
      const n = Number(text);
      const r = addWorkingDays(code, startDay, n, { countPartial: state.countPartial });
      if (!r) return fail(k('badDate', { min: MIN_YEAR, max: MAX_YEAR }));
      main.value.textContent = fmtLong(r.day);
      detail.textContent = n === 0 ? k('zeroNote') : k(n > 0 ? 'addNote' : 'subtractNote', { n: num.format(Math.abs(n)) });
      showList(k('holidaysSkipped'), r.holidays);
    }
  }

  for (const input of [country, start, end, amount.input]) {
    input.addEventListener('input', update);
    input.addEventListener('change', update);
  }

  root.append(
    el(
      'div',
      { class: 'card calc-card' },
      el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'wd-country' }, k('country')), country),
      modes,
      el('div', { class: 'date-row' }, el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'wd-start' }, k('start')), start), endField, amount.wrap),
      partialWrap,
      main.wrap,
      detail,
      message,
      listWrap,
    ),
    el('p', { class: 'note' }, k('scope', { date: fmtShort(parseIso(CHECKED)) })),
  );
  update();
}
