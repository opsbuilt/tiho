// Compress PDF: re-saves the photos inside a PDF as smaller JPGs. Text, fonts and drawings are not touched.
// Runs inside the PDF worker (uses OffscreenCanvas + createImageBitmap there).
import { PDFName, PDFArray, PDFNumber, PDFRawStream, PDFDict, PDFBool } from 'pdf-lib';
import { Unzlib } from 'fflate';
import { tooManyPixels } from './image-size.js';
import { openPdf } from './pdf-ops.js';
import { LEVELS, shrinkTo, imageKind, componentsOf, unpredictPng, toRgba, worthIt } from './pdf-image-math.js';

const N = (name) => PDFName.of(name);
const nameOf = (obj) => (obj instanceof PDFName ? obj.asString().slice(1) : null);

function describe(doc, dict) {
  const lookup = (key) => dict.lookup(N(key));
  const filter = lookup('Filter');
  const filters = filter instanceof PDFArray ? filter.asArray().map((f) => nameOf(doc.context.lookup(f))) : filter ? [nameOf(filter)] : [];
  const cs = lookup('ColorSpace');
  let colorSpace = nameOf(cs);
  let iccN = null;
  if (cs instanceof PDFArray) {
    colorSpace = nameOf(doc.context.lookup(cs.get(0)));
    if (colorSpace === 'ICCBased') iccN = doc.context.lookup(cs.get(1))?.dict?.lookup(N('N'))?.asNumber?.() ?? null;
  }
  let parms = lookup('DecodeParms');
  if (parms instanceof PDFArray) parms = doc.context.lookup(parms.get(0));
  const predictor = parms instanceof PDFDict ? parms.lookup(N('Predictor'))?.asNumber?.() : undefined;
  const imageMask = lookup('ImageMask');
  return {
    filters,
    colorSpace,
    components: componentsOf(colorSpace, iccN),
    bits: lookup('BitsPerComponent')?.asNumber?.() ?? 8,
    imageMask: imageMask instanceof PDFBool && imageMask.asBoolean(),
    hasMask: !!dict.get(N('Mask')) || !!lookup('Decode'),
    width: lookup('Width')?.asNumber?.() ?? 0,
    height: lookup('Height')?.asNumber?.() ?? 0,
    decodeParms: predictor ? { predictor } : null,
    smask: dict.get(N('SMask')),
    isSmask: false,
  };
}

const MAX_PIXELS = 60e6; // same limit as the image tools

/**
 * Unpacks zlib data but stops as soon as it grows past maxBytes. A hostile PDF can hold a few KB
 * that expand to gigabytes; this keeps memory bounded by what the image says it is.
 */
export function inflateBounded(data, maxBytes) {
  const chunks = [];
  let total = 0;
  const stream = new Unzlib((chunk) => {
    total += chunk.length;
    if (total > maxBytes) throw new Error('tooBig');
    chunks.push(chunk);
  });
  stream.push(data, true);
  const out = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

async function decode(kind, stream, info) {
  if (info.width * info.height > MAX_PIXELS) throw new Error('tooManyPixels');
  if (kind === 'jpeg') {
    const jpeg = stream.getContents();
    if (tooManyPixels(jpeg, MAX_PIXELS)) throw new Error('tooManyPixels'); // the JPEG's own header, not only the PDF's claim
    return createImageBitmap(new Blob([jpeg], { type: 'image/jpeg' }));
  }
  // Exact size: one byte per component per pixel, plus one filter byte per row when PNG-predicted.
  const expected = info.width * info.height * info.components + info.height;
  let pixels = inflateBounded(stream.getContents(), expected);
  if ((info.decodeParms?.predictor ?? 1) >= 10) pixels = unpredictPng(pixels, info.width, info.components);
  if (pixels.length < info.width * info.height * info.components) throw new Error('short');
  return new ImageData(toRgba(pixels, info.width, info.height, info.components), info.width, info.height);
}

/** → { bytes, before, after, images, changed } */
export async function compressPdf(bytes, levelName = 'recommended') {
  const level = LEVELS[levelName] ?? LEVELS.recommended;
  const doc = await openPdf(bytes);
  const context = doc.context;

  // Soft masks (transparency of another image) must stay as they are.
  const smasks = new Set();
  for (const [, obj] of context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) {
      const s = obj.dict.get(N('SMask'));
      if (s) smasks.add(s.toString());
    }
  }

  let images = 0;
  let changed = 0;
  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream) || nameOf(obj.dict.lookup(N('Subtype'))) !== 'Image') continue;
    images++;
    if (smasks.has(ref.toString())) continue;
    const info = describe(doc, obj.dict);
    const kind = imageKind(info);
    if (!kind) continue;
    try {
      const source = await decode(kind, obj, info);
      const size = shrinkTo(info.width, info.height, level.maxSide);
      const canvas = new OffscreenCanvas(size.width, size.height);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size.width, size.height);
      if (source instanceof ImageData) {
        const full = new OffscreenCanvas(info.width, info.height);
        full.getContext('2d').putImageData(source, 0, 0);
        ctx.drawImage(full, 0, 0, size.width, size.height);
      } else {
        ctx.drawImage(source, 0, 0, size.width, size.height);
        source.close?.();
      }
      const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: level.quality });
      const jpeg = new Uint8Array(await blob.arrayBuffer());
      if (!worthIt(obj.getContentsSize(), jpeg.length)) continue;
      const dict = {
        Type: 'XObject',
        Subtype: 'Image',
        Width: size.width,
        Height: size.height,
        ColorSpace: 'DeviceRGB',
        BitsPerComponent: 8,
        Filter: 'DCTDecode',
      };
      const replacement = context.stream(jpeg, dict);
      if (info.smask) replacement.dict.set(N('SMask'), info.smask);
      const intent = obj.dict.get(N('Intent'));
      if (intent) replacement.dict.set(N('Intent'), intent);
      context.assign(ref, replacement);
      changed++;
    } catch {
      // An image we can't read stays exactly as it was.
    }
  }
  doc.setProducer('tiho');
  const out = await doc.save({ useObjectStreams: true });
  return { bytes: out, before: bytes.length, after: out.length, images, changed };
}
