import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanLogin, defaultYear, makePath, parsePath } from '../src/js/route.js';

const now = new Date(2026, 11, 27);

test('logins are cleaned and checked', () => {
  assert.equal(cleanLogin(' @spidero '), 'spidero');
  assert.equal(cleanLogin('https://github.com/spidero/year-diff'), 'spidero');
  assert.equal(cleanLogin('a b'), null);
  assert.equal(cleanLogin('x is:private'), null);
  assert.equal(cleanLogin('-x'), null);
  assert.equal(cleanLogin('a'.repeat(40)), null);
});

test('paths are parsed', () => {
  assert.deepEqual(parsePath('/year-diff/pl/spidero/2025', now), { lang: 'pl', login: 'spidero', year: 2025, valid: true });
  assert.deepEqual(parsePath('/year-diff/en/pl/2025', now), { lang: 'en', login: 'pl', year: 2025, valid: true });
  assert.equal(parsePath('/year-diff/spidero', now).lang, null);
  assert.equal(parsePath('/year-diff/en/', now).login, null);
  for (const bad of ['en/spidero/2030', 'en/spidero/1999', 'en/spidero/abc', 'en/spidero/2025/x', 'en/%3Cb%3E/2025']) {
    assert.equal(parsePath(`/year-diff/${bad}`, now).valid, false, bad);
  }
});

test('paths round trip', () => {
  assert.equal(makePath({ lang: 'en', login: 'spidero', year: 2026 }), '/year-diff/en/spidero/2026');
  assert.equal(makePath({ lang: 'pl', login: null, year: 2026 }), '/year-diff/pl/');
});

test('January shows the year that just ended', () => {
  assert.equal(defaultYear(new Date(2027, 0, 3)), 2026);
  assert.equal(defaultYear(new Date(2027, 1, 1)), 2027);
});
