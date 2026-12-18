// PDF work off the main thread.
// In:  { id, op: 'merge' | 'extract' | 'splitEach' | 'rotate' | 'images' | 'count', args }
// Out: { id, ok: true, result } | { id, ok: false, code }
import { mergePdfs, extractPages, splitEach, rotatePages, imagesToPdf, pageCount } from './pdf-ops.js';

const OPS = {
  merge: ({ files }) => mergePdfs(files),
  extract: ({ file, pages }) => extractPages(file, pages),
  splitEach: ({ file, pages }) => splitEach(file, pages),
  rotate: ({ file, rotations }) => rotatePages(file, rotations),
  images: ({ images, options }) => imagesToPdf(images, options),
  count: ({ file }) => pageCount(file),
};

self.onmessage = async (event) => {
  const { id, op, args } = event.data;
  try {
    const result = await OPS[op](args);
    const transfer = result instanceof Uint8Array ? [result.buffer] : Array.isArray(result) ? result.map((r) => r.buffer) : [];
    self.postMessage({ id, ok: true, result }, transfer);
  } catch (error) {
    self.postMessage({ id, ok: false, code: error?.code ?? 'failed' });
  }
};
