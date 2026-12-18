# Tiho: Phase 1 plan (2026-12-18)

## 1. Domains (checked via public RDAP registration records)
| Domain | Result |
|---|---|
| tiho.app | Taken (registered; renews 2027-04) |
| usetiho.com | Taken (registered 2026-10-19, two months ago) |
| tiho.com, tiho.dev | Taken |
| **tiho.tools** | No record = looks available |
| tihotools.com, gettiho.com, tiho.io, tiho.page | No record = look available |
| tiho.eu, tiho.si | Not checkable this way; check whois.eurid.eu / register.si |

How to confirm: search the name at a registrar (e.g. Cloudflare Registrar, which sells at cost). "Available" plus a price = free to buy. No purchase until Phase 7 and your approval.

## 2. Name clash check
- No software, app or browser-tool product named "Tiho" found. Close names: "Tihi" (iOS signalling app), "TiHa", "Tehô". Different spelling and field = low risk.
- Strongest existing use: **TiHo** = University of Veterinary Medicine Hannover (Germany), widely known by that abbreviation. Different field, not a trade mark clash in software, but it dominates German search results.
- "usetiho.com" was registered recently by someone: possibly a planned product. Unknown.
- Risk rating: **low–medium**. Not verified in trade mark registers.
- How to confirm: search "tiho" on TMview (tmview.org, covers EU + national offices) and WIPO Global Brand Database (branddb.wipo.int), Nice classes 9 (software) and 42 (online services). Any live mark there = ask a professional before launch.

## 3. Wireframes (text)

### Home page, desktop
```
┌──────────────────────────────────────────────────────────────────────┐
│ [house] tiho        [ Search tools…            Ctrl K ]   EN·SL·PL ◐ │
├──────────────────────────────────────────────────────────────────────┤
│  Quiet tools. Your files stay with you.                    (H1)      │
│  20 everyday tools that run on your device. No uploads.              │
│                                                                      │
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐   │
│    Drop any file here. We'll suggest the right tool. [Choose file]   │
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘   │
│                                                                      │
│  Favourites  [Merge PDF] [Compress image]      Recent  [IBAN] [VAT]  │
│                                                                      │
│  ┌ PDF ─────────┐ ┌ Images ──────┐ ┌ Everyday ────┐ ┌ European ────┐ │
│  │ JPG to PDF   │ │ Compress     │ │ Word counter │ │ EU VAT       │ │
│  │ Merge PDF    │ │ Resize       │ │ QR code      │ │ IBAN check   │ │
│  │ …7 tools     │ │ …6 tools     │ │ …4 tools     │ │ Working days │ │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘ │
├──────────────────────────────────────────────────────────────────────┤
│ Footer: About · Privacy · Licenses · GitHub          (no cookies)     │
└──────────────────────────────────────────────────────────────────────┘
```
Phone: header = logo + search icon + menu (language, theme). Drop zone becomes a "Choose file" button. Categories stack in one column. Favourites/recents become a horizontal scroll row.

### Tool page, desktop (example: Merge PDF)
```
┌──────────────────────────────────────────────────────────────────────┐
│ [house] tiho        [ Search tools…            Ctrl K ]   EN·SL·PL ◐ │
├───────────────────────────────────────────────┬──────────────────────┤
│ (● Stays on your device)  ← green pill        │ Related tools        │
│ Merge PDF                              (H1)   │  Split PDF           │
│ Combine several PDFs into one file.           │  Rotate PDF          │
│                                               │  Compress PDF        │
│ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐   │                      │
│   Drop PDFs here     [Choose files]           │ ┌ How do I know? ───┐ │
│   Up to 200 MB in total                       │ │ (dark box)        │ │
│ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘   │ │ Open DevTools →   │ │
│                                               │ │ Network. Use the  │ │
│ File list: drag to reorder, remove (x)        │ │ tool. No upload   │ │
│ [ Merge PDF ]  → "Done. 3 files, 14 pages."   │ │ requests appear.  │ │
│ [ Download ]                                  │ └───────────────────┘ │
│ ☆ Add to favourites                           │                      │
└───────────────────────────────────────────────┴──────────────────────┘
```
Phone: one column. Pill, title, drop zone first; result; then related tools; "How do I know?" collapsed at the bottom.

## 4. Libraries and licenses (checked on npm)
| Need | Library | License | Note |
|---|---|---|---|
| Build | vite 8 | MIT | |
| PDF create/edit (merge, split, rotate, JPG→PDF, sign) | pdf-lib 1.17 | MIT | Unmaintained since 2021 but stable; fallback: maintained fork |
| PDF render (PDF→JPG, previews, compress) | pdfjs-dist 6 | Apache-2.0 | Mozilla |
| QR code | qrcode | MIT | |
| PWA/offline | vite-plugin-pwa | MIT | |
| Fonts | @fontsource/inter, /bricolage-grotesque | OFL-1.1 | self-hosted |
| Images (compress, resize, convert, crop) | none: browser canvas | — | No library needed |
| Remove EXIF/GPS | none: own code | — | Strips metadata without re-compressing JPEGs |
| Search | none: own code | — | 20 tools don't need a library |
| IBAN, VAT, percentage, password | none: own code + dated data files | — | |
| EU public holidays | **own data file** | — | `date-holidays` rejected: its data is CC-BY-SA-4.0 (share-alike, not on your allowed list) |
| **HEIC→JPG** | heic2any / libheif-js | **LGPL-3.0** (libheif) | **Needs your decision**, see below |

## 5. Tech confirmation
Vite + plain JavaScript: confirmed. One addition: at build time, generate a real HTML page per tool (own title, description, content). Pure client-side routing would hide that from search engines. Same stack, small build script, better SEO.

## 6. Build order
- Phase 2 template: **Word & character counter**
- Batch 1 (no libraries, fast, proves the template): Percentage calculator, Password generator, QR code generator, IBAN validator, EU VAT calculator
- Batch 2 (images, browser canvas): Compress image, Resize image, Convert image, Crop image, Remove photo metadata
- Batch 3 (pdf-lib): JPG→PDF, Merge PDF, Split PDF, Rotate PDF
- Batch 4 (hardest): PDF→JPG, Sign PDF, Compress PDF, Working-days calculator (holiday data for 27 countries), HEIC→JPG

Known hard spot: **Compress PDF**. Without a server, real compression mostly means shrinking images inside the PDF or turning pages into images (text no longer selectable). Ghostscript (the usual engine) is AGPL: excluded. We'll offer honest modes and show the actual size saving. Decision at Batch 4.

## Open decisions
1. HEIC→JPG needs libheif (LGPL-3.0). Options: (a) use it as a separate, unmodified file with notice: LGPL allows this; (b) drop HEIC from v1; (c) only use the browser's own HEIC support (Safari only). Recommendation: (a), decided before Batch 4.
2. Domain: buy nothing now; tiho.tools is the best free candidate. Decide at Phase 7.
