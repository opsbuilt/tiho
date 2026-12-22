# Decisions

One line per decision: date · decision · why.

1. 2026-12-18 · Separate folder `~\Projects\tiho` and repo `opsbuilt/tiho` · independent from trip-splitter.
2. 2026-12-18 · Repo starts private, goes public at Phase 7 · half-built work stays out of view; Cloudflare deploys from private repos.
3. 2026-12-18 · "Claude builds, user approves" working mode for Tiho only · trip-splitter keeps its teaching style.
4. 2026-12-18 · Author and copyright holder = handle `opsbuilt` · keeps the real name out of public files.
5. 2026-12-18 · GitHub CLI (`gh`) installed via winget · lets Claude create the repo and change repo settings from the terminal.
6. 2026-12-18 · Dependabot alerts + security updates on now; repo secret scanning + push protection at Phase 7 · free for private repos only once public; account-level push protection covers pushes meanwhile.
7. 2026-12-18 · Vite + plain JS, with a generated HTML page per tool · search engines see each tool's title and description.
8. 2026-12-18 · Own EU holiday data file instead of `date-holidays` · its data is CC-BY-SA (share-alike), not on the allowed license list.
9. 2026-12-18 · Images handled by the browser's canvas, no library · fewer dependencies, smaller download.
10. 2026-12-18 · Ghostscript excluded for Compress PDF · AGPL.
11. 2026-12-18 · No domain bought; tiho.tools is the preferred candidate · decide cost at Phase 7.
12. 2026-12-18 · Tool URLs are `/tools/<id>/` · one folder per tool page; clean, readable links.
13. 2026-12-18 · PNG icons made with headless Microsoft Edge, not an npm image library · `sharp` bundles LGPL code; Edge is already on Windows.
14. 2026-12-18 · Text counting uses the browser's Intl.Segmenter · correct words and characters for Slovene, Polish and emoji, no library.
15. 2026-12-18 · Only Latin + Latin Extended font files shipped · covers EN, SL, PL; smaller download.
16. 2026-12-18 · Success pill background lightened to #EEF6F0 · original #E6F2EA failed AA contrast (4.4:1) with Success text.
17. 2026-12-18 · Word counter does not save the text anywhere · nothing to leak; reload = empty.
18. 2026-12-18 · Theme choice stored in localStorage (`tiho-theme`), only if the user clicks the toggle · not a cookie, strictly a preference, no banner needed.
19. 2026-12-18 · Number fields accept "12,5", "1.234,56" and "1,234.56"; a single comma is a decimal comma · European users type commas; text inputs instead of type=number for this.
20. 2026-12-18 · QR: only the qrcode core encoder is imported; drawing (canvas, SVG) is our own · smaller bundle, no library-made markup inserted into the page.
21. 2026-12-18 · Password generator: unbiased crypto.getRandomValues, one character of each chosen type guaranteed, no passphrase mode · passphrases need a word list (license + size); out of v1.
22. 2026-12-18 · IBAN: own validator (mod 97 + SWIFT registry lengths, 89 countries), no bank-specific pattern checks · covers typos and length, the real-world errors; library data used only to cross-check.
23. 2026-12-18 · VAT: rates in src/data/vat-rates.json, dated 2026-12-04, national rates only (no regional or temporary zero rates); exact cent maths, round half away from zero · same result as invoices; scope kept clear in the on-page note.
24. 2026-12-18 · VAT start country guessed from the browser language region (e.g. sl-SI → Slovenia), not saved · no storage needed.
25. 2026-12-18 · Several result files download as one ZIP (fflate, MIT, stored without re-compression) · browsers block multiple downloads; images don't shrink further in a ZIP.
26. 2026-12-18 · Image work runs in one Web Worker with OffscreenCanvas, one file at a time · page stays responsive; low memory on phones.
27. 2026-12-18 · Limits: 20 images per batch, 50 MB per file, 60 megapixels per image · avoids out-of-memory crashes, with a clear message.
28. 2026-12-18 · Compress keeps the original when re-saving would not make it smaller, and says so · honest result, never a bigger "compressed" file.
29. 2026-12-18 · Remove metadata cuts blocks out of the file instead of re-drawing it · JPG quality stays exactly the same; ICC colour profiles kept on purpose.
30. 2026-12-18 · Remove metadata also drops data after the end of a JPG (hidden extra images, maker trailers) · those can hold depth maps or previews.
31. 2026-12-18 · WebP is offered as an output only if the browser can write it · Safari cannot; avoids a confusing failure.
32. 2026-12-18 · Resize/compress/crop keep the original format; Resize saves at 92% quality · resizing should not look worse.
33. 2026-12-18 · PDF editing with pdf-lib 1.17.1 (MIT) · stable and widely used; unmaintained since 2021, so switch to a maintained fork if a bug appears.
34. 2026-12-18 · Page previews with pdf.js (Apache-2.0), loaded only on PDF pages, eval off · also needed for PDF→JPG; previews are optional, tools work without them.
35. 2026-12-18 · PDF limits: 100 MB per file, 50 files per merge · fits phone memory; clear message beyond.
36. 2026-12-18 · Password-protected PDFs are refused with "remove the password first" · we never ask for or handle passwords.
37. 2026-12-18 · JPG to PDF re-draws photos with an EXIF rotation, embeds the rest unchanged · otherwise phone photos come out sideways; untouched files keep full quality.
38. 2026-12-18 · JPG to PDF defaults to A4 with a small margin; landscape images get landscape pages; small images are not enlarged.
39. 2026-12-18 · Reordering works by drag (mouse) and up/down buttons (touch, keyboard) · drag alone fails on phones and for keyboard users.
40. 2026-12-18 · Output PDFs say "tiho" as producer; no other metadata added.
41. 2026-12-18 · Holidays as rules per country (fixed, Easter-based, n-th weekday), national only · works for any year 1990–2099; regional and bridge days left out and said so on the page.
42. 2026-12-18 · Days that are official but not a day off for everyone (NL Good Friday, FR Whit Monday, CY Easter Tuesday...) are shown and not counted by default; a checkbox counts them.
43. 2026-12-18 · Substitute days off modelled only where the law gives them automatically (Bulgaria, Latvia).
44. 2026-12-18 · Sign PDF stamps a picture of the signature; the page says it is not a certified e-signature · avoids a false sense of legal weight.
45. 2026-12-18 · Typed signatures use Caveat (OFL), loaded on Sign PDF only.
46. 2026-12-18 · Compress PDF re-saves photos only (JPEG and plain zlib images), keeps a change only if it saves 10%+, skips masks/CMYK raw/JPEG 2000 · text stays sharp; never makes a PDF worse.
47. 2026-12-18 · HEIC: Safari decodes natively; other browsers load libheif-js (LGPL-3.0) as a separate unchanged file from /vendor · meets LGPL relinking terms; the rest of the site stays MIT. Note: HEVC decoding may be patent-encumbered in some countries; risk accepted as low for a free, local tool. Revisit if a notice arrives.
48. 2026-12-18 · HEIC to JPG does not copy photo metadata (location, camera) into the JPG.
49. 2026-12-18 · pdf.js thumbnails use print intent · normal intent waits for screen refreshes and stalls in background tabs.
50. 2026-12-18 · Home "drop any file" suggests only tools that take every dropped file; one-file tools hidden when several are dropped · no dead ends.
51. 2026-12-18 · Dropped files reach the chosen tool via IndexedDB in the same browser, read once and deleted, ignored after 10 minutes · the file never leaves the device and does not linger.
52. 2026-12-18 · Favourites and recently used (6) stored as tool ids only in localStorage; "Clear list" on the home page · no file names or typed content ever stored.
53. 2026-12-18 · Offline: hand-written service worker generated at build time; 614 KB saved on first visit, big libraries (PDF engine, pdf.js, libheif) saved on first use; pages network-first, files cache-first · no extra library; updates show on next visit.
54. 2026-12-18 · Site address in one setting (TIHO_SITE_URL, default https://tiho.tools) used for canonical, sitemap, link previews · switch in one place once the domain is decided (Phase 7).
55. 2026-12-18 · Structured data: WebSite (home) and WebApplication, free (tools). No ratings or reviews markup · we have none, and fake ones break search rules.
56. 2026-12-18 · Speed budget: main content < 2.5 s on slow 4G, layout shift < 0.1, < 250 KB per page before a file is opened. Measured: 0.8–1.4 s, ≤ 0.011, 184–232 KB.
57. 2026-12-18 · Strict Content-Security-Policy: only the site's own files load or connect; 'wasm-unsafe-eval' only for the HEIC decoder; no frames, forms, plugins · the browser itself enforces "nothing leaves your device".
58. 2026-12-18 · Trusted Types not enforced for now · Web Workers would need a policy layer; we have no innerHTML anywhere, and the CSP already blocks outside scripts. Revisit in v2.
59. 2026-12-18 · Headers kept in one file (config/security-headers.js) used by Cloudflare's _headers and the local preview · what we test is what ships.
60. 2026-12-18 · `npm run check` (licenses, build, every page in headless Edge) must pass before each publish · catches outside requests, policy blocks and errors automatically.
61. 2026-12-18 · Images refused from their header above 60 MP before decoding; PDF images unpacked only up to their declared size · protects against files built to crash the tab.
62. 2026-12-18 · Operator shown as "opsbuilt" with a dedicated contact email only; no name or address (owner's choice, option A) · fits a free, ad-free site that collects no personal data. Revisit if tiho ever earns money.
63. 2026-12-18 · No cookie/consent banner · nothing tracks; browser storage holds only what features the person uses need (ePrivacy "strictly necessary").
64. 2026-12-18 · Privacy page states no Cloudflare analytics · Web Analytics must stay off in the Cloudflare dashboard (Phase 7).
65. 2026-12-18 · Open-source notices generated from the real build (pages + workers); build fails on an unlisted package · the notices cannot fall behind the code.
66. 2026-12-18 · Legal texts are plain-language drafts, not lawyer-reviewed · owner may have them reviewed before or after launch.
67. 2026-12-18 · Launch on the free Cloudflare Pages address first; custom domain later after cost approval.
68. 2026-12-18 · Contact email and site address are Cloudflare build variables (TIHO_CONTACT_EMAIL, TIHO_SITE_URL), not in the repo; release builds stop without them · the email stays out of Git history; no placeholder can go live.
69. 2026-12-18 · Deploy via Cloudflare's GitHub connection: each push to main publishes · matches commit-and-push workflow. HTTPS-only is automatic on *.pages.dev (.dev is HSTS-preloaded); set HSTS when a custom domain is added.
70. 2026-12-18 · Host as a Cloudflare Worker with static assets (wrangler.jsonc), like trip-splitter, instead of Pages · same account, same GitHub app, same auto-deploy from main; address https://tiho.opsbuilt.workers.dev (no real name). Supersedes the "pages.dev" part of #67 and #69.
71. 2026-12-21 · Site address moved from a Cloudflare variable into config/site.js · it is public and settled; one less setting to get wrong. The contact email stays a build variable. Supersedes the address part of #54 and #68.
72. 2026-12-21 · Contact email lives in config/site.js (owner's choice) · it is public on the site anyway; no Cloudflare variables needed. Supersedes the email part of #68 and #71.
73. 2026-12-21 · Languages live under /sl/ and /pl/ with the English tool ids (/sl/tools/merge-pdf/); English addresses unchanged · one id per tool everywhere, no lost links.
74. 2026-12-21 · Unpublished languages are built only with --drafts, and never in a release build · main can hold draft translations without them going live. Publishing = `published: true` in src/i18n/languages.js, after domain decision + proofreading.
75. 2026-12-21 · Each page loads only its own language; plural forms are written in the text, {n|slika|sliki|slike|slik}, and chosen by the browser's Intl.PluralRules · no library, page weight stays under 250 KB.
76. 2026-12-21 · Offline: English is saved for everyone, another language only once someone opens it · nobody downloads a language they do not use.
77. 2026-12-21 · Default output file names (merged.pdf, -signed...) stay English in every language for now, except images.pdf → slike.pdf · revisit if the proofreader minds.
78. 2026-12-22 · The owner proofreads Slovene, on a local side-by-side page (scripts/proofread.js) · no accounts or outside service; broken placeholders are flagged while typing; reusable for Polish.
79. 2026-12-22 · Zero rates (Portugal's food basket, Denmark's books from July 2027) stay out of the VAT calculator · at 0% there is nothing to calculate. Weekend holidays in Ireland, Belgium, Luxembourg and Malta get no fixed replacement day, because the law leaves the date to the employer.
80. 2026-12-22 · No separate domain; tiho stays on the free tiho.opsbuilt.workers.dev, like trip-splitter (owner's choice) · no cost, nothing to renew. Slovene no longer waits for a domain, only for proofreading. Supersedes the domain part of #11, #67 and #74.
81. 2026-12-22 · Repo public under MIT, like trip-splitter; tiho name and logo excluded · people can check the privacy promise in the code. Nothing private may be committed from here on.
82. 2026-12-22 · Slovene, Polish and Romanian published before proofreading (owner's decision) · corrections follow. Translated legal pages say the English version applies if they differ.
