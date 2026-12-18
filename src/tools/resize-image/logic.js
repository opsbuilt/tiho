// Resize settings from what the person typed. Pure: tested in tests/resize-image.test.js.

export const MAX_SIDE = 20000;

function whole(value) {
  const text = String(value ?? '').trim();
  if (text === '') return null;
  if (!/^\d+$/.test(text)) return NaN;
  return Number(text);
}

/**
 * readResize({ mode: 'pixels'|'percent', width, height, percent, keepRatio })
 * → { ok: true, resize } | { ok: false, code: 'needSize' | 'invalid' | 'invalidPercent' }
 */
export function readResize({ mode, width, height, percent, keepRatio = true }) {
  if (mode === 'percent') {
    const p = Number(String(percent ?? '').trim().replace(',', '.'));
    if (!Number.isFinite(p) || p < 1 || p > 500 || String(percent).trim() === '') return { ok: false, code: 'invalidPercent' };
    return { ok: true, resize: { mode: 'percent', percent: p } };
  }
  const w = whole(width);
  const h = whole(height);
  if (w === null && h === null) return { ok: false, code: 'needSize' };
  for (const n of [w, h]) {
    if (n !== null && (Number.isNaN(n) || n < 1 || n > MAX_SIDE)) return { ok: false, code: 'invalid' };
  }
  return { ok: true, resize: { mode: 'pixels', width: w, height: h, keepRatio } };
}
