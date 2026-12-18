// Working-day maths. Pure: tested in tests/working-days.test.js.
// Dates are whole days counted from 1970-01-01 (UTC), so time zones and summer time never shift them.
import { HOLIDAYS } from '../../data/holidays.js';

const DAY = 86400000;
export const MIN_YEAR = 1990;
export const MAX_YEAR = 2099;

export const toDay = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY);
export const weekday = (day) => new Date(day * DAY).getUTCDay(); // 0 Sunday … 6 Saturday
export const isWeekend = (day) => weekday(day) === 0 || weekday(day) === 6;
export const yearOf = (day) => new Date(day * DAY).getUTCFullYear();

/** 'YYYY-MM-DD' → day number, or null if not a real date in the supported years. */
export function parseIso(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text ?? ''));
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const day = toDay(y, mo, d);
  const back = new Date(day * DAY);
  if (back.getUTCMonth() + 1 !== mo || back.getUTCDate() !== d) return null;
  if (y < MIN_YEAR || y > MAX_YEAR) return null;
  return day;
}

export function toIso(day) {
  return new Date(day * DAY).toISOString().slice(0, 10);
}

/** Western (Gregorian) Easter Sunday. */
export function easter(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return toDay(year, month, day);
}

/** Orthodox Easter Sunday (Julian computus, shown in the Gregorian calendar; valid 1900–2099). */
export function orthodoxEaster(year) {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  return toDay(year, month, day) + 13;
}

function nthWeekday(year, month, wd, n) {
  if (n > 0) {
    const first = toDay(year, month, 1);
    return first + ((wd - weekday(first) + 7) % 7) + (n - 1) * 7;
  }
  const last = toDay(year, month + 1, 1) - 1;
  return last - ((weekday(last) - wd + 7) % 7);
}

const CUSTOM = {
  // Ireland: first Monday of February, unless 1 February is a Friday.
  stBrigid: (year) => (weekday(toDay(year, 2, 1)) === 5 ? toDay(year, 2, 1) : nthWeekday(year, 2, 1, 1)),
  // Netherlands: 27 April, or 26 April when the 27th is a Sunday.
  kingsDay: (year) => (weekday(toDay(year, 4, 27)) === 0 ? toDay(year, 4, 26) : toDay(year, 4, 27)),
};

function resolve(when, year) {
  if (typeof when === 'string') return toDay(year, Number(when.slice(0, 2)), Number(when.slice(3)));
  if ('easter' in when) return easter(year) + when.easter;
  if ('orthodox' in when) return orthodoxEaster(year) + when.orthodox;
  if ('nth' in when) return nthWeekday(year, when.nth[0], when.nth[1], when.nth[2]);
  if ('onOrAfter' in when) {
    const [month, date, wd] = when.onOrAfter;
    const start = toDay(year, month, date);
    return start + ((wd - weekday(start) + 7) % 7);
  }
  return CUSTOM[when.custom](year);
}

export const countries = () => Object.keys(HOLIDAYS);

/** All holidays of a country in a year, sorted: [{ day, name, partial, substitute }] (substitute = day off in lieu). */
export function holidaysIn(country, year) {
  const list = [];
  for (const [when, name, opts = {}] of HOLIDAYS[country] ?? []) {
    if (opts.from && year < opts.from) continue;
    if (opts.to && year > opts.to) continue;
    if (opts.except?.includes(year)) continue;
    list.push({ day: resolve(when, year), name, partial: !!opts.partial, moves: !!opts.substitute, substitute: false });
  }
  list.sort((a, b) => a.day - b.day);
  // Weekend holidays with a "substitute" rule give the next free working day off.
  const taken = new Set(list.map((h) => h.day));
  const extra = [];
  for (const h of list) {
    if (!h.moves || !isWeekend(h.day)) continue;
    let day = h.day + 1;
    while (isWeekend(day) || taken.has(day)) day++;
    taken.add(day);
    extra.push({ day, name: h.name, partial: false, substitute: true });
  }
  return list.concat(extra).sort((a, b) => a.day - b.day).map(({ moves, ...rest }) => rest);
}

/** Holidays that fall on Monday–Friday, as a Map day → holiday. Partial ones only if countPartial. */
function weekdayHolidays(country, fromYear, toYear, countPartial) {
  const map = new Map();
  for (let y = fromYear; y <= toYear; y++) {
    for (const h of holidaysIn(country, y)) {
      if (isWeekend(h.day) || (h.partial && !countPartial)) continue;
      if (!map.has(h.day)) map.set(h.day, h);
    }
  }
  return map;
}

/**
 * Working days from start to end, both included. If end is before start, they are swapped.
 * → { working, calendar, weekend, holidays: [holiday on a weekday, in range], partialSkipped: [...] }
 */
export function countWorkingDays(country, start, end, { countPartial = false } = {}) {
  if (end < start) [start, end] = [end, start];
  const all = weekdayHolidays(country, yearOf(start), yearOf(end), true);
  let working = 0;
  let weekend = 0;
  const holidays = [];
  const partialSkipped = [];
  for (let day = start; day <= end; day++) {
    if (isWeekend(day)) weekend++;
    else if (all.has(day) && (!all.get(day).partial || countPartial)) holidays.push(all.get(day));
    else {
      if (all.has(day)) partialSkipped.push(all.get(day));
      working++;
    }
  }
  return { working, calendar: end - start + 1, weekend, holidays, partialSkipped };
}

/**
 * The date n working days after start (start itself not counted). Negative n goes back.
 * n = 0 → start if it is a working day, else the next working day.
 * → { day, holidays: [holidays skipped on the way] }  or null if it leaves the supported years.
 */
export function addWorkingDays(country, start, n, { countPartial = false } = {}) {
  const step = n < 0 ? -1 : 1;
  let left = Math.abs(n);
  const span = Math.ceil(left / 5) * 7 + 60;
  const fromYear = Math.max(MIN_YEAR, yearOf(start - (step < 0 ? span : 0)));
  const toYear = Math.min(MAX_YEAR, yearOf(start + (step > 0 ? span : 0)));
  const holidays = weekdayHolidays(country, fromYear, toYear, countPartial);
  const skipped = [];
  let day = start;
  const free = (d) => !isWeekend(d) && !holidays.has(d);
  if (left === 0) {
    while (!free(day)) {
      if (holidays.has(day)) skipped.push(holidays.get(day));
      day++;
    }
    return { day, holidays: skipped };
  }
  while (left > 0) {
    day += step;
    if (yearOf(day) < MIN_YEAR || yearOf(day) > MAX_YEAR) return null;
    if (free(day)) left--;
    else if (holidays.has(day)) skipped.push(holidays.get(day));
  }
  return { day, holidays: step < 0 ? skipped.reverse() : skipped };
}
