// Writes the HTML pages: index.html (home) and tools/<id>/index.html for every ready tool.
// Each page gets its own title, description and real content, so search engines can read it.
// Runs automatically before `npm run dev` and `npm run build`. Output is not committed (.gitignore).

import { writeFileSync, mkdirSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tools, categories, getTool, toolUrl } from '../src/core/registry.js';
import { t, tRaw, tName, languages, setLanguage, getLocale, localPath } from '../src/core/i18n.js';
import { symbol } from '../src/brand/symbol.js';
import { headersFile } from '../config/security-headers.js';
import { SITE_URL, OPERATOR, CONTACT_EMAIL, LEGAL_UPDATED, IS_RELEASE, releaseProblems } from '../config/site.js';
import { THIRD_PARTY } from '../config/third-party.js';

const root = resolve(import.meta.dirname, '..');

if (IS_RELEASE) {
  const problems = releaseProblems();
  if (problems.length) {
    console.error('Release build stopped:\n  ' + problems.join('\n  ') + '\nSet them in Cloudflare: Settings, Build, Variables and secrets.');
    process.exit(1);
  }
}

const SITE = SITE_URL; // config/site.js

// Published languages, plus drafts with --drafts (local preview only: never in a release build).
const DRAFTS = process.argv.includes('--drafts') && !IS_RELEASE;
const hasTexts = (code) => existsSync(join(root, 'src', 'i18n', `${code}.json`));
const built = languages.filter((lang) => lang.published || (DRAFTS && hasTexts(lang.code)));
const BUILT = new Date().toISOString().slice(0, 10);

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const icon = (paths) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths
    .map((d) => `<path d="${d}"/>`)
    .join('')}</svg>`;

const ICONS = {
  search: ['M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14z', 'M20 20l-4-4'],
  moon: ['M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'],
  sun: ['M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z', 'M12 2v2', 'M12 20v2', 'M4.9 4.9l1.4 1.4', 'M17.7 17.7l1.4 1.4', 'M2 12h2', 'M20 12h2', 'M4.9 19.1l1.4-1.4', 'M17.7 6.3l1.4-1.4'],
  house: ['M4 11 L12 4 L20 11 V19 a1.5 1.5 0 0 1 -1.5 1.5 H5.5 A1.5 1.5 0 0 1 4 19 Z', 'M10 20.5 V15 h4 v5.5'],
};

/** <link> tags that tell search engines about the same page in other languages. */
function alternates(path) {
  if (built.length < 2) return '';
  const link = (hreflang, code) => `\n    <link rel="alternate" hreflang="${hreflang}" href="${SITE}${localPath(path, code)}" />`;
  return built.map((lang) => link(lang.code, lang.code)).join('') + link('x-default', 'en');
}

// `path` is the address without the language prefix.
function head({ title, description, entry, path, jsonLd, noindex = false }) {
  const url = SITE + localPath(path);
  const lang = getLocale();
  const ld = jsonLd ? `
    <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : '';
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    ${noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${url}" />${alternates(path)}`}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="tiho" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE}/og-image.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(t('site.tagline'))}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="theme-color" content="#F7F3EE" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#1F2A36" media="(prefers-color-scheme: dark)" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
    <link rel="manifest" href="${lang === 'en' ? '/manifest.webmanifest' : `/manifest-${lang}.webmanifest`}" />
    <script src="/theme-init.js"></script>
    <link rel="preload" as="font" type="font/woff2" crossorigin href="/node_modules/@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff2" />
    <link rel="preload" as="font" type="font/woff2" crossorigin href="/node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2" />
    <link rel="stylesheet" href="/src/styles/main.css" />
    <script type="module" src="/src/i18n/use-${lang}.js"></script>
    <script type="module" src="${entry}"></script>${ld}
  </head>`;
}

// Links to the same page in the other built languages (shown in the footer on phones).
function languageLinks(path, label) {
  return built
    .filter((lang) => lang.code !== getLocale())
    .map((lang) => `<li><a href="${localPath(path, lang.code)}" lang="${lang.code}" hreflang="${lang.code}" aria-label="${esc(lang.name)}">${esc(lang[label])}</a></li>`)
    .join('');
}

function header(path) {
  const langs = languages
    .map((lang) =>
      lang.code === getLocale()
        ? `<li><span aria-current="true" lang="${lang.code}">${lang.label}</span></li>`
        : built.includes(lang)
          ? `<li><a href="${localPath(path, lang.code)}" lang="${lang.code}" hreflang="${lang.code}" aria-label="${esc(lang.name)}">${lang.label}</a></li>`
          : `<li><span class="is-unavailable" lang="${lang.code}" title="${esc(t('header.languageLater'))}">${lang.label}<span class="visually-hidden"> (${esc(t('header.languageLater'))})</span></span></li>`,
    )
    .join('');
  return `
    <a class="skip-link" href="#main">${esc(t('site.skipLink'))}</a>
    <header class="site-header">
      <div class="container site-header__inner">
        <a class="logo" href="${localPath('/')}" aria-label="${esc(t('header.home'))}">
          <svg class="logo__icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${symbol('currentColor')}</svg>
          <span class="logo__word" aria-hidden="true">tiho</span>
        </a>
        <div class="site-header__search">
          <button type="button" class="search-trigger" data-search-open aria-haspopup="dialog" aria-label="${esc(t('header.search'))}" aria-keyshortcuts="Control+K">
            ${icon(ICONS.search)}
            <span class="search-trigger__label">${esc(t('header.search'))}</span>
            <kbd class="kbd">${esc(t('header.shortcutWin'))}</kbd>
          </button>
        </div>
        <div class="site-header__actions">
          <nav aria-label="${esc(t('header.language'))}"><ul class="lang-switch">${langs}</ul></nav>
          <button type="button" class="icon-btn theme-toggle" data-theme-toggle aria-label="${esc(t('header.themeToDark'))}">
            <span class="theme-toggle__moon">${icon(ICONS.moon)}</span>
            <span class="theme-toggle__sun">${icon(ICONS.sun)}</span>
          </button>
        </div>
      </div>
    </header>`;
}

function footer(path) {
  const langs = built.length > 1 ? `
        <nav class="footer-langs" aria-label="${esc(t('header.language'))}"><ul>${languageLinks(path, 'name')}</ul></nav>` : '';
  return `
    <footer class="site-footer">
      <div class="container site-footer__inner">
        <p>${esc(t('footer.line'))}</p>
        <nav aria-label="${esc(t('footer.nav'))}">
          <ul>
            <li><a href="${localPath('/')}">${esc(t('footer.allTools'))}</a></li>
            <li><a href="${localPath('/privacy/')}">${esc(t('footer.privacy'))}</a></li>
            <li><a href="${localPath('/terms/')}">${esc(t('footer.terms'))}</a></li>
            <li><a href="${localPath('/licenses/')}">${esc(t('footer.licenses'))}</a></li>
          </ul>
        </nav>${langs}
        <p>${esc(t('footer.copyright'))}</p>
      </div>
    </footer>`;
}

function homePage() {
  const cards = categories
    .map((category) => {
      const items = tools
        .filter((tool) => tool.category === category)
        .map((tool) => {
          const name = esc(t(`tools.${tool.id}.name`));
          return tool.ready
            ? `<li><a href="${toolUrl(tool.id)}">${name}</a></li>`
            : `<li><span class="is-planned">${name} <span class="soon">${esc(t('home.comingSoon'))}</span></span></li>`;
        })
        .join('');
      return `<section class="card category-card" aria-labelledby="cat-${category}">
            <h2 id="cat-${category}">${esc(t(`categories.${category}`))}</h2>
            <ul class="tool-list">${items}</ul>
          </section>`;
    })
    .join('\n          ');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'tiho',
    url: SITE + localPath('/'),
    description: t('site.homeDescription'),
    inLanguage: getLocale(),
  };
  return `${head({ title: t('site.homeTitle'), description: t('site.homeDescription'), entry: '/src/home.js', path: '/', jsonLd })}
  <body>${header('/')}
    <main id="main" tabindex="-1">
      <div class="container">
        <div class="hero">
          <h1>${esc(t('site.tagline'))}</h1>
          <p class="hero__lead">${esc(t('site.lead'))}</p>
        </div>
        <div id="home-drop" class="home-drop js-only">
          <div class="dropzone"><p class="dropzone__title">${esc(t('home.dropTitle'))}</p><button type="button" class="btn btn--primary">${esc(t('files.choose'))}</button><p class="dropzone__hint">${esc(t('home.dropHint'))}</p></div>
        </div>
        <div id="home-personal" class="category-grid personal" hidden></div>
        <h2 class="visually-hidden">${esc(t('home.categoriesHeading'))}</h2>
        <div class="category-grid">
          ${cards}
        </div>
      </div>
    </main>${footer('/')}
  </body>
</html>
`;
}

function toolPage(tool) {
  const path = `/tools/${tool.id}/`;
  const name = t(`tools.${tool.id}.name`);
  const title = t(`tools.${tool.id}.title`);
  const heading = title === `tools.${tool.id}.title` ? name : title;
  const metaDescription = t(`tools.${tool.id}.metaDescription`);
  const related = tool.related
    .map(getTool)
    .filter(Boolean)
    .map((r) =>
      r.ready
        ? `<li><a href="${toolUrl(r.id)}">${esc(t(`tools.${r.id}.name`))}</a></li>`
        : `<li><span class="is-planned">${esc(t(`tools.${r.id}.name`))} <span class="soon">${esc(t('home.comingSoon'))}</span></span></li>`,
    )
    .join('');
  const description = metaDescription.startsWith('tools.') ? t(`tools.${tool.id}.description`) : metaDescription;
  const steps = tRaw('tool.verifySteps')
    .map((s) => `<li>${esc(s)}</li>`)
    .join('');

  return `${head({
    title: `${heading} | ${t('site.toolTitleSuffix')}`,
    description,
    entry: '/src/tool-page.js',
    path,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: heading,
      url: SITE + toolUrl(tool.id),
      description,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (runs in the browser)',
      browserRequirements: 'Requires JavaScript',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      inLanguage: getLocale(),
    },
  })}
  <body data-tool="${esc(tool.id)}">${header(path)}
    <main id="main" tabindex="-1">
      <div class="container tool-layout">
        <div class="tool-main">
          <div class="tool-intro">
            <p class="privacy-pill">${icon(ICONS.house)}${esc(t('tool.privacyPill'))}</p>
            <h1>${esc(heading)}</h1>
            <p class="tool-intro__desc">${esc(t(`tools.${tool.id}.description`))}</p>
            <button type="button" class="fav-toggle js-only" aria-pressed="false">${icon(['M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z'])}<span>${esc(t('tool.favOff'))}</span></button>
          </div>
          <div id="tool-root">
            <noscript><p class="status status--error">${esc(t('site.noscript'))}</p></noscript>
          </div>
        </div>
        <aside class="tool-aside">
          <section class="card related" aria-labelledby="related-heading">
            <h2 id="related-heading">${esc(t('tool.relatedHeading'))}</h2>
            ${related ? `<ul class="tool-list">${related}</ul>` : `<p>${esc(t('tool.relatedNone'))}</p>`}
          </section>
          <section class="verify-box" aria-labelledby="verify-heading">
            <h2 id="verify-heading">${esc(t('tool.verifyHeading'))}</h2>
            <p>${esc(t('tool.verifyIntro'))}</p>
            <ol>${steps}</ol>
            <p>${esc(t('tool.verifyOffline'))}</p>
          </section>
        </aside>
      </div>
    </main>${footer(path)}
  </body>
</html>
`;
}

// 404 page (Cloudflare serves the nearest 404.html, so /sl/404.html answers for /sl/...)
function notFoundPage() {
  return `${head({ title: `${t('notFound.title')} | tiho`, description: t('notFound.text'), entry: '/src/page.js', path: '/404', noindex: true })}
  <body>${header('/')}
    <main id="main" tabindex="-1">
      <div class="container not-found">
        <h1>${esc(t('notFound.title'))}</h1>
        <p class="hero__lead">${esc(t('notFound.text'))}</p>
        <p><a class="btn btn--primary" href="${localPath('/')}">${esc(t('notFound.home'))}</a></p>
      </div>
    </main>${footer('/')}
  </body>
</html>
`;
}

// ---------- Text pages: privacy, terms, open-source notices
// Strings may contain [text](url) links and {email} / {operator}; everything else is escaped.
function rich(text) {
  const email = CONTACT_EMAIL
    ? `<a href="mailto:${esc(CONTACT_EMAIL)}">${esc(CONTACT_EMAIL)}</a>`
    : `<span class="pending">${esc(t('legal.emailPending'))}</span>`;
  return esc(text)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, href) => {
      const outside = /^https?:/.test(href);
      const page = /^\/(privacy|terms|licenses)\/$/.test(href); // our own pages exist in every language
      return `<a href="${page ? localPath(href) : href}"${outside ? ' rel="noopener noreferrer"' : ''}>${label}</a>`;
    })
    .replace(/\{email\}/g, email)
    .replace(/\{operator\}/g, esc(OPERATOR));
}

function block(item) {
  if (typeof item === 'string') return `<p>${rich(item)}</p>`;
  return `<ul>${item.list.map((li) => `<li>${rich(li)}</li>`).join('')}</ul>`;
}

function textPage(id, content) {
  const path = `/${id}/`;
  return `${head({ title: `${t(`legal.${id}.title`)} | tiho`, description: t(`legal.${id}.metaDescription`), entry: '/src/page.js', path })}
  <body>${header(path)}
    <main id="main" tabindex="-1">
      <article class="container text-page">
        <h1>${esc(t(`legal.${id}.title`))}</h1>
        <p class="hero__lead">${rich(t(`legal.${id}.lead`))}</p>
        ${content}
      </article>
    </main>${footer(path)}
  </body>
</html>
`;
}

function sectionsHtml(id) {
  const sections = tRaw(`legal.${id}.sections`);
  const updated = `<p class="text-page__date">${esc(t('legal.updated', { date: LEGAL_UPDATED }))}</p>`;
  // Translated legal pages point to the English original.
  const original = getLocale() === 'en' ? '' : `<p class="text-page__date">${esc(t('legal.translation'))} <a href="/${id}/" lang="en" hreflang="en">English</a></p>`;
  return updated + original + sections.map((s) => `<section><h2>${esc(s.heading)}</h2>${s.body.map(block).join('')}</section>`).join('');
}

function licensesHtml() {
  const rows = THIRD_PARTY.map(
    (c) => `<tr><th scope="row"><a href="${esc(c.url)}" rel="noopener noreferrer">${esc(c.name)}</a></th><td>${esc(tName('noticeUses', c.use))}</td><td>${esc(c.license)}</td></tr>`,
  ).join('');
  return `<div class="table-wrap"><table class="notice-table">
          <thead><tr><th scope="col">${esc(t('legal.licenses.tableName'))}</th><th scope="col">${esc(t('legal.licenses.tableUse'))}</th><th scope="col">${esc(t('legal.licenses.tableLicense'))}</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
        <p>${rich(t('legal.licenses.fullTexts'))}</p>
        <section><h2>${esc(t('legal.licenses.lgplHeading'))}</h2>${tRaw('legal.licenses.lgpl').map(block).join('')}</section>
        <section><h2>${esc(t('legal.licenses.ownHeading'))}</h2><p>${rich(t('legal.licenses.own'))}</p></section>`;
}

const ready = tools.filter((tool) => tool.ready);

/** Writes every page of the current language into its folder ('' for English). */
function writeLanguage(base) {
  const write = (path, html) => {
    mkdirSync(join(base, path), { recursive: true });
    writeFileSync(join(base, path, 'index.html'), html);
  };
  write('.', homePage());
  writeFileSync(join(base, '404.html'), notFoundPage());
  for (const tool of ready) write(join('tools', tool.id), toolPage(tool));
  write('privacy', textPage('privacy', sectionsHtml('privacy')));
  write('terms', textPage('terms', sectionsHtml('terms')));
  write('licenses', textPage('licenses', licensesHtml()));
}

/** The installable app opens in the language it was installed from. */
function writeManifest(code) {
  const manifest = JSON.parse(readFileSync(join(root, 'public', 'manifest.webmanifest'), 'utf8'));
  Object.assign(manifest, { name: `tiho: ${t('site.shortTagline')}`, description: t('site.homeDescription'), lang: code, start_url: `/${code}/` });
  writeFileSync(join(root, 'public', `manifest-${code}.webmanifest`), JSON.stringify(manifest, null, 2));
}

// Start clean, so a language that is no longer built leaves nothing behind. All generated, not committed.
rmSync(join(root, 'tools'), { recursive: true, force: true });
for (const { code } of languages.filter((lang) => lang.code !== 'en')) {
  rmSync(join(root, code), { recursive: true, force: true });
  rmSync(join(root, 'public', `manifest-${code}.webmanifest`), { force: true });
}
for (const { code } of built) {
  setLanguage(code, JSON.parse(readFileSync(join(root, 'src', 'i18n', `${code}.json`), 'utf8')));
  writeLanguage(code === 'en' ? root : join(root, code));
  if (code !== 'en') writeManifest(code);
}
if (!CONTACT_EMAIL) console.warn('Note: no contact email set (config/site.js). Privacy and terms show a placeholder. Set it before publishing.');

// Sitemap and robots.txt (generated into public/, not committed)
const paths = ['/', ...ready.map((tool) => `/tools/${tool.id}/`), '/privacy/', '/terms/', '/licenses/'];
const urls = built.flatMap((lang) => paths.map((path) => localPath(path, lang.code)));
writeFileSync(
  join(root, 'public', 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${BUILT}</lastmod></url>`).join('\n')}
</urlset>
`,
);
writeFileSync(join(root, 'public', '_headers'), headersFile());
writeFileSync(join(root, 'public', 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`Pages written: home + ${ready.length} tool page(s), 404, privacy, terms, licenses, sitemap (${SITE}). Languages: ${built.map((lang) => lang.code).join(', ')}.`);
