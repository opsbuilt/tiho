import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readResize } from '../src/tools/resize-image/logic.js';

test('pixels with one side', () => {
  assert.deepEqual(readResize({ mode: 'pixels', width: '800', height: '' }), {
    ok: true,
    resize: { mode: 'pixels', width: 800, height: null, keepRatio: true },
  });
});

test('pixels needs at least one side', () => {
  assert.equal(readResize({ mode: 'pixels', width: ' ', height: '' }).code, 'needSize');
});

test('pixels rejects bad numbers', () => {
  for (const bad of ['0', '-5', '12.5', 'abc', '20001']) {
    assert.equal(readResize({ mode: 'pixels', width: bad, height: '' }).code, 'invalid', bad);
  }
});

test('percent', () => {
  assert.deepEqual(readResize({ mode: 'percent', percent: '50' }).resize, { mode: 'percent', percent: 50 });
  assert.deepEqual(readResize({ mode: 'percent', percent: '12,5' }).resize, { mode: 'percent', percent: 12.5 });
  for (const bad of ['', '0', '501', 'x']) {
    assert.equal(readResize({ mode: 'percent', percent: bad }).code, 'invalidPercent', bad);
  }
});
