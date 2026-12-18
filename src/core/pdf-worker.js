// PDF work off the main thread.
// In:  { id, op: 'merge' | 'extract' | 'splitEach' | 'rotate' | 'images' | 'count', args }
// Out: { id, ok: true, result } | { id, ok: false, code }
import { mergePdfs, extractPages, splitEach, rotatePages, imagesToPdf, pageCount, stampImage, pageGeometry } from './pdf-ops.js';
import { compressPdf } from './pdf-compress.js';

const OPS = {
  merge: ({ files }) => mergePdfs(files),
  extract: ({ file, pages }) => extractPages(file, pages),
  splitEach: ({ file, pages }) => splitEach(file, pages),
  rotate: ({ file, rotations }) => rotatePages(file, rotations),
  images: ({ images, options }) => imagesToPdf(images, options),
  count: ({ file }) => pageCount(file),
  stamp: ({ file, png, placements }) => stampImage(file, png, placements),
  geometry: ({ file }) => pageGeometry(file),
  compress: ({ file, level }) => compressPdf(file, level),
};

self.onmessage = async (event) => {
  const { id, op, args } = event.data;
  try {
    const result = await OPS[op](args);
    const list = Array.isArray(result) ? result : result?.bytes ? [result.bytes] : [result];
    const transfer = list.filter((r) => r instanceof Uint8Array).map((r) => r.buffer);
    self.postMessage({ id, ok: true, result }, transfer);
  } catch (error) {
    self.postMessage({ id, ok: false, code: error?.code ?? 'failed' });
  }
};
