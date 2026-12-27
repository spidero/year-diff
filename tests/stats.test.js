import test from 'node:test';
import assert from 'node:assert/strict';
import { countCreated, heatLevel, rhythm, tallyCommits, windows, yearTitle } from '../src/js/stats.js';

test('an unfinished year is compared with the same days', () => {
  assert.deepEqual(windows(2026, '2026-12-27'), {
    cur: { from: '2026-01-01', to: '2026-12-27' }, prev: { from: '2025-01-01', to: '2025-12-27' }, partial: true,
  });
  assert.equal(windows(2025, '2026-12-27').prev.to, '2024-12-31');
  assert.equal(windows(2025, '2026-12-27').partial, false);
  assert.equal(windows(2028, '2028-02-29').prev.to, '2027-02-28');
});

test('commits keep the local day and hour of the author', () => {
  const w = windows(2026, '2026-12-27').cur;
  const { total, days, hours, repos } = tallyCommits([
    { sha: 'a', date: '2026-03-01T23:30:00.000+01:00', repo: 'x/y' },
    { sha: 'a', date: '2026-03-01T23:30:00.000+01:00', repo: 'x/y' },
    { sha: 'b', date: '2025-12-31T23:30:00.000-05:00', repo: 'x/y' },
  ], w, 'me');
  assert.equal(total, 1);
  assert.deepEqual(days, { '2026-03-01': 1 });
  assert.equal(hours[23], 1);
  assert.deepEqual(repos, { 'x/y': 1 });
});

test('a commit copied to other repositories counts once', () => {
  const w = windows(2026, '2026-12-27').cur;
  const at = (sha, repo, repoId) => ({ sha, repo, repoId, date: '2026-03-01T10:00:00.000Z' });
  const { total, repos } = tallyCommits([
    at('a', 'mirror/x', 1), at('a', 'Me/x', 9), at('b', 'copy/y', 8), at('b', 'origin/y', 2),
  ], w, 'me');
  assert.equal(total, 2);
  assert.deepEqual(repos, { 'Me/x': 1, 'origin/y': 1 });
});

test('rhythm finds streaks, months and weekdays', () => {
  const r = rhythm({ '2026-01-31': 1, '2026-02-01': 5, '2026-02-02': 1, '2026-02-04': 1 }, { from: '2026-01-01', to: '2026-12-31' });
  assert.equal(r.streak, 3);
  assert.equal(r.active, 4);
  assert.equal(r.total, 8);
  assert.deepEqual(r.best, { date: '2026-02-01', count: 5 });
  assert.deepEqual(r.months.slice(0, 2), [1, 7]);
  assert.deepEqual(r.weekdays, [1, 0, 1, 0, 0, 1, 5]);
});

test('forks are not new repositories', () => {
  const w = { from: '2026-01-01', to: '2026-12-27' };
  assert.equal(countCreated([
    { created: '2026-05-01T00:00:00Z', fork: false }, { created: '2026-05-01T00:00:00Z', fork: true },
    { created: '2025-05-01T00:00:00Z', fork: false },
  ], w), 1);
});

test('heat levels', () => {
  assert.deepEqual([0, 1, 25, 100].map((n) => heatLevel(n, 100)), [0, 1, 2, 4]);
});

test('titles follow their rules', () => {
  const window = windows(2026, '2026-12-27');
  const base = { login: 'me', window, counts: { commits: [0, 40], prs: [0, 0], merged: [0, 0] }, days: { '2026-01-05': 40 }, hours: Array(24).fill(0), repos: [] };
  const at = (hour) => base.hours.map((_, i) => (i === hour ? 40 : 0));
  assert.equal(yearTitle({ ...base, hours: at(23) }).id, 'owl');
  assert.equal(yearTitle({ ...base, hours: at(6) }).id, 'early');
  assert.equal(yearTitle({ ...base, hours: at(12), days: { '2026-01-03': 40 } }).id, 'weekend');
  assert.equal(yearTitle({ ...base, hours: at(12), repos: [{ name: 'you/x', count: 30 }, { name: 'Me/y', count: 10 }] }).id, 'guest');
  assert.equal(yearTitle({ ...base, hours: at(12), counts: { commits: [0, 40], prs: [0, 10], merged: [0, 12] } }).share, 1);
  assert.equal(yearTitle({ ...base, hours: at(12) }), null);
});
