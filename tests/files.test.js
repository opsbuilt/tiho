import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFiles, extensionOf, MB } from '../src/core/files.js';

const file = (name, size = 10) => ({ name, size });

test('extensionOf', () => {
  assert.equal(extensionOf('Report.Final.PDF'), '.pdf');
  assert.equal(extensionOf('noext'), '');
});

test('accepts matching files', () => {
  const r = checkFiles([file('a.txt')], { accepts: ['.txt'] });
  assert.equal(r.ok.length, 1);
  assert.equal(r.errors.length, 0);
});

test('rejects wrong type and too large', () => {
  const r = checkFiles([file('a.exe'), file('b.txt', 6 * MB), file('c.txt')], { accepts: ['.txt'], maxBytes: 5 * MB, multiple: true });
  assert.deepEqual(r.errors.map((e) => e.code), ['wrongType', 'tooLarge']);
  assert.deepEqual(r.ok.map((f) => f.name), ['c.txt']);
});

test('one file only when multiple is off', () => {
  const r = checkFiles([file('a.txt'), file('b.txt')], { accepts: ['.txt'] });
  assert.equal(r.errors[0].code, 'tooMany');
  assert.equal(r.ok.length, 0);
});
