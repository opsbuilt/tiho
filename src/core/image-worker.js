// Image work off the main thread, so the page stays responsive.
// Message in:  { id, file: Blob, op: { type, quality, resize?, crop? } }
// Message out: { id, ok: true, blob, srcWidth, srcHeight, width, height } | { id, ok: false, code }
import { targetSize } from './image-math.js';
import { readHead, tooManyPixels } from './image-size.js';

const MAX_PIXELS = 60_000_000; // 60 megapixels: larger images run out of memory on many devices

function fail(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

/** Draws with repeated halving when shrinking a lot: much sharper than one big step. */
function drawScaled(source, sx, sy, sw, sh, width, height, background) {
  let src = source;
  let rect = { x: sx, y: sy, w: sw, h: sh };
  while (rect.w / 2 >= width * 1.5 && rect.h / 2 >= height * 1.5) {
    const half = new OffscreenCanvas(Math.round(rect.w / 2), Math.round(rect.h / 2));
    const hctx = half.getContext('2d');
    hctx.imageSmoothingQuality = 'high';
    hctx.drawImage(src, rect.x, rect.y, rect.w, rect.h, 0, 0, half.width, half.height);
    src = half;
    rect = { x: 0, y: 0, w: half.width, h: half.height };
  }
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, rect.x, rect.y, rect.w, rect.h, 0, 0, width, height);
  return canvas;
}

async function process(file, op) {
  // Refuse oversized pictures from the header, before decoding them (a decoded bomb can crash the tab).
  if (tooManyPixels(await readHead(file), MAX_PIXELS)) throw fail('tooManyPixels');
  let bitmap;
  try {
    bitmap = await createImageBitmap(file); // applies the photo's rotation (EXIF orientation)
  } catch {
    throw fail('unreadable');
  }
  const srcWidth = bitmap.width;
  const srcHeight = bitmap.height;
  if (srcWidth * srcHeight > MAX_PIXELS) {
    bitmap.close();
    throw fail('tooManyPixels');
  }
  const crop = op.crop ?? { x: 0, y: 0, width: srcWidth, height: srcHeight };
  const { width, height } = targetSize(crop.width, crop.height, op.resize);
  if (width * height > MAX_PIXELS) {
    bitmap.close();
    throw fail('tooManyPixels');
  }
  // JPG has no transparency: transparent areas become white instead of black.
  const background = op.type === 'image/jpeg' ? '#ffffff' : null;
  const canvas = drawScaled(bitmap, crop.x, crop.y, crop.width, crop.height, width, height, background);
  bitmap.close();
  const blob = await canvas.convertToBlob({ type: op.type, quality: op.quality });
  if (blob.type !== op.type) throw fail('formatUnsupported'); // e.g. Safari cannot write WebP
  return { blob, srcWidth, srcHeight, width, height };
}

self.onmessage = async (event) => {
  const { id, file, op } = event.data;
  try {
    const result = await process(file, op);
    self.postMessage({ id, ok: true, ...result });
  } catch (error) {
    self.postMessage({ id, ok: false, code: error?.code ?? 'failed' });
  }
};
