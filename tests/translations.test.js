// Every language must have every text, with the same placeholders and the right number of plural forms.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { languages, setLanguage, t, tName, localPath, formatPercent } from '../src/core/i18n.js';
import { toolUrl } from '../src/core/registry.js';
import { HOLIDAYS } from '../src/data/holidays.js';
import { THIRD_PARTY } from '../config/third-party.js';

const file = (code) => new URL(`../src/i18n/${code}.json`, import.meta.url);
const load = (code) => JSON.parse(readFileSync(file(code), 'utf8'));
const DATA_GROUPS = ['holidays', 'noticeUses']; // names from data files: English is the data itself

/** { 'tools.x.name': 'text' }; keyword lists are free per language, so only their presence counts. */
function flatten(node, path = '', out = {}) {
  for (const [key, value] of Object.entries(node)) {
    const full = path ? `${path}.${key}` : key;
    if (key === 'keywords') out[full] = '';
    else if (typeof value === 'object') flatten(value, full, out);
    else out[full] = value;
  }
  return out;
}

const markers = (text) => [...new Set([...text.matchAll(/\{(\w+)/g)].map((m) => m[1]))].sort().join();
const links = (text) => [...text.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]).sort().join();

const en = load('en');
const enFlat = flatten(en);
const available = languages.filter((lang) => existsSync(file(lang.code)));

test('published languages have a text file', () => {
  for (const lang of languages) if (lang.published) assert.ok(existsSync(file(lang.code)), lang.code);
});

for (const { code, forms } of available) {
  const texts = load(code);
  const flat = flatten(Object.fromEntries(Object.entries(texts).filter(([key]) => !DATA_GROUPS.includes(key))));

  test(`${code}: same texts, placeholders and links as English`, () => {
    assert.deepEqual(Object.keys(flat).sort(), Object.keys(enFlat).sort());
    for (const [key, text] of Object.entries(flat)) {
      assert.equal(markers(text), markers(enFlat[key]), key);
      assert.equal(links(text), links(enFlat[key]), key);
      if (!key.endsWith('.keywords')) assert.ok(text.trim(), `${key} is empty`);
    }
  });

  test(`${code}: every plural has ${forms.length} forms`, () => {
    for (const [key, text] of Object.entries(flat)) {
      for (const [, options] of text.matchAll(/\{\w+\|([^}]*)\}/g)) assert.equal(options.split('|').length, forms.length, key);
    }
  });

  test(`${code}: page titles and descriptions fit search results`, () => {
    for (const [id, tool] of Object.entries(texts.tools)) {
      assert.ok(`${tool.title} | tiho`.length <= 60, `${id} title`);
      assert.ok(tool.metaDescription.length >= 70 && tool.metaDescription.length <= 160, `${id} description: ${tool.metaDescription.length}`);
    }
    assert.ok(texts.site.homeTitle.length <= 60 && texts.site.homeDescription.length <= 160, 'home');
  });

  if (code !== 'en') {
    test(`${code}: every holiday name and notice is translated`, () => {
      for (const [, name] of Object.values(HOLIDAYS).flat()) assert.ok(texts.holidays[name], name);
      for (const { use } of THIRD_PARTY) assert.ok(texts.noticeUses[use], use);
    });
  }
}

test('plural forms follow each language', () => {
  setLanguage('en', { a: '{n} {n|page|pages}' });
  assert.deepEqual([1, 2, 0, '1,001'].map((n) => t('a', { n })), ['1 page', '2 pages', '0 pages', '1,001 pages']);
  setLanguage('sl', { a: '{n} {n|slika|sliki|slike|slik}' });
  assert.deepEqual([1, 2, 3, 4, 5, 0, 11, 101, 102].map((n) => t('a', { n }).split(' ')[1]), ['slika', 'sliki', 'slike', 'slike', 'slik', 'slik', 'slik', 'slika', 'sliki']);
  setLanguage('pl', { a: '{n|strona|strony|stron}' });
  assert.deepEqual([1, 2, 4, 5, 12, 22, 0].map((n) => t('a', { n })), ['strona', 'strony', 'strony', 'stron', 'stron', 'strony', 'stron']);
});

test('Romanian plurals: "de" from 20', () => {
  setLanguage('ro', { a: '{n} {n|pagină|pagini|de pagini}' });
  assert.deepEqual([1, 2, 19, 20, 101, 120].map((n) => t('a', { n })), ['1 pagină', '2 pagini', '19 pagini', '20 de pagini', '101 pagini', '120 de pagini']);
});

test('addresses and data names follow the language', () => {
  setLanguage('en', en);
  assert.equal(toolUrl('merge-pdf'), '/tools/merge-pdf/');
  assert.equal(tName('holidays', 'Labour Day'), 'Labour Day');
  setLanguage('sl', load('sl'));
  assert.equal(toolUrl('merge-pdf'), '/sl/tools/merge-pdf/');
  assert.equal(localPath('/', 'en'), '/');
  assert.equal(formatPercent('4,9'), '4,9\u00a0%');
  assert.equal(tName('holidays', 'Labour Day'), 'praznik dela');
});
