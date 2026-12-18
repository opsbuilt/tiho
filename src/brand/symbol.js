// The Tiho symbol on a 64 x 64 grid: a house outline with a document (folded corner) inside.
// Shared by the icon generator (scripts/build-icons.js) and the page generator (scripts/build-pages.js).
export function symbol(color) {
  return `<g fill="none" stroke="${color}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M12 29 L32 11 L52 29 V49 a5 5 0 0 1 -5 5 H17 a5 5 0 0 1 -5 -5 Z"/></g><path fill="${color}" d="M26 27 H32.5 V32.5 a2 2 0 0 0 2 2 H40 V45 a2 2 0 0 1 -2 2 H26 a2 2 0 0 1 -2 -2 V29 a2 2 0 0 1 2 -2 Z"/><path fill="${color}" d="M34.5 27.6 L39.4 32.5 H35.5 a1 1 0 0 1 -1 -1 Z"/>`;
}
