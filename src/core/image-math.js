// Image maths shared by the image tools and the image worker. Pure: tested in tests/image-math.test.js.

export const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export function extensionForMime(mime) {
  return { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[mime] ?? 'png';
}

export function mimeForName(name) {
  const ext = String(name).toLowerCase().split('.').pop();
  if (ext === 'jpg' || ext === 'jpeg') return MIME.jpg;
  if (ext === 'png') return MIME.png;
  if (ext === 'webp') return MIME.webp;
  return null;
}

/** "Beach photo.JPG" + "compressed" + "jpg" → "Beach photo-compressed.jpg" */
export function outputName(name, suffix, ext) {
  const base = String(name).replace(/\.[^.]+$/, '') || 'image';
  return `${base}${suffix ? `-${suffix}` : ''}.${ext}`;
}

/** Makes file names unique inside a ZIP: a.jpg, a (2).jpg, a (3).jpg */
export function uniqueNames(names) {
  const seen = new Map();
  return names.map((name) => {
    const key = name.toLowerCase();
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    if (count === 1) return name;
    return name.replace(/(\.[^.]+)?$/, (ext) => ` (${count})${ext}`);
  });
}

/** Whole-number percentage saved; negative if the new file is larger. */
export function percentSmaller(before, after) {
  if (!before) return 0;
  return Math.round(((before - after) / before) * 100);
}

/**
 * Output size for a resize request.
 * resize: { mode: 'percent', percent } | { mode: 'pixels', width, height, keepRatio }
 * width/height may be null (= automatic). Never returns less than 1 px.
 */
export function targetSize(srcW, srcH, resize) {
  if (!resize) return { width: srcW, height: srcH };
  const clamp = (n) => Math.max(1, Math.round(n));
  if (resize.mode === 'percent') {
    const f = resize.percent / 100;
    return { width: clamp(srcW * f), height: clamp(srcH * f) };
  }
  const { width, height, keepRatio = true } = resize;
  if (!keepRatio) return { width: clamp(width ?? srcW), height: clamp(height ?? srcH) };
  if (width && height) {
    const scale = Math.min(width / srcW, height / srcH); // fit inside the box
    return { width: clamp(srcW * scale), height: clamp(srcH * scale) };
  }
  if (width) return { width: clamp(width), height: clamp((srcH * width) / srcW) };
  if (height) return { width: clamp((srcW * height) / srcH), height: clamp(height) };
  return { width: srcW, height: srcH };
}

/** Keeps a crop rectangle inside the image and at least `min` px in size. Integers out. */
export function clampRect(rect, imgW, imgH, min = 1) {
  const width = Math.round(Math.min(Math.max(rect.width, min), imgW));
  const height = Math.round(Math.min(Math.max(rect.height, min), imgH));
  const x = Math.round(Math.min(Math.max(rect.x, 0), imgW - width));
  const y = Math.round(Math.min(Math.max(rect.y, 0), imgH - height));
  return { x, y, width, height };
}

/** Largest rectangle of the given ratio (w/h) centred in the image. ratio null = whole image. */
export function centeredRect(imgW, imgH, ratio) {
  if (!ratio) return { x: 0, y: 0, width: imgW, height: imgH };
  let width = imgW;
  let height = width / ratio;
  if (height > imgH) {
    height = imgH;
    width = height * ratio;
  }
  return clampRect({ x: (imgW - width) / 2, y: (imgH - height) / 2, width, height }, imgW, imgH);
}

/**
 * Applies a drag to a crop rectangle (all in image pixels).
 * handle: 'move' | 'nw' | 'ne' | 'sw' | 'se'. ratio: number (w/h) or null for free.
 */
export function dragRect(start, handle, dx, dy, imgW, imgH, ratio = null, min = 16) {
  if (handle === 'move') {
    return clampRect({ ...start, x: start.x + dx, y: start.y + dy }, imgW, imgH);
  }
  // The corner opposite the handle stays fixed.
  const left = handle.includes('w');
  const top = handle.includes('n');
  const anchorX = left ? start.x + start.width : start.x;
  const anchorY = top ? start.y + start.height : start.y;
  const maxW = left ? anchorX : imgW - anchorX;
  const maxH = top ? anchorY : imgH - anchorY;

  let width = Math.min(Math.max(start.width + (left ? -dx : dx), min), maxW);
  let height = Math.min(Math.max(start.height + (top ? -dy : dy), min), maxH);

  if (ratio) {
    // Follow the axis that moved more (so the box can grow and shrink), then fit within the limits.
    if (Math.abs(dx) >= Math.abs(dy)) height = width / ratio;
    else width = height * ratio;
    if (width > maxW) {
      width = maxW;
      height = width / ratio;
    }
    if (height > maxH) {
      height = maxH;
      width = height * ratio;
    }
  }
  const x = left ? anchorX - width : anchorX;
  const y = top ? anchorY - height : anchorY;
  return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
}
