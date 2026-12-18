// Fuzzy search over tools. Pure functions, no DOM: tested in tests/search.test.js.

/** Lowercase, strip accents (č → c), collapse spaces. */
export function normalize(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** true if every letter of needle appears in haystack in order ("mrg" in "merge"). */
function isSubsequence(needle, haystack) {
  let i = 0;
  for (const ch of haystack) {
    if (ch === needle[i]) i++;
    if (i === needle.length) return true;
  }
  return false;
}

function tokenScore(token, entry) {
  const nameWords = entry.name.split(/[\s-]+/);
  if (nameWords.some((word) => word === token)) return 10;
  if (nameWords.some((word) => word.startsWith(token))) return 8;
  if (entry.name.includes(token)) return 6;
  if (entry.keywords.some((k) => k === token)) return 6;
  if (entry.keywords.some((k) => k.split(' ').some((w) => w.startsWith(token)))) return 5;
  if (entry.keywords.some((k) => k.includes(token))) return 3;
  if (token.length >= 3 && entry.description.includes(token)) return 2;
  if (token.length >= 3 && isSubsequence(token, entry.name.replace(/[\s-]/g, ''))) return 1;
  return 0;
}

/**
 * entries: [{ id, name, description, keywords: [] }]  (already translated)
 * Returns matching entries, best first. An empty query returns all entries in their order.
 */
export function searchTools(query, entries) {
  const q = normalize(query);
  if (!q) return entries.slice();
  const tokens = q.split(' ');
  const prepared = entries.map((entry, index) => ({
    entry,
    index,
    norm: {
      name: normalize(entry.name),
      description: normalize(entry.description),
      keywords: (entry.keywords || []).map(normalize),
    },
  }));
  const results = [];
  for (const item of prepared) {
    let total = 0;
    let allMatch = true;
    for (const token of tokens) {
      const score = tokenScore(token, item.norm);
      if (score === 0) {
        allMatch = false;
        break;
      }
      total += score;
    }
    if (allMatch) results.push({ ...item, total });
  }
  results.sort((a, b) => b.total - a.total || a.index - b.index);
  return results.map((r) => r.entry);
}
