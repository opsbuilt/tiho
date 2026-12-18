// IBAN rules (ISO 13616). Pure: tested in tests/iban-validator.test.js.
// Lengths per country from the SWIFT IBAN Registry (checked 2026-12-18).

export const IBAN_LENGTHS = {
  AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BI: 27, BR: 29, BY: 28,
  CH: 21, CR: 22, CY: 28, CZ: 24, DE: 22, DJ: 27, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18,
  FK: 18, FO: 18, FR: 27, GB: 22, GE: 22, GI: 23, GL: 18, GR: 27, GT: 28, HN: 28, HR: 21, HU: 28,
  IE: 22, IL: 23, IQ: 23, IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20, LB: 28, LC: 32, LI: 21, LT: 20,
  LU: 20, LV: 21, LY: 25, MC: 27, MD: 24, ME: 22, MK: 19, MN: 20, MR: 27, MT: 31, MU: 30, NI: 28,
  NL: 18, NO: 15, OM: 23, PK: 24, PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, RU: 33, SA: 24,
  SC: 31, SD: 18, SE: 24, SI: 19, SK: 24, SM: 27, SO: 23, ST: 25, SV: 28, TL: 23, TN: 24, TR: 26,
  UA: 29, VA: 22, VG: 24, XK: 20, YE: 30,
};

/** Removes spaces, dashes, dots and a leading "IBAN", and uppercases. */
export function normalizeIban(input) {
  return String(input ?? '')
    .toUpperCase()
    .replace(/^\s*IBAN[:\s]*/, '')
    .replace(/[\s\-.\u00a0]/g, '');
}

/** Groups of four, as printed on cards and invoices. */
export function formatIban(iban) {
  return normalizeIban(iban).replace(/(.{4})(?=.)/g, '$1 ');
}

/** ISO 7064 mod 97-10 over the rearranged IBAN. Valid IBANs give 1. */
export function mod97(iban) {
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const value = ch >= 'A' && ch <= 'Z' ? ch.charCodeAt(0) - 55 : Number(ch);
    remainder = value > 9 ? (remainder * 100 + value) % 97 : (remainder * 10 + value) % 97;
  }
  return remainder;
}

/**
 * Validates an IBAN. Returns
 *   { valid: true, iban, country, checkDigits, bban }
 *   { valid: false, code, ...details }  code: empty | noCountry | unknownCountry | badChars | tooShort | tooLong | checksum
 */
export function validateIban(input) {
  const iban = normalizeIban(input);
  if (!iban) return { valid: false, code: 'empty' };

  const bad = [...new Set(iban.replace(/[A-Z0-9]/g, ''))];
  if (bad.length) return { valid: false, code: 'badChars', chars: bad.join(' ') };

  const country = iban.slice(0, 2);
  if (!/^[A-Z]{2}$/.test(country)) return { valid: false, code: 'noCountry' };
  const expected = IBAN_LENGTHS[country];
  if (!expected) return { valid: false, code: 'unknownCountry', country };

  if (iban.length < expected) return { valid: false, code: 'tooShort', country, expected, actual: iban.length };
  if (iban.length > expected) return { valid: false, code: 'tooLong', country, expected, actual: iban.length };
  if (!/^\d{2}$/.test(iban.slice(2, 4)) || mod97(iban) !== 1) return { valid: false, code: 'checksum', country };

  return { valid: true, iban, country, checkDigits: iban.slice(2, 4), bban: iban.slice(4) };
}
