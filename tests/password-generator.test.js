import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generatePassword, secureRandomInt, entropyBits, strengthLabel, characterSets, SETS } from '../src/tools/password-generator/logic.js';

const all = { length: 20, lower: true, upper: true, digits: true, symbols: true, avoidSimilar: false };

test('length and character sets are respected', () => {
  for (let i = 0; i < 200; i++) {
    const p = generatePassword(all);
    assert.equal(p.length, 20);
    assert.match(p, /[a-z]/);
    assert.match(p, /[A-Z]/);
    assert.match(p, /[0-9]/);
    assert.ok([...p].some((c) => SETS.symbols.includes(c)));
  }
});

test('only digits', () => {
  const p = generatePassword({ length: 12, digits: true });
  assert.match(p, /^\d{12}$/);
});

test('no set chosen gives empty string', () => {
  assert.equal(generatePassword({ length: 12 }), '');
});

test('avoid look-alikes removes O 0 o I l 1 |', () => {
  for (let i = 0; i < 200; i++) {
    assert.doesNotMatch(generatePassword({ ...all, length: 64, avoidSimilar: true }), /[O0oIl1|]/);
  }
});

test('secureRandomInt stays in range and covers all values', () => {
  const seen = new Set();
  for (let i = 0; i < 2000; i++) {
    const n = secureRandomInt(10);
    assert.ok(n >= 0 && n < 10);
    seen.add(n);
  }
  assert.equal(seen.size, 10);
});

test('entropy and strength', () => {
  const pool = characterSets(all).join('').length;
  assert.equal(pool, 26 + 26 + 10 + SETS.symbols.length);
  assert.equal(entropyBits(20, pool), Math.floor(20 * Math.log2(pool)));
  assert.equal(strengthLabel(30), 'weak');
  assert.equal(strengthLabel(50), 'fair');
  assert.equal(strengthLabel(80), 'strong');
  assert.equal(strengthLabel(128), 'veryStrong');
});
