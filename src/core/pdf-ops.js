// PDF operations with pdf-lib (MIT). Used by the PDF worker; also runs in Node for tests.
// Every function takes and returns Uint8Array, so results can move between threads cheaply.
import { PDFDocument, degrees } from 'pdf-lib';

export const PAGE_SIZES = {
  a4: [595.28, 841.89], // points (1/72 inch)
  letter: [612, 792],
};

function fail(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

/** Opens a PDF or throws a coded error: 'encrypted' | 'unreadable'. */
export async function openPdf(bytes) {
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (error) {
    if (/encrypt/i.test(String(error?.message))) throw fail('encrypted');
    throw fail('unreadable');
  }
}

async function save(doc) {
  doc.setProducer('tiho');
  doc.setCreator('tiho');
  return doc.save({ useObjectStreams: true });
}

export async function pageCount(bytes) {
  return (await openPdf(bytes)).getPageCount();
}

/** Joins whole PDFs in the given order. */
export async function mergePdfs(list) {
  const out = await PDFDocument.create();
  for (const bytes of list) {
    const src = await openPdf(bytes);
    const pages = await out.copyPages(src, src.getPageIndices());
    pages.forEach((page) => out.addPage(page));
  }
  return save(out);
}

/** A new PDF with only the given pages (0-based, in the given order). */
export async function extractPages(bytes, indices) {
  const src = await openPdf(bytes);
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, indices);
  pages.forEach((page) => out.addPage(page));
  return save(out);
}

/** One PDF per given page. */
export async function splitEach(bytes, indices) {
  const src = await openPdf(bytes);
  const results = [];
  for (const index of indices) {
    const out = await PDFDocument.create();
    const [page] = await out.copyPages(src, [index]);
    out.addPage(page);
    results.push(await save(out));
  }
  return results;
}

/** rotations: { pageIndex: extraDegrees } (multiples of 90). Adds to each page's current rotation. */
export async function rotatePages(bytes, rotations) {
  const doc = await openPdf(bytes);
  doc.getPages().forEach((page, index) => {
    const extra = rotations[index] ?? 0;
    if (extra % 360 !== 0) page.setRotation(degrees((((page.getRotation().angle + extra) % 360) + 360) % 360));
  });
  return save(doc);
}

/**
 * Where an image goes on a page. Pure: tested.
 * pageSize: 'fit' (page = image size) | 'a4' | 'letter'. margin in points. Portrait/landscape follows the image.
 */
export function layoutImage(imgW, imgH, pageSize, margin) {
  if (pageSize === 'fit') {
    return { pageW: imgW + margin * 2, pageH: imgH + margin * 2, x: margin, y: margin, w: imgW, h: imgH };
  }
  let [pageW, pageH] = PAGE_SIZES[pageSize];
  if (imgW > imgH) [pageW, pageH] = [pageH, pageW]; // landscape page for landscape images
  const boxW = pageW - margin * 2;
  const boxH = pageH - margin * 2;
  const scale = Math.min(boxW / imgW, boxH / imgH, 1); // never enlarge small images
  const w = imgW * scale;
  const h = imgH * scale;
  return { pageW, pageH, x: (pageW - w) / 2, y: (pageH - h) / 2, w, h };
}

/**
 * images: [{ bytes, type: 'image/jpeg' | 'image/png' }]. One page per image.
 * Images are placed at 72 px per inch for 'fit'; on A4/Letter they are scaled down to fit.
 */
export async function imagesToPdf(images, { pageSize = 'a4', margin = 0 } = {}) {
  const doc = await PDFDocument.create();
  for (const image of images) {
    let embedded;
    try {
      embedded = image.type === 'image/png' ? await doc.embedPng(image.bytes) : await doc.embedJpg(image.bytes);
    } catch {
      throw fail('unreadable');
    }
    const layout = layoutImage(embedded.width, embedded.height, pageSize, margin);
    const page = doc.addPage([layout.pageW, layout.pageH]);
    page.drawImage(embedded, { x: layout.x, y: layout.y, width: layout.w, height: layout.h });
  }
  return save(doc);
}

/**
 * Draws one PNG (a signature) on pages. placements: [{ page, x, y, width, height, rotate }] in PDF points,
 * already converted from screen positions (see tools/sign-pdf/logic.js placeOnPage).
 */
export async function stampImage(bytes, png, placements) {
  const doc = await openPdf(bytes);
  let image;
  try {
    image = await doc.embedPng(png);
  } catch {
    throw fail('failed');
  }
  const pages = doc.getPages();
  for (const p of placements) {
    const page = pages[p.page];
    if (!page) continue;
    page.drawImage(image, { x: p.x, y: p.y, width: p.width, height: p.height, rotate: degrees(p.rotate) });
  }
  return save(doc);
}

/** Page boxes and rotations, for placing things on pages: [{ box: [x0, y0, x1, y1], rotation }] */
export async function pageGeometry(bytes) {
  const doc = await openPdf(bytes);
  return doc.getPages().map((page) => {
    const { x, y, width, height } = page.getCropBox();
    return { box: [x, y, x + width, y + height], rotation: ((page.getRotation().angle % 360) + 360) % 360 };
  });
}
