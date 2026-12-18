// Page range text like "1-3, 7, 10-" ↔ page numbers. Pure: tested in tests/page-ranges.test.js.

/**
 * parsePageRanges("1-3, 7", 10) → { ok: true, pages: [0, 1, 2, 6] }  (0-based, sorted, no duplicates)
 * Accepts "-" or "–", spaces, ";" and ",". "5-" means 5 to the end, "-3" means 1 to 3.
 * Errors: { ok: false, code: 'empty' | 'invalid' | 'outOfRange', part, total }
 */
export function parsePageRanges(text, total) {
  const parts = String(text ?? '')
    .replace(/[–—]/g, '-')
    .split(/[,;]/)
    .map((p) => p.replace(/\s+/g, ''))
    .filter(Boolean);
  if (!parts.length) return { ok: false, code: 'empty' };
  const pages = new Set();
  for (const part of parts) {
    const match = /^(\d*)-(\d*)$/.exec(part) ?? /^(\d+)()$/.exec(part);
    if (!match || (match[1] === '' && match[2] === '')) return { ok: false, code: 'invalid', part };
    const single = !part.includes('-');
    const from = match[1] === '' ? 1 : Number(match[1]);
    const to = single ? from : match[2] === '' ? total : Number(match[2]);
    if (from < 1 || to > total || from > to) return { ok: false, code: 'outOfRange', part, total };
    for (let n = from; n <= to; n++) pages.add(n - 1);
  }
  return { ok: true, pages: [...pages].sort((a, b) => a - b) };
}

/** [0, 1, 2, 6, 8, 9] → "1-3, 7, 9-10" */
export function formatPageRanges(pages) {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i];
    while (sorted[i + 1] === sorted[i] + 1) i++;
    out.push(start === sorted[i] ? `${start + 1}` : `${start + 1}-${sorted[i] + 1}`);
  }
  return out.join(', ');
}

/** Moves one item in a list. Pure helper for reordering files. */
export function moveItem(list, from, to) {
  if (to < 0 || to >= list.length || from === to) return list.slice();
  const copy = list.slice();
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}
