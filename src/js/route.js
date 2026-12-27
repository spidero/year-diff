// URL scheme: <base>/<lang>/<login>/<year>
export const BASE = '/year-diff/';
export const LANGS = ['en', 'pl'];
export const FIRST_YEAR = 2008;

const LOGIN = /^[a-z\d](?:[a-z\d-]{0,38})$/i;

export function cleanLogin(text) {
  const login = String(text).trim()
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '');
  return LOGIN.test(login) ? login : null;
}

// In January the interesting year is the one that has just ended.
export function defaultYear(now = new Date()) {
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}

export function parsePath(pathname, now = new Date()) {
  const rest = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : '';
  const parts = rest.split('/').filter(Boolean);
  const lang = LANGS.includes(parts[0]) ? parts.shift() : null;
  if (!parts.length) return { lang, login: null, year: defaultYear(now), valid: true };
  const login = cleanLogin(parts[0]);
  const year = parts[1] === undefined ? defaultYear(now) : Number(parts[1]);
  const valid = Boolean(login) && parts.length <= 2 && Number.isInteger(year)
    && year >= FIRST_YEAR && year <= now.getFullYear();
  return { lang, login, year: valid ? year : defaultYear(now), valid };
}

export function makePath({ lang, login, year }) {
  return BASE + [lang, login, login && year].filter(Boolean).join('/') + (login ? '' : '/');
}
