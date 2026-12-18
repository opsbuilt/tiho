// Site-wide settings. Change here, rebuild, done.

// Public address, no trailing slash. Decided at launch (Phase 7); TIHO_SITE_URL overrides.
export const SITE_URL = (process.env.TIHO_SITE_URL ?? 'https://tiho.tools').replace(/\/$/, '');

// Who runs the site (handle only, by decision: DECISIONS.md #62).
export const OPERATOR = 'opsbuilt';

// Contact email for the privacy and terms pages. Empty = placeholder text is shown and the build warns.
// Must be set before publishing (Phase 7 checklist).
export const CONTACT_EMAIL = process.env.TIHO_CONTACT_EMAIL ?? '';

// Date the privacy page and terms last changed in substance.
export const LEGAL_UPDATED = '2026-12-18';

// A release build: on Cloudflare (Workers Builds sets WORKERS_CI=1, Pages sets CF_PAGES=1) or with TIHO_RELEASE=1.
// Release builds refuse to run without a real contact email and an explicit site address.
export const IS_RELEASE = process.env.WORKERS_CI === '1' || process.env.CF_PAGES === '1' || process.env.TIHO_RELEASE === '1';

export function releaseProblems() {
  const problems = [];
  if (!CONTACT_EMAIL) problems.push('TIHO_CONTACT_EMAIL is not set (the privacy page needs a real contact).');
  else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(CONTACT_EMAIL)) problems.push('TIHO_CONTACT_EMAIL does not look like an email address.');
  if (!process.env.TIHO_SITE_URL) problems.push('TIHO_SITE_URL is not set (the public address, e.g. https://tiho.opsbuilt.workers.dev).');
  else if (!/^https:\/\/[^/]+$/.test(SITE_URL)) problems.push('TIHO_SITE_URL must be https://host with no path.');
  return problems;
}
