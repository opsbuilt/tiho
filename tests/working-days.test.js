import { test } from 'node:test';
import assert from 'node:assert/strict';
import { easter, orthodoxEaster, toDay, toIso, parseIso, holidaysIn, countWorkingDays, addWorkingDays, countries } from '../src/tools/working-days/logic.js';

const iso = (d) => toIso(d);
const names = (country, year) => holidaysIn(country, year).map((h) => `${iso(h.day)} ${h.name}${h.substitute ? ' (in lieu)' : ''}`);

test('Easter dates (known values)', () => {
  assert.equal(iso(easter(2024)), '2024-03-31');
  assert.equal(iso(easter(2025)), '2025-04-20');
  assert.equal(iso(easter(2026)), '2026-04-05');
  assert.equal(iso(easter(2027)), '2027-03-28');
  assert.equal(iso(easter(2038)), '2038-04-25');
  assert.equal(iso(orthodoxEaster(2024)), '2024-05-05');
  assert.equal(iso(orthodoxEaster(2025)), '2025-04-20');
  assert.equal(iso(orthodoxEaster(2026)), '2026-04-12');
  assert.equal(iso(orthodoxEaster(2027)), '2027-05-02');
});

test('all 27 EU countries have data', () => {
  assert.equal(countries().length, 27);
  for (const c of countries()) assert.ok(holidaysIn(c, 2027).length >= 8, c);
});

test('parse dates', () => {
  assert.equal(parseIso('2026-02-29'), null);
  assert.equal(parseIso('2026-13-01'), null);
  assert.equal(parseIso('1800-01-01'), null);
  assert.equal(iso(parseIso('2028-02-29')), '2028-02-29');
});

test('moving holidays: Midsummer, St Brigid, King\'s Day, Ascension', () => {
  const se = names('SE', 2026);
  assert.ok(se.includes('2026-06-19 Midsummer Eve'));
  assert.ok(se.includes('2026-10-31 All Saints\' Day'));
  assert.ok(names('IE', 2026).includes('2026-02-02 St Brigid\'s Day'));
  assert.ok(names('IE', 2030).includes('2030-02-01 St Brigid\'s Day')); // 1 Feb 2030 is a Friday
  assert.ok(names('NL', 2025).includes('2025-04-26 King\'s Day')); // 27 April 2025 is a Sunday
  assert.ok(names('DE', 2026).includes('2026-05-14 Ascension Day'));
  assert.ok(names('GR', 2026).includes('2026-02-23 Clean Monday'));
});

test('law changes by year', () => {
  assert.ok(!names('PL', 2024).some((n) => n.includes('Christmas Eve')));
  assert.ok(names('PL', 2025).includes('2025-12-24 Christmas Eve'));
  assert.ok(!names('HU', 2025).some((n) => n.includes('Christmas Eve')));
  assert.ok(names('HU', 2026).includes('2026-12-24 Christmas Eve'));
  assert.ok(!names('IT', 2025).some((n) => n.includes('Francis')));
  assert.ok(names('IT', 2027).includes('2027-10-04 St Francis of Assisi'));
  assert.ok(!names('SK', 2026).some((n) => n.includes('Victory over Fascism')));
  assert.ok(names('SK', 2027).includes('2027-05-08 Victory over Fascism Day'));
  assert.ok(!names('SK', 2026).some((n) => n.includes('Struggle')));
  assert.ok(!names('DK', 2026).some((n) => n.includes('Prayer')));
});

test('substitute days: Bulgaria and Latvia', () => {
  // Bulgaria 2027: 6 May is Thursday; 24 May is Monday. 2026: 3 March Tuesday. 2026: 6 September Sunday → Monday 7th.
  assert.ok(names('BG', 2026).includes('2026-09-07 Unification Day (in lieu)'));
  // Christmas 2027: 24 Fri, 25 Sat, 26 Sun → Mon 27 and Tue 28 off.
  const bg = names('BG', 2027);
  assert.ok(bg.includes('2027-12-27 Christmas Day (in lieu)'));
  assert.ok(bg.includes('2027-12-28 Christmas (second day) (in lieu)'));
  // Latvia: 4 May 2025 was a Sunday → Monday 5 May off.
  assert.ok(names('LV', 2025).includes('2025-05-05 Restoration of Independence Day (in lieu)'));
});

test('count working days', () => {
  // Slovenia, December 2026: 23 weekdays, 25 Dec (Fri) is a holiday; 26 Dec is a Saturday.
  const si = countWorkingDays('SI', toDay(2026, 12, 1), toDay(2026, 12, 31));
  assert.equal(si.calendar, 31);
  assert.equal(si.weekend, 8);
  assert.equal(si.working, 22);
  assert.deepEqual(si.holidays.map((h) => h.name), ['Christmas Day']);
  // Swapped dates give the same result.
  assert.equal(countWorkingDays('SI', toDay(2026, 12, 31), toDay(2026, 12, 1)).working, 22);
  // Germany 2026: 261 weekdays − 7 weekday holidays (3 Oct and 26 Dec are Saturdays) = 254.
  assert.equal(countWorkingDays('DE', toDay(2026, 1, 1), toDay(2026, 12, 31)).working, 254);
});

test('partial holidays count only when asked', () => {
  const nl = (opts) => countWorkingDays('NL', toDay(2026, 4, 1), toDay(2026, 4, 30), opts);
  // April 2026: 22 weekdays; Easter Monday 6th, King's Day Mon 27th; Good Friday 3rd is partial.
  assert.equal(nl().working, 20);
  assert.deepEqual(nl().partialSkipped.map((h) => h.name), ['Good Friday']);
  assert.equal(nl({ countPartial: true }).working, 19);
});

test('add working days', () => {
  // Thu 24 Dec 2026 + 3 working days in Germany: skip Fri 25 (holiday), weekend → Mon 28, Tue 29, Wed 30.
  const de = addWorkingDays('DE', toDay(2026, 12, 24), 3);
  assert.equal(iso(de.day), '2026-12-30');
  assert.deepEqual(de.holidays.map((h) => h.name), ['Christmas Day']);
  assert.equal(iso(addWorkingDays('DE', toDay(2026, 12, 30), -3).day), '2026-12-24');
  assert.equal(iso(addWorkingDays('DE', toDay(2026, 12, 26), 0).day), '2026-12-28');
  assert.equal(iso(addWorkingDays('FR', toDay(2026, 1, 1), 10).day), '2026-01-15');
  assert.equal(addWorkingDays('FR', toDay(2099, 12, 1), 100), null);
});
