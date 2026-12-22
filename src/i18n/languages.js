// The site's languages. `published: false` = draft: built only with --drafts, never on the live site.
// `country` = first guess for country lists when the browser does not say.
// `forms` = the order of plural forms in texts like "{n} {n|slika|sliki|slike|slik}".
export const languages = [
  { code: 'en', label: 'EN', name: 'English', published: true, forms: ['one', 'other'] },
  { code: 'sl', label: 'SL', name: 'Slovenščina', published: true, country: 'SI', forms: ['one', 'two', 'few', 'other'] },
  { code: 'pl', label: 'PL', name: 'Polski', published: true, country: 'PL', forms: ['one', 'few', 'many'] },
  { code: 'ro', label: 'RO', name: 'Română', published: true, country: 'RO', forms: ['one', 'few', 'other'] },
];
