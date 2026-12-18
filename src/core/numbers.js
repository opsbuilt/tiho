// Number input parsing shared by the calculators. Pure: tested in tests/numbers.test.js.
//
// Accepts what people type in Europe and elsewhere:
//   "12.5"  "12,5"  "1 234,56"  "1.234,56"  "1,234.56"  "€ 120"  "15 %"  "-3"
// Rule: if both "." and "," appear, the last one is the decimal separator.
// If only "," appears once, it is the decimal separator ("1,234" = 1.234, European style).
// Returns NaN for anything that is not a number.

export function parseDecimal(input) {
  let s = String(input ?? '')
    .trim()
    .replace(/[\s\u00a0\u202f'’]/g, '') // spaces and apostrophes used as thousand separators
    .replace(/^[€$£%]+|[€$£%]+$/g, '')
    .replace(/^(-?)[€$£]/, '$1')
    .replace(/[−–]/g, '-');
  if (s === '' || s === '-') return NaN;

  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot !== -1 && lastComma !== -1) {
    const decimal = lastDot > lastComma ? '.' : ',';
    const thousands = decimal === '.' ? ',' : '.';
    s = s.split(thousands).join('').replace(decimal, '.');
  } else if (lastComma !== -1) {
    const commas = s.split(',').length - 1;
    s = commas === 1 ? s.replace(',', '.') : s.split(',').join('');
  } else if (s.split('.').length - 1 > 1) {
    s = s.split('.').join(''); // "1.234.567" = thousands
  }

  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  return Number(s);
}

/** Formats a number for display, rounding away floating-point noise. */
export function formatDecimal(value, locale = 'en', maxDigits = 4) {
  if (!Number.isFinite(value)) return '';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: maxDigits }).format(value);
}
