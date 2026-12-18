import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nudge, keyStep, resolveRatio } from '../src/tools/crop-image/logic.js';

test('key step is 1% of the longer side', () => {
  assert.equal(keyStep(4000, 3000), 40);
  assert.equal(keyStep(50, 20), 1);
});

test('arrows move, shift+arrows resize', () => {
  const r = { x: 100, y: 100, width: 400, height: 300 };
  assert.deepEqual(nudge(r, 'ArrowRight', false, 1000, 1000, null), { x: 110, y: 100, width: 400, height: 300 });
  assert.deepEqual(nudge(r, 'ArrowDown', true, 1000, 1000, null), { x: 100, y: 100, width: 400, height: 310 });
  assert.equal(nudge(r, 'Enter', false, 1000, 1000, null), null);
});

test('original ratio', () => {
  assert.equal(resolveRatio('original', 4000, 2000), 2);
  assert.equal(resolveRatio(null, 4000, 2000), null);
});

test('shift+arrow can shrink a fixed-shape box', () => {
  const r = { x: 100, y: 100, width: 400, height: 400 };
  assert.deepEqual(nudge(r, 'ArrowUp', true, 1000, 1000, 1), { x: 100, y: 100, width: 390, height: 390 });
  assert.deepEqual(nudge(r, 'ArrowRight', true, 1000, 1000, 1), { x: 100, y: 100, width: 410, height: 410 });
});
