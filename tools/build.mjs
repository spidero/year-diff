// Copies src/ to dist/ and renders the page shell for every entry point.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { STRINGS } from '../src/js/i18n.js';
import { BASE, LANGS } from '../src/js/route.js';

const ORIGIN = 'https://spidero.github.io';
const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
const template = await readFile(new URL('src/template.html', root), 'utf8');

const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const alternates = [...LANGS.map((l) => [l, `${l}/`]), ['x-default', '']]
  .map(([l, path]) => `<link rel="alternate" hreflang="${l}" href="${ORIGIN}${BASE}${path}">`).join('\n');

function page(lang, links) {
  const t = STRINGS[lang];
  const values = {
    lang, links, base: BASE, origin: ORIGIN, title: escape(t.pageTitle), description: escape(t.description),
    noscript: lang === 'pl' ? 'Strona liczy wszystko w przeglądarce, więc potrzebuje JavaScriptu.' : 'This page does its counting in the browser, so it needs JavaScript.',
  };
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]);
}

await rm(dist, { recursive: true, force: true });
await cp(new URL('src/', root), dist, { recursive: true, filter: (path) => !path.endsWith('template.html') });
const canonical = (path) => `<link rel="canonical" href="${ORIGIN}${BASE}${path}">\n${alternates}`;
await writeFile(new URL('index.html', dist), page('en', canonical('')));
// GitHub Pages serves 404.html for unknown paths; it carries /<lang>/<login>/<year>.
await writeFile(new URL('404.html', dist), page('en', '<meta name="robots" content="noindex">'));
for (const lang of LANGS) {
  await mkdir(new URL(`${lang}/`, dist), { recursive: true });
  await writeFile(new URL(`${lang}/index.html`, dist), page(lang, canonical(`${lang}/`)));
}
await writeFile(new URL('.nojekyll', dist), '');
