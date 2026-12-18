// Which tools fit the dropped files? Pure: tested in tests/suggest.test.js.
import { extensionOf } from './files.js';

const IMAGE = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif', '.heic', '.heif']);

/** The category a file belongs to, so tools of that kind come first. */
function kindOf(ext) {
  if (ext === '.pdf') return 'pdf';
  if (IMAGE.has(ext)) return 'images';
  return 'everyday';
}

/**
 * suggestTools(['a.pdf', 'b.pdf'], tools) → tools that accept every file, best first.
 * Tools that take one file are left out when several are dropped.
 * Order: tools of the files' own kind first, then registry order. Special case: HEIC → HEIC to JPG only first.
 */
export function suggestTools(names, tools) {
  const exts = [...new Set(names.map(extensionOf))];
  if (!exts.length || exts.includes('')) return [];
  const fits = tools.filter(
    (tool) => tool.ready && tool.accepts.length && !(tool.single && names.length > 1) && exts.every((e) => tool.accepts.includes(e)),
  );
  const kinds = new Set(exts.map(kindOf));
  // Merge needs two files or more: with one file it goes last.
  const rank = (tool) =>
    tool.id === 'heic-to-jpg' ? -1 : tool.id === 'merge-pdf' && names.length === 1 ? 2 : kinds.has(tool.category) ? 0 : 1;
  return fits
    .map((tool, index) => ({ tool, index }))
    .sort((a, b) => rank(a.tool) - rank(b.tool) || a.index - b.index)
    .map((x) => x.tool);
}
