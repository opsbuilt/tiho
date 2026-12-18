import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readImageSize, tooManyPixels } from '../src/core/image-size.js';

const bytes = (...parts) => {
  const out = [];
  for (const p of parts) typeof p === 'string' ? out.push(...[...p].map((c) => c.charCodeAt(0))) : out.push(...p);
  while (out.length < 40) out.push(0);
  return new Uint8Array(out);
};
const be32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const be16 = (n) => [(n >> 8) & 255, n & 255];
const le16 = (n) => [n & 255, n >> 8];
const le24 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255];
const le32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];

test('PNG', () => {
  const png = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], be32(13), 'IHDR', be32(50000), be32(40000));
  assert.deepEqual(readImageSize(png), { width: 50000, height: 40000 });
  assert.equal(tooManyPixels(png, 60e6), true);
});

test('JPEG after an EXIF block', () => {
  const app1 = [0xff, 0xe1, ...be16(10), 1, 2, 3, 4, 5, 6, 7, 8];
  const sof = [0xff, 0xc2, ...be16(17), 8, ...be16(3000), ...be16(4000), 3];
  assert.deepEqual(readImageSize(bytes([0xff, 0xd8], app1, sof)), { width: 4000, height: 3000 });
});

test('GIF, BMP (top-down), WebP lossy, lossless and extended', () => {
  assert.deepEqual(readImageSize(bytes('GIF89a', le16(640), le16(480))), { width: 640, height: 480 });
  assert.deepEqual(readImageSize(bytes('BM', new Array(16).fill(0), le32(800), le32(-600 >>> 0))), { width: 800, height: 600 });
  assert.deepEqual(readImageSize(bytes('RIFF', le32(0), 'WEBP', 'VP8 ', le32(0), [0, 0, 0, 0x9d, 0x01, 0x2a], le16(1024), le16(768))), { width: 1024, height: 768 });
  const bits = (1024 - 1) | ((768 - 1) << 14);
  assert.deepEqual(readImageSize(bytes('RIFF', le32(0), 'WEBP', 'VP8L', le32(0), [0x2f], le32(bits))), { width: 1024, height: 768 });
  assert.deepEqual(readImageSize(bytes('RIFF', le32(0), 'WEBP', 'VP8X', le32(10), [0, 0, 0, 0], le24(1919), le24(1079))), { width: 1920, height: 1080 });
});

test('AVIF/HEIC: largest ispe box wins', () => {
  const ispe = (w, h) => [...be32(20), ...[...'ispe'].map((c) => c.charCodeAt(0)), 0, 0, 0, 0, ...be32(w), ...be32(h)];
  const file = bytes(be32(24), 'ftypavif', new Array(12).fill(0), ispe(320, 240), ispe(8000, 6000));
  assert.deepEqual(readImageSize(file), { width: 8000, height: 6000 });
});

test('unknown or cut-off files give null and are not refused', () => {
  assert.equal(readImageSize(bytes('hello world')), null);
  assert.equal(readImageSize(new Uint8Array(5)), null);
  assert.equal(tooManyPixels(bytes('hello world'), 1), false);
});
