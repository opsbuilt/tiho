import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jpegOrientation, preparation } from '../src/tools/jpg-to-pdf/logic.js';

const le16 = (n) => [n & 255, (n >> 8) & 255];
const le32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
function jpegWithOrientation(value, little = true) {
  const tiff = little
    ? [0x49, 0x49, ...le16(42), ...le32(8), ...le16(1), ...le16(0x0112), ...le16(3), ...le32(1), ...le16(value), 0, 0, ...le32(0)]
    : [0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, value, 0, 0, 0, 0, 0, 0];
  const body = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const jfif = [0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0];
  return Uint8Array.from([0xff, 0xd8, ...jfif, 0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 255, ...body, 0xff, 0xda, 0, 2, 0xff, 0xd9]);
}

test('reads EXIF orientation (both byte orders)', () => {
  assert.equal(jpegOrientation(jpegWithOrientation(6)), 6);
  assert.equal(jpegOrientation(jpegWithOrientation(8, false)), 8);
  assert.equal(jpegOrientation(Uint8Array.from([0xff, 0xd8, 0xff, 0xda, 0, 2])), 1);
  assert.equal(jpegOrientation(Uint8Array.from([1, 2, 3])), 1);
  assert.equal(jpegOrientation(jpegWithOrientation(42)), 1);
});

test('decides how to prepare images', () => {
  assert.equal(preparation('image/jpeg', 1), 'as-is');
  assert.equal(preparation('image/jpeg', 6), 'redraw');
  assert.equal(preparation('image/png', 1), 'as-is');
  assert.equal(preparation('image/webp', 1), 'redraw');
});
