// QR code rules. Encoding comes from the `qrcode` library (MIT); drawing is our own,
// so no library-generated markup ever goes into the page. Tested in tests/qr-code.test.js.
import QR from 'qrcode/lib/core/qrcode.js';

export const QUIET_ZONE = 4; // modules of white border, required by the QR standard

/** Returns { size, isDark(row, col) } or throws Error('tooLong'). Error correction M (15%). */
export function encode(text) {
  let qr;
  try {
    qr = QR.create(text, { errorCorrectionLevel: 'M' });
  } catch {
    throw new Error('tooLong');
  }
  const { size, data } = qr.modules;
  return { size, isDark: (row, col) => data[row * size + col] === 1 };
}

/** One SVG path for all dark modules: each dark run in a row becomes one rectangle. */
export function svgPath(matrix, margin = QUIET_ZONE) {
  const parts = [];
  for (let row = 0; row < matrix.size; row++) {
    let col = 0;
    while (col < matrix.size) {
      if (!matrix.isDark(row, col)) {
        col++;
        continue;
      }
      const start = col;
      while (col < matrix.size && matrix.isDark(row, col)) col++;
      parts.push(`M${start + margin} ${row + margin}h${col - start}v1h${start - col}z`);
    }
  }
  return parts.join('');
}

/** A complete, standalone SVG file. Only numbers and fixed colours go into it. */
export function svgDocument(matrix, { dark = '#1F2A36', light = '#FFFFFF' } = {}) {
  const total = matrix.size + QUIET_ZONE * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${light}"/><path fill="${dark}" d="${svgPath(matrix)}"/></svg>\n`;
}

/** Draws the code on a canvas of about `pixels` width, with whole pixels per module. */
export function drawToCanvas(canvas, matrix, pixels, { dark = '#1F2A36', light = '#FFFFFF' } = {}) {
  const total = matrix.size + QUIET_ZONE * 2;
  const scale = Math.max(1, Math.floor(pixels / total));
  canvas.width = canvas.height = total * scale;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = dark;
  for (let row = 0; row < matrix.size; row++) {
    for (let col = 0; col < matrix.size; col++) {
      if (matrix.isDark(row, col)) ctx.fillRect((col + QUIET_ZONE) * scale, (row + QUIET_ZONE) * scale, scale, scale);
    }
  }
}
