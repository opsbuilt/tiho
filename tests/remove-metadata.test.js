import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripMetadata, detectFormat } from '../src/tools/remove-metadata/logic.js';

const bytes = (...parts) => {
  const flat = parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p));
  return Uint8Array.from(flat);
};
const u16be = (n) => [(n >> 8) & 255, n & 255];
const u32be = (n) => [(n >>> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255];
const u16le = (n) => [n & 255, (n >> 8) & 255];
const u32le = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
const segment = (marker, ...data) => {
  const body = bytes(...data);
  return [0xff, marker, ...u16be(body.length + 2), ...body];
};

// Minimal little-endian TIFF: IFD0 with Make + GPS pointer; GPS IFD with latitude.
function tiffWithGps() {
  const entry = (tag, type, count, value) => [...u16le(tag), ...u16le(type), ...u32le(count), ...u32le(value)];
  const gpsOffset = 8 + 2 + 2 * 12 + 4;
  return [
    ...'II'.split('').map((c) => c.charCodeAt(0)), ...u16le(42), ...u32le(8),
    ...u16le(2), ...entry(0x010f, 2, 4, 0x00636241), ...entry(0x8825, 4, 1, gpsOffset), ...u32le(0),
    ...u16le(1), ...entry(0x0002, 5, 3, 0), ...u32le(0),
  ];
}

function jpegWithMetadata() {
  return bytes(
    [0xff, 0xd8],
    segment(0xe0, 'JFIF\0', [1, 1, 0, 0, 1, 0, 1, 0, 0]),
    segment(0xe1, 'Exif\0\0', tiffWithGps()),
    segment(0xe2, 'ICC_PROFILE\0', [1, 1, 9, 9]),
    segment(0xfe, 'shot by someone'),
    segment(0xdb, [0, 1, 2, 3]),
    [0xff, 0xda, 0, 4, 9, 9, 0x12, 0xff, 0x00, 0x34, 0xff, 0xd9],
    'TRAILING SECRET',
  );
}

test('detects formats', () => {
  assert.equal(detectFormat(bytes([0xff, 0xd8, 0xff])), 'jpeg');
  assert.equal(detectFormat(bytes('\x89PNG\r\n\x1a\n')), 'png');
  assert.equal(detectFormat(bytes('RIFF', u32le(4), 'WEBP')), 'webp');
  assert.equal(detectFormat(bytes('GIF89a')), null);
});

test('JPEG: removes EXIF, comments and trailing data; keeps JFIF, ICC and picture', () => {
  const input = jpegWithMetadata();
  const { bytes: out, found } = stripMetadata(input);
  const text = new TextDecoder('latin1').decode(out);
  assert.ok(!text.includes('Exif'));
  assert.ok(!text.includes('shot by someone'));
  assert.ok(!text.includes('TRAILING SECRET'));
  assert.ok(text.includes('JFIF'));
  assert.ok(text.includes('ICC_PROFILE'));
  assert.deepEqual([...out.slice(-6)], [0x12, 0xff, 0x00, 0x34, 0xff, 0xd9]); // picture data untouched
  assert.deepEqual(found, ['location', 'camera', 'other']);
});

test('JPEG without metadata comes back unchanged', () => {
  const clean = bytes([0xff, 0xd8], segment(0xe0, 'JFIF\0', [1, 1, 0, 0, 1, 0, 1, 0, 0]), segment(0xdb, [0]), [0xff, 0xda, 0, 2, 7, 0xff, 0xd9]);
  const { bytes: out, found } = stripMetadata(clean);
  assert.deepEqual(out, clean);
  assert.deepEqual(found, []);
});

test('PNG: drops text, time and eXIf chunks; keeps image chunks', () => {
  const chunk = (type, ...data) => {
    const body = bytes(...data);
    return [...u32be(body.length), ...bytes(type), ...body, 0, 0, 0, 0];
  };
  const png = bytes(
    '\x89PNG\r\n\x1a\n',
    chunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]),
    chunk('tEXt', 'Author\0Someone'),
    chunk('tIME', [7, 234, 12, 18, 10, 0, 0]),
    chunk('IDAT', [1, 2, 3]),
    chunk('IEND'),
  );
  const { bytes: out, found } = stripMetadata(png);
  const text = new TextDecoder('latin1').decode(out);
  assert.ok(!text.includes('Someone'));
  assert.ok(!text.includes('tIME'));
  assert.ok(text.includes('IHDR') && text.includes('IDAT') && text.includes('IEND'));
  assert.deepEqual(found, ['dates', 'other']);
});

test('WebP: drops EXIF and XMP chunks, clears flags, fixes size', () => {
  const chunk = (type, ...data) => {
    const body = bytes(...data);
    return [...bytes(type), ...u32le(body.length), ...body, ...(body.length % 2 ? [0] : [])];
  };
  const parts = [
    chunk('VP8X', [0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    chunk('VP8 ', [1, 2, 3, 4]),
    chunk('EXIF', tiffWithGps()),
    chunk('XMP ', '<x:xmpmeta>tiff:Model</x:xmpmeta>'),
  ];
  const body = parts.flat();
  const webp = bytes('RIFF', u32le(4 + body.length), 'WEBP', body);
  const { bytes: out, found } = stripMetadata(webp);
  const text = new TextDecoder('latin1').decode(out);
  assert.ok(!text.includes('EXIF') && !text.includes('xmpmeta'));
  assert.equal(out[12 + 8] & 0x0c, 0); // flags cleared
  assert.equal(new DataView(out.buffer).getUint32(4, true), out.length - 8);
  assert.deepEqual(found, ['location', 'camera', 'other']);
});

test('broken files throw', () => {
  assert.throws(() => stripMetadata(bytes('hello')), /unsupported/);
  assert.throws(() => stripMetadata(bytes([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 1])), /corrupt/);
});
