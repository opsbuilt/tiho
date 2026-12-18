// Word counter rules. Pure: tested in tests/word-counter.test.js.
// Uses the browser's own language-aware text segmentation (Intl.Segmenter),
// so words in Slovene, Polish, German etc. are counted correctly.

export const READING_WPM = 238; // average silent reading speed, words per minute
export const SPEAKING_WPM = 130; // average speaking pace

const segmenters = new Map();
function segmenter(locale, granularity) {
  const key = `${locale}|${granularity}`;
  if (!segmenters.has(key)) segmenters.set(key, new Intl.Segmenter(locale, { granularity }));
  return segmenters.get(key);
}

const HAS_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const WHITESPACE = /^\s+$/u;

export function countText(text, locale = 'en') {
  const value = String(text ?? '');

  let words = 0;
  for (const part of segmenter(locale, 'word').segment(value)) {
    if (part.isWordLike) words++;
  }

  let characters = 0;
  let charactersNoSpaces = 0;
  for (const { segment } of segmenter(locale, 'grapheme').segment(value)) {
    characters++;
    if (!WHITESPACE.test(segment)) charactersNoSpaces++;
  }

  let sentences = 0;
  for (const { segment } of segmenter(locale, 'sentence').segment(value)) {
    if (HAS_LETTER_OR_DIGIT.test(segment)) sentences++;
  }

  const paragraphs = value.split(/\r?\n/).filter((line) => line.trim() !== '').length;

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    readingMinutes: words / READING_WPM,
    speakingMinutes: words / SPEAKING_WPM,
  };
}

/** 0 → null (nothing to read), under 1 minute → 0, else whole minutes rounded up. */
export function wholeMinutes(minutes) {
  if (minutes <= 0) return null;
  if (minutes < 1) return 0;
  return Math.ceil(minutes);
}
