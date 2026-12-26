'use strict';
/* What the setup page saves, and where it starts from. When it is shown is setup.js's business. */
const { db, kvGet, kvSet, wipe } = require('./db');
const settings = require('./settings');
const units = require('./units');
const scheduler = require('./scheduler');

const RATES = ['currency', 'tariff', 'flatRate', 'peakRate', 'offPeakRate', 'offPeakStart', 'offPeakEnd'];
/* a new install starts empty; the fans of an earlier version, of a backup, or from before the setup was started again are kept */
const isEmpty = () => kvGet('setup.fresh', false) && !kvGet('setup.keep', false);

function prefill() {
  const s = settings.get(), address = (slot) => (s.units[slot] || {}).ip || '';
  return { demo: s.demo, units: units.slots().filter((slot) => !isEmpty() || address(slot)).map((slot) => ({ slot, name: units.view(slot).name, ip: address(slot) })) };
}

/* { demo: true, timezone? }
   or { demo: false, units: [{ slot?, key?, name, ip }], subnet?, timezone?, rates?, weather?: { lat, lon, place },
        schedules?: [{ unit: a fan's key, or 'all', time, days, action }] } */
async function save(body) {
  const zone = body.timezone === undefined ? {} : { timezone: body.timezone };
  if (body.demo === true) settings.update({ demo: true, ...zone }); else saveFans(body, zone);
  kvSet('setup.keep', true);
  units.logEvent(null, 'system', body.demo === true ? 'Set up with the demo' : 'Set up');
  await units.reload();
}
/* all of it or nothing: a mistake halfway leaves the database as it was */
const saveFans = db.transaction((body, zone) => {
  const list = body.units;
  if (!Array.isArray(list) || !list.length) throw new Error('Add at least one fan');
  if (list.length > 40) throw new Error('That’s as many fans as the app can hold');
  const addresses = new Set();
  for (const u of list) {
    if (!u || typeof u.name !== 'string' || !u.name.trim()) throw new Error('Give every fan a name');
    const ip = typeof u.ip === 'string' ? u.ip.trim().toLowerCase() : '';
    if (!ip) throw new Error(`Enter the IP address of ${u.name.trim()}`);
    if (addresses.has(ip)) throw new Error('Two fans can’t have the same address');
    addresses.add(ip);
  }
  const before = units.slots(), kept = list.map((u) => u.slot).filter((s) => before.includes(s));
  if (new Set(kept).size !== kept.length) throw new Error('A fan is in the list twice');
  before.filter((s) => !kept.includes(s)).forEach(units.erase);
  const links = {}, slotOf = new Map([['all', 'all']]);
  for (const u of list) {
    const slot = kept.includes(u.slot) ? u.slot : units.create(u.name);
    units.setName(slot, u.name);
    links[slot] = { ip: u.ip };
    if (u.key) slotOf.set(String(u.key), slot);
  }
  const patch = { demo: false, units: links, ...zone };
  for (const k of ['subnet', 'weather']) if (body[k]) patch[k] = body[k];
  if (body.rates && typeof body.rates === 'object') for (const k of RATES) if (body.rates[k] !== undefined) patch[k] = body.rates[k];
  settings.update(patch);
  if (body.schedules !== undefined) {
    if (!Array.isArray(body.schedules) || body.schedules.length > 50) throw new Error('Those schedules can’t be read');
    scheduler.add(body.schedules.map((x) => ({ ...x, unit: slotOf.get(String((x || {}).unit)) })), true);
  }
});

async function erase() {
  units.slots().forEach(units.erase);
  wipe();
  await units.reload();
}

module.exports = { store: { get: kvGet, set: kvSet }, configured: settings.configured, prefill, save, erase, isEmpty };
