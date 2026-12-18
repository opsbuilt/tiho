import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countText, wholeMinutes } from '../src/tools/word-counter/logic.js';

test('empty text counts zero', () => {
  const r = countText('');
  assert.equal(r.words, 0);
  assert.equal(r.characters, 0);
  assert.equal(r.sentences, 0);
  assert.equal(r.paragraphs, 0);
});

test('counts words, characters and characters without spaces', () => {
  const r = countText('Hello quiet world');
  assert.equal(r.words, 3);
  assert.equal(r.characters, 17);
  assert.equal(r.charactersNoSpaces, 15);
});

test('punctuation and numbers', () => {
  const r = countText("It's 2026, isn't it? Yes.");
  assert.equal(r.words, 5); // It's, 2026, isn't, it, Yes
  assert.equal(r.sentences, 2);
});

test('Slovene and Polish letters count as one character each', () => {
  const r = countText('Čžš żółć');
  assert.equal(r.words, 2);
  assert.equal(r.characters, 8);
});

test('emoji and accents count as one character (grapheme)', () => {
  assert.equal(countText('e\u0301').characters, 1); // e + combining accent
  assert.equal(countText('👍🏽').characters, 1);
});

test('paragraphs are non-empty lines', () => {
  const r = countText('First line.\n\nSecond line.\r\nThird.\n   \n');
  assert.equal(r.paragraphs, 3);
});

test('reading and speaking time', () => {
  const words = Array.from({ length: 476 }, () => 'word').join(' ');
  const r = countText(words);
  assert.equal(r.words, 476);
  assert.equal(wholeMinutes(r.readingMinutes), 2);
  assert.equal(wholeMinutes(r.speakingMinutes), 4);
});

test('wholeMinutes edges', () => {
  assert.equal(wholeMinutes(0), null);
  assert.equal(wholeMinutes(0.2), 0);
  assert.equal(wholeMinutes(1.01), 2);
});
