// GitHub API client that runs in the browser. Anonymous search allows 10 requests
// a minute, so the order of requests matters: headline numbers first, details later.
import { windows, tallyCommits, countCreated } from './stats.js';

const API = 'https://api.github.com';
export const MAX_SEARCH = 1000; // the search API never returns more results than this

export class ApiError extends Error {
  constructor(code, detail = {}) {
    super(code);
    this.code = code;
    Object.assign(this, detail);
  }
}

export function createClient({ token = null, signal, onWait = () => {}, fetch = globalThis.fetch, sleep = pause, now = Date.now } = {}) {
  let blockedUntil = 0;

  async function hold(ms) {
    onWait(now() + ms);
    await sleep(ms, signal);
    onWait(null);
  }

  async function request(path, { search = false, body } = {}) {
    for (let attempt = 0; attempt < 6; attempt += 1) {
      if (search && blockedUntil > now()) await hold(blockedUntil - now());
      let res;
      try {
        res = await fetch(API + path, {
          signal,
          method: body ? 'POST' : 'GET',
          headers: {
            Accept: 'application/vnd.github+json',
            ...(token && { Authorization: `Bearer ${token}` }),
            ...(body && { 'Content-Type': 'application/json' }),
          },
          body: body && JSON.stringify(body),
        });
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        throw new ApiError('network');
      }
      const left = res.headers.get('x-ratelimit-remaining');
      const reset = Number(res.headers.get('x-ratelimit-reset')) * 1000;
      // The visitor's clock may be off, so the wait is kept within one search window.
      const wait = Math.min(Math.max(reset - now(), 1000), 60000) + 1000;
      if (search && left === '0') blockedUntil = now() + wait;
      if (res.ok) return res.json();
      if (res.status === 401) throw new ApiError('token');
      if (res.status === 404) throw new ApiError('not-found');
      if (res.status === 403 || res.status === 429) {
        const retry = Number(res.headers.get('retry-after')) * 1000;
        if (!search && !retry) throw new ApiError('limit', { until: reset || null });
        if (!(blockedUntil > now())) await hold(Math.min(retry || wait, 120000));
        continue;
      }
      if (res.status >= 500 && attempt < 2) { await sleep(1500, signal); continue; }
      throw new ApiError('http', { status: res.status });
    }
    throw new ApiError('limit', { until: null });
  }

  const search = (kind, q, params = {}) =>
    request(`/search/${kind}?${new URLSearchParams({ q, per_page: 1, ...params })}`, { search: true });

  return { request, search };
}

function pause(ms, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); };
    const timer = setTimeout(() => { signal?.removeEventListener('abort', abort); resolve(); }, ms);
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
  });
}

const CONTRIBUTIONS = `query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) { contributionsCollection(from: $from, to: $to) {
    restrictedContributionsCount totalCommitContributions
    contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    commitContributionsByRepository(maxRepositories: 100) {
      contributions { totalCount }
      repository { nameWithOwner isPrivate primaryLanguage { name } }
    }
  } }
}`;

async function contributions(client, login, w) {
  const res = await client.request('/graphql', {
    body: { query: CONTRIBUTIONS, variables: { login, from: `${w.from}T00:00:00Z`, to: `${w.to}T23:59:59Z` } },
  });
  const c = res.data?.user?.contributionsCollection;
  if (!c) throw new ApiError('token');
  const days = {};
  for (const week of c.contributionCalendar.weeks) {
    for (const d of week.contributionDays) if (d.contributionCount) days[d.date] = d.contributionCount;
  }
  return {
    total: c.contributionCalendar.totalContributions,
    commits: c.totalCommitContributions,
    hidden: c.restrictedContributionsCount,
    days,
    // Names of private repositories never leave this function.
    repos: c.commitContributionsByRepository.filter((r) => !r.repository.isPrivate).map((r) => ({
      name: r.repository.nameWithOwner, count: r.contributions.totalCount, lang: r.repository.primaryLanguage?.name ?? null,
    })),
  };
}

async function ownRepos(client, login, since) {
  const list = [];
  for (let page = 1; page <= 10; page += 1) {
    const batch = await client.request(`/users/${login}/repos?type=owner&sort=created&per_page=100&page=${page}`);
    list.push(...batch.map((r) => ({ name: r.full_name, created: r.created_at, lang: r.language, fork: r.fork })));
    // Page one is enough for languages of recent work; older pages only matter for the counts.
    if (batch.length < 100 || batch.at(-1).created_at.slice(0, 10) < since) break;
  }
  return list;
}

const commitItem = (i) => ({ date: i.commit.author.date, repo: i.repository.full_name, repoId: i.repository.id, sha: i.sha });

export async function loadYear(login, year, { client, token = false, today, onUpdate = () => {} }) {
  // Must come first: for an unknown author the commit search drops the filter
  // and counts every commit on GitHub.
  const user = await client.request(`/users/${login}`);
  if (user.type === 'Organization') throw new ApiError('organization');
  login = user.login;

  const window = windows(year, today);
  const { cur, prev } = window;
  const data = {
    login, year, window, counts: {}, approximate: false, days: null, daysKind: 'commits',
    ownOnly: false, months: null, hours: null, repos: null, hidden: null, done: false,
  };
  const update = () => onUpdate(data);

  const mine = await ownRepos(client, login, prev.from);
  data.counts.repos = [countCreated(mine, prev), countCreated(mine, cur)];
  update();

  let profileCommits = null;
  if (token) {
    const now = await contributions(client, login, cur);
    const before = await contributions(client, login, prev);
    data.counts.all = [before.total, now.total];
    profileCommits = [before.commits, now.commits];
    data.hidden = now.hidden;
    data.days = now.days;
    data.daysKind = 'contributions';
    data.repos = now.repos;
    update();
  }

  const count = async (kind, q) => {
    let res = await client.search(kind, `${q} is:public`);
    if (res.incomplete_results) res = await client.search(kind, `${q} is:public`);
    if (res.incomplete_results) data.approximate = true;
    return res.total_count;
  };
  const pair = async (key, kind, q) => {
    const now = await count(kind, q(cur));
    data.counts[key] = [await count(kind, q(prev)), now];
    update();
  };

  const range = (w) => `${w.from}..${w.to}`;
  let scope = '';
  const commitQuery = (w) => `author:${login} author-date:${range(w)}${scope}`;
  const commitPage = (w, page) => client.search('commits', `${commitQuery(w)} is:public`,
    { per_page: 100, page, sort: 'author-date', order: 'desc' });

  const restOf = async (w, first) => {
    const items = first.items.map(commitItem);
    for (let page = 2; page <= Math.ceil(first.total_count / 100); page += 1) {
      items.push(...(await commitPage(w, page)).items.map(commitItem));
    }
    return tallyCommits(items, w, login);
  };

  let first = await commitPage(cur, 1);
  let firstPrev = await commitPage(prev, 1);
  const tooMany = () => Math.max(first.total_count, firstPrev.total_count) > MAX_SEARCH;
  // Copies cannot be removed from a list that cannot be fetched, and they can
  // outnumber the real commits a hundred to one (every mirror of Linux counts).
  // The author's own repositories are the part that can be counted honestly.
  if (tooMany() && !profileCommits) {
    scope = ` user:${login}`;
    data.ownOnly = true;
    first = await commitPage(cur, 1);
    firstPrev = await commitPage(prev, 1);
  }
  if (first.incomplete_results || firstPrev.incomplete_results) data.approximate = true;
  // Provisional: copies of the same commit are removed once all pages are in.
  data.counts.commits = tooMany() && profileCommits ? profileCommits : [firstPrev.total_count, first.total_count];
  update();
  await pair('prs', 'issues', (w) => `type:pr author:${login} created:${range(w)}`);
  await pair('merged', 'issues', (w) => `type:pr author:${login} merged:${range(w)}`);
  await pair('issues', 'issues', (w) => `type:issue author:${login} created:${range(w)}`);
  await pair('answers', 'issues', (w) => `commenter:${login} -author:${login} created:${range(w)}`);

  if (!tooMany()) {
    const tally = await restOf(cur, first);
    data.hours = tally.hours;
    if (!data.days) data.days = tally.days;
    if (!data.repos) data.repos = await withLanguages(client, tally.repos, mine);
    update();
    data.counts.commits = [(await restOf(prev, firstPrev)).total, tally.total];
  } else if (!data.days) {
    // Too many commits to list: twelve counts still give an honest monthly picture.
    const months = Array(12).fill(0);
    for (let m = 0; m < Number(cur.to.slice(5, 7)); m += 1) {
      const from = `${year}-${String(m + 1).padStart(2, '0')}-01`;
      const last = new Date(Date.UTC(year, m + 1, 0)).toISOString().slice(0, 10);
      months[m] = await count('commits', commitQuery({ from, to: last < cur.to ? last : cur.to }));
    }
    data.months = months;
  }
  update();
  await pair('reviews', 'issues', (w) => `type:pr reviewed-by:${login} -author:${login} created:${range(w)}`);
  data.done = true;
  update();
  return data;
}

async function withLanguages(client, tally, mine) {
  const known = new Map(mine.map((r) => [r.name, r.lang]));
  const repos = Object.entries(tally).map(([name, count]) => ({ name, count, lang: known.get(name) ?? null }))
    .sort((a, b) => b.count - a.count);
  for (const repo of repos.filter((r) => !known.has(r.name)).slice(0, 5)) {
    try {
      repo.lang = (await client.request(`/repos/${repo.name}`)).language;
    } catch (err) {
      if (err.name === 'AbortError') throw err; // a missing language is not worth failing for
    }
  }
  return repos;
}
