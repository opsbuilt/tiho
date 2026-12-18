import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shrinkTo, imageKind, componentsOf, unpredictPng, toRgba, worthIt } from '../src/core/pdf-image-math.js';

const base = { filters: ['DCTDecode'], components: 3, bits: 8, imageMask: false, hasMask: false, width: 2000, height: 1500, decodeParms: null };

test('shrink keeps shape and never enlarges', () => {
  assert.deepEqual(shrinkTo(4000, 3000, 1600), { width: 1600, height: 1200 });
  assert.deepEqual(shrinkTo(800, 600, 1600), { width: 800, height: 600 });
});

test('which images are safe to touch', () => {
  assert.equal(imageKind(base), 'jpeg');
  assert.equal(imageKind({ ...base, filters: ['FlateDecode'] }), 'raw');
  assert.equal(imageKind({ ...base, filters: ['FlateDecode'], decodeParms: { predictor: 12 } }), 'raw');
  assert.equal(imageKind({ ...base, filters: ['FlateDecode'], decodeParms: { predictor: 2 } }), null); // TIFF predictor
  assert.equal(imageKind({ ...base, filters: ['FlateDecode'], components: null }), null); // CMYK, indexed...
  assert.equal(imageKind({ ...base, filters: ['FlateDecode'], bits: 1 }), null);
  assert.equal(imageKind({ ...base, filters: ['JPXDecode'] }), null);
  assert.equal(imageKind({ ...base, filters: ['FlateDecode', 'DCTDecode'] }), null);
  assert.equal(imageKind({ ...base, imageMask: true }), null);
  assert.equal(imageKind({ ...base, hasMask: true }), null);
  assert.equal(imageKind({ ...base, width: 100, height: 100 }), null);
});

test('colour spaces', () => {
  assert.equal(componentsOf('DeviceRGB'), 3);
  assert.equal(componentsOf('DeviceGray'), 1);
  assert.equal(componentsOf('ICCBased', 3), 3);
  assert.equal(componentsOf('ICCBased', 4), null);
  assert.equal(componentsOf('DeviceCMYK'), null);
  assert.equal(componentsOf('Indexed'), null);
});

test('PNG predictors are undone', () => {
  // 2×2 gray. Row 1: Sub filter (1): 10, +5 → 10, 15. Row 2: Up filter (2): +1, +1 → 11, 16.
  const out = unpredictPng(Uint8Array.from([1, 10, 5, 2, 1, 1]), 2, 1);
  assert.deepEqual([...out], [10, 15, 11, 16]);
  // Paeth (4) on the second row: left 11, up 15, upLeft 10 → p = 16 → nearest is up (15). +1 = 16
  const paeth = unpredictPng(Uint8Array.from([0, 10, 15, 4, 1, 1]), 2, 1);
  assert.deepEqual([...paeth], [10, 15, 11, 16]);
  assert.throws(() => unpredictPng(Uint8Array.from([9, 0]), 1, 1));
});

test('gray to RGBA and the 10% rule', () => {
  assert.deepEqual([...toRgba(Uint8Array.from([7]), 1, 1, 1)], [7, 7, 7, 255]);
  assert.ok(worthIt(1000, 899));
  assert.ok(!worthIt(1000, 950));
});

test('inflateBounded stops a zip bomb at the expected size', async () => {
  const { zlibSync } = await import('fflate');
  const { inflateBounded } = await import('../src/core/pdf-compress.js');
  const bomb = zlibSync(new Uint8Array(20 * 1024 * 1024)); // 20 MB of zeros packs to ~20 KB
  assert.ok(bomb.length < 100_000);
  assert.throws(() => inflateBounded(bomb, 1024 * 1024), /tooBig/);
  assert.equal(inflateBounded(bomb, 20 * 1024 * 1024).length, 20 * 1024 * 1024);
});
