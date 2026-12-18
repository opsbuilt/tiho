import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateIban, formatIban, normalizeIban, IBAN_LENGTHS } from '../src/tools/iban-validator/logic.js';

// Published example IBANs (bank and registry documentation).
const VALID = [
  'GB82 WEST 1234 5698 7654 32',
  'DE89 3704 0044 0532 0130 00',
  'SI56 2633 0001 2039 086',
  'PL61 1090 1014 0000 0712 1981 2874',
  'FR14 2004 1010 0505 0001 3M02 606',
  'NO93 8601 1117 947',
  'BE68 5390 0754 7034',
  'NL91 ABNA 0417 1643 00',
  'AT61 1904 3002 3457 3201',
  'ES91 2100 0418 4502 0005 1332',
  'IT60 X054 2811 1010 0000 0123 456',
  'HR12 1001 0051 8630 0016 0',
  'CH93 0076 2011 6238 5295 7',
];

test('published examples are valid', () => {
  for (const iban of VALID) {
    const r = validateIban(iban);
    assert.equal(r.valid, true, iban);
  }
});

test('normalize and format', () => {
  assert.equal(normalizeIban(' iban: si56-2633.0001 2039 086 '), 'SI56263300012039086');
  assert.equal(formatIban('SI56263300012039086'), 'SI56 2633 0001 2039 086');
});

test('one wrong digit fails the checksum', () => {
  assert.equal(validateIban('SI56 2633 0001 2039 087').code, 'checksum');
});

test('swapped digits fail the checksum', () => {
  assert.equal(validateIban('SI56 2633 0001 2093 086').code, 'checksum');
});

test('length errors name the expected length', () => {
  const short = validateIban('SI56 2633 0001 2039 08');
  assert.deepEqual([short.code, short.expected, short.actual], ['tooShort', 19, 18]);
  assert.equal(validateIban('SI56 2633 0001 2039 0861').code, 'tooLong');
});

test('country problems', () => {
  assert.equal(validateIban('').code, 'empty');
  assert.equal(validateIban('12 3456').code, 'noCountry');
  assert.equal(validateIban('US12 3456 7890').code, 'unknownCountry');
});

test('bad characters are listed', () => {
  const r = validateIban('SI56 2633*0001/2039 086');
  assert.equal(r.code, 'badChars');
  assert.equal(r.chars, '* /');
});

test('result parts', () => {
  const r = validateIban('SI56263300012039086');
  assert.equal(r.country, 'SI');
  assert.equal(r.checkDigits, '56');
  assert.equal(r.bban, '263300012039086');
});

test('all EU countries are in the table', () => {
  const eu = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ');
  for (const c of eu) assert.ok(IBAN_LENGTHS[c], c);
});
