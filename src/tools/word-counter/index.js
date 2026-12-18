// Word & character counter. This is the template every tool follows:
//   logic.js  = pure rules, unit-tested, no DOM
//   index.js  = exports mount(root, { tool, t }) and builds the UI with el()
import { el, setStatus, clearStatus } from '../../core/dom.js';
import { createDropZone, readText } from '../../core/dropzone.js';
import { formatNumber, getLocale } from '../../core/i18n.js';
import { MB } from '../../core/files.js';
import { countText, wholeMinutes } from './logic.js';

const MAX_FILE = 5 * MB;

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);

  const textarea = el('textarea', {
    id: 'wc-text',
    class: 'textarea',
    placeholder: k('textPlaceholder'),
    spellcheck: 'true',
    autocomplete: 'off',
  });

  const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });

  const dropzone = createDropZone({
    accepts: tool.accepts,
    maxBytes: MAX_FILE,
    compact: true,
    label: k('openFile'),
    hint: `${k('fileTypes')} · ${t('files.maxSize', { size: '5 MB' })}`,
    onError: (message) => setStatus(status, 'error', message),
    onFiles: async ([file]) => {
      try {
        textarea.value = await readText(file);
        update();
        setStatus(status, 'success', k('loaded', { name: file.name }));
      } catch (error) {
        setStatus(status, 'error', error.message);
      }
    },
  });

  const stats = [
    ['words', 'words'],
    ['characters', 'characters'],
    ['charactersNoSpaces', 'charactersNoSpaces'],
    ['sentences', 'sentences'],
    ['paragraphs', 'paragraphs'],
    ['readingTime', 'readingMinutes'],
    ['speakingTime', 'speakingMinutes'],
  ];
  const values = {};
  const list = el(
    'dl',
    { class: 'stats' },
    stats.map(([labelKey, field]) => {
      values[field] = el('dd', {}, '0');
      return el('div', { class: 'stat' }, el('dt', {}, k(labelKey)), values[field]);
    }),
  );

  const clear = el(
    'button',
    {
      type: 'button',
      class: 'btn btn--secondary',
      onClick: () => {
        textarea.value = '';
        update();
        setStatus(status, 'success', k('cleared'));
        textarea.focus();
      },
    },
    k('clear'),
  );

  function minutesText(minutes) {
    const whole = wholeMinutes(minutes);
    if (whole === null) return '0';
    return whole === 0 ? k('underOneMinute') : k('minutes', { n: formatNumber(whole) });
  }

  function render() {
    const result = countText(textarea.value, getLocale());
    for (const [, field] of stats) {
      values[field].textContent = field.endsWith('Minutes') ? minutesText(result[field]) : formatNumber(result[field]);
    }
  }

  // Count instantly for normal text; for very long text wait until typing pauses.
  let timer = 0;
  function update() {
    clearTimeout(timer);
    if (textarea.value.length < 100_000) render();
    else timer = setTimeout(render, 150);
  }

  textarea.addEventListener('input', () => {
    clearStatus(status);
    update();
  });

  root.append(
    el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'wc-text' }, k('textLabel')), textarea),
    dropzone,
    status,
    el('section', { 'aria-labelledby': 'wc-stats' }, el('h2', { id: 'wc-stats', class: 'visually-hidden' }, k('statsHeading')), list),
    el('div', { class: 'actions' }, clear),
  );
  update();
}
