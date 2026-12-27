import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient, loadYear } from '../src/js/api.js';

const reply = (body, { status = 200, headers = {} } = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'x-ratelimit-remaining': '9', 'x-ratelimit-reset': '0', ...headers } });

function fakeGitHub({ commits = 3, user = { login: 'Me', type: 'User' } } = {}) {
  const calls = [];
  const fetch = async (url, init) => {
    const u = new URL(url);
    calls.push({ path: u.pathname, q: u.searchParams.get('q'), init });
    if (u.pathname === '/users/ghost') return reply({}, { status: 404 });
    if (u.pathname.endsWith('/repos')) return reply([{ full_name: 'Me/a', created_at: '2026-02-01T00:00:00Z', language: 'PHP', fork: false }]);
    if (u.pathname.startsWith('/users/')) return reply(user);
    if (u.pathname === '/repos/you/b') return reply({ language: 'Rust' });
    if (u.pathname === '/graphql') {
      return reply({ data: { user: { contributionsCollection: {
        restrictedContributionsCount: 4, totalCommitContributions: 1500,
        contributionCalendar: { totalContributions: 9, weeks: [{ contributionDays: [{ date: '2026-01-02', contributionCount: 9 }] }] },
        commitContributionsByRepository: [
          { contributions: { totalCount: 5 }, repository: { nameWithOwner: 'Me/secret', isPrivate: true, primaryLanguage: null } },
          { contributions: { totalCount: 1 }, repository: { nameWithOwner: 'Me/a', isPrivate: false, primaryLanguage: { name: 'PHP' } } }],
      } } } });
    }
    if (u.pathname === '/search/commits') {
      const items = Array.from({ length: Math.min(commits, 3) }, (_, i) => ({
        sha: `s${i}`, commit: { author: { date: `2026-01-0${i + 1}T10:00:00.000+01:00` } }, repository: { full_name: i ? 'Me/a' : 'you/b' },
      }));
      return reply({ total_count: commits, incomplete_results: false, items });
    }
    return reply({ total_count: 2, incomplete_results: false, items: [] });
  };
  return { fetch, calls };
}

const load = (gh, extra = {}) => loadYear(extra.login ?? 'me', 2026, {
  client: createClient({ fetch: gh.fetch, token: extra.token, sleep: async () => {} }), token: Boolean(extra.token), today: '2026-12-27' });

test('an unknown login stops before any search', async () => {
  const gh = fakeGitHub();
  await assert.rejects(load(gh, { login: 'ghost' }), { code: 'not-found' });
  assert.equal(gh.calls.length, 1);
});

test('organizations are refused', async () => {
  await assert.rejects(load(fakeGitHub({ user: { login: 'org', type: 'Organization' } })), { code: 'organization' });
});

test('a full anonymous load', async () => {
  const gh = fakeGitHub();
  const data = await load(gh);
  assert.equal(data.ownOnly, false);
  assert.equal(data.done, true);
  assert.equal(data.login, 'Me');
  assert.deepEqual(data.counts.repos, [0, 1]);
  assert.deepEqual(data.counts.commits, [0, 3]); // the fake items are all from 2026
  assert.deepEqual(data.repos, [{ name: 'Me/a', count: 2, lang: 'PHP' }, { name: 'you/b', count: 1, lang: 'Rust' }]);
  assert.equal(data.hours[10], 3);
  const searches = gh.calls.filter((c) => c.path.startsWith('/search/'));
  assert.ok(searches.every((c) => c.q.endsWith('is:public')));
  assert.ok(gh.calls.every((c) => !c.init.headers.Authorization));
});

test('over 1000 commits falls back to monthly counts', async () => {
  const gh = fakeGitHub({ commits: 5000 });
  const data = await load(gh);
  assert.equal(data.ownOnly, true);
  assert.ok(gh.calls.filter((c) => c.path === '/search/commits').slice(2).every((c) => c.q.includes(' user:Me')));
  assert.equal(data.days, null);
  assert.equal(data.hours, null);
  assert.equal(data.months.length, 12);
  assert.equal(data.months[11], 5000);
});

test('over 1000 commits with a token uses the profile count', async () => {
  const data = await load(fakeGitHub({ commits: 5000 }), { token: 'x' });
  assert.deepEqual(data.counts.commits, [1500, 1500]);
  assert.equal(data.ownOnly, false);
  assert.equal(data.daysKind, 'contributions');
});

test('a token adds totals but no private repository names', async () => {
  const data = await load(fakeGitHub(), { token: 'secret-token' });
  assert.deepEqual(data.counts.all, [9, 9]);
  assert.equal(data.hidden, 4);
  assert.equal(data.daysKind, 'contributions');
  assert.ok(!JSON.stringify(data).includes('secret'));
});

test('waits for the search limit and then retries', async () => {
  const waits = [];
  let clock = 1000000;
  let n = 0;
  const client = createClient({
    now: () => clock, sleep: async (ms) => { waits.push(ms); clock += ms; },
    fetch: async () => (n++ === 0
      ? reply({}, { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String((clock + 30000) / 1000) } })
      : reply({ total_count: 1 })),
  });
  assert.equal((await client.search('issues', 'x')).total_count, 1);
  assert.deepEqual(waits, [31000]);
});

test('an exhausted hourly limit is reported, not waited out', async () => {
  const client = createClient({ fetch: async () => reply({}, { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1798401339' } }) });
  await assert.rejects(client.request('/users/me'), { code: 'limit', until: 1798401339000 });
});
