// Reusable drop zone: drag files onto it or use the "Choose files" button.
import { el } from './dom.js';
import { t, formatBytes, getLocale } from './i18n.js';
import { checkFiles, MB } from './files.js';

/**
 * createDropZone({ accepts, multiple, maxBytes, compact, label, onFiles, onError })
 * onFiles(File[]) gets only files that passed the checks.
 * onError(message) gets a ready-to-show message for the first problem.
 */
export function createDropZone({
  accepts = [],
  multiple = false,
  maxBytes = 50 * MB,
  compact = false,
  label,
  hint,
  onFiles,
  onError,
}) {
  const input = el('input', {
    type: 'file',
    class: 'visually-hidden',
    accept: accepts.join(',') || null,
    multiple: multiple || null,
    tabindex: '-1',
    'aria-hidden': 'true',
  });

  const button = el(
    'button',
    { type: 'button', class: 'btn btn--primary', onClick: () => input.click() },
    multiple ? t('files.choose') : t('files.chooseOne'),
  );

  const text = label ?? (multiple ? t('files.dropHere') : t('files.dropHereOne'));
  const hintText = hint ?? t('files.maxSize', { size: formatBytes(maxBytes) });

  const zone = el(
    'div',
    { class: compact ? 'dropzone dropzone--compact' : 'dropzone' },
    el('p', { class: compact ? null : 'dropzone__title' }, text),
    button,
    el('p', { class: 'dropzone__hint' }, hintText),
    input,
  );

  function handle(fileList) {
    const { ok, errors } = checkFiles(fileList, { accepts, maxBytes, multiple });
    if (errors.length) {
      const first = errors[0];
      const types = new Intl.ListFormat(getLocale(), { type: 'disjunction' }).format(accepts); // ".txt or .md"
      const message =
        first.code === 'tooMany'
          ? t('files.errorTooMany')
          : first.code === 'tooLarge'
            ? t('files.errorTooLarge', { name: first.name, size: formatBytes(maxBytes) })
            : t('files.errorWrongType', { name: first.name, types });
      onError?.(message);
    }
    if (ok.length) onFiles(ok);
  }

  input.addEventListener('change', () => {
    handle(input.files);
    input.value = '';
  });

  let depth = 0;
  zone.addEventListener('dragenter', (e) => {
    e.preventDefault();
    depth++;
    zone.classList.add('is-dragover');
  });
  zone.addEventListener('dragover', (e) => e.preventDefault());
  zone.addEventListener('dragleave', () => {
    depth = Math.max(0, depth - 1);
    if (depth === 0) zone.classList.remove('is-dragover');
  });
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    depth = 0;
    zone.classList.remove('is-dragover');
    if (e.dataTransfer?.files?.length) handle(e.dataTransfer.files);
  });

  return zone;
}

/** Reads a file as text, or throws a friendly message. */
export async function readText(file) {
  try {
    return await file.text();
  } catch {
    throw new Error(t('files.errorRead', { name: file.name }));
  }
}
