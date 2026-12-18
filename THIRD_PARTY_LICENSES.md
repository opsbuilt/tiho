# Third-party licenses

Code and fonts from other people that ship with Tiho. Permissive licenses, plus one LGPL library (approved 2026-12-18) shipped as a separate, unchanged file.

| Package | Version | License | Used for |
|---|---|---|---|
| @fontsource/inter (Inter font by Rasmus Andersson) | 5.3.2 | SIL Open Font License 1.1 | UI text |
| @fontsource/bricolage-grotesque (Bricolage Grotesque by Mathieu Triay) | 5.3.2 | SIL Open Font License 1.1 | Headings, wordmark |
| @fontsource/caveat (Caveat by Impallari Type) | 5.3.1 | SIL Open Font License 1.1 | Typed signatures (Sign PDF only) |
| qrcode (core encoder only) | 1.5.4 | MIT | QR code generator |
| dijkstrajs (used by qrcode) | 1.0.3 | MIT | QR code generator |
| fflate | 0.8.4 | MIT | ZIP download of several files |
| pdf-lib | 1.17.1 | MIT | PDF tools: merge, split, rotate, images to PDF |
| @pdf-lib/standard-fonts (used by pdf-lib) | 1.0.0 | MIT | PDF tools |
| @pdf-lib/upng (used by pdf-lib) | 1.0.1 | MIT | PNG images in PDFs |
| pako (used by pdf-lib) | 1.0.11 | MIT and Zlib | PDF compression streams |
| tslib (used by pdf-lib) | 1.14.1 | 0BSD | PDF tools |
| pdfjs-dist (pdf.js by Mozilla) | 6.5.438 | Apache License 2.0 | PDF previews, PDF to JPG, Sign PDF |

## LGPL (separate file, not bundled)

| Package | Version | License | Used for |
|---|---|---|---|
| libheif-js (libheif + libde265, WebAssembly) | 1.23.7 | GNU LGPL 3.0 | HEIC to JPG (browsers other than Safari) |

Shipped unchanged at `/vendor/libheif/libheif-bundle.mjs` with its license texts and a README (`scripts/copy-vendor.js`). It is loaded at runtime and never bundled or minified with Tiho code, so anyone can replace it with their own build. Source: https://github.com/catdad-experiments/libheif-js, https://github.com/strukturag/libheif.

Build-only (not shipped to visitors): Vite (MIT).

Full license texts will be included with the site at launch (Phase 6).
