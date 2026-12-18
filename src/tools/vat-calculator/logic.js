// VAT rules. Pure: tested in tests/vat-calculator.test.js.
// Money is handled in whole cents and rates in tenths of a percent (25.5% = 255),
// so every calculation is exact integer maths. Rounding: half away from zero (commercial rounding).

/** Integer division a / b rounded half away from zero. b must be positive. */
export function divRound(a, b) {
  const sign = a < 0 ? -1 : 1;
  return sign * Math.floor((2 * Math.abs(a) + b) / (2 * b));
}

/** "12.34" style decimal number → whole cents. NaN stays NaN. */
export function toCents(amount) {
  return Number.isFinite(amount) ? Math.round(amount * 100) : NaN;
}

/** 25.5 → 255. Rates have at most one decimal. */
export function toTenths(rate) {
  return Math.round(rate * 10);
}

export function isValidRate(rate) {
  return Number.isFinite(rate) && rate >= 0 && rate <= 100;
}

/** Net amount + VAT. */
export function addVat(netCents, rate) {
  const vat = divRound(netCents * toTenths(rate), 1000);
  return { net: netCents, vat, gross: netCents + vat };
}

/** Gross amount (VAT included) → net + VAT. */
export function removeVat(grossCents, rate) {
  const net = divRound(grossCents * 1000, 1000 + toTenths(rate));
  return { net, vat: grossCents - net, gross: grossCents };
}

/** All rates of a country, standard first, without duplicates. */
export function ratesFor(country) {
  return country ? [country.standard, ...country.reduced.filter((r) => r !== country.standard)] : [];
}
