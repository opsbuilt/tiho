import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { mergePdfs, extractPages, splitEach, rotatePages, imagesToPdf, layoutImage, pageCount, openPdf } from '../src/core/pdf-ops.js';
import { parsePageRanges, formatPageRanges, moveItem } from '../src/core/page-ranges.js';

/** A test PDF whose pages say "A1", "A2", ... */
async function makePdf(label, pages) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) {
    const page = doc.addPage([200 + i, 300]); // width tells pages apart
    page.drawText(`${label}${i}`, { x: 20, y: 150, size: 24, font });
  }
  return doc.save();
}
const widths = async (bytes) => (await PDFDocument.load(bytes)).getPages().map((p) => Math.round(p.getWidth()));

test('merge keeps order and all pages', async () => {
  const merged = await mergePdfs([await makePdf('A', 2), await makePdf('B', 3)]);
  assert.deepEqual(await widths(merged), [201, 202, 201, 202, 203]);
});

test('extract and split', async () => {
  const src = await makePdf('A', 5);
  assert.deepEqual(await widths(await extractPages(src, [4, 0])), [205, 201]);
  const each = await splitEach(src, [1, 3]);
  assert.equal(each.length, 2);
  assert.deepEqual(await widths(each[1]), [204]);
});

test('rotate adds to current rotation', async () => {
  const rotated = await rotatePages(await makePdf('A', 3), { 0: 90, 2: -90 });
  const again = await rotatePages(rotated, { 0: 90 });
  const angles = (await PDFDocument.load(again)).getPages().map((p) => p.getRotation().angle);
  assert.deepEqual(angles, [180, 0, 270]);
});

test('page count and unreadable files', async () => {
  assert.equal(await pageCount(await makePdf('A', 4)), 4);
  await assert.rejects(openPdf(new TextEncoder().encode('not a pdf')), { code: 'unreadable' });
});

test('images to PDF', async () => {
  // 1x1 PNG
  const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
  const pdf = await imagesToPdf([{ bytes: png, type: 'image/png' }, { bytes: png, type: 'image/png' }], { pageSize: 'fit', margin: 0 });
  assert.deepEqual(await widths(pdf), [1, 1]);
  await assert.rejects(imagesToPdf([{ bytes: new Uint8Array([1, 2, 3]), type: 'image/jpeg' }]), { code: 'unreadable' });
});

test('image layout', () => {
  assert.deepEqual(layoutImage(800, 600, 'fit', 10), { pageW: 820, pageH: 620, x: 10, y: 10, w: 800, h: 600 });
  const a4 = layoutImage(4000, 3000, 'a4', 0); // landscape image → landscape A4, scaled to fit
  assert.equal(Math.round(a4.pageW), 842);
  assert.equal(Math.round(a4.w), 794); // limited by the page height
  assert.equal(Math.round(a4.h), 595);
  const small = layoutImage(100, 100, 'a4', 36); // small image is not enlarged, centred
  assert.equal(small.w, 100);
  assert.equal(Math.round(small.x), Math.round((595.28 - 100) / 2));
});

test('page ranges', () => {
  assert.deepEqual(parsePageRanges('1-3, 7', 10).pages, [0, 1, 2, 6]);
  assert.deepEqual(parsePageRanges(' 8- ; –2 ', 10).pages, [0, 1, 7, 8, 9]);
  assert.deepEqual(parsePageRanges('3,3,1', 5).pages, [0, 2]);
  assert.equal(parsePageRanges('', 5).code, 'empty');
  assert.equal(parsePageRanges('a', 5).code, 'invalid');
  assert.equal(parsePageRanges('-', 5).code, 'invalid');
  assert.equal(parsePageRanges('4-9', 5).code, 'outOfRange');
  assert.equal(parsePageRanges('0', 5).code, 'outOfRange');
  assert.equal(parsePageRanges('5-2', 5).code, 'outOfRange');
});

test('format page ranges and move items', () => {
  assert.equal(formatPageRanges([0, 1, 2, 6, 8, 9]), '1-3, 7, 9-10');
  assert.equal(formatPageRanges([]), '');
  assert.deepEqual(moveItem(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
  assert.deepEqual(moveItem(['a', 'b', 'c'], 0, -1), ['a', 'b', 'c']);
});
