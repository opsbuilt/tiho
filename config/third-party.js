// Open-source components shown on /licenses/. The build fails if a shipped npm package is missing
// here (vite.config.js, notices()). `packages` = npm names covered by the row.
export const THIRD_PARTY = [
  { name: 'pdf-lib', use: 'Creating and editing PDFs', license: 'MIT', url: 'https://github.com/Hopding/pdf-lib', packages: ['pdf-lib', '@pdf-lib/standard-fonts', '@pdf-lib/upng', 'pako', 'tslib'] },
  { name: 'PDF.js', use: 'Showing and rendering PDF pages', license: 'Apache-2.0', url: 'https://github.com/mozilla/pdf.js', packages: ['pdfjs-dist'] },
  { name: 'fflate', use: 'ZIP files and compression', license: 'MIT', url: 'https://github.com/101arrowz/fflate', packages: ['fflate'] },
  { name: 'node-qrcode', use: 'QR codes', license: 'MIT', url: 'https://github.com/soldair/node-qrcode', packages: ['qrcode', 'dijkstrajs'] },
  { name: 'Bricolage Grotesque', use: 'Headings font', license: 'OFL-1.1', url: 'https://github.com/ateliertriay/bricolage', packages: ['@fontsource/bricolage-grotesque'] },
  { name: 'Inter', use: 'Text font', license: 'OFL-1.1', url: 'https://github.com/rsms/inter', packages: ['@fontsource/inter'] },
  { name: 'Caveat', use: 'Typed signatures', license: 'OFL-1.1', url: 'https://github.com/googlefonts/caveat', packages: ['@fontsource/caveat'] },
  { name: 'libheif-js (libheif, libde265)', use: 'HEIC photos, loaded separately', license: 'LGPL-3.0', url: 'https://github.com/catdad-experiments/libheif-js', packages: ['libheif-js'] },
];
