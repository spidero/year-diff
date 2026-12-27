import test from 'node:test';
import assert from 'node:assert/strict';
import { STRINGS, formatters } from '../src/js/i18n.js';
import { cardSvg } from '../src/js/card.js';
import { windows } from '../src/js/stats.js';

const shape = (o) => Object.entries(o).map(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? [k, shape(v)] : [k, typeof v]));

test('both languages have the same keys', () => {
  assert.deepEqual(shape(STRINGS.pl), shape(STRINGS.en));
});

test('changes are worded for every case', () => {
  const f = formatters(STRINGS.en);
  assert.equal(f.change([3, 3]), 'no change');
  assert.equal(f.change([0, 3]), 'up from zero');
  assert.equal(f.change([2, 9]), '4.5 times as many');
  assert.equal(f.change([10, 15]), '+50%');
  assert.equal(f.change([10, 0]), '-100%');
  assert.equal(f.weekday(0), 'Mon');
});

test('the card escapes text and fits both data shapes', () => {
  const base = { login: 'me', year: 2026, window: windows(2026, '2026-12-27'), counts: { commits: [1, 2] } };
  for (const t of Object.values(STRINGS)) {
    const f = formatters(t);
    const svg = cardSvg({ ...base, days: { '2026-01-01': 2 } }, { t, f, title: ['<b>', '"&'] });
    assert.ok(!svg.includes('<b>'));
    assert.equal(svg.match(/<rect/g).length, 1 + 6 + 361);
    assert.ok(!cardSvg({ ...base, months: Array(12).fill(0) }, { t, f, theme: 'dark' }).includes('NaN'));
  }
});
