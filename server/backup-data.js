'use strict';
/* What is in a backup: the fans' names, the logged readings and energy use, schedules, rates and the time zone.
   Never in it: the Home Assistant token, addresses, or your town.
   What comes back is not trusted: every value is checked before anything is stored, and it is stored all at once or not at all.
   What is already in the app always wins, so the same file can be imported twice. */
const { db, kvSet, save } = require('./db');
const settings = require('./settings');
const units = require('./units');
const scheduler = require('./scheduler');
const energy = require('./energy');
const climate = require('./climate');
const firstRun = require('./first-run');

const PREFS = ['currency', 'tariff', 'flatRate', 'peakRate', 'offPeakRate', 'offPeakStart', 'offPeakEnd', 'timezone', 'watts'];
const COLUMNS = climate.COLS.split(', ').slice(1);   // without the unit
const MAX_ROWS = 1e6;   // about 50 years of two fans
const isDemo = () => settings.get().demo || energy.isDemo() || climate.isDemo();

function make() {
  if (isDemo()) throw new Error('The demo’s made-up history can’t be exported. Turn Demo Mode off first');
  save();
  const s = settings.get(), short = (v) => (v == null ? null : Math.round(v * 1e4) / 1e4);
  const bySlot = (sql) => { const q = db.prepare(sql).raw(); return Object.fromEntries(units.slots().map((slot) => [slot, q.all(slot).map((r) => r.map(short))])); };
  return {
    units: units.slots().map((slot) => { const u = units.view(slot); return { slot, name: u.name, swingSpeed: u.swingSpeed }; }),
    preferences: Object.fromEntries(PREFS.map((k) => [k, s[k]])),
    schedules: scheduler.list().map(({ unit, name, enabled, time, days, action }) => ({ unit, name, enabled, time, days, action })),
    energy: bySlot('SELECT hour, kwh, cost FROM energy WHERE unit = ? ORDER BY hour'),
    climate: bySlot(`SELECT ${COLUMNS.join(', ')} FROM climate WHERE unit = ? ORDER BY ts`),
  };
}

/* ---------- checking a file ---------- */
const within = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi;
const isTime = (v) => Number.isInteger(v) && v % 300 === 0 && within(v, 946684800, Date.now() / 1000 + 86400);   // since 2000, not in the future
const goodEnergy = (r) => r.length === 3 && isTime(r[0]) && within(r[1], 0, 1000) && within(r[2], 0, 1e6);
/* a reading is a sum, how many it is made of, and for some the lowest and highest. Without any, the sum is empty or 0 */
const LIMITS = { t: [-60, 100], h: [0, 100], o: [-100, 100], p: [0, 1e4], a: [0, 100], g: [0, 100], op: [0, 1e4], oq: [0, 1e4] };
function goodClimate(r) {
  if (r.length !== COLUMNS.length || !isTime(r[0])) return false;
  return COLUMNS.every((c, i) => {
    if (!i) return true;
    const [kind, what] = c.split('_'), [lo, hi] = LIMITS[kind], v = r[i], n = r[COLUMNS.indexOf(`${kind}_n`)];
    if (what === 'n') return Number.isInteger(v) && within(v, 0, 1e4);
    if (v === null || !n) return v === null || v === 0;
    return what === 'sum' ? within(v, lo * n, hi * n) : within(v, lo, hi);
  });
}

function check(b, { bad, text, list }) {
  const seen = new Set(), names = new Set();
  const fans = list(b.units, 40).map((u) => {
    const name = text(u && u.name, 40);
    if (!/^unit\d{1,3}$/.test(u.slot) || seen.has(u.slot) || names.has(name.toLowerCase())) bad('its list of fans is damaged');
    seen.add(u.slot); names.add(name.toLowerCase());
    return { slot: u.slot, name, swingSpeed: ['slow', 'fast'].includes(u.swingSpeed) ? u.swingSpeed : 'normal' };
  });
  if (!fans.length) bad('it has no fans in it');
  let total = 0;
  const rows = (group, good, what) => new Map(fans.map(({ slot }) => {
    const r = group && Object.hasOwn(group, slot) ? group[slot] : [];
    if (!Array.isArray(r) || (total += r.length) > MAX_ROWS || !r.every((x) => Array.isArray(x) && good(x))) bad(`its ${what} is damaged`);
    return [slot, r];
  }));
  return { units: fans, energy: rows(b.energy, goodEnergy, 'energy history'), climate: rows(b.climate, goodClimate, 'room history'),
    schedules: Array.isArray(b.schedules) ? b.schedules.slice(0, 200) : [], preferences: b.preferences && typeof b.preferences === 'object' ? b.preferences : {} };
}

/* ---------- storing it ---------- */
const addEnergy = db.prepare('INSERT OR IGNORE INTO energy (unit, hour, kwh, cost) VALUES (?, ?, ?, ?)');
const addClimate = db.prepare(`INSERT OR IGNORE INTO climate (${climate.COLS}) VALUES (?${', ?'.repeat(COLUMNS.length)})`);
const hoursOf = db.prepare('SELECT DISTINCT ts / 3600 FROM climate WHERE unit = ?').pluck();
const setSwing = db.prepare('UPDATE units SET swing_speed = ? WHERE slot = ?');

const add = db.transaction((b, fresh) => {
  if (fresh) {   // a new install takes the preferences too, and the file's fans instead of its own empty one
    units.slots().forEach(units.erase);
    settings.update(Object.fromEntries(PREFS.filter((k) => b.preferences[k] !== undefined && b.preferences[k] !== '').map((k) => [k, b.preferences[k]])));
    kvSet('setup.keep', true);        // the setup page goes on with these
  }
  const known = new Map(units.slots().map((slot) => [units.view(slot).name.toLowerCase(), slot])), to = { all: 'all' }, done = { units: 0, energy: 0, climate: 0, schedules: 0 };
  for (const u of b.units) {
    let slot = known.get(u.name.toLowerCase());   // the same name is the same fan
    if (!slot) { slot = units.create(u.name); setSwing.run(u.swingSpeed, slot); done.units++; }
    to[u.slot] = slot;
    for (const r of b.energy.get(u.slot)) done.energy += addEnergy.run(slot, ...r).changes;
    const have = new Set(hoursOf.all(slot));   // older readings are kept per hour, so an hour is taken whole or not at all
    for (const r of b.climate.get(u.slot)) if (!have.has(Math.floor(r[0] / 3600))) done.climate += addClimate.run(slot, ...r).changes;
  }
  done.schedules = scheduler.add(b.schedules.filter((s) => s && Object.hasOwn(to, s.unit)).map((s) => ({ ...s, unit: to[s.unit] })));
  return done;
});

/* needed: the setup page is still open, so a demo that came with an earlier version makes way */
async function store(b, needed) {
  save();
  if (needed) { energy.clearDemoHistory(); climate.clearDemo(); }
  else if (isDemo()) throw new Error('Turn Demo Mode off first, under More → Connection');
  const done = add(b, needed && firstRun.isEmpty());
  units.logEvent(null, 'system', `Imported a backup: ${done.energy + done.climate} readings`);
  await units.reload();
  return done;
}

module.exports = { make, check, store };
