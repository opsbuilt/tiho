// The tool registry: one entry per tool. Names, descriptions and keywords live in the
// translation files under tools.<id>. See "How to add a tool" in CLAUDE.md.
//
//   id        URL slug and translation key: /tools/<id>/
//   category  pdf | images | everyday | european
//   accepts   file types the tool takes (used by search and the home drop zone)
//   single    true = takes one file at a time (not suggested when several files are dropped)
//   ready     false = shown as "Soon" on the home page, no page generated
//   related   ids of tools shown in the "Related tools" box
//   load      imports the tool's module, which exports mount(root, context)

import { localPath } from './i18n.js';

export const categories = ['pdf', 'images', 'everyday', 'european'];

export const tools = [
  // PDF
  {
    id: 'jpg-to-pdf',
    category: 'pdf',
    accepts: ['.jpg', '.jpeg', '.png', '.webp'],
    ready: true,
    related: ['merge-pdf', 'compress-pdf'],
    load: () => import('../tools/jpg-to-pdf/index.js'),
  },
  {
    id: 'merge-pdf',
    category: 'pdf',
    accepts: ['.pdf'],
    ready: true,
    related: ['split-pdf', 'compress-pdf'],
    load: () => import('../tools/merge-pdf/index.js'),
  },
  {
    id: 'compress-pdf',
    single: true,
    category: 'pdf',
    accepts: ['.pdf'],
    ready: true,
    related: ['merge-pdf', 'compress-image'],
    load: () => import('../tools/compress-pdf/index.js'),
  },
  {
    id: 'split-pdf',
    single: true,
    category: 'pdf',
    accepts: ['.pdf'],
    ready: true,
    related: ['merge-pdf', 'rotate-pdf'],
    load: () => import('../tools/split-pdf/index.js'),
  },
  {
    id: 'pdf-to-jpg',
    single: true,
    category: 'pdf',
    accepts: ['.pdf'],
    ready: true,
    related: ['jpg-to-pdf', 'compress-image'],
    load: () => import('../tools/pdf-to-jpg/index.js'),
  },
  {
    id: 'rotate-pdf',
    single: true,
    category: 'pdf',
    accepts: ['.pdf'],
    ready: true,
    related: ['split-pdf', 'merge-pdf'],
    load: () => import('../tools/rotate-pdf/index.js'),
  },
  {
    id: 'sign-pdf',
    single: true,
    category: 'pdf',
    accepts: ['.pdf'],
    ready: true,
    related: ['merge-pdf', 'compress-pdf'],
    load: () => import('../tools/sign-pdf/index.js'),
  },

  // Images
  {
    id: 'compress-image',
    category: 'images',
    accepts: ['.jpg', '.jpeg', '.png', '.webp'],
    ready: true,
    related: ['resize-image', 'convert-image'],
    load: () => import('../tools/compress-image/index.js'),
  },
  {
    id: 'resize-image',
    category: 'images',
    accepts: ['.jpg', '.jpeg', '.png', '.webp'],
    ready: true,
    related: ['compress-image', 'crop-image'],
    load: () => import('../tools/resize-image/index.js'),
  },
  {
    id: 'heic-to-jpg',
    category: 'images',
    accepts: ['.heic', '.heif'],
    ready: true,
    related: ['compress-image', 'remove-metadata'],
    load: () => import('../tools/heic-to-jpg/index.js'),
  },
  {
    id: 'convert-image',
    category: 'images',
    accepts: ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif'],
    ready: true,
    related: ['compress-image', 'heic-to-jpg'],
    load: () => import('../tools/convert-image/index.js'),
  },
  {
    id: 'crop-image',
    single: true,
    category: 'images',
    accepts: ['.jpg', '.jpeg', '.png', '.webp'],
    ready: true,
    related: ['resize-image', 'compress-image'],
    load: () => import('../tools/crop-image/index.js'),
  },
  {
    id: 'remove-metadata',
    category: 'images',
    accepts: ['.jpg', '.jpeg', '.png', '.webp'],
    ready: true,
    related: ['compress-image', 'heic-to-jpg'],
    load: () => import('../tools/remove-metadata/index.js'),
  },

  // Everyday
  {
    id: 'word-counter',
    single: true,
    category: 'everyday',
    accepts: ['.txt', '.md'],
    ready: true,
    related: ['percentage-calculator', 'password-generator', 'qr-code'],
    load: () => import('../tools/word-counter/index.js'),
  },
  {
    id: 'qr-code',
    category: 'everyday',
    accepts: [],
    ready: true,
    related: ['password-generator', 'word-counter'],
    load: () => import('../tools/qr-code/index.js'),
  },
  {
    id: 'password-generator',
    category: 'everyday',
    accepts: [],
    ready: true,
    related: ['qr-code', 'iban-validator'],
    load: () => import('../tools/password-generator/index.js'),
  },
  {
    id: 'percentage-calculator',
    category: 'everyday',
    accepts: [],
    ready: true,
    related: ['vat-calculator', 'word-counter'],
    load: () => import('../tools/percentage-calculator/index.js'),
  },

  // European
  {
    id: 'vat-calculator',
    category: 'european',
    accepts: [],
    ready: true,
    related: ['percentage-calculator', 'iban-validator'],
    load: () => import('../tools/vat-calculator/index.js'),
  },
  {
    id: 'iban-validator',
    category: 'european',
    accepts: [],
    ready: true,
    related: ['vat-calculator', 'working-days'],
    load: () => import('../tools/iban-validator/index.js'),
  },
  {
    id: 'working-days',
    category: 'european',
    accepts: [],
    ready: true,
    related: ['vat-calculator', 'iban-validator'],
    load: () => import('../tools/working-days/index.js'),
  },
];

export function getTool(id) {
  return tools.find((tool) => tool.id === id);
}

export function toolUrl(id) {
  return localPath(`/tools/${id}/`); // in the page's language
}

export function readyTools() {
  return tools.filter((tool) => tool.ready);
}
