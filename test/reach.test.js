'use strict';
/* Connecting, online or offline: a fan isn't called offline while the app is still trying. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Reach, FIRST, DROP } = require('../server/reach');

const ON = { online: true, raw: {} }, OFF = { online: false, raw: {} };

test('the first connection: connecting, then online, or offline when it takes too long', () => {
  const r = new Reach(), trying = { up: false, state: undefined, reports: true, ready: true };
  assert.equal(r.of('a', trying, 0), 'connecting');
  assert.equal(r.of('a', trying, FIRST - 1), 'connecting');
  assert.equal(r.of('a', trying, FIRST), 'offline');
  assert.equal(r.of('a', trying, FIRST * 10), 'offline');            // later tries don't flicker
  assert.equal(r.of('a', { ...trying, up: true, state: ON }, FIRST * 11), 'online');
  r.restart(); assert.equal(r.of('a', trying, FIRST * 12), 'connecting');
});
test('a short hiccup is not shown, a long one is', () => {
  const r = new Reach(), x = { up: true, state: ON, reports: true, ready: true };
  assert.equal(r.of('a', x, 0), 'online');
  assert.equal(r.of('a', { ...x, up: false }, 1000), 'online');
  assert.equal(r.of('a', { ...x, up: false }, 1000 + DROP - 1), 'online');
  assert.equal(r.of('a', { ...x, up: false }, 1000 + DROP), 'offline');
  assert.equal(r.of('a', x, 2000 + DROP), 'online');
  assert.equal(r.of('a', { ...x, up: false }, 3000 + DROP), 'online');   // counted afresh
});
test('a service that says the unit is off is believed at once; a silent bridge gets some time', () => {
  const r = new Reach();
  assert.equal(r.of('a', { up: true, state: OFF, reports: true, ready: true }, 0), 'offline');
  assert.equal(r.of('b', { up: true, state: OFF, reports: false, ready: true }, 0), 'connecting');
  assert.equal(r.of('b', { up: true, state: OFF, reports: false, ready: true }, FIRST), 'offline');
  assert.equal(r.of('c', { up: true, state: { online: false, raw: { note: 'not found yet' } }, reports: true, ready: true }, 0), 'connecting');
  assert.equal(r.of('d', { up: false, state: undefined, reports: true, ready: false }, 0), 'offline');   // nothing to connect to
});
