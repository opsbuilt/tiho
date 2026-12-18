// Translation lookup. All user-facing text lives in src/i18n/<lang>.json.
// Today only English exists; adding Slovene or Polish = add sl.json / pl.json and register it here.
import en from '../i18n/en.json' with { type: 'json' };

const dictionaries = { en };

export const languages = [
  { code: 'en', label: 'EN', available: true },
  { code: 'sl', label: 'SL', available: false },
  { code: 'pl', label: 'PL', available: false },
];

let current = 'en';

export function getLocale() {
  return current;
}

function lookup(dict, key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dict);
}

/** Returns the text for a key, with {placeholders} filled in. Falls back to English, then to the key. */
export function t(key, vars = {}) {
  let value = lookup(dictionaries[current], key);
  if (value === undefined) value = lookup(dictionaries.en, key);
  if (value === undefined) return key;
  if (typeof value !== 'string') return value;
  return value.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}

/** Returns the raw value (array or object), e.g. a list of steps. */
export function tRaw(key) {
  const value = lookup(dictionaries[current], key);
  return value === undefined ? lookup(dictionaries.en, key) : value;
}

export function formatNumber(n) {
  return new Intl.NumberFormat(current).format(n);
}

export function formatBytes(bytes) {
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let value = bytes;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  const digits = value < 10 && i > 0 ? 1 : 0;
  return `${new Intl.NumberFormat(current, { maximumFractionDigits: digits }).format(value)} ${units[i]}`;
}
