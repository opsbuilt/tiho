import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggestTools } from '../src/core/suggest.js';
import { tools } from '../src/core/registry.js';

const ids = (names) => suggestTools(names, tools).map((t) => t.id);

test('PDF files get PDF tools', () => {
  const pdf = ids(['report.PDF']);
  assert.ok(pdf.includes('merge-pdf') && pdf.includes('compress-pdf') && pdf.includes('sign-pdf'));
  assert.ok(!pdf.includes('jpg-to-pdf'));
});

test('photos get image tools first, then JPG to PDF', () => {
  const jpg = ids(['a.jpg', 'b.JPEG']);
  assert.equal(jpg[0], 'compress-image');
  assert.equal(jpg.at(-1), 'jpg-to-pdf');
  assert.ok(!jpg.includes('heic-to-jpg'));
});

test('HEIC goes to HEIC to JPG first', () => {
  assert.equal(ids(['IMG_1.HEIC'])[0], 'heic-to-jpg');
});

test('text files, mixed files, unknown files', () => {
  assert.deepEqual(ids(['notes.txt']), ['word-counter']);
  assert.deepEqual(ids(['a.pdf', 'b.jpg']), []);
  assert.deepEqual(ids(['archive.zip']), []);
  assert.deepEqual(ids(['README']), []);
});

test('several files leave out one-file tools', () => {
  const many = ids(['a.pdf', 'b.pdf']);
  assert.deepEqual(many, ['merge-pdf']);
  assert.ok(ids(['a.pdf']).includes('split-pdf'));
  assert.ok(!ids(['a.jpg', 'b.jpg']).includes('crop-image'));
});

test('one PDF: Merge goes last', () => {
  assert.equal(ids(['a.pdf']).at(-1), 'merge-pdf');
  assert.equal(ids(['a.pdf'])[0], 'compress-pdf');
});
