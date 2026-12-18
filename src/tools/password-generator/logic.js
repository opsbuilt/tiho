// Password rules. Pure apart from the default random source: tested in tests/password-generator.test.js.

export const SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?/~',
};

const LOOK_ALIKES = /[O0oIl1|]/g;

/** Unbiased random integer in [0, max) from the browser's cryptographic generator. */
export function secureRandomInt(max) {
  if (!Number.isInteger(max) || max <= 0 || max > 2 ** 32) throw new RangeError('max out of range');
  const limit = Math.floor(2 ** 32 / max) * max; // reject values above this to avoid bias
  const buffer = new Uint32Array(1);
  let value;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % max;
}

export function characterSets(options) {
  return Object.keys(SETS)
    .filter((name) => options[name])
    .map((name) => (options.avoidSimilar ? SETS[name].replace(LOOK_ALIKES, '') : SETS[name]));
}

/**
 * options: { length, lower, upper, digits, symbols, avoidSimilar }
 * Guarantees at least one character from each chosen set. Returns '' if no set is chosen.
 */
export function generatePassword(options, randomInt = secureRandomInt) {
  const sets = characterSets(options);
  if (!sets.length) return '';
  const length = Math.max(options.length, sets.length);
  const pool = sets.join('');
  const chars = sets.map((set) => set[randomInt(set.length)]);
  while (chars.length < length) chars.push(pool[randomInt(pool.length)]);
  // Fisher–Yates shuffle so the guaranteed characters are not always first.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/** Entropy in bits for a random password of this length from this pool size. */
export function entropyBits(length, poolSize) {
  return poolSize > 1 ? Math.floor(length * Math.log2(poolSize)) : 0;
}

export function strengthLabel(bits) {
  if (bits < 45) return 'weak';
  if (bits < 64) return 'fair';
  if (bits < 100) return 'strong';
  return 'veryStrong';
}
