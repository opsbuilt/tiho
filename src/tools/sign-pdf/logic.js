// Sign PDF rules. Pure: tested in tests/sign-pdf.test.js.

/**
 * Where to draw an image so it looks upright where the person placed it.
 * box: page box in PDF points [x0, y0, x1, y1]; rotation: the page's /Rotate (0, 90, 180, 270);
 * rect: { x, y, width, height } in "visual" points: origin top-left of the page as shown on screen.
 * → { x, y, width, height, rotate } for pdf-lib drawImage (rotate in degrees, counter-clockwise).
 */
export function placeOnPage(box, rotation, rect) {
  const [x0, y0, x1, y1] = box;
  const r = ((rotation % 360) + 360) % 360;
  const map = (u, v) =>
    r === 90 ? [x0 + v, y0 + u] : r === 180 ? [x1 - u, y0 + v] : r === 270 ? [x1 - v, y1 - u] : [x0 + u, y1 - v];
  const [x, y] = map(rect.x, rect.y + rect.height); // the visual bottom-left corner
  return { x, y, width: rect.width, height: rect.height, rotate: r };
}

/** Page size as shown on screen (width and height swap for sideways pages). */
export function visualSize(box, rotation) {
  const w = box[2] - box[0];
  const h = box[3] - box[1];
  return rotation % 180 === 0 ? { width: w, height: h } : { width: h, height: w };
}

/**
 * Makes paper-white pixels transparent (for a photo or scan of a signature on paper).
 * Works in place on RGBA data. Pixels between `soft` and `hard` brightness fade out smoothly.
 */
export function whiteToTransparent(data, { soft = 170, hard = 225 } = {}) {
  for (let i = 0; i < data.length; i += 4) {
    const light = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (light >= hard) data[i + 3] = 0;
    else if (light > soft) data[i + 3] = Math.round((data[i + 3] * (hard - light)) / (hard - soft));
  }
  return data;
}

/** Smallest box around visible pixels (alpha > threshold), with padding. null if nothing is visible. */
export function trimBounds(data, width, height, { threshold = 8, pad = 4 } = {}) {
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > threshold) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  if (right < 0) return null;
  left = Math.max(0, left - pad);
  top = Math.max(0, top - pad);
  right = Math.min(width - 1, right + pad);
  bottom = Math.min(height - 1, bottom + pad);
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** Starting box for a new signature: 30% of the page width, lower right, keeping the signature's shape. */
export function defaultRect(page, ratio) {
  const width = Math.min(page.width * 0.3, (page.height * 0.2) * ratio);
  const height = width / ratio;
  return { x: page.width - width - page.width * 0.1, y: page.height - height - page.height * 0.12, width, height };
}
