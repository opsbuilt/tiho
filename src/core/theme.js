// Light / dark theme. The first paint is handled by public/theme-init.js (no flash).
// Only an explicit choice is stored (localStorage "tiho-theme"); otherwise the system setting wins.

const KEY = 'tiho-theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set();

function stored() {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

function apply(theme) {
  document.documentElement.dataset.theme = theme;
  listeners.forEach((fn) => fn(theme));
}

export function currentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Storage blocked: the theme still changes for this page view.
  }
  apply(next);
}

export function onThemeChange(fn) {
  listeners.add(fn);
}

media.addEventListener('change', (e) => {
  if (!stored()) apply(e.matches ? 'dark' : 'light');
});

// Keep several open tabs in step.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) apply(stored() ?? (media.matches ? 'dark' : 'light'));
});
