import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeOnPage, visualSize, whiteToTransparent, trimBounds, defaultRect } from '../src/tools/sign-pdf/logic.js';

const box = [0, 0, 600, 800]; // portrait page
const rect = { x: 100, y: 50, width: 200, height: 80 };

test('placement on an upright page', () => {
  // Visual top 50 → PDF y from the bottom: 800 - 50 - 80 = 670.
  assert.deepEqual(placeOnPage(box, 0, rect), { x: 100, y: 670, width: 200, height: 80, rotate: 0 });
  assert.deepEqual(placeOnPage([10, 20, 610, 820], 0, rect), { x: 110, y: 690, width: 200, height: 80, rotate: 0 });
});

test('placement on rotated pages', () => {
  // Shown sideways (Rotate 90): visual size 800 × 600. Visual right = PDF +y, visual down = PDF +x.
  assert.deepEqual(visualSize(box, 90), { width: 800, height: 600 });
  assert.deepEqual(placeOnPage(box, 90, rect), { x: 130, y: 100, width: 200, height: 80, rotate: 90 });
  assert.deepEqual(placeOnPage(box, 180, rect), { x: 500, y: 130, width: 200, height: 80, rotate: 180 });
  assert.deepEqual(placeOnPage(box, 270, rect), { x: 470, y: 700, width: 200, height: 80, rotate: 270 });
});

test('white paper becomes transparent, ink stays', () => {
  const data = new Uint8ClampedArray([255, 255, 255, 255, 20, 20, 60, 255, 200, 200, 200, 255]);
  whiteToTransparent(data);
  assert.equal(data[3], 0);
  assert.equal(data[7], 255);
  assert.ok(data[11] > 0 && data[11] < 255);
});

test('trim to the signature', () => {
  const w = 10;
  const h = 6;
  const data = new Uint8ClampedArray(w * h * 4);
  const dot = (x, y) => (data[(y * w + x) * 4 + 3] = 255);
  dot(3, 2);
  dot(6, 3);
  assert.deepEqual(trimBounds(data, w, h, { pad: 1 }), { x: 2, y: 1, width: 6, height: 4 });
  assert.equal(trimBounds(new Uint8ClampedArray(16), 2, 2), null);
});

test('default box keeps the signature shape and stays on the page', () => {
  const r = defaultRect({ width: 600, height: 800 }, 3);
  assert.equal(Math.round(r.width / r.height), 3);
  assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= 600 && r.y + r.height <= 800);
});
