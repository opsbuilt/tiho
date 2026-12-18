// File checks shared by all tools. Pure: tested in tests/files.test.js.

export const MB = 1024 * 1024;

export function extensionOf(name) {
  const match = /\.[^.]+$/.exec(String(name).toLowerCase());
  return match ? match[0] : '';
}

/**
 * Checks chosen files against a tool's rules.
 * Returns { ok: File[], errors: [{ code, name }] } where code is 'tooLarge' | 'wrongType' | 'tooMany'.
 */
export function checkFiles(files, { accepts = [], maxBytes = 50 * MB, multiple = false } = {}) {
  const list = Array.from(files);
  const errors = [];
  if (!multiple && list.length > 1) {
    return { ok: [], errors: [{ code: 'tooMany', name: '' }] };
  }
  const ok = [];
  for (const file of list) {
    if (accepts.length && !accepts.includes(extensionOf(file.name))) {
      errors.push({ code: 'wrongType', name: file.name });
    } else if (file.size > maxBytes) {
      errors.push({ code: 'tooLarge', name: file.name });
    } else {
      ok.push(file);
    }
  }
  return { ok, errors };
}
