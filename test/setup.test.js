'use strict';
/* The first start: the setup page, the demo switch, starting again, erasing, the ports, and installs from before all this. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('better-sqlite3');
const { startServer, freePort } = require('./helpers');

const FANS = { demo: false, units: [{ key: 'k1', name: 'Study', ip: '127.0.0.9:1' }, { key: 'k2', name: 'Loft', ip: '127.0.0.9:2' }] };
const names = async (s) => (await s.json('GET', '/api/units')).map((u) => u.name);
const setupOf = async (s) => (await s.json('GET', '/api/bootstrap')).setup;
const at = async (s, url) => { const r = await s.call('GET', url); return [r.status, r.headers.get('location')]; };
const answers = (port) => fetch(`http://127.0.0.1:${port}/api/health`).then((r) => r.ok, () => false);

test('a new install leads to the setup page, once', async (t) => {
  const s = await startServer(t);
  assert.deepEqual(await at(s, '/'), [302, '/setup']);
  assert.deepEqual(await at(s, '/setup'), [200, null]);
  assert.deepEqual(await setupOf(s), { needed: true, again: false, demo: false, units: [] });
  assert.equal((await s.call('POST', '/api/setup', { cancel: true })).status, 400);

  // all of it or nothing
  const full = { ...FANS, subnet: '10.0.0', timezone: 'Europe/Lisbon', rates: { currency: '€', tariff: 'tou', flatRate: 0.3, peakRate: 0.4, offPeakRate: 0.1, offPeakStart: '23:00', offPeakEnd: '06:30', evil: 1 }, weather: { lat: 38.72, lon: -9.14, place: 'Lisbon' },
    schedules: [{ unit: 'k2', time: '07:00', days: [1, 2], action: { power: true, func: 'heat', target: 21 } }, { unit: 'all', time: '22:30', days: [0], action: { power: false } }] };
  const wrong = [{ units: [] }, { units: 'x' }, { units: [null] }, { units: [{ name: ' ', ip: '1.2.3.4' }] }, { units: [{ name: 'A' }] }, { units: [{ name: 'A', ip: '1.2.3.999' }] }, { units: [{ name: 'A', ip: { a: 1 } }] }, { units: [FANS.units[0], { name: 'B', ip: '127.0.0.9:1' }] },
    { units: Array(41).fill(FANS.units[0]) }, { subnet: '8.8.8' }, { rates: { flatRate: -1 } }, { rates: { currency: '<b>' } }, { weather: { lat: 500, lon: 0 } }, { timezone: 'Mars/Base' }, { timezone: 5 }, { schedules: 'x' }, { schedules: [null] }, { schedules: Array(51).fill(full.schedules[0]) },
    { schedules: [{ ...full.schedules[0], unit: 'k9' }] }, { schedules: [{ ...full.schedules[0], unit: 'unit1' }] }, { schedules: [{ ...full.schedules[0], time: '25:00' }] }];
  for (const w of wrong) { const r = await s.call('POST', '/api/setup', { ...full, ...w }); assert.equal(r.status, 400, JSON.stringify(w).slice(0, 100)); assert.ok((await r.json()).error); }
  assert.deepEqual([await names(s), await s.json('GET', '/api/schedules'), (await s.json('GET', '/api/settings')).currency], [['Bedroom'], [], '£']);

  assert.equal((await s.call('POST', '/api/setup', full)).status, 200);
  assert.deepEqual(await at(s, '/'), [200, null]);
  assert.deepEqual(await at(s, '/setup'), [302, '/']);
  assert.equal((await s.call('POST', '/api/setup', full)).status, 409);
  const st = await s.json('GET', '/api/settings');
  assert.deepEqual([st.currency, st.tariff, st.peakRate, st.offPeakStart, st.weather.place, st.weather.lat, st.timezone, st.subnet, st.units.unit2.ip, st.evil], ['€', 'tou', 0.4, '23:00', 'Lisbon', 38.72, 'Europe/Lisbon', '10.0.0', '127.0.0.9:2', undefined]);
  assert.deepEqual((await s.json('GET', '/api/schedules')).map((x) => [x.unit, x.time]), [['unit2', '07:00'], ['all', '22:30']]);
  assert.deepEqual(await names(s), ['Study', 'Loft']);
});

test('the demo is a switch, and keeps the real fans and their history', async (t) => {
  const s = await startServer(t);
  await s.call('POST', '/api/setup', FANS);
  let st = await s.json('PUT', '/api/settings', { demo: true });
  assert.deepEqual([st.demo, st.backend, st.units.unit1.ip], [true, 'mock', '127.0.0.9:1']);
  assert.ok((await s.json('GET', '/api/units')).every((u) => u.online && u.backend === 'mock'));
  assert.ok((await s.json('GET', '/api/data')).energyHours > 1000);
  st = await s.json('PUT', '/api/settings', { demo: false });
  assert.deepEqual([st.demo, st.backend], [false, 'philips']);
  assert.ok((await s.json('GET', '/api/units')).every((u) => !u.online && u.connecting && u.pm25 == null));   // nothing the demo said is left
  assert.equal((await s.json('GET', '/api/data')).energyHours, 0);
});

test('setup can be started again, left, or finished with everything kept', async (t) => {
  const s = await startServer(t);
  await s.call('POST', '/api/setup', FANS);
  await s.call('POST', '/api/schedules', { unit: 'unit2', time: '07:00', days: [1], action: { power: false } });
  assert.equal((await s.call('POST', '/api/setup', { cancel: true })).status, 409);
  await s.call('POST', '/api/reset', { what: 'setup' });
  const again = await setupOf(s);
  assert.deepEqual([again.needed, again.again, again.units], [true, true, [{ slot: 'unit1', name: 'Study', ip: '127.0.0.9:1' }, { slot: 'unit2', name: 'Loft', ip: '127.0.0.9:2' }]]);
  await s.call('POST', '/api/setup', { cancel: true });
  assert.deepEqual(await at(s, '/'), [200, null]);
  await s.call('POST', '/api/reset', { what: 'setup' });
  assert.equal((await s.call('POST', '/api/setup', { demo: false, units: [{ ...again.units[1], name: 'Attic' }] })).status, 200);
  assert.deepEqual((await s.json('GET', '/api/units')).map((u) => [u.slot, u.name]), [['unit2', 'Attic']]);
  assert.equal((await s.json('GET', '/api/schedules')).length, 1);
});

test('erasing needs the word, and leaves nothing behind in the files', async (t) => {
  const s = await startServer(t);
  await s.call('POST', '/api/setup', FANS);
  await s.call('PUT', '/api/settings', { ha: { url: 'http://127.0.0.9:3', token: 'S3cret-token-value' } });
  for (const bad of [{}, { what: 'everything' }, { what: 'everything', confirm: 'erase it' }, { what: 'x', confirm: 'ERASE' }]) assert.equal((await s.call('POST', '/api/reset', bad)).status, 400);
  assert.deepEqual(await names(s), ['Study', 'Loft']);
  assert.equal((await s.call('POST', '/api/reset', { what: 'everything', confirm: 'ERASE' })).status, 200);
  const b = await s.json('GET', '/api/bootstrap');
  assert.deepEqual([b.setup.needed, b.setup.units, b.settings.ha.tokenSet, b.settings.units.unit1.ip, b.units.length], [true, [], false, '', 1]);
  for (const f of fs.readdirSync(s.dir)) { const raw = fs.readFileSync(path.join(s.dir, f)); for (const x of ['S3cret-token-value', 'Study', '127.0.0.9']) assert.ok(!raw.includes(x), `${x} in ${f}`); }
});

/* the database as 2.1 left it */
function oldInstall(settings, { demo = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fan-old-')), db = new Database(path.join(dir, 'data.db'));
  db.exec(`CREATE TABLE units (slot TEXT PRIMARY KEY, name TEXT NOT NULL, swing_speed TEXT NOT NULL DEFAULT 'normal', pos INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE energy (unit TEXT NOT NULL, hour INTEGER NOT NULL, kwh REAL NOT NULL DEFAULT 0, cost REAL NOT NULL DEFAULT 0, PRIMARY KEY (unit, hour));
    INSERT INTO units VALUES ('unit1', 'Kitchen', 'slow', 1);
    INSERT INTO energy VALUES ('unit1', 1700000000, 1.5, 0.3);
    INSERT INTO kv VALUES ('units.seeded', 'true'), ('energy.demo', '${demo}');`);
  db.prepare("INSERT INTO kv VALUES ('settings', ?)").run(JSON.stringify(settings));
  db.close();
  return dir;
}
const OWN = { backend: 'philips', units: { unit1: { ip: '127.0.0.9:1' } } };

test('an install from before this goes on as it was, without the setup', async (t) => {
  const s = await startServer(t, { CONFIG_DIR: oldInstall(OWN) });
  assert.deepEqual(await at(s, '/'), [200, null]);
  assert.deepEqual((await s.json('GET', '/api/units')).map((u) => [u.name, u.swingSpeed, u.backend]), [['Kitchen', 'slow', 'philips']]);
  // the demo adds nothing to its history, and takes nothing away
  for (const demo of [true, false]) { await s.call('PUT', '/api/settings', { demo }); assert.equal((await s.json('GET', '/api/data')).energyHours, 1); }
  for (const env of [{ UNIT1_IP: '127.0.0.9:1' }, { MOCK_MODE: 'true' }, { BACKEND: 'mock' }]) assert.deepEqual(await at(await startServer(t, env), '/'), [200, null], JSON.stringify(env));   // the container's settings will do
});
test('a chosen demo stays, and one that was only there by default leads to the setup', async (t) => {
  const chosen = await startServer(t, { CONFIG_DIR: oldInstall({ backend: 'mock' }, { demo: true }) });
  assert.deepEqual([await at(chosen, '/'), (await chosen.json('GET', '/api/settings')).demo], [[200, null], true]);
  const byDefault = await startServer(t, { CONFIG_DIR: oldInstall({}, { demo: true }) }), st = await setupOf(byDefault);
  assert.deepEqual([st.needed, st.demo, st.units.map((u) => u.name)], [true, true, ['Kitchen']]);
});
test('MOCK_MODE starts the demo, until the switch is used', async (t) => {
  const s = await startServer(t, { MOCK_MODE: 'true', CONFIG_DIR: oldInstall(OWN) });
  assert.equal((await s.json('GET', '/api/settings')).demo, true);
  assert.equal((await s.json('PUT', '/api/settings', { demo: false })).demo, false);
});

test('the ports: Unraid’s "Web UI Port" on a network of its own', async (t) => {
  const extra = await freePort(), s = await startServer(t, { TCP_PORT_27339: extra });
  assert.deepEqual([await answers(s.port), await answers(extra)], [true, true]);
});
