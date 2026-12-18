// JPG to PDF rules. Pure: tested in tests/jpg-to-pdf.test.js.

/** Margins in points (1/72 inch). Small ≈ 6 mm, large ≈ 13 mm. */
export const MARGINS = { none: 0, small: 18, large: 36 };

/**
 * EXIF orientation of a JPEG (1–8), or 1 if none. Phone photos are often stored sideways
 * with orientation 6 or 8; a PDF ignores that tag, so such photos must be re-drawn upright first.
 */
export function jpegOrientation(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return 1;
  let pos = 2;
  while (pos + 4 <= bytes.length && bytes[pos] === 0xff) {
    const marker = bytes[pos + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const length = (bytes[pos + 2] << 8) | bytes[pos + 3];
    const start = pos + 4;
    if (marker === 0xe1 && bytes[start] === 0x45 && bytes[start + 1] === 0x78 && bytes[start + 2] === 0x69 && bytes[start + 3] === 0x66) {
      const tiff = start + 6;
      if (tiff + 8 > bytes.length) return 1;
      const little = bytes[tiff] === 0x49;
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const ifd = tiff + view.getUint32(tiff + 4, little);
      if (ifd + 2 > bytes.length) return 1;
      const count = view.getUint16(ifd, little);
      for (let i = 0; i < count; i++) {
        const at = ifd + 2 + i * 12;
        if (at + 12 > bytes.length) break;
        if (view.getUint16(at, little) === 0x0112) {
          const value = view.getUint16(at + 8, little);
          return value >= 1 && value <= 8 ? value : 1;
        }
      }
      return 1;
    }
    pos = start + length - 2;
  }
  return 1;
}

/** How each image must be prepared: 'as-is' (embed directly) or 'redraw' (re-encode upright as JPG). */
export function preparation(type, orientation) {
  if (type === 'image/png') return 'as-is';
  if (type === 'image/jpeg') return orientation === 1 ? 'as-is' : 'redraw';
  return 'redraw'; // WebP and others: PDF cannot hold them directly
}
