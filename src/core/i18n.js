// Translation lookup. All user-facing text lives in src/i18n/<lang>.json.
// The page (or build script) chooses the language once with setLanguage(); see src/i18n/use-<lang>.js.
import { languages } from '../i18n/languages.js';

export { languages };

let current = 'en';
let dictionary = {};
let plural = new Intl.PluralRules(current);

export function setLanguage(code, texts) {
  current = code;
  dictionary = texts;
  plural = new Intl.PluralRules(code);
}

export function getLocale() {
  return current;
}

/** Address of a page in the current language: '/tools/x/' → '/sl/tools/x/'. English has no prefix. */
export function localPath(path, code = current) {
  return code === 'en' ? path : `/${code}${path}`;
}

function lookup(key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dictionary);
}

/** Picks a plural form: pickPlural(2, ['slika', 'sliki', 'slike', 'slik']). Accepts formatted whole numbers ("1,234"). */
function pickPlural(value, options) {
  const n = typeof value === 'number' ? value : Number(String(value).replace(/\D/g, ''));
  const { forms } = languages.find((lang) => lang.code === current);
  const index = forms.indexOf(plural.select(n));
  return options[index] ?? options.at(-1);
}

/**
 * Returns the text for a key; the key itself if it is missing (tests/translations.test.js prevents that).
 * {name} is replaced by vars.name; {n|form|form...} by the plural form that fits vars.n.
 */
export function t(key, vars = {}) {
  const value = lookup(key);
  if (value === undefined) return key;
  if (typeof value !== 'string') return value;
  return value.replace(/\{(\w+)(?:\|([^}]*))?\}/g, (match, name, options) => {
    if (!(name in vars)) return match;
    return options === undefined ? String(vars[name]) : pickPlural(vars[name], options.split('|'));
  });
}

/** Translation of a name that comes from a data file, e.g. tName('holidays', 'Labour Day'). English names are the data itself. */
export function tName(group, name) {
  return lookup(group)?.[name] ?? name;
}

/** Returns the raw value (array or object), e.g. a list of steps. */
export function tRaw(key) {
  return lookup(key);
}

export function formatNumber(n) {
  return new Intl.NumberFormat(current).format(n);
}

/** "20" → "20%" in English, "20 %" in Slovene. Takes the number already formatted. */
export function formatPercent(text) {
  return new Intl.NumberFormat(current, { style: 'percent' }).format(0).replace('0', String(text));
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
