import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addVat, removeVat, divRound, toCents, ratesFor, isValidRate } from '../src/tools/vat-calculator/logic.js';
import data from '../src/data/vat-rates.json' with { type: 'json' };

test('divRound rounds half away from zero', () => {
  assert.equal(divRound(5, 10), 1); // 0.5 → 1
  assert.equal(divRound(4, 10), 0);
  assert.equal(divRound(-5, 10), -1);
  assert.equal(divRound(15, 10), 2);
});

test('add VAT', () => {
  assert.deepEqual(addVat(10000, 22), { net: 10000, vat: 2200, gross: 12200 });
  assert.deepEqual(addVat(10000, 25.5), { net: 10000, vat: 2550, gross: 12550 });
  assert.deepEqual(addVat(999, 9.5), { net: 999, vat: 95, gross: 1094 }); // 94.905 → 95
});

test('remove VAT', () => {
  assert.deepEqual(removeVat(12200, 22), { net: 10000, vat: 2200, gross: 12200 });
  assert.deepEqual(removeVat(1000, 19), { net: 840, vat: 160, gross: 1000 }); // 840.34
  assert.deepEqual(removeVat(500, 0), { net: 500, vat: 0, gross: 500 });
});

test('add then remove gets back to the net amount', () => {
  for (const rate of [5, 9.5, 13.5, 21, 25.5, 27]) {
    for (const net of [1, 99, 1234, 100000]) {
      assert.equal(removeVat(addVat(net, rate).gross, rate).net, net, `${net} @ ${rate}`);
    }
  }
});

test('toCents avoids float errors', () => {
  assert.equal(toCents(1.005 * 1000), 100500);
  assert.equal(toCents(0.1 + 0.2), 30);
});

test('rate validation', () => {
  assert.ok(isValidRate(0));
  assert.ok(isValidRate(25.5));
  assert.ok(!isValidRate(-1));
  assert.ok(!isValidRate(101));
  assert.ok(!isValidRate(NaN));
});

test('rates data: 27 EU countries, sane values, dated', () => {
  assert.match(data.checked, /^\d{4}-\d{2}-\d{2}$/);
  const codes = Object.keys(data.countries);
  assert.equal(codes.length, 27);
  for (const [code, c] of Object.entries(data.countries)) {
    assert.ok(c.standard >= 15 && c.standard <= 27, code);
    for (const r of c.reduced) assert.ok(r > 0 && r < c.standard, `${code} ${r}`);
    assert.equal(ratesFor(c)[0], c.standard);
  }
  assert.equal(data.countries.SI.standard, 22);
  assert.equal(data.countries.FI.standard, 25.5);
  assert.equal(data.countries.HU.standard, 27);
});
