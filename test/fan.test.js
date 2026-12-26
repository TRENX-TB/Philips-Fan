'use strict';
/* The whole way to a fan and back: the server, the Python helper, and a stand-in fan that speaks the real protocol.
   Needs `pip install -r helper/requirements.txt`; left out without it. PHILIPS_PYTHON names another Python. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { startServer, freePort, until } = require('./helpers');

const PY = process.env.PHILIPS_PYTHON || 'python3';
const skip = spawnSync(PY, ['-c', 'import aioairctrl']).status !== 0 && 'aioairctrl is not installed';

test('a real connection', { skip }, async (t) => {
  const port = await freePort();
  const plugIn = (...more) => { const p = spawn(PY, [path.join(__dirname, '..', 'tools', 'fake-fan', 'fake_fan.py'), '--host', '127.0.0.1', '--port', port, '--push-only', '--still', '--standby', ...more], { stdio: 'ignore' }); t.after(() => p.kill()); return p; };
  const fan = plugIn();
  const s = await startServer(t, { UNIT1_IP: `127.0.0.1:${port}`, PHILIPS_PYTHON: PY, PHILIPS_QUIET_S: 2 });
  const unit = async () => (await s.json('GET', '/api/units'))[0];

  await t.test('connects by itself to a fan that says nothing', async () => {
    assert.ok(await until('the fan', async () => (await unit()).online, 40000));
  });
  await t.test('a command reaches the fan and comes back', async () => {
    const r = await s.call('POST', '/api/units/unit1/command', { power: true, func: 'fan', speed: 4, oscillation: 90 });
    assert.equal(r.status, 200);
    const u = await until('the change', async () => { const x = await unit(); return x.speed === 4 && x; });
    assert.deepEqual([u.power, u.func, u.oscillation], [true, 'fan', 90]);
  });
  await t.test('unplugged it is connecting, not online, and it comes back by itself', async () => {
    fan.kill();
    const lost = await until('the loss', async () => { const x = await unit(); return !x.online && x; }, 40000);
    assert.equal(lost.connecting, true);
    assert.equal((await s.json('GET', '/api/bootstrap')).connection.state, 'connecting');
    assert.equal((await s.call('POST', '/api/units/unit1/command', { power: true })).status, 400);
    plugIn();
    assert.ok(await until('the fan', async () => (await unit()).online, 40000));
  });
});
