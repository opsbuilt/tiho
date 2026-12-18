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
