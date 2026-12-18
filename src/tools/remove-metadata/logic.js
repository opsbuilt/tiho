// Removes metadata from JPG, PNG and WebP files by cutting out the metadata blocks.
// The picture data is copied byte for byte: no re-compression, no quality loss.
// Pure (works on Uint8Array): tested in tests/remove-metadata.test.js.
//
// Kept on purpose: JFIF header (APP0), colour profiles (ICC), Adobe colour info (APP14).
// Without them colours can shift. They do not hold personal data.

const td = new TextDecoder('latin1');
const ascii = (bytes, start, length) => td.decode(bytes.subarray(start, start + length));

// ---------- What did the metadata contain? (for the "Removed: location, camera details" message)

const CAMERA_TAGS = new Set([0x010f, 0x0110, 0x0131, 0xa431, 0xa432, 0xa433, 0xa434, 0xa435]); // make, model, software, serials, lens
const DATE_TAGS = new Set([0x0132, 0x9003, 0x9004]);

/** Reads a TIFF/EXIF block and adds categories to `found`. Never throws. */
export function inspectTiff(bytes, found) {
  try {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const little = ascii(bytes, 0, 2) === 'II';
    const u16 = (o) => view.getUint16(o, little);
    const u32 = (o) => view.getUint32(o, little);
    const entries = (ifd) => {
      const list = [];
      if (ifd <= 0 || ifd + 2 > bytes.length) return list;
      const count = u16(ifd);
      for (let i = 0; i < count && ifd + 2 + (i + 1) * 12 <= bytes.length; i++) {
        const at = ifd + 2 + i * 12;
        list.push({ tag: u16(at), value: u32(at + 8) });
      }
      return list;
    };
    found.add('other');
    const ifd0 = u32(4);
    const tags0 = entries(ifd0);
    for (const { tag, value } of tags0) {
      if (CAMERA_TAGS.has(tag)) found.add('camera');
      if (DATE_TAGS.has(tag)) found.add('dates');
      if (tag === 0x8825 && entries(value).some((e) => e.tag >= 0x0001 && e.tag <= 0x0004)) found.add('location');
      if (tag === 0x8769) {
        for (const e of entries(value)) {
          if (DATE_TAGS.has(e.tag)) found.add('dates');
          if (CAMERA_TAGS.has(e.tag)) found.add('camera');
        }
      }
    }
    const next = ifd0 + 2 + u16(ifd0) * 12;
    if (next + 4 <= bytes.length && u32(next) !== 0) found.add('thumbnail');
  } catch {
    found.add('other');
  }
}

function inspectXmp(text, found) {
  found.add('other');
  if (/GPSLatitude|GPSLongitude|exif:GPS/i.test(text)) found.add('location');
  if (/tiff:Make|tiff:Model|aux:Lens|aux:SerialNumber/i.test(text)) found.add('camera');
  if (/DateTimeOriginal|xmp:CreateDate|photoshop:DateCreated/i.test(text)) found.add('dates');
}

// ---------- JPEG

function stripJpeg(bytes, found) {
  const out = [bytes.subarray(0, 2)]; // SOI
  let pos = 2;
  while (pos < bytes.length) {
    if (bytes[pos] !== 0xff) throw new Error('corrupt');
    let markerPos = pos;
    while (bytes[pos] === 0xff) pos++; // fill bytes
    const marker = bytes[pos];
    pos++;
    if (marker === 0xd9) {
      out.push(bytes.subarray(markerPos, pos)); // EOI: anything after it (hidden extra images) is dropped
      return out;
    }
    if (marker === 0xda) {
      // Start of scan: copy compressed picture data up to and including EOI.
      let end = pos;
      while (end + 1 < bytes.length && !(bytes[end] === 0xff && bytes[end + 1] === 0xd9)) end++;
      out.push(bytes.subarray(markerPos, Math.min(end + 2, bytes.length)));
      return out;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      out.push(bytes.subarray(markerPos, pos));
      continue;
    }
    if (pos + 2 > bytes.length) throw new Error('corrupt');
    const length = (bytes[pos] << 8) | bytes[pos + 1];
    const end = pos + length;
    if (length < 2 || end > bytes.length) throw new Error('corrupt');
    const data = bytes.subarray(pos + 2, end);
    let keep = true;
    if (marker === 0xe1) {
      keep = false;
      if (ascii(data, 0, 6) === 'Exif\0\0') inspectTiff(data.subarray(6), found);
      else inspectXmp(td.decode(data), found);
    } else if (marker === 0xe2) {
      keep = ascii(data, 0, 12) === 'ICC_PROFILE\0';
      if (!keep) found.add('other');
    } else if (marker === 0xe0) {
      keep = ascii(data, 0, 5) === 'JFIF\0';
      if (!keep) found.add('thumbnail');
    } else if ((marker >= 0xe3 && marker <= 0xed) || marker === 0xef || marker === 0xfe) {
      keep = false; // other APP blocks (IPTC, maker notes, previews) and comments
      found.add('other');
    }
    if (keep) out.push(bytes.subarray(markerPos, end));
    pos = end;
  }
  return out;
}

// ---------- PNG

const PNG_DROP = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);

function stripPng(bytes, found) {
  const out = [bytes.subarray(0, 8)];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 8;
  while (pos + 12 <= bytes.length) {
    const length = view.getUint32(pos);
    const type = ascii(bytes, pos + 4, 4);
    const end = pos + 12 + length;
    if (end > bytes.length) throw new Error('corrupt');
    if (PNG_DROP.has(type)) {
      if (type === 'eXIf') inspectTiff(bytes.subarray(pos + 8, pos + 8 + length), found);
      else if (type === 'tIME') found.add('dates');
      else inspectXmp(td.decode(bytes.subarray(pos + 8, pos + 8 + length)), found);
    } else {
      out.push(bytes.subarray(pos, end));
    }
    pos = end;
    if (type === 'IEND') break;
  }
  return out;
}

// ---------- WebP

function stripWebp(bytes, found) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks = [];
  let pos = 12;
  let vp8x = null;
  while (pos + 8 <= bytes.length) {
    const type = ascii(bytes, pos, 4);
    const size = view.getUint32(pos + 4, true);
    const end = pos + 8 + size + (size % 2);
    if (pos + 8 + size > bytes.length) throw new Error('corrupt');
    const chunk = bytes.slice(pos, Math.min(end, bytes.length));
    if (type === 'EXIF') {
      const data = bytes.subarray(pos + 8, pos + 8 + size);
      inspectTiff(ascii(data, 0, 6) === 'Exif\0\0' ? data.subarray(6) : data, found);
    } else if (type === 'XMP ') {
      inspectXmp(td.decode(bytes.subarray(pos + 8, pos + 8 + size)), found);
    } else {
      if (type === 'VP8X') vp8x = chunk;
      chunks.push(chunk);
    }
    pos = end;
  }
  if (vp8x) vp8x[8] &= ~(0x08 | 0x04); // clear the "has EXIF" and "has XMP" flags
  const total = 4 + chunks.reduce((sum, c) => sum + c.length, 0);
  const header = new Uint8Array(12);
  header.set(bytes.subarray(0, 12));
  new DataView(header.buffer).setUint32(4, total, true);
  return [header, ...chunks];
}

// ---------- Entry point

export function detectFormat(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpeg';
  // Compare raw bytes: the browser's "latin1" decoder is really windows-1252 and changes 0x89.
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return 'png';
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') return 'webp';
  return null;
}

/**
 * stripMetadata(Uint8Array) → { bytes, format, found: string[] }
 * found lists what was removed: location, camera, dates, thumbnail, other. Empty = nothing found.
 * Throws Error('unsupported') or Error('corrupt').
 */
export function stripMetadata(input) {
  const format = detectFormat(input);
  if (!format) throw new Error('unsupported');
  const found = new Set();
  const parts = format === 'jpeg' ? stripJpeg(input, found) : format === 'png' ? stripPng(input, found) : stripWebp(input, found);
  const length = parts.reduce((sum, p) => sum + p.length, 0);
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.length;
  }
  const order = ['location', 'camera', 'dates', 'thumbnail', 'other'];
  return { bytes, format, found: order.filter((c) => found.has(c)) };
}
