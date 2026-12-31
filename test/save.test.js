'use strict';
/* Readings wait in memory and go to the disk together: nothing may be missing from the graphs, counted twice or lost. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('better-sqlite3');

test('readings show at once, are saved together, and add up', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fan-save-'));
  process.env.CONFIG_DIR = dir; process.env.LOG_LEVEL = 'error';
  const dbm = require('../server/db'), energy = require('../server/energy'), climate = require('../server/climate');
  const file = new Database(dbm.file, { readonly: true }), onDisk = (t) => file.prepare(`SELECT COUNT(*) FROM ${t}`).pluck().get();
  const noon = new Date(); noon.setHours(12, 0, 0, 0);
  const minute = (i) => { const at = +noon + i * 60e3; energy.sample('unit1', 1200, at); climate.sample('unit1', { indoorTemp: 20 + (i % 2) * 2, humidity: 50, pm25: i }, at); };
  const kwh = () => energy.series('day').units.unit1.totalKwh, room = () => climate.series('unit1', 'day').summary;
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

  for (let i = 0; i <= 3; i++) minute(i);              // 3 minutes at 1,200 W is 0.06 kWh
  assert.deepEqual([onDisk('energy'), onDisk('climate')], [0, 0]);
  near(kwh(), 0.06); near(energy.summary().all.unit1.kwh, 0.06);
  assert.deepEqual([room().t, room().tMin, room().tMax, room().pMax], [21, 20, 22, 3]);

  dbm.save();
  assert.deepEqual([onDisk('energy'), onDisk('climate')], [1, 1]);
  near(kwh(), 0.06);
  dbm.save(); near(kwh(), 0.06);                       // nothing new, nothing twice

  for (let i = 4; i <= 13; i++) minute(i);             // the same hour and the same 5 minutes go on
  near(kwh(), 0.26);
  const before = room(), hour = climate.series('unit1', 'week').points;
  assert.deepEqual([before.t, before.tMax, before.pMax], [21, 22, 13]);
  dbm.save();
  near(kwh(), 0.26); assert.deepEqual(room(), before); assert.deepEqual(climate.series('unit1', 'week').points, hour);
  assert.deepEqual([onDisk('energy'), onDisk('climate')], [1, 3]);

  minute(14); climate.clear(); assert.equal(room().t, null);   // clearing takes what was waiting too
  minute(15); dbm.close();                                     // stopping saves the rest
  assert.equal(onDisk('climate'), 1);
  near(file.prepare('SELECT kwh FROM energy').pluck().get(), 0.3);
  file.close(); fs.rmSync(dir, { recursive: true, force: true });
});
