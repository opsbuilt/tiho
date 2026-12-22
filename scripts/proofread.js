// Proofreading page for a translation: English and the other language side by side, with editable text.
//   node scripts/proofread.js sl                     writes proofread/sl.html (open it in a browser)
//   node scripts/proofread.js sl --apply file.json   puts the copied corrections into src/i18n/sl.json
// The page works offline and keeps edits in that browser only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { languages } from '../src/i18n/languages.js';

const root = resolve(import.meta.dirname, '..');
const lang = languages.find((l) => l.code === process.argv[2] && l.code !== 'en');
if (!lang) {
  console.error('Say which language, for example: node scripts/proofread.js sl');
  process.exit(1);
}
const path = (code) => join(root, 'src', 'i18n', `${code}.json`);
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const en = read(path('en'));
const target = read(path(lang.code));

const at = (node, key) => key.split('/').reduce((n, part) => n?.[part], node);
const isKeywords = (key) => key.endsWith('/keywords');

const applyArg = process.argv.indexOf('--apply');
if (applyArg > 0) {
  const { corrections } = read(process.argv[applyArg + 1]);
  let done = 0;
  for (const { key, was, now } of corrections) {
    const parts = key.split('/');
    const last = parts.pop();
    const parent = at(target, parts.join('/'));
    const current = isKeywords(key) ? parent?.[last]?.join(', ') : parent?.[last];
    if (current !== was) {
      console.warn(`Skipped, the text has changed since: ${key}`);
      continue;
    }
    parent[last] = isKeywords(key) ? now.split(',').map((w) => w.trim()).filter(Boolean) : now.trim();
    done++;
  }
  // Same layout as before: keyword lists on one line.
  const json = JSON.stringify(target, null, 2).replace(/"keywords": \[([^\]]*)\]/g, (m, list) => `"keywords": [${list.trim().replace(/\s*\n\s*/g, ' ')}]`);
  writeFileSync(path(lang.code), json + '\n');
  console.log(`${done} of ${corrections.length} corrections applied. Now run: npm test`);
  process.exit(0);
}

function collect(node, key, out) {
  if (typeof node === 'string') out.push(key);
  else if (isKeywords(key)) out.push(key);
  else for (const [k, v] of Object.entries(node)) collect(v, key ? `${key}/${k}` : k, out);
  return out;
}

const sections = [];
const add = (title, keys, note = '') => sections.push({
  title,
  note,
  rows: keys.map((key) => {
    const text = at(target, key);
    const source = at(en, key) ?? key.split('/').at(-1); // data names: the English name is the key
    return isKeywords(key) ? { key, en: source.join(', '), now: text.join(', ') } : { key, en: source, now: text };
  }),
});
const group = (...names) => names.flatMap((name) => collect(target[name], name, []));
add('Site frame and home page', group('site', 'header', 'footer', 'home', 'categories', 'tool', 'files', 'notFound'));
for (const id of Object.keys(target.tools)) {
  add(`Tool: ${en.tools[id].name}`, collect(target.tools[id], `tools/${id}`, []), 'keywords = words people may type in the search box. Any number, separated by commas.');
}
add('Shared messages: images and PDF', group('images', 'pdf'));
add('Holiday names', group('holidays'));
add('Privacy page', collect(target.legal.privacy, 'legal/privacy', []), 'Legal text: check the meaning with extra care.');
add('Terms of use', collect(target.legal.terms, 'legal/terms', []), 'Legal text: check the meaning with extra care.');
add('Open-source notices', [...collect(target.legal.licenses, 'legal/licenses', []), 'legal/updated', 'legal/translation', 'legal/emailPending', 'legal/contents', ...group('noticeUses')]);

const data = JSON.stringify({ code: lang.code, name: lang.name, forms: lang.forms, sections }).replace(/</g, '\\u003c');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Proofreading: ${lang.name}</title>
<style>
  body { margin: 0; font: 16px/1.5 system-ui, sans-serif; background: #F7F3EE; color: #1F2A36; }
  header { position: sticky; top: 0; z-index: 1; background: #fff; border-bottom: 1px solid #ddd5cb; padding: 12px 24px; display: flex; flex-wrap: wrap; gap: 12px 20px; align-items: center; }
  h1 { font-size: 18px; margin: 0; }
  main { max-width: 1200px; margin: 0 auto; padding: 16px 24px 80px; }
  button { font: inherit; font-weight: 600; padding: 9px 16px; border-radius: 999px; border: 0; background: #B5472F; color: #fff; cursor: pointer; }
  details { background: #fff; border: 1px solid #ddd5cb; border-radius: 14px; margin: 12px 0; }
  summary { padding: 14px 18px; font-weight: 600; cursor: pointer; }
  .count { font-weight: 400; color: #5b6673; margin-left: 8px; }
  .note { margin: 0 18px 10px; color: #5b6673; }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 20px; padding: 12px 18px; border-top: 1px solid #eee7de; }
  .row.changed { background: #EEF7F0; }
  .row > div { white-space: pre-wrap; overflow-wrap: anywhere; }
  .key { grid-column: 1 / -1; font-size: 12px; color: #5b6673; }
  textarea { font: inherit; width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid #b9b0a5; border-radius: 8px; resize: vertical; field-sizing: content; background: #fff; color: inherit; }
  .example { font-size: 13px; color: #5b6673; }
  .problem { font-size: 14px; color: #A32020; font-weight: 600; }
  .done { padding: 4px 18px 16px; }
  @media (max-width: 700px) { .row { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<header><h1>Proofreading: ${lang.name}</h1><span id="progress" role="status"></span><button id="copy" type="button">Copy corrections</button><span id="copied" role="status"></span></header>
<main>
  <p><strong>Change only what sounds wrong.</strong> Your edits are saved in this browser as you type, so you can stop and come back. Tick a section when you have read it. When finished, press <strong>Copy corrections</strong> and paste the result to Claude.</p>
  <p>Leave the parts in curly brackets, like <code>{name}</code>, as they are: the site fills them in. <code>{n|…|…|…|…}</code> holds the word forms for 1, 2, 3–4 and 5 or more. You can correct the words, and the line below shows the result. In links, change only the text in the square brackets.</p>
  <div id="sections"></div>
</main>
<script>
const DATA = ${data};
const STORE = 'tiho-proofread-' + DATA.code;
let saved = { edits: {}, read: {} };
try { saved = JSON.parse(localStorage.getItem(STORE)) || saved; } catch {}
const keep = () => localStorage.setItem(STORE, JSON.stringify(saved));
const plural = new Intl.PluralRules(DATA.code);
const make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const marks = (s) => [...new Set([...s.matchAll(/\\{(\\w+)/g)].map((m) => m[1]))].sort().join(', ');
const links = (s) => [...s.matchAll(/\\]\\(([^)]+)\\)/g)].map((m) => m[1]).sort().join(' ');
function problem(row, text) {
  if (!text.trim()) return 'This text is empty.';
  if (marks(text) !== marks(row.en) || (text.match(/\\{/g) || []).length !== (text.match(/\\}/g) || []).length) return 'A part in curly brackets is missing or changed. Expected: ' + marks(row.en);
  for (const m of text.matchAll(/\\{\\w+\\|([^}]*)\\}/g)) if (m[1].split('|').length !== DATA.forms.length) return 'Word forms: there must be ' + DATA.forms.length + ', separated by |';
  if (links(text) !== links(row.en)) return 'A link address was changed. Only change the text in the square brackets.';
  const n = text.trim().length;
  if (/^tools.*\\/title$/.test(row.key) && n > 53) return 'Too long for search results: ' + n + ' of 53 characters.';
  if (/^tools.*\\/metaDescription$/.test(row.key) && (n < 70 || n > 160)) return 'Search results need 70 to 160 characters. Now: ' + n;
  if (row.key === 'site/homeTitle' && n > 60) return 'Too long for search results: ' + n + ' of 60 characters.';
  if (row.key === 'site/homeDescription' && n > 160) return 'Too long for search results: ' + n + ' of 160 characters.';
  return '';
}
const fill = (text, n) => text.replace(/\\{(\\w+)(?:\\|([^}]*))?\\}/g, (m, name, o) => o === undefined ? (new RegExp('\\\\{' + name + '\\\\|').test(text) ? n : '…') : (o.split('|')[DATA.forms.indexOf(plural.select(n))] ?? o.split('|').at(-1)));
const example = (text) => /\\{\\w+\\|/.test(text) ? [1, 2, 3, 5].map((n) => fill(text, n)).join('\\n') : '';

const rows = DATA.sections.flatMap((s) => s.rows);
const edited = (row) => { const e = saved.edits[row.key]; return e && e.was === row.now && e.now.trim() !== row.now ? e : null; };

function progress() {
  const changes = rows.filter(edited);
  const bad = changes.filter((r) => problem(r, edited(r).now)).length;
  const read = DATA.sections.filter((s) => saved.read[s.title]).length;
  document.getElementById('progress').textContent = read + ' of ' + DATA.sections.length + ' sections read · ' + changes.length + ' corrections' + (bad ? ' · ' + bad + ' need fixing' : '');
}

for (const section of DATA.sections) {
  const count = make('span', { className: 'count' });
  const box = make('details', {}, make('summary', {}, section.title, count));
  const label = () => { const n = section.rows.filter(edited).length; count.textContent = section.rows.length + ' texts' + (n ? ' · ' + n + ' corrected' : '') + (saved.read[section.title] ? ' · read' : ''); };
  if (section.note) box.append(make('p', { className: 'note' }, section.note));
  for (const row of section.rows) {
    const area = make('textarea', { value: edited(row)?.now ?? row.now, lang: DATA.code, spellcheck: true, rows: Math.max(1, Math.ceil(row.now.length / 60)) });
    area.setAttribute('aria-label', DATA.name + ': ' + row.en.slice(0, 80));
    const ex = make('div', { className: 'example' });
    const warn = make('div', { className: 'problem' });
    const line = make('div', { className: 'row' }, make('div', { className: 'key' }, row.key.split('/').slice(1).join(' › ')), make('div', { lang: 'en' }, row.en), make('div', {}, area, ex, warn));
    const show = () => { line.classList.toggle('changed', !!edited(row)); warn.textContent = edited(row) ? problem(row, area.value) : ''; ex.textContent = example(area.value); };
    area.addEventListener('input', () => { saved.edits[row.key] = { was: row.now, now: area.value }; keep(); show(); label(); progress(); });
    show();
    box.append(line);
  }
  const tick = make('input', { type: 'checkbox', checked: !!saved.read[section.title] });
  tick.addEventListener('change', () => { saved.read[section.title] = tick.checked; keep(); label(); progress(); });
  box.append(make('p', { className: 'done' }, make('label', {}, tick, ' I have read this section')));
  label();
  document.getElementById('sections').append(box);
}
progress();

document.getElementById('copy').addEventListener('click', async () => {
  const corrections = rows.filter(edited).map((r) => ({ key: r.key, was: r.now, now: edited(r).now.trim() }));
  const text = JSON.stringify({ language: DATA.code, sectionsRead: DATA.sections.filter((s) => saved.read[s.title]).length + ' of ' + DATA.sections.length, corrections }, null, 1);
  const out = document.getElementById('copied');
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude.'; }
  catch {
    const area = make('textarea', { value: text, rows: 8 });
    document.querySelector('main').prepend(area); area.focus(); area.select();
    out.textContent = 'Press Ctrl C to copy the selected text.';
  }
});
</script>
</body>
</html>
`;
mkdirSync(join(root, 'proofread'), { recursive: true });
writeFileSync(join(root, 'proofread', `${lang.code}.html`), html);
console.log(`Written: proofread/${lang.code}.html (${sections.length} sections, ${sections.reduce((n, s) => n + s.rows.length, 0)} texts)`);
