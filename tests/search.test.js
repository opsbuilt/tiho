import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchTools, normalize } from '../src/core/search.js';

const entries = [
  { id: 'merge-pdf', name: 'Merge PDF', description: 'Combine several PDFs into one file.', keywords: ['merge', 'combine', 'join', 'pdf'] },
  { id: 'split-pdf', name: 'Split PDF', description: 'Split a PDF or pick the pages you need.', keywords: ['split', 'pdf'] },
  { id: 'word-counter', name: 'Word counter', description: 'Count words and characters.', keywords: ['words', 'characters'] },
  { id: 'vat-calculator', name: 'EU VAT calculator', description: 'Add or remove VAT.', keywords: ['vat', 'ddv', 'mwst'] },
];
const ids = (list) => list.map((e) => e.id);

test('normalize strips accents and case', () => {
  assert.equal(normalize('  Čšž  ÓÁ '), 'csz oa');
});

test('empty query returns everything in order', () => {
  assert.deepEqual(ids(searchTools('', entries)), ids(entries));
});

test('name prefix ranks first', () => {
  assert.equal(searchTools('mer', entries)[0].id, 'merge-pdf');
});

test('all words must match', () => {
  assert.deepEqual(ids(searchTools('split pdf', entries)), ['split-pdf']);
});

test('keywords match (other-language VAT names)', () => {
  assert.deepEqual(ids(searchTools('DDV', entries)), ['vat-calculator']);
});

test('fuzzy letters in order', () => {
  assert.deepEqual(ids(searchTools('wrdcnt', entries)), ['word-counter']);
});

test('no match returns empty list', () => {
  assert.deepEqual(searchTools('zebra', entries), []);
});
