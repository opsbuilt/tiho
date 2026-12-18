import { test } from 'node:test';
import assert from 'node:assert/strict';
import { percentOf, whatPercent, percentChange, addPercent, subtractPercent } from '../src/tools/percentage-calculator/logic.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test('percent of', () => {
  close(percentOf(15, 80), 12);
  close(percentOf(150, 20), 30);
});

test('what percent', () => {
  close(whatPercent(12, 80), 15);
  assert.ok(Number.isNaN(whatPercent(5, 0)));
});

test('percent change', () => {
  close(percentChange(80, 100), 25);
  close(percentChange(100, 80), -20);
  close(percentChange(-50, -25), 50);
  assert.ok(Number.isNaN(percentChange(0, 10)));
});

test('add and subtract percent', () => {
  close(addPercent(200, 10), 220);
  close(subtractPercent(200, 10), 180);
});
