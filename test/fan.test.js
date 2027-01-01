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
  const light = async (v, level) => {   // send it, then wait for the fan to say so
    const r = await s.call('POST', '/api/units/unit1/command', { light: v });
    await until(`light ${v}`, async () => (await unit()).light === level);
    return [r.status, (await s.json('GET', '/api/units/unit1/raw')).raw.D0312D];
  };
  await t.test('the light goes on, dims and goes off by its switch', async () => {
    assert.deepEqual(await light(60, 60), [200, 100]);
    assert.deepEqual(await light(0, 0), [200, 0]);
    assert.deepEqual(await light(true, 60), [200, 100]);
  });
  await t.test('the beep goes off and on', async () => {
    for (const beep of [false, true]) {
      assert.equal((await s.call('POST', '/api/units/unit1/command', { beep })).status, 200);
      assert.ok(await until(`beep ${beep}`, async () => (await unit()).beep === beep));
    }
  });
  await t.test('unplugged it is connecting, not online, and it comes back by itself', async () => {
    fan.kill();
    const lost = await until('the loss', async () => { const x = await unit(); return !x.online && x; }, 40000);
    assert.equal(lost.connecting, true);
    assert.equal((await s.json('GET', '/api/bootstrap')).connection.state, 'connecting');
    assert.equal((await s.call('POST', '/api/units/unit1/command', { power: true })).status, 400);
    plugIn('--no-level');
    assert.ok(await until('the fan', async () => (await unit()).online, 40000));
  });
  await t.test('a fan that refuses a brightness still turns its light on and off', async () => {
    assert.deepEqual(await light(30, 100), [409, 100]);
    assert.deepEqual(await light(0, 0), [200, 0]);
  });
});
