# tiho v2 plan (approved 2026-12-21)

Goal: serve Slovene and Polish users properly, keep the data correct, add nothing nobody asked for.

## Stage 0: Name and address (owner)
**Decided 2026-12-22: no separate domain. The site stays on tiho.opsbuilt.workers.dev; the rest of this stage is dropped.**

- Trademark check: TMview + WIPO, classes 9 and 42.
- Clean → decide on the domain (cost approval), before stage 2. Why first: every language adds a full set
  of addresses, and moving them later means redirects and lost search ranking.
- With a domain: update SITE_URL, HSTS, redirect the workers.dev address, submit the sitemap to Search Console.

## Stage 1: January data check (first week of January 2027)
- VAT rates for 27 countries and public holidays for 2027, each against an official source. Bump the "checked" dates.

## Stage 2: Language support, then Slovene
- Own addresses per language: /sl/..., tool ids stay in English (/sl/tools/merge-pdf/). English addresses do not change.
- Page language, titles, descriptions, link previews, hreflang and sitemap per language; working language switcher (also on phones).
- Plural forms: Slovene has four (1, 2, 3-4, 5+), Polish three. Today the code only knows one/many.
- Each page loads only its own language, so pages stay under 250 KB.
- About 650 texts / 3,700 words. A quarter of that is legal text (privacy, terms).
- Tests: no missing text, same placeholders in every language. Layout check at 320 and 375 px (longer words).
- Proofread by a fluent speaker before publishing.

## Stage 3: Polish
- Same steps; the groundwork from stage 2 is reused. Proofread by a fluent speaker before publishing.

## Stage 4: Listen, then decide
- No analytics on the site, so signals = emails to the contact address and Search Console (search terms, if enabled).
- Review after 2-3 months. New tools only with real demand, one batch at a time.

## Not in v2
Accounts, uploads, ads, analytics, PDF to Word, background removal, anything needing a server.
