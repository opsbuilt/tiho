// Reads an image's width and height from its file header, without decoding it. Pure: tested in
// tests/image-size.test.js. Used to refuse oversized images before decoding them: a small file can
// claim a huge picture and run the device out of memory ("decompression bomb").

const HEAD_BYTES = 1024 * 1024; // headers sit at the start; JPEG may have ~64 KB of EXIF first

/** Bytes to pass to readImageSize: the start of the file is enough. */
export async function readHead(file) {
  return new Uint8Array(await file.slice(0, HEAD_BYTES).arrayBuffer());
}

const u16be = (b, i) => (b[i] << 8) | b[i + 1];
const u16le = (b, i) => b[i] | (b[i + 1] << 8);
const u24le = (b, i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
const u32be = (b, i) => ((b[i] << 24) >>> 0) + ((b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]);
const i32le = (b, i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24);
const ascii = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));

/** → { width, height } or null when the format is unknown or the header is cut off. */
export function readImageSize(b) {
  if (!b || b.length < 26) return null;
  // PNG: signature, then IHDR
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { width: u32be(b, 16), height: u32be(b, 20) };
  // GIF
  if (ascii(b, 0, 3) === 'GIF') return { width: u16le(b, 6), height: u16le(b, 8) };
  // BMP (height may be negative = top-down)
  if (b[0] === 0x42 && b[1] === 0x4d) return { width: Math.abs(i32le(b, 18)), height: Math.abs(i32le(b, 22)) };
  // WebP
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP' && b.length >= 30) {
    const kind = ascii(b, 12, 4);
    if (kind === 'VP8 ') return { width: u16le(b, 26) & 0x3fff, height: u16le(b, 28) & 0x3fff };
    if (kind === 'VP8L') {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    if (kind === 'VP8X') return { width: u24le(b, 24) + 1, height: u24le(b, 27) + 1 };
    return null;
  }
  // JPEG: walk the markers to the first frame header (SOF0–SOF15, not DHT/JPG/DAC)
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1];
      if (marker === 0xff) {
        i++;
        continue;
      }
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { width: u16be(b, i + 7), height: u16be(b, i + 5) };
      }
      if (marker === 0xd9 || marker === 0xda) return null;
      i += 2 + u16be(b, i + 2);
    }
    return null;
  }
  // AVIF / HEIC (ISO media files): the largest "ispe" (image size) box in the header
  if (ascii(b, 4, 4) === 'ftyp') {
    let best = null;
    for (let i = 4; i + 16 <= b.length; i++) {
      if (b[i] === 0x69 && ascii(b, i, 4) === 'ispe') {
        const size = { width: u32be(b, i + 8), height: u32be(b, i + 12) };
        if (!best || size.width * size.height > best.width * best.height) best = size;
      }
    }
    return best;
  }
  return null;
}

/** True when the header says the picture is larger than maxPixels. Unknown sizes pass (the decoder decides). */
export function tooManyPixels(bytes, maxPixels) {
  const size = readImageSize(bytes);
  return !!size && size.width * size.height > maxPixels;
}
