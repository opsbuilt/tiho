// Pure helpers for Compress PDF: which images to touch, how far to shrink, raw pixel decoding.
// Tested in tests/compress-pdf.test.js.

export const LEVELS = {
  light: { maxSide: 2400, quality: 0.8 },
  recommended: { maxSide: 1600, quality: 0.65 },
  strong: { maxSide: 1100, quality: 0.5 },
};

/** New size for an image: longest side at most maxSide, never enlarged. */
export function shrinkTo(width, height, maxSide) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/**
 * Decides whether an image can be re-compressed safely.
 * info: { filters: string[], colorSpace: string | null, components: number | null, bits, imageMask, hasMask, width, height, decodeParms }
 * → 'jpeg' (JPEG data the browser can read) | 'raw' (zlib pixels we can read) | null (leave it alone)
 */
export function imageKind(info) {
  if (info.imageMask || info.hasMask) return null; // stencils and colour-key masks: keep exact
  if (info.width * info.height < 40000) return null; // tiny images (icons, lines): not worth it
  const f = info.filters;
  if (f.length === 1 && f[0] === 'DCTDecode') return 'jpeg';
  if (f.length === 1 && f[0] === 'FlateDecode' && info.bits === 8 && (info.components === 1 || info.components === 3)) {
    const predictor = info.decodeParms?.predictor ?? 1;
    if (predictor === 1 || predictor >= 10) return 'raw';
  }
  return null;
}

/** Number of colour channels for a colour space name (ICCBased gives its N). null = not supported. */
export function componentsOf(colorSpace, iccN) {
  if (colorSpace === 'DeviceRGB' || colorSpace === 'CalRGB') return 3;
  if (colorSpace === 'DeviceGray' || colorSpace === 'CalGray') return 1;
  if (colorSpace === 'ICCBased' && (iccN === 1 || iccN === 3)) return iccN;
  return null;
}

/** Undoes PNG row filters (Predictor 10–15). data = filtered rows, each starting with a filter-type byte. */
export function unpredictPng(data, width, components) {
  const rowBytes = width * components;
  const rows = Math.floor(data.length / (rowBytes + 1));
  const out = new Uint8Array(rows * rowBytes);
  for (let y = 0; y < rows; y++) {
    const type = data[y * (rowBytes + 1)];
    const src = y * (rowBytes + 1) + 1;
    const dst = y * rowBytes;
    for (let x = 0; x < rowBytes; x++) {
      const raw = data[src + x];
      const left = x >= components ? out[dst + x - components] : 0;
      const up = y > 0 ? out[dst - rowBytes + x] : 0;
      const upLeft = y > 0 && x >= components ? out[dst - rowBytes + x - components] : 0;
      let value;
      if (type === 0) value = raw;
      else if (type === 1) value = raw + left;
      else if (type === 2) value = raw + up;
      else if (type === 3) value = raw + ((left + up) >> 1);
      else if (type === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        value = raw + (pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft);
      } else throw new Error('predictor');
      out[dst + x] = value & 255;
    }
  }
  return out;
}

/** Gray or RGB pixels → RGBA for a canvas. */
export function toRgba(pixels, width, height, components) {
  const out = new Uint8ClampedArray(width * height * 4);
  for (let i = 0, j = 0; i < width * height; i++, j += components) {
    out[i * 4] = pixels[j];
    out[i * 4 + 1] = components === 3 ? pixels[j + 1] : pixels[j];
    out[i * 4 + 2] = components === 3 ? pixels[j + 2] : pixels[j];
    out[i * 4 + 3] = 255;
  }
  return out;
}

/** Keep the new version only if it saves at least 10%. */
export const worthIt = (before, after) => after < before * 0.9;
