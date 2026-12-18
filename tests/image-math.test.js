import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  targetSize,
  outputName,
  uniqueNames,
  percentSmaller,
  clampRect,
  centeredRect,
  dragRect,
  mimeForName,
} from '../src/core/image-math.js';

test('targetSize by percent', () => {
  assert.deepEqual(targetSize(4000, 3000, { mode: 'percent', percent: 50 }), { width: 2000, height: 1500 });
  assert.deepEqual(targetSize(3, 3, { mode: 'percent', percent: 1 }), { width: 1, height: 1 });
});

test('targetSize by pixels keeps proportions', () => {
  assert.deepEqual(targetSize(4000, 3000, { mode: 'pixels', width: 800, height: null }), { width: 800, height: 600 });
  assert.deepEqual(targetSize(4000, 3000, { mode: 'pixels', width: null, height: 300 }), { width: 400, height: 300 });
  // Both given: fit inside the box.
  assert.deepEqual(targetSize(4000, 3000, { mode: 'pixels', width: 1000, height: 1000 }), { width: 1000, height: 750 });
});

test('targetSize without keeping proportions', () => {
  assert.deepEqual(targetSize(4000, 3000, { mode: 'pixels', width: 500, height: 500, keepRatio: false }), { width: 500, height: 500 });
});

test('output names', () => {
  assert.equal(outputName('Beach photo.JPG', 'compressed', 'jpg'), 'Beach photo-compressed.jpg');
  assert.equal(outputName('scan.png', '', 'webp'), 'scan.webp');
  assert.deepEqual(uniqueNames(['a.jpg', 'b.jpg', 'A.jpg', 'a.jpg']), ['a.jpg', 'b.jpg', 'A (2).jpg', 'a (3).jpg']);
  assert.equal(mimeForName('x.JPEG'), 'image/jpeg');
  assert.equal(mimeForName('x.gif'), null);
});

test('percentSmaller', () => {
  assert.equal(percentSmaller(1000, 360), 64);
  assert.equal(percentSmaller(1000, 1100), -10);
});

test('clampRect keeps the crop inside the image', () => {
  assert.deepEqual(clampRect({ x: -10, y: 900, width: 200, height: 200 }, 1000, 1000), { x: 0, y: 800, width: 200, height: 200 });
  assert.deepEqual(clampRect({ x: 0, y: 0, width: 5000, height: 10 }, 1000, 1000, 16), { x: 0, y: 0, width: 1000, height: 16 });
});

test('centeredRect with a ratio', () => {
  assert.deepEqual(centeredRect(4000, 3000, 1), { x: 500, y: 0, width: 3000, height: 3000 });
  assert.deepEqual(centeredRect(1000, 1000, 16 / 9), { x: 0, y: 219, width: 1000, height: 563 });
  assert.deepEqual(centeredRect(800, 600, null), { x: 0, y: 0, width: 800, height: 600 });
});

test('dragRect move stays inside', () => {
  const r = dragRect({ x: 100, y: 100, width: 200, height: 200 }, 'move', 5000, -5000, 1000, 1000);
  assert.deepEqual(r, { x: 800, y: 0, width: 200, height: 200 });
});

test('dragRect corner resizes from the opposite corner', () => {
  const r = dragRect({ x: 100, y: 100, width: 200, height: 200 }, 'se', 50, 100, 1000, 1000);
  assert.deepEqual(r, { x: 100, y: 100, width: 250, height: 300 });
  const nw = dragRect({ x: 100, y: 100, width: 200, height: 200 }, 'nw', -50, -50, 1000, 1000);
  assert.deepEqual(nw, { x: 50, y: 50, width: 250, height: 250 });
});

test('dragRect respects ratio and image edges', () => {
  const r = dragRect({ x: 0, y: 0, width: 100, height: 100 }, 'se', 2000, 10, 1000, 800, 1);
  assert.deepEqual(r, { x: 0, y: 0, width: 800, height: 800 });
});

test('dragRect keeps a minimum size', () => {
  const r = dragRect({ x: 100, y: 100, width: 200, height: 200 }, 'se', -1000, -1000, 1000, 1000, null, 16);
  assert.deepEqual(r, { x: 100, y: 100, width: 16, height: 16 });
});
