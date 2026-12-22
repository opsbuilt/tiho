# CLAUDE.md: project context for Claude

## Working mode (agreed 2026-12-18)
- Claude = senior developer who builds; user = approver. User is a beginner on Windows 11 (PowerShell) with 20+ years in operations management. Talk like a delivery lead: decisions and status, not lessons.
- Each phase: short checklist → user approves → Claude executes all steps without asking per file.
- Always stop and ask before: irreversible actions (deleting files, force-push, rewriting history), anything that costs money, publishing publicly, creating accounts, changing security settings.
- Decisions: max 3 options + recommendation in 2–3 lines. "ok" = take the recommendation.
- Explain only what the user must decide or do. One line of "why". Tutorials only on "explain".
- After each phase: status report under 10 lines (done / tested how / next / needs you).
- Commit + push after each working feature, clear messages.
- Keep CLAUDE.md, BRAND.md and DECISIONS.md current. Blunt and concise.
- Privacy of the user: handle `opsbuilt` only. No real name in files, commits, examples or the license.

## Product
**Tiho** (Slovene for "quietly"): a free, privacy-first browser toolbox. 20 everyday tools that run 100% on the user's device. No uploads, accounts, ads, tracking or cookies.
Tagline: "Quiet tools. Your files stay with you."
Positioning: fewer, better tools; the tasks people actually search for; European "life admin" tools (VAT, IBAN, public holidays). Languages: English, Slovene, Polish, Romanian.
Do not copy any existing site's branding, text, code or visual design.

Brand: see `BRAND.md`. Decisions log: see `DECISIONS.md`.

## v1 tools (20, nothing more until live)
- PDF: JPG→PDF, Merge PDF, Compress PDF, Split PDF, PDF→JPG, Rotate PDF, Sign PDF
- Images: Compress image, Resize image, HEIC→JPG, Convert image (PNG/JPG/WebP), Crop image, Remove photo metadata
- Everyday: Word & character counter, QR code generator, Password generator, Percentage calculator
- European: EU VAT calculator, IBAN validator & formatter, Working-days calculator with EU public holidays
- Out of scope v1: PDF↔Word, background removal, anything needing a server.

## Architecture (planned)
- Static site, no backend/database, all processing client-side. Vite + plain JavaScript.
- Tool registry (id, name, category, keywords, accepted file types, description); one module per tool.
- Each tool: own URL, title, meta description. All UI text in translation files (en now).
- Heavy work in Web Workers. npm-bundled libraries only, no CDNs. Permissive licenses only (MIT/Apache/BSD/OFL), listed in THIRD_PARTY_LICENSES.md. Ask before any GPL/AGPL/LGPL.
- Fonts self-hosted (Bricolage Grotesque, Inter).

## Code layout
- `src/core/`: registry.js (tool list), i18n.js (`t()`, `localPath()`, `tName()`, formatPercent; language set per page), country.js (first guess for country lists), search.js (fuzzy, pure), dom.js (`el()`, no innerHTML), files.js (file checks, pure), dropzone.js, header.js (search dialog, theme toggle), theme.js, numbers.js (parseDecimal: 12,5 / 1.234,56 / 1,234.56, pure), calc-ui.js (numberField, resultLine, calcCard), clipboard.js (copyText), download.js (downloadBlob), image-math.js (sizes, names, crop maths, pure), image-worker.js + image-client.js (OffscreenCanvas re-encode in a Web Worker, one job at a time), image-batch.js (shared multi-file image page), image-options.js, zip.js (fflate), pdf-ops.js (pdf-lib: merge, extract, split, rotate, images→PDF; runs in Node for tests), pdf-worker.js + pdf-client.js (`runPdf(op, args)`), pdf-preview.js (pdf.js thumbnails, print intent, no eval), page-grid.js (lazy thumbnails), pdf-single.js (shared one-PDF start), ordered-files.js (reorderable list), page-ranges.js ("1-3, 7" parser, pure), page-picker.js (ranges box + clickable thumbnails), pdf-compress.js + pdf-image-math.js (Compress PDF, runs in the PDF worker), heic-worker.js + heic-client.js (libheif from /vendor at runtime), suggest.js (home drop suggestions, pure), handoff.js (home → tool file hand-over, IndexedDB, read once), prefs.js (favourites + recent, tool ids only), pwa.js (service worker registration, production only)
- `src/tools/<id>/`: logic.js (pure rules, unit-tested) + index.js (`mount(root, { tool, t })`)
- `src/i18n/en.json`, `sl.json`, `pl.json`, `ro.json`: every UI string. `languages.js`: language list, `published` switch, plural form order. `use-<lang>.js`: loads one language per page. Plurals in text: `{n} {n|page|pages}`. A new or changed text goes into every language file (tests/translations.test.js enforces it).
- Draft languages (`published: false`; none now): `npm run dev:drafts`, `npm run check:drafts`. Never in a release build. A new language also needs its folder in .gitignore.
- `src/styles/`: tokens.css (design tokens) → base → layout → components
- `src/data/`: dated data files (vat-rates.json: update when a country changes rates, bump `checked`; holidays.js: 27 EU countries, rules not dates, bump `CHECKED`)
- `scripts/copy-vendor.js`: copies libheif unchanged to `public/vendor/` (gitignored) before dev/build
- `src/brand/symbol.js`: the logo symbol, shared by both generators
- `scripts/build-pages.js`: writes `index.html`, `tools/<id>/index.html`, `404.html`, `public/sitemap.xml`, `public/robots.txt` (all gitignored, run before dev/build). Site address: `TIHO_SITE_URL` (default https://tiho.opsbuilt.workers.dev, in config/site.js)
- `src/sw-template.js`: service worker; `vite.config.js` writes `dist/sw.js` with the final file list after each build
- `public/manifest.webmanifest`: installable app
- `scripts/build-icons.js`: logo SVGs + PNG icons + `og-image.png` (link previews) via headless Edge (`npm run icons`, output committed)
- `config/site.js`: site address, operator handle, contact email (empty = placeholder + build note), legal date. `config/third-party.js`: open-source notices; the build fails if a shipped package is missing.
- `src/page.js`: entry for text pages (privacy, terms, licenses, 404)
- `config/security-headers.js`: CSP + security headers, one source for `public/_headers` (Cloudflare) and `npm run preview`. Any new kind of resource (outside host, iframe, inline style attribute) breaks under it: test with `npm run check`.
- `scripts/check-site.js` (`npm run check`: licenses + build + every page in headless Edge; fails on outside requests, policy blocks, errors, missing headers). `scripts/check-licenses.js` (`npm run licenses`; approved exception: libheif-js).
- `src/core/image-size.js`: image dimensions from the header (pure), used to refuse oversized images before decoding
- `tests/`: `npm test` (Node's built-in runner). Commands: `npm run dev` (http://localhost:5173), `npm run build` (→ `dist/`)

## How to add a tool
1. **Register it**: in `src/core/registry.js` set the tool's `ready: true` and add `load: () => import('../tools/<id>/index.js')`. Check `accepts` and `related`.
2. **Write the text**: in `src/i18n/en.json` under `tools.<id>`, add `name`, `title`, `description`, `metaDescription`, `keywords` and a `ui` block for the tool's labels and messages.
   Shortcut: `node scripts/ready-tool.js <id>` does step 1 for a one-line registry entry.
3. **Build the tool**: create `src/tools/<id>/logic.js` (pure rules) with `tests/<id>.test.js`, and `index.js` exporting `mount(root, { tool, t })`. Use `el()`, `createDropZone()` and `setStatus()`. Copy `word-counter` as the template.
Then `npm test`, `npm run dev`, check desktop + 375 px, commit.

## Environment
- Folder: `~\Projects\tiho` (outside OneDrive). Repo: `opsbuilt/tiho` (public since 2026-12-22, MIT).
- Git author `opsbuilt`, GitHub no-reply email, branch `main`, HTTPS + Git Credential Manager.
- Tools: Git 2.56.1, Node.js v26.14.0, npm 11.21.3, VS Code 1.149.0, GitHub CLI 2.108.0 (installed via winget).

## Phases
0 Setup ✅ · 1 Plan ✅ · 2 Skeleton + brand + Word counter ✅ · 3 Tools in batches ✅ · 4 Platform ✅ · 5 Security & privacy ✅ · 6 Legal ✅ · 7 Publish ✅ (live) · 8 v2 (docs/PLAN-v2.md, approved 2026-12-21) in progress

## Status
Phase 0:
- [x] Git, Node, VS Code present; gh installed
- [x] gh auth login (user), account `opsbuilt`
- [x] Folder + starter files
- [x] First commit `2c5e62b`, private repo https://github.com/opsbuilt/tiho, pushed
- [x] Dependabot alerts + security updates on (2026-12-18)
- [x] Secret scanning + push protection on (2026-12-22)
**Phase 0 COMPLETE (2026-12-18).**

Phase 1 (plan in `docs/PLAN.md`):
- [x] Domains: tiho.app, usetiho.com, tiho.com, tiho.dev taken; tiho.tools looks free. No purchase until Phase 7.
- [x] Name: no software "Tiho" found; TiHo = vet university Hannover; risk low–medium. User to confirm on TMview / WIPO (classes 9, 42).
- [x] Wireframes (home, tool page; desktop + phone), library + license check, build order (template + 4 batches)
- [x] Tech: Vite + plain JS confirmed, plus one generated HTML page per tool for SEO
- [x] HEIC: libheif as a separate unchanged LGPL file (approved 2026-12-18). Compress PDF: shrink images only (approved 2026-12-18).
**Phase 1 COMPLETE (2026-12-18).**

Phase 2:
- [x] Vite 8 project; fonts self-hosted via @fontsource (Latin + Latin Extended only)
- [x] Design tokens (light + dark); contrast checked, all text pairs ≥ 4.5:1 (success pill background adjusted)
- [x] Logo: primary, reversed, icon, app icon, maskable; favicon; PNG icons 192/512/maskable/apple-touch
- [x] Layout, registry (20 tools, 1 ready), en.json, generated pages, search (Ctrl K / ⌘ K / "/"), theme toggle
- [x] Word counter + 19 unit tests passing
- [x] Browser-checked by Claude: desktop + 375 px, light + dark, search, file load + wrong-type error, no console errors, no requests outside the site, no horizontal overflow, tap targets ≥ 44 px
- [ ] User: quick look on own phone (needs the dev server on the local network, or wait for Phase 7)
Notes: language switcher hidden below 480 px (only EN exists); home drop zone, favourites, recents = Phase 4.
**Phase 2 COMPLETE (2026-12-18)** (user phone check still open).

Phase 3:
- [x] Batch 1 (2026-12-18): Percentage calculator, Password generator, QR code generator (qrcode, MIT), IBAN validator, EU VAT calculator (rates checked 2026-12-04). 7 tools ready, 56 tests pass. Browser-checked: desktop + 375 px, dark theme, maths spot-checked, no overflow, tap targets ≥ 44 px.
- [x] Batch 2 (2026-12-18): Compress, Resize, Convert, Crop, Remove photo metadata. 12 tools ready, 82 tests pass. Browser-checked: real processing in the worker, ZIP, broken-file errors, metadata removal byte-exact, crop by pointer + keyboard, 375 px + dark, production build bundles the worker.
- [x] Batch 3 (2026-12-18): JPG→PDF, Merge, Split, Rotate PDF. 16 tools ready, 92 tests pass. Browser-checked: real PDFs through every tool, output verified with pdf-lib (page order, sizes, rotation), broken files flagged, phone photos upright, 375 px + dark, production build incl. pdf.js worker, no outside requests.
  Note: pdf.js draws on screen refresh by default; we use print intent so thumbnails also finish in a background tab (and in the hidden browser pane).
- [x] Batch 4 (2026-12-18): Working days, PDF→JPG, Sign PDF, Compress PDF, HEIC→JPG. All 20 tools ready, 111 tests pass. Browser-checked: holiday maths incl. Orthodox Easter and substitute days; signatures land exactly on pages rotated 0–270°; compress 4.5 MB → 350 KB with identical page colours; all 20 tools at 320 + 375 px dark; production build clean, local requests only, libheif copy byte-identical.
  HEIC tested 2026-12-18 with a real 24 MP iPhone photo (user-approved, local only): 4284×5712 JPG in ~10 s, upright, no EXIF/GPS.
**Phase 3 COMPLETE (2026-12-18).**
Phase 4:
- [x] HEIC tested with a real iPhone photo (see Batch 4)
- [x] Home "drop any file": suggests matching tools, hands the file straight to the chosen tool (IndexedDB, read once)
- [x] Favourites (star on each tool page) and recently used on the home page
- [x] Installable + offline: manifest, service worker; tested offline in headless Edge (home and tool pages load and run)
- [x] Search engines: canonical, Open Graph + share image, structured data, sitemap (21 URLs), robots.txt, 404 page; all titles ≤ 60, descriptions 70–160, one h1
- [x] Speed (slow 4G, headless Edge, every page): main content 0.8–1.4 s, layout shift ≤ 0.011, 184–232 KB
- Notes for Phase 5: CSP must allow img-src blob:, workers, the /vendor module, and the service worker. Domain still open: change TIHO_SITE_URL if not tiho.tools.
**Phase 4 COMPLETE (2026-12-18).**

Phase 5:
- [x] Security headers: strict CSP, nosniff, no-referrer, Permissions-Policy, COOP/CORP, frame-deny. All tools exercised under it (workers, pdf.js, HEIC WebAssembly, Caveat font, QR, downloads)
- [x] `npm run check`: 22 pages, 501 requests, none to other websites, no errors; proven to catch a planted outside image
- [x] npm audit: 0 vulnerabilities. `npm run licenses`: 42 shipped packages, all permissive except approved libheif-js
- [x] Hardening: images over 60 MP refused from the header before decoding; Compress PDF unpacking capped (zip-bomb test); Sign PDF upload capped at 20 MB
- [x] Secret scanning + push protection on (2026-12-22). HSTS dropped: no own domain
**Phase 5 COMPLETE (2026-12-18).**

Phase 6:
- [x] /privacy/, /terms/, /licenses/ (texts in en.json under legal.*), footer links, in sitemap; full texts at /third-party-licenses.txt
- [x] Browser-checked 375 px light + dark; npm run check: 25 pages clean
- [x] Contact email set in config/site.js (2026-12-21)
- [ ] Optional lawyer review
**Phase 6 COMPLETE (2026-12-18).**

Phase 7 (free address first, approved 2026-12-18; Cloudflare Worker with static assets like trip-splitter, see wrangler.jsonc):
- [x] Release guard: Cloudflare builds (WORKERS_CI=1 or CF_PAGES=1) or TIHO_RELEASE=1 stop without a contact email (now in config/site.js); .node-version = 26
- [x] Live check: `node scripts/check-site.js --url https://tiho.opsbuilt.workers.dev`
- [x] Cloudflare account exists (from trip-splitter, account subdomain opsbuilt.workers.dev)
- [x] Repo connected to Cloudflare (2026-12-21): build `npm run build`, deploy `npx wrangler deploy`, no variables needed
- [x] **LIVE 2026-12-21: https://tiho.opsbuilt.workers.dev** Every push to main publishes. Live check: 25 pages, 581 requests, none to other sites, headers sent, 404s real, repo files not exposed, offline works, Merge PDF run live
- [x] User phone check: works fine (2026-12-21)
- [ ] User: confirm Web Analytics is off in the dashboard
- [x] No separate domain (owner, 2026-12-22): stays on tiho.opsbuilt.workers.dev, like trip-splitter
- [x] Repo public with MIT license (owner, 2026-12-22); secret scanning + push protection on. Everything committed is visible to anyone

Phase 8 (v2):
- [x] Stage 2 groundwork (2026-12-21): language addresses, plurals, switcher (header; footer on phones), hreflang, per-language manifest + offline copies, translation tests. English pages unchanged.
- [x] Slovene draft: all texts + 93 holiday names. Checked before publishing: 25 pages at 320 + 375 px, merge PDF and working days run, offline, 188–224 KB
- [ ] Proofreading of SL, PL and RO: published 2026-12-22 WITHOUT it, on the owner's decision. Legal texts first. Page: `node scripts/proofread.js <lang>` → proofread/<lang>.html (gitignored); pasted corrections go in with `--apply file.json`, then `npm test` + `npm run check`
- [x] Stage 0: no domain, so nothing to buy. Trademark check is optional now
- [x] Slovene published (2026-12-22). Translated legal pages carry a note: the English version applies if they differ
- [x] Stage 1 (done early, 2026-12-22): VAT matches the Commission's TEDB for all 27 countries, no changes. 2027 holidays match the EMA list; one new law: Hungary 24 December, from 2026
- [ ] Short second look in the first week of January 2027, for laws passed at year end: Belgium (VAT reform to 22%/9% stalled), Bulgaria (extra days off), Slovenia (proposal to move weekend holidays)
- [ ] July 2027 VAT check: Denmark zero-rates books from 1 July 2027; Latvia's 12% food rate ends 30 June
- [x] Stage 3: Polish, plus Romanian (added by the owner), published 2026-12-22. Checked: 100 pages, 320/375/1280 px, merge PDF and working days run, offline

Maintenance: VAT rates must be re-checked at least twice a year (January and July: most changes start then). Holidays: re-check every January (Slovakia 8 May + 15 Sep are suspended for 2026 only; Hungary/Bulgaria bridge days are not included).
