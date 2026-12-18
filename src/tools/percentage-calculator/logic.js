// Percentage rules. Pure: tested in tests/percentage-calculator.test.js.
// Each function returns NaN when the answer is undefined (e.g. dividing by zero).

/** What is p% of y? */
export function percentOf(p, y) {
  return (p / 100) * y;
}

/** x is what % of y? */
export function whatPercent(x, y) {
  return y === 0 ? NaN : (x / y) * 100;
}

/** % change from a to b (positive = increase). */
export function percentChange(from, to) {
  return from === 0 ? NaN : ((to - from) / Math.abs(from)) * 100;
}

/** y plus p% and y minus p%. */
export function addPercent(y, p) {
  return y * (1 + p / 100);
}

export function subtractPercent(y, p) {
  return y * (1 - p / 100);
}
