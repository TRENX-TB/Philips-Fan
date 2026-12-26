'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { startServer } = require('./helpers');

/* a request with headers that fetch won't set (Host) */
const raw = (port, url, headers) => new Promise((res, rej) => {
  http.get({ host: '127.0.0.1', port, path: url, headers }, (r) => { r.resume(); res(r.statusCode); }).on('error', rej);
});

test('the remote, schedules, timers and history, with the demo fan', async (t) => {
  const s = await startServer(t, { MOCK_MODE: 'true' });

  await t.test('a command changes the fan', async () => {
    assert.equal((await s.call('POST', '/api/units/unit1/command', { power: true, func: 'fan', speed: 6 })).status, 200);
    const u = (await s.json('GET', '/api/units')).find((x) => x.slot === 'unit1');
    assert.deepEqual([u.power, u.func, u.speed], [true, 'fan', 6]);
  });
  await t.test('a wrong command is refused', async () => {
    assert.equal((await s.call('POST', '/api/units/unit1/command', { speed: 99 })).status, 400);
    assert.equal((await s.call('POST', '/api/units/nofan/command', { power: true })).status, 404);
  });
  await t.test('schedules can be added, changed and removed', async () => {
    const made = await s.json('POST', '/api/schedules', { unit: 'unit1', time: '07:30', days: [1, 2], name: 'Morning', action: { power: true, func: 'heat', target: 21 } });
    assert.ok(made.id && made.nextRun);
    assert.equal((await s.json('PUT', `/api/schedules/${made.id}`, { time: '08:00' })).time, '08:00');
    await s.call('DELETE', `/api/schedules/${made.id}`);
    assert.deepEqual(await s.json('GET', '/api/schedules'), []);
  });
  await t.test('timers can be set and cancelled', async () => {
    const [timer] = await s.json('POST', '/api/timers', { unit: 'unit1', power: false, minutes: 30 });
    assert.deepEqual(await s.json('DELETE', `/api/timers/${timer.id}`), []);
  });
  await t.test('usage and history answer for every period', async () => {
    for (const view of ['day', 'week', 'month', 'year']) {
      assert.ok((await s.json('GET', `/api/energy?view=${view}`)).labels.length);
      assert.ok((await s.json('GET', `/api/climate?unit=unit1&view=${view}`)).labels.length);
    }
  });
  await t.test('a name in a spreadsheet is never a formula', async () => {
    await s.call('PATCH', '/api/units/unit1', { name: '=1+"2"' });
    const [, row] = (await (await s.call('GET', '/api/energy/export.csv')).text()).split('\n');
    assert.match(row, /,"'=1\+""2""",/);
  });
});

test('what other websites and strangers can do', async (t) => {
  const s = await startServer(t, { MOCK_MODE: 'true', ALLOWED_HOSTS: 'fan.example.com' });
  const off = (headers) => s.call('POST', '/api/all-off', undefined, headers).then((r) => r.status);

  await t.test('requests from another site are refused', async () => {
    assert.equal(await off({ Origin: 'https://evil.example' }), 403);
    assert.equal(await off({ Origin: 'null' }), 403);
    assert.equal(await off({ 'Sec-Fetch-Site': 'cross-site' }), 403);
    assert.equal(await off({ Origin: s.base }), 200);
    assert.equal(await off({ Origin: 'https://fan.example.com' }), 200);
    assert.equal(await off({}), 200);   // a script or home automation
  });
  await t.test('only names of the home network and the ones allowed', async () => {
    for (const [name, want] of [['evil.example', 403], ['192.168.1.20.evil.example', 403], ['fan.example.com', 200], ['192.168.1.20:3001', 200], ['tower.local', 200], ['localhost:3001', 200], ['[fd00::1]:3001', 200]]) {
      assert.equal(await raw(s.port, '/api/units', { Host: name }), want, name);
    }
  });
  await t.test('every answer carries the security headers', async () => {
    for (const url of ['/', '/api/units', '/icon-192.png']) {
      const h = (await s.call('GET', url)).headers;
      assert.match(h.get('content-security-policy'), /default-src 'none'/);
      assert.equal(h.get('x-content-type-options'), 'nosniff');
      assert.equal(h.get('x-powered-by'), null);
      assert.equal(h.get('access-control-allow-origin'), null);
    }
  });
  await t.test('the page only runs its own code', async () => {
    const r = await s.call('GET', '/'), page = await r.text(), scripts = /script-src ([^;]+)/.exec(r.headers.get('content-security-policy'))[1];
    assert.doesNotMatch(scripts, /unsafe-inline|unsafe-eval|https?:|\*/);
    const print = (code) => `'sha256-${crypto.createHash('sha256').update(code).digest('base64')}'`;
    const accents = [...new Set([...page.matchAll(/html\[data-accent="?(\w+)/g)].map((m) => m[1]))];
    assert.equal(accents.length, 10);
    for (const code of [...[...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/gi)].map((m) => m[1]), ...accents.map((k) => `setAccent('${k}')`), 'handleBackNavigation()', "setPerf('high')"]) assert.ok(scripts.includes(print(code)), code.slice(0, 40));
  });
  await t.test('only home networks are searched', async () => {
    for (const subnet of ['8.8.8', '203.0.113', '172.15.0', '100.63.0', '192.169.1', '0300.0250.01']) assert.equal((await s.call('GET', `/api/philips/scan?subnet=${subnet}`)).status, 400, subnet);
  });
  await t.test('other users of the machine can’t read the database', { skip: process.platform === 'win32' }, () => {
    assert.equal(fs.statSync(path.join(s.dir, 'data.db')).mode & 0o007, 0);
  });
  await t.test('broken input gets a short answer, without the inner workings', async () => {
    const r = await s.call('POST', '/api/units/unit1/command', '{"power":', { 'Content-Type': 'application/json' }), text = await r.text();
    assert.equal(r.status, 400);
    assert.doesNotMatch(text, /node_modules|\.js:|<html/i);
    assert.equal((await s.call('GET', '/../../package.json')).headers.get('content-type'), 'text/html; charset=utf-8');
  });
  await t.test('what costs the server work is limited', async () => {
    const codes = [];
    for (let i = 0; i < 65; i++) codes.push((await s.call('POST', '/api/connection/test', {})).status);
    assert.equal(codes[0], 200);
    assert.equal(codes.at(-1), 429);
  });
  await t.test('nor any address without end, the page and refused ones included', async () => {
    const own = await startServer(t), codes = [];
    for (let i = 0; i < 601; i++) codes.push((await own.call('GET', '/fan.webp', undefined, i % 2 ? { Host: 'evil.example' } : {})).status);
    assert.equal(codes[0], 200);
    assert.equal(codes.at(-1), 429);
    assert.equal((await own.call('GET', '/api/health')).status, 200);   // Docker's own check goes on
  });
});

test('a password, when there is one', async (t) => {
  const as = (pw) => ({ Authorization: `Basic ${Buffer.from(pw).toString('base64')}` });
  const s = await startServer(t, { MOCK_MODE: 'true', APP_PASSWORD: 'café:9' });
  const get = (url, given) => s.call('GET', url, undefined, given && as(given)).then((r) => r.status);
  for (const url of ['/', '/api/units', '/api/stream', '/api/backup', '/fan.webp', '/world-map.json', '/anything']) assert.equal(await get(url), 401, url);
  for (const url of ['/api/health', '/icon-192.png', '/manifest.webmanifest']) assert.equal(await get(url), 200, url);
  assert.equal(await get('/api/units', 'anyone:café:9'), 200);   // without APP_USERNAME any name will do
  assert.equal((await s.call('POST', '/api/all-off', undefined, { ...as('me:café:9'), Origin: 'https://evil.example' })).status, 403);
  for (let i = 0; i < 10; i++) assert.equal(await get('/api/units', 'me:wrong'), 401);
  assert.equal(await get('/api/units', 'me:café:9'), 429);       // locked out for a while, even with the right one
  const named = await startServer(t, { MOCK_MODE: 'true', APP_PASSWORD: 'x', APP_USERNAME: 'me' });
  assert.equal((await named.call('GET', '/api/units', undefined, as('you:x'))).status, 401);
  for (const close of ['me:', 'me:xx', 'me:x\0', '', ':x']) assert.equal((await named.call('GET', '/api/units', undefined, as(close))).status, 401, close);
  assert.equal((await named.call('GET', '/api/units', undefined, as('me:x'))).status, 200);
});

test('settings', async (t) => {
  const s = await startServer(t);
  const asked = [];
  const ha = http.createServer((q, r) => { asked.push(q.headers.authorization); r.end('[]'); }).listen(0, '127.0.0.2');
  t.after(() => ha.close());
  await new Promise((r) => { ha.on('listening', r); });
  const other = `http://127.0.0.2:${ha.address().port}`;
  const put = async (b) => { const r = await s.call('PUT', '/api/settings', b); return [r.status, await r.json()]; };

  await t.test('the Home Assistant token is never sent back, nor to another address', async () => {
    const [ok, st] = await put({ ha: { url: 'http://homeassistant.local:8123', token: 'secret-token' } });
    assert.equal(ok, 200);
    assert.doesNotMatch(JSON.stringify([st, await s.json('GET', '/api/bootstrap')]), /secret-token/);
    assert.equal((await s.call('POST', '/api/sensors/list', { url: other })).status, 400);
    assert.equal((await put({ ha: { url: other } }))[0], 400);
    assert.deepEqual(asked, []);
    assert.equal((await s.call('POST', '/api/sensors/list', { url: other, token: 'new' })).status, 200);
    assert.deepEqual(asked, ['Bearer new']);
  });
  await t.test('Home Assistant can’t send the app on to another machine', async () => {
    const on = http.createServer((q, r) => r.writeHead(302, { Location: `${other}/api/states` }).end()).listen(0, '127.0.0.3');
    t.after(() => on.close());
    await new Promise((r) => { on.on('listening', r); });
    const before = asked.length, r = await s.call('POST', '/api/sensors/list', { url: `http://127.0.0.3:${on.address().port}`, token: 'new' });
    assert.equal(r.status, 400);
    assert.match((await r.json()).error, /sends on/);
    assert.equal(asked.length, before);
  });
  await t.test('only what is known is saved', async () => {
    await put('{"__proto__":{"polluted":1},"nonsense":1,"units":{"unit1":{"nonsense":1,"__proto__":{"polluted":1}},"../x":{"ip":"1.1.1.1"}}}');
    const st = JSON.stringify(await s.json('GET', '/api/settings'));
    assert.doesNotMatch(st, /polluted|nonsense|\.\.\/x/);
  });
  await t.test('wrong values are refused', async () => {
    for (const b of [{ currency: '<b>' }, { flatRate: -1 }, { offPeakStart: '25:00' }, { backend: 'shell' }, { subnet: '8.8.8.0' }, { units: { unit1: { ip: 'a b' } } }, { units: { unit1: { roomTemp: '../../config' } } }, { ha: { url: 'file:///etc/passwd' } }, { ha: { url: 'http://user:pw@host' } }, { weather: { lat: 999 } }, { demo: 'yes' }, { updateCheck: 1 }, { units: { unit1: { ip: '192.168.1.999' } } }]) {
      assert.equal((await put(b))[0], 400, JSON.stringify(b));
    }
  });
  await t.test('your own picture of the fan replaces the drawn one', async () => {
    const size = async () => (await (await s.call('GET', '/fan.webp')).arrayBuffer()).byteLength;
    assert.equal(await size(), fs.statSync(path.join(__dirname, '..', 'public', 'fan.webp')).size);
    fs.writeFileSync(path.join(s.dir, 'fan.webp'), 'mine');
    assert.equal(await size(), 4);
  });
});
