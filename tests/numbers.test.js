import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDecimal, formatDecimal } from '../src/core/numbers.js';

test('plain and decimal numbers', () => {
  assert.equal(parseDecimal('12'), 12);
  assert.equal(parseDecimal('12.5'), 12.5);
  assert.equal(parseDecimal('12,5'), 12.5);
  assert.equal(parseDecimal('-3'), -3);
  assert.equal(parseDecimal('.5'), 0.5);
});

test('thousand separators', () => {
  assert.equal(parseDecimal('1 234,56'), 1234.56);
  assert.equal(parseDecimal('1.234,56'), 1234.56);
  assert.equal(parseDecimal('1,234.56'), 1234.56);
  assert.equal(parseDecimal('1.234.567'), 1234567);
  assert.equal(parseDecimal("1'234.5"), 1234.5);
});

test('single comma is a decimal comma', () => {
  assert.equal(parseDecimal('1,234'), 1.234);
});

test('currency and percent signs', () => {
  assert.equal(parseDecimal('€120'), 120);
  assert.equal(parseDecimal('120 €'), 120);
  assert.equal(parseDecimal('15 %'), 15);
});

test('invalid input is NaN', () => {
  for (const bad of ['', '-', 'abc', '12a', '1.2.3,4,5', '--1']) {
    assert.ok(Number.isNaN(parseDecimal(bad)), bad);
  }
});

test('formatDecimal hides float noise', () => {
  assert.equal(formatDecimal(0.1 + 0.2), '0.3');
  assert.equal(formatDecimal(1234.5), '1,234.5');
  assert.equal(formatDecimal(NaN), '');
});
