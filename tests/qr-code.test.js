import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encode, svgPath, svgDocument, QUIET_ZONE } from '../src/tools/qr-code/logic.js';

test('encodes a link into a square matrix', () => {
  const m = encode('https://example.com');
  assert.equal(m.size, 25); // version 2
  // Finder pattern: top-left 7x7 has a dark border.
  for (let i = 0; i < 7; i++) {
    assert.ok(m.isDark(0, i));
    assert.ok(m.isDark(i, 0));
  }
  assert.ok(!m.isDark(1, 1));
});

test('longer text gives a bigger code', () => {
  assert.ok(encode('x'.repeat(500)).size > encode('x').size);
});

test('too much data throws tooLong', () => {
  assert.throws(() => encode('x'.repeat(3000)), /tooLong/);
});

test('svg path merges runs and offsets by the quiet zone', () => {
  const fake = { size: 3, isDark: (r, c) => r === 0 && c < 2 };
  assert.equal(svgPath(fake), `M${QUIET_ZONE} ${QUIET_ZONE}h2v1h-2z`);
});

test('svg document contains only the generated path, not the text', () => {
  const svg = svgDocument(encode('<script>alert(1)</script>'));
  assert.ok(svg.startsWith('<svg'));
  assert.ok(!svg.includes('script'));
});
