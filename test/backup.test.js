'use strict';
/* Backup, time zone and the check for updates: they work, and a hostile file, website or answer gets nowhere. */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const path = require('path');
const Database = require('better-sqlite3');
const { startServer } = require('./helpers');

const SECRET = 'S3cret-value', HOUR = 1700002800;   // a whole hour
const FANS = [{ name: 'Study', ip: '127.0.0.9:1' }, { name: 'Loft', ip: '127.0.0.9:2' }];
/* an app that is set up and has some history */
async function lived(t) {
  const s = await startServer(t);
  assert.equal((await s.call('POST', '/api/setup', { demo: false, timezone: 'Europe/London', units: FANS, weather: { lat: 53.8, lon: -1.5, place: 'Leeds' } })).status, 200);
  await s.call('PUT', '/api/settings', { ha: { url: 'http://127.0.0.9:3', token: SECRET }, currency: '€', flatRate: 0.3 });
  await s.call('PATCH', '/api/units/unit2', { swingSpeed: 'fast' });
  const db = new Database(path.join(s.dir, 'data.db'));
  for (let i = 0; i < 50; i++) {
    db.prepare('INSERT INTO energy VALUES (?, ?, ?, ?)').run('unit1', HOUR + i * 3600, 0.5, 0.12);
    // a fan that reports no humidity leaves an empty sum, or a 0 once a second reading has been added
    db.prepare('INSERT INTO climate (unit, ts, t_sum, t_n, t_min, t_max, h_sum, h_n, p_sum, p_n, p_max) VALUES (?, ?, 40, 2, 19.5, 20.5, ?, 0, 6, 2, 4)').run('unit2', HOUR + i * 3600, i % 2 ? 0 : null);
  }
  db.close();
  await s.call('POST', '/api/schedules', { unit: 'unit2', time: '07:00', days: [1, 2], action: { power: true, func: 'heat', target: 21 } });
  return s;
}
const amounts = async (s) => { const d = await s.json('GET', '/api/data'); return [d.energyHours, d.climateRows]; };
const post = async (s, url, body, headers) => { const r = await s.call('POST', url, body, headers); return [r.status, await r.json().catch(() => null)]; };

test('a backup brings everything back in a new install, and holds no secrets', async (t) => {
  const s = await lived(t), r = await s.call('GET', '/api/backup'), text = await r.text(), file = JSON.parse(text);
  assert.match(r.headers.get('content-disposition'), /^attachment; filename="philips-fan-backup-[\d-]+\.json"$/);
  for (const x of [SECRET, '127.0.0.9', 'Leeds', 'token', 'password']) assert.ok(!text.includes(x), x);

  const other = await startServer(t), [status, back] = await post(other, '/api/backup', file);
  assert.equal(status, 200, JSON.stringify(back));
  assert.deepEqual([back.units, back.energy, back.climate, back.schedules], [2, 50, 50, 1]);
  assert.deepEqual(back.setup.units.map((u) => [u.name, u.ip]), [['Study', ''], ['Loft', '']]);
  assert.equal((await other.call('GET', '/')).status, 302);   // still to be connected
  assert.equal((await post(other, '/api/setup', { demo: false, units: back.setup.units.map((u, i) => ({ ...u, ip: FANS[i].ip })) }))[0], 200);
  assert.deepEqual(await amounts(other), [50, 50]);
  const st = await other.json('GET', '/api/settings');
  assert.deepEqual([st.currency, st.flatRate, st.timezone], ['€', 0.3, 'Europe/London']);
  assert.deepEqual((await other.json('GET', '/api/schedules')).map((x) => [x.unit, x.time]), [['unit2', '07:00']]);
  assert.equal((await other.json('GET', '/api/units'))[1].swingSpeed, 'fast');
  assert.deepEqual((await other.json('GET', '/api/backup')).data, file.data);

  // the same file again adds nothing, and what is here already wins
  const d = file.data, [, twice] = await post(other, '/api/backup', { ...file, data: { ...d, preferences: { currency: '$' }, energy: { unit1: d.energy.unit1.map(([h]) => [h, 9, 9]) } } });
  assert.deepEqual([twice.units, twice.energy, twice.climate, twice.schedules], [0, 0, 0, 0]);
  assert.equal((await other.json('GET', '/api/settings')).currency, '€');
});

test('a damaged or hostile backup changes nothing', async (t) => {
  const s = await lived(t), good = await s.json('GET', '/api/backup'), d = good.data, row = d.climate.unit2[0];
  const data = (x) => ({ ...good, data: { ...d, ...x } }), u = (x) => data({ units: [{ slot: 'unit1', name: 'New', ...x }, ...d.units.slice(1)] }), e = (r) => data({ energy: { unit1: [[HOUR + 9e6, 1, 1], r] } });
  const c = (i, v) => data({ climate: { unit1: [Object.assign([...row], { [i]: v })] } });
  const files = {
    nothing: {}, text: '"x"', list: [], 'another format': { ...good, format: 'x' }, 'a newer format': { ...good, version: 2 }, 'no data': { ...good, data: null }, 'no fans': data({ units: [] }), 'too many fans': data({ units: Array(41).fill(d.units[0]) }), 'a fan that is nothing': data({ units: [null] }),
    'a slot with SQL': u({ slot: "unit1'; DROP TABLE units;--" }), 'the same slot twice': u({ slot: 'unit2' }), 'no name': u({ name: ' ' }), 'a name that is an object': u({ name: { a: 1 } }),
    'text for energy': e([HOUR, '1', 1]), 'negative energy': e([HOUR, -1, 0]), 'too much energy': e([HOUR, 1e9, 0]), 'no number': e([HOUR, null, 0]), 'the future': e([4e9 - (4e9 % 300), 1, 1]), 'a long row': e([HOUR, 1, 1, 1]), 'an odd time': e([HOUR + 7, 1, 1]), 'an object for a row': e({ 0: HOUR, length: 3 }),
    'a wild temperature': c(4, 999), 'a sum that can’t be': c(1, 1e9), 'half a reading': c(2, 1.5), 'text for a reading': c(1, '40'), 'a short row': data({ climate: { unit1: [row.slice(1)] } }), 'history that is text': data({ energy: { unit1: 'x' } }),
  };
  for (const [what, body] of Object.entries(files)) { const [status, r] = await post(s, '/api/backup', body); assert.equal(status, 400, `${what}: ${JSON.stringify(r)}`); assert.ok(r.error, what); }
  const [proto, r] = await post(s, '/api/backup', '{"format":"philips-fan-backup","version":1,"data":{"units":[{"slot":"unit1","name":"Study"}],"__proto__":{"x":1},"energy":{"__proto__":{"unit1":[["x"]]}},"schedules":[{"unit":"constructor"},{"unit":"unit1","time":"99:99"},null]}}');
  assert.deepEqual([proto, r.schedules], [200, 0]);
  assert.deepEqual((await s.json('GET', '/api/backup')).data, d);
  assert.equal((await post(s, '/api/settings', JSON.stringify({ x: 'x'.repeat(300e3) })))[0], 413);   // only a backup may be big
  assert.equal((await post(s, '/api/backup', JSON.stringify({ x: 'x'.repeat(33 * 1024 * 1024) })))[0], 413);
});

test('another website can’t import, export into itself, or reset', async (t) => {
  const s = await lived(t), evil = { Origin: 'http://evil.example' };
  for (const [url, body] of [['/api/backup', {}], ['/api/reset', { what: 'everything', confirm: 'ERASE' }], ['/api/setup', { demo: true }], ['/api/update/check', {}]]) assert.equal((await post(s, url, body, evil))[0], 403, url);
  assert.equal((await s.call('GET', '/api/backup', undefined, evil)).headers.get('access-control-allow-origin'), null);
  assert.deepEqual(await amounts(s), [50, 50]);
});

test('the demo’s made-up history is never exported, and nothing is imported into it', async (t) => {
  const s = await startServer(t, { MOCK_MODE: 'true' });
  assert.equal((await s.call('GET', '/api/backup')).status, 400);
  assert.equal((await post(s, '/api/backup', { format: 'philips-fan-backup', version: 1, data: { units: [{ slot: 'unit1', name: 'A' }] } }))[0], 400);
});

test('the time zone can be chosen, and schedules follow it at once', async (t) => {
  const s = await lived(t), next = async () => new Date((await s.json('GET', '/api/schedules'))[0].nextRun).getUTCHours();
  await s.call('PUT', '/api/settings', { timezone: 'Asia/Tokyo' });
  assert.equal(await next(), 22);   // 07:00 in Tokyo
  await s.call('PUT', '/api/settings', { timezone: 'America/Phoenix' }); assert.equal(await next(), 14);
  for (const bad of ['Mars/Base', '../../etc/passwd', '+05:00', ':/etc/localtime', 5, null, 'x'.repeat(100)]) assert.equal((await s.call('PUT', '/api/settings', { timezone: bad })).status, 400, String(bad));
  await s.stop();
  const again = await startServer(t, { CONFIG_DIR: s.dir });
  assert.equal((await again.json('GET', '/api/bootstrap')).server.tz, 'America/Phoenix');
});

test('the check for updates trusts nothing it is told', async (t) => {
  let answer; const asked = [];
  const github = http.createServer((q, r) => { asked.push(q); answer(q, r); }).listen(0, '127.0.0.1');
  t.after(() => { github.closeAllConnections(); github.close(); });
  await new Promise((r) => { github.once('listening', r); });
  const check = async (fn) => { answer = fn; const s = await startServer(t, { MOCK_MODE: 'true', UPDATE_URL: `http://127.0.0.1:${github.address().port}` }); return s.json('POST', '/api/update/check'); };
  const say = (v, notes = '') => (q, r) => r.end(q.url === '/package.json' ? JSON.stringify({ version: v }) : notes);
  const now = require('../package.json').version;

  let u = await check(say('99.0.0', `# Changelog\n\n## 99.0.0\n\n- **Big** <img src=x onerror=alert(1)>\n\n## ${now}\n\n- old`));
  assert.deepEqual([u.newer, u.latest, u.notes.includes('old')], [true, '99.0.0', false]); assert.match(u.notes, /^99\.0\.0\n\n- Big <img/);
  assert.ok(asked.every((q) => !q.headers.cookie && !q.headers.authorization && !q.headers.referer && q.headers['user-agent'] === 'philips-fan'));
  for (const same of [now, '0.0.1']) { u = await check(say(same)); assert.deepEqual([u.newer, u.error], [false, null]); }
  for (const wrong of ['<script>', '1.2', '1.2.3-x', '999999.1.1', { a: 1 }]) { u = await check(say(wrong)); assert.deepEqual([u.newer, u.latest], [false, null]); assert.ok(u.error); }
  u = await check((q, r) => { r.writeHead(302, { Location: 'http://127.0.0.1:1/x' }); r.end(); }); assert.ok(u.error && !u.newer);   // no redirects
  u = await check((q, r) => r.end('x'.repeat(1e6))); assert.ok(u.error && !u.newer);
  u = await check((q, r) => { r.statusCode = 404; r.end(); }); assert.match(u.error, /404/);
  u = await check(() => {}); assert.equal(u.error, 'Couldn’t reach GitHub');   // no answer
});
