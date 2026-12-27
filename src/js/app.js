import { h } from './dom.js';
import { LANGS, FIRST_YEAR, cleanLogin, defaultYear, makePath, parsePath } from './route.js';
import { STRINGS, formatters } from './i18n.js';
import { createClient, loadYear } from './api.js';
import { heatLevel, isoDate, rhythm, topLanguages, yearTitle } from './stats.js';
import { cardSvg, loadFonts, svgToPng } from './card.js';
import * as cache from './cache.js';

const app = document.getElementById('app');
const REPO = 'https://github.com/spidero/year-diff';
const ORDER = ['all', 'commits', 'prs', 'merged', 'issues', 'answers', 'reviews', 'repos'];
const DEMO = { year: null, counts: { commits: [212, 348], prs: [41, 29], issues: [9, 17], repos: [2, 5] } };

let controller = null;
let t, f, route;
let cleanup = [];

function guessLang() {
  return navigator.languages?.some((l) => l.toLowerCase().startsWith('pl')) ? 'pl' : 'en';
}

function go(next, replace = false) {
  history[replace ? 'replaceState' : 'pushState'](null, '', makePath(next));
  render();
  scrollTo(0, 0);
}

function link(next, props, ...children) {
  return h('a', { href: makePath(next), ...props, onclick: (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    go(next);
  } }, ...children);
}

function askForm(login = '') {
  const error = h('p', { class: 'fielderror', role: 'alert', id: 'login-error' });
  const input = h('input', { name: 'login', value: login, required: true, maxlength: 80, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-describedby': 'login-error' });
  const select = h('select', { name: 'year' });
  for (let y = new Date().getFullYear(); y >= FIRST_YEAR; y -= 1) select.append(h('option', { value: y, selected: y === route.year }, String(y)));
  return h('form', { class: 'ask', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const clean = cleanLogin(input.value);
    error.textContent = clean ? '' : t.badLogin;
    if (!clean) { input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
    go({ lang: route.lang, login: clean, year: Number(select.value) });
  } }, h('label', {}, t.login, input), h('label', {}, t.year, select), h('button', { type: 'submit' }, t.submit), error);
}

function topBar(form) {
  const other = LANGS.find((l) => l !== route.lang);
  return h('header', { class: 'top wrap' },
    link({ lang: route.lang }, { class: 'brand' }, 'year-diff'), form,
    link({ ...route, lang: other }, { class: 'lang', lang: other, hreflang: other }, t.otherLangName));
}

const footer = () => h('footer', { class: 'wrap' }, h('p', {}, t.method),
  h('p', {}, `${t.notAffiliated} `, h('a', { href: REPO }, t.source)));

// A hunk is created once and updated in place, so its bars grow when the number arrives.
function hunk(key, year, big) {
  const change = h('b', {}, t.pending);
  const line = (sign, y, cls) => {
    const texts = ['over', 'under'].map((side) => {
      const value = h('strong', {}, '');
      return { value, el: h('span', { class: `txt ${side}`, 'aria-hidden': side === 'under' ? 'true' : null }, h('span', {}, sign), h('span', {}, String(y)), value) };
    });
    const bar = h('i');
    const el = h('div', { class: `row ${cls}` }, bar, texts.map((x) => x.el));
    return { el, set(n, max) {
      const width = `${max ? (100 * n) / max : 0}%`;
      bar.style.width = width;
      el.style.setProperty('--w', width);
      for (const x of texts) x.value.textContent = f.num(n);
    } };
  };
  const before = line('−', year - 1, 'del');
  const now = line('+', year, 'add');
  return { el: h('div', { class: big ? 'hunk big' : 'hunk' }, h('h3', {}, h('span', {}, t.rows[key]), change), before.el, now.el), set(pair) {
    change.textContent = f.change(pair);
    const max = Math.max(...pair);
    requestAnimationFrame(() => { before.set(pair[0], max); now.set(pair[1], max); });
  } };
}

function landing(message = null) {
  document.title = t.pageTitle;
  const year = defaultYear();
  const demo = Object.entries(DEMO.counts).map(([key, pair]) => { const x = hunk(key, year); x.set(pair); return x.el; });
  app.replaceChildren(topBar(null), h('main', { class: 'landing wrap' },
    h('div', {}, message, h('h1', {}, t.headline), h('p', { class: 'lead' }, t.lead), askForm(route.login ?? '')),
    h('figure', {}, h('figcaption', {}, t.example), h('div', { class: 'diff single' }, demo))), footer());
}

function calendar(data) {
  const max = Math.max(1, ...Object.values(data.days));
  const months = rhythm(data.days, data.window.cur).months;
  const rows = Array.from({ length: 12 }, (_, m) => {
    const length = new Date(Date.UTC(data.year, m + 1, 0)).getUTCDate();
    const cells = Array.from({ length: 31 }, (_, d) => {
      if (d >= length) return h('td', { class: 'none' });
      const iso = `${data.year}-${String(m + 1).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`;
      if (iso > data.window.cur.to) return h('td', { class: 'none' });
      const n = data.days[iso] || 0;
      const tip = `${f.dayMonth(iso)}: ${f.num(n)}`;
      return h('td', { class: `l${heatLevel(n, max)}`, 'data-tip': tip }, h('span', { class: 'vh' }, String(n)));
    });
    return h('tr', {}, h('th', { scope: 'row' }, f.month(m)), cells, h('td', { class: 'sum' }, f.num(months[m])));
  });
  return h('div', {}, h('table', { class: 'cal', 'aria-label': t.calendar[data.daysKind] }, h('tbody', {}, rows)),
    h('div', { class: 'key', 'aria-hidden': 'true' }, t.less, [0, 1, 2, 3, 4].map((l) => h('span', { class: `l${l}` })), t.more));
}

function columns(values, labels, ticks, cls, caption) {
  const max = Math.max(1, ...values);
  return h('div', {},
    h('div', { class: 'cols', 'aria-hidden': 'true' }, values.map((n, i) => h('div', { 'data-tip': `${labels[i]}: ${f.num(n)}` }, h('i', { css: { height: `${(100 * n) / max}%` } })))),
    h('div', { class: `ticks ${cls}`, 'aria-hidden': 'true' }, ticks.map((x) => h('span', {}, x))),
    h('table', { class: 'vh' }, h('caption', {}, caption), h('tbody', {}, values.map((n, i) => h('tr', {}, h('th', { scope: 'row' }, labels[i]), h('td', {}, f.num(n)))))));
}

function barList(items) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return h('ol', { class: 'bars' }, items.map((i) => h('li', {},
    h('span', { class: 'name' }, i.href ? h('a', { href: i.href }, i.name) : i.name), h('span', {}, f.num(i.count)),
    h('span', { class: 'bar' }, h('i', { css: { width: `${(100 * i.count) / max}%` } })))));
}

const block = (title, ...content) => h('section', { class: 'block' }, h('h2', {}, title), ...content);

function details(data) {
  const out = [];
  if (data.days && Object.keys(data.days).length) {
    const r = rhythm(data.days, data.window.cur);
    const facts = [[t.active, f.num(r.active)], [t.streak, t.days(r.streak)], [t.best, f.num(r.best.count), f.dayMonth(r.best.date)]];
    out.push(block(t.calendar[data.daysKind], h('div', { class: 'calwrap' }, calendar(data),
      h('dl', { class: 'facts' }, facts.map(([k, v, small]) => h('div', {}, h('dt', {}, k), h('dd', {}, v, small && h('small', {}, small))))))));
    const names = r.weekdays.map((_, d) => f.weekday(d));
    const hourNames = Array.from({ length: 24 }, (_, i) => `${i}:00`);
    out.push(h('div', { class: 'two' },
      data.hours && block(t.hours, columns(data.hours, hourNames, [0, 6, 12, 18].map((x) => `${x}:00`), 'hours', t.hours)),
      block(t.weekdays, columns(r.weekdays, names, names, '', t.weekdays))));
  } else if (data.months) {
    const names = data.months.map((_, m) => f.month(m));
    out.push(block(t.calendar.months, columns(data.months, names, names, '', t.calendar.months), h('p', { class: 'soft' }, t.tooMany)));
  } else if (data.days) {
    out.push(block(t.calendar[data.daysKind], h('p', {}, t.empty)));
  }
  if (data.repos?.length) {
    const langs = topLanguages(data.repos);
    const shown = langs.slice(0, 5);
    const rest = langs.slice(5).reduce((a, l) => a + l.count, 0);
    if (rest) shown.push({ name: t.otherLang, count: rest });
    out.push(h('div', { class: 'two' },
      block(t.topRepos, barList(data.repos.slice(0, 6).map((r) => ({ ...r, href: `https://github.com/${r.name}` })))),
      shown.length > 0 && block(t.languages, barList(shown))));
  }
  return out;
}

function titleText(data) {
  const title = yearTitle(data);
  if (!title) return null;
  const [name, reason] = t.titles[title.id];
  return [name, reason(f.pct(title.share))];
}

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function shareBlock(data, signal) {
  const theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const svg = cardSvg(data, { t, f, title: titleText(data), theme, fonts: await loadFonts() });
  if (signal.aborted) return null;
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  cleanup.push(() => URL.revokeObjectURL(url));
  const name = `${data.login}-${data.year}`;
  const said = h('p', { role: 'status' });
  return block(t.share, h('div', { class: 'sharebox' },
    h('img', { src: url, width: 1200, height: 630, alt: t.cardAlt(data.login, data.year) }),
    h('div', { class: 'actions' },
      h('button', { type: 'button', onclick: async () => {
        try { await navigator.clipboard.writeText(location.href); said.textContent = t.copied; } catch { said.textContent = t.copyFailed; }
      } }, t.copy),
      h('button', { type: 'button', class: 'plain', onclick: async () => save(await svgToPng(svg), `${name}.png`) }, t.png),
      h('button', { type: 'button', class: 'plain', onclick: () => save(blob, `${name}.svg`) }, t.svg), said)));
}

function tokenBlock() {
  const input = h('input', { type: 'password', autocomplete: 'off', required: true, spellcheck: 'false' });
  return h('details', {}, h('summary', {}, t.tokenTitle), h('p', {}, t.tokenHelp),
    h('form', { class: 'ask', onsubmit: (e) => {
      e.preventDefault();
      const token = input.value.trim();
      input.value = '';
      if (token) result(token);
    } }, h('label', {}, t.tokenLabel, input), h('button', { type: 'submit' }, t.tokenSubmit)));
}

function errorBox(err) {
  const until = err.until ? new Intl.DateTimeFormat(t.locale, { hour: '2-digit', minute: '2-digit' }).format(err.until) : null;
  const text = (t.errors[err.code] ?? t.errors.http)(route.login, until);
  const again = ['network', 'limit', 'http', 'token'].includes(err.code);
  return h('div', { class: 'message', role: 'alert' }, h('p', {}, text), again && h('button', { type: 'button', class: 'plain', onclick: () => render() }, t.retry));
}

async function result(token = null) {
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  const { login, year } = route;
  const today = isoDate(new Date());
  document.title = `${t.resultTitle(login, year)} | year-diff`;

  const heading = h('h1', { css: { '--len': Math.max(login.length, 6) } }, h('a', { href: `https://github.com/${login}` }, login));
  const title = h('p', { class: 'title' });
  const period = h('p', { class: 'soft' });
  const status = h('p', { class: 'status' });
  const live = h('p', { class: 'vh', role: 'status' });
  const diff = h('div', { class: 'diff' });
  const more = h('div');
  const share = h('div');
  const hunks = new Map();
  const keys = ORDER.filter((k) => token || k !== 'all');
  keys.forEach((key, i) => { const x = hunk(key, year, i === 0); hunks.set(key, x); diff.append(x.el); });
  app.replaceChildren(topBar(askForm(login)), h('main', { class: 'wrap' }, h('div', { class: 'head' }, heading, title, period, status, live), diff, more, share, tokenBlock()), footer());

  let ticker = null;
  const onWait = (until) => {
    clearInterval(ticker);
    if (signal.aborted) return;
    if (!until) { status.textContent = `${t.loading}...`; return; }
    const tick = () => { status.textContent = t.waiting(Math.max(0, Math.ceil((until - Date.now()) / 1000))); };
    tick();
    ticker = setInterval(tick, 1000);
  };
  signal.addEventListener('abort', () => clearInterval(ticker));

  const painted = new Map();
  let drawn = '';
  const onUpdate = (data) => {
    if (signal.aborted) return;
    heading.firstChild.textContent = data.login;
    const { cur, partial } = data.window;
    period.textContent = partial ? t.sameDays(f.dayMonth(cur.from), f.dayMonth(cur.to)) : t.fullYears;
    if (data.hidden) period.textContent += ` ${t.hidden(f.num(data.hidden))}`;
    for (const [key, pair] of Object.entries(data.counts)) {
      if (painted.get(key) !== pair.join()) { painted.set(key, pair.join()); hunks.get(key)?.set(pair); }
    }
    const state = [data.days, data.hours, data.repos, data.months].map(Boolean).join();
    if (state !== drawn) { drawn = state; more.replaceChildren(...details(data).filter(Boolean)); }
    if (data.done) {
      const text = titleText(data);
      if (text) title.replaceChildren(text[0], h('span', {}, `: ${text[1]}`));
      status.textContent = [data.approximate && t.approximate, data.ownOnly && t.ownOnly].filter(Boolean).join(' ');
      live.textContent = t.resultTitle(data.login, year);
      shareBlock(data, signal).then((el) => el && share.replaceChildren(el));
    }
  };

  const hit = !token && cache.read(login, year, today);
  if (hit) { onUpdate(hit); return; }
  status.textContent = `${t.loading}...`;
  try {
    const data = await loadYear(login, year, { client: createClient({ token, signal, onWait }), token: Boolean(token), today, onUpdate });
    if (!token) cache.write(login, year, today, data);
  } catch (err) {
    if (err.name === 'AbortError' || signal.aborted) return;
    clearInterval(ticker);
    if (!err.code) console.error(err);
    if (['not-found', 'organization'].includes(err.code)) landing(errorBox(err));
    else {
      status.replaceChildren();
      hunks.forEach((x, key) => { if (!painted.has(key)) x.el.hidden = true; });
      status.replaceWith(errorBox(err));
    }
  }
}

function render() {
  controller?.abort();
  cleanup.forEach((fn) => fn());
  cleanup = [];
  route = parsePath(location.pathname);
  if (!route.lang) {
    route.lang = guessLang();
    if (route.valid) history.replaceState(null, '', makePath(route));
  }
  t = STRINGS[route.lang];
  f = formatters(t);
  document.documentElement.lang = route.lang;
  if (!route.valid) landing(errorBox({ code: 'path' }));
  else if (route.login) result();
  else landing();
}

const tip = h('div', { id: 'tip', hidden: true });
document.body.append(tip);
document.addEventListener('pointerover', (e) => {
  const target = e.target.closest?.('[data-tip]');
  tip.hidden = !target;
  if (!target) return;
  tip.textContent = target.dataset.tip;
  const box = target.getBoundingClientRect();
  const x = Math.min(Math.max(4, box.left + box.width / 2 - tip.offsetWidth / 2), innerWidth - tip.offsetWidth - 4);
  tip.style.left = `${x}px`;
  tip.style.top = `${Math.max(4, box.top - tip.offsetHeight - 6)}px`;
});
addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });
addEventListener('popstate', render);
render();
