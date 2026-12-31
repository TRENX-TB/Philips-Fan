'use strict';
/* Owns the active backend adapter and the live state of every fan ("unit" / slot).
   Everything that changes is broadcast to browsers over Server-Sent Events. */
const EventEmitter = require('events');
const { db, slots, save } = require('./db');
const settings = require('./settings');
const energy = require('./energy');
const climate = require('./climate');
const weather = require('./weather');
const sensors = require('./sensors');
const { createAdapter } = require('./adapters');
const { Reach } = require('./reach');
const { FUNCS, MODES, OSC_ANGLES, TIMERS, INDEXES } = require('./adapters/philips-map');
const log = require('./log')('units');

const bus = new EventEmitter();
bus.setMaxListeners(100);

const getUnit = db.prepare('SELECT name, swing_speed FROM units WHERE slot = ?');
const saveName = db.prepare('UPDATE units SET name = ? WHERE slot = ?');
const setSwSpeed = db.prepare('UPDATE units SET swing_speed = ? WHERE slot = ?');
const SWING_SPEEDS = ['slow', 'normal', 'fast'];
const addEvent = db.prepare('INSERT INTO events (ts, unit, source, text) VALUES (?, ?, ?, ?)');
const trimEvents = db.prepare('DELETE FROM events WHERE id NOT IN (SELECT id FROM events ORDER BY id DESC LIMIT 500)');
const listEvents = db.prepare('SELECT * FROM events ORDER BY id DESC LIMIT ?');

let adapter = null;
const live = {};            // slot -> adapter state
const lastSeen = {};        // slot -> ms
let sampleTimer = null, watchTimer = null;

/* Connecting, online or offline. The helper only drops a link after the fan has missed several questions, so a short hiccup never gets
   here: a lost link is 'connecting' at once, and 'offline' when that lasts (reach.js). */
const reach = new Reach();
const told = {};            // slot -> what the open pages were last told
const hasAddress = (slot) => !!((settings.get().units[slot] || {}).ip);
function reachOf(slot) {
  if (!adapter) return 'connecting';
  const on = !!(live[slot] && live[slot].online);
  return reach.of(slot, { up: on, state: live[slot], reports: false, ready: adapter.name === 'mock' || hasAddress(slot) });
}
/* time passes without anything arriving, too: tell the pages when connecting has become offline */
const watch = () => slots().filter((slot) => told[slot] !== reachOf(slot)).forEach(announce);

function meta(slot) {
  const r = getUnit.get(slot);
  return { name: r ? r.name : slot, swingSpeed: r && SWING_SPEEDS.includes(r.swing_speed) ? r.swing_speed : 'normal' };
}

let sumCache = { t: 0, v: null };
const todayFor = (slot) => {
  if (!sumCache.v || Date.now() - sumCache.t > 10e3) sumCache = { t: Date.now(), v: energy.summary() };
  return sumCache.v.today[slot] || { kwh: 0, cost: 0 };
};
function view(slot) {
  const { raw, ...state } = live[slot] || {};   // the fan's full list of codes is only sent when asked for (More → All Reported Values)
  const st = sensors.apply(slot, weather.apply(state));   // room sensor and outdoor weather, when chosen
  const m = meta(slot);
  const today = todayFor(slot), at = reachOf(slot);
  return {
    slot, name: m.name, swingSpeed: m.swingSpeed,
    ...st,
    online: at === 'online', connecting: at === 'connecting',
    powerW: energy.estimateWatts(st), powerMeasured: false, powerSource: 'estimated',   // the fan doesn't report its power
    todayKwh: today.kwh, todayCost: today.cost,
    lastSeen: lastSeen[slot] || null,
    backend: adapter ? adapter.name : null,
  };
}
const views = () => slots().map(view);
/* tells every open browser how a fan is now */
function announce(slot) {
  const v = view(slot), now = v.online ? 'online' : v.connecting ? 'connecting' : 'offline', news = told[slot] !== now;
  told[slot] = now;
  bus.emit('event', 'unit', v);
  if (news) bus.emit('event', 'connection', connection());
  return v;
}

function logEvent(unit, source, text) {
  const ev = { ts: Date.now(), unit, source, text };
  const r = addEvent.run(ev.ts, unit, source, text);
  if (r.lastInsertRowid % 50 === 0) trimEvents.run();
  bus.emit('event', 'log', { id: Number(r.lastInsertRowid), ...ev });
}

let starting = Promise.resolve();
const startAdapter = () => (starting = starting.then(connect, connect));   // one at a time, so no connection is left running unseen
async function connect() {
  const before = adapter && adapter.name;
  if (adapter) { try { await adapter.stop(); } catch (e) { log.warn(e.message); } adapter.removeAllListeners(); }
  const s = settings.get();
  adapter = createAdapter(s, slots());
  reach.restart();
  // what the demo said isn't about the real fan, nor the other way round
  if (before && before !== adapter.name) for (const slot of slots()) { delete live[slot]; delete lastSeen[slot]; announce(slot); }
  log.info(`backend: ${adapter.name}`);
  adapter.on('state', (slot, st) => {
    live[slot] = st;
    lastSeen[slot] = Date.now();
    announce(slot);
  });
  adapter.on('status', () => bus.emit('event', 'connection', connection()));
  save();   // what the last connection logged is stored before the demo's history comes or goes
  if (s.backend === 'mock') {
    const n = energy.seedDemoHistory();
    if (n) log.info(`seeded ${n} hours of demo energy history`);
    const c = climate.seedDemo();
    if (c) log.info(`seeded ${c} demo temperature/humidity readings`);
  } else {
    const n = energy.clearDemoHistory();
    if (n) { log.info(`removed ${n} hours of demo energy history`); logEvent(null, 'system', 'Demo energy history cleared'); }
    const c = climate.clearDemo();
    if (c) log.info(`removed ${c} demo temperature/humidity readings`);
  }
  await adapter.start();
  bus.emit('event', 'connection', connection());
}

/* all the fans in one line: connected, partial, connecting or error */
function connection() {
  if (!adapter) return { backend: null, state: 'connecting', message: '' };
  const own = { backend: adapter.name, ...adapter.status }, at = slots().filter(hasAddress).map(reachOf);
  if (adapter.name === 'mock' || !at.length) return own;
  const on = at.filter((x) => x === 'online').length;
  if (on === at.length) return { ...own, state: 'connected' };
  if (on) return { ...own, state: 'partial', message: `${on} of ${at.length} fans connected` };
  return at.includes('connecting') ? { ...own, state: 'connecting', message: 'Connecting…' } : { ...own, state: 'error' };
}

function startSampling() {
  clearInterval(sampleTimer);
  const tick = () => {
    // the demo only logs next to its own made-up history, never into real readings
    const demo = adapter && adapter.name === 'mock', logEnergy = !demo || energy.isDemo(), logClimate = !demo || climate.isDemo();
    for (const slot of slots()) {
      const st = live[slot];
      if (!st) continue;
      if (logEnergy) energy.sample(slot, energy.estimateWatts(st));
      const merged = sensors.apply(slot, weather.apply(st));
      if (logClimate && (st.online || merged.indoorSource === 'sensor')) climate.sample(slot, merged);   // room log (5-minute averages in data.db); a room sensor keeps logging while the fan is offline
    }
  };
  tick();
  sampleTimer = setInterval(tick, 60e3);
  clearInterval(watchTimer); watchTimer = setInterval(watch, 5000);
}

/* Validate and apply a command. source: user | schedule | timer
   Anything the fan can't do in its current state is refused with the reason, in plain English. */
const bad = (msg) => Object.assign(new Error(msg), { status: 400 });
async function command(slot, cmd, source = 'user', label) {
  if (!slots().includes(slot)) throw new Error('Unknown fan');
  if (!adapter) throw new Error('Not connected');
  const st = live[slot] || {};
  const c = {};
  if (cmd.power !== undefined) c.power = !!cmd.power;
  if (cmd.func !== undefined) { if (!FUNCS.includes(cmd.func)) throw bad('Unknown function'); c.func = cmd.func; }
  if (cmd.mode !== undefined) { if (!MODES.includes(cmd.mode)) throw bad('Unknown mode'); c.mode = cmd.mode; }
  const func = c.func || st.func;
  if (cmd.speed !== undefined) {
    const v = Math.round(Number(cmd.speed));
    if (!(v >= 1 && v <= 10)) throw bad('Speed goes from 1 to 10');
    if (func === 'heat' && c.mode !== 'turbo') throw bad('Speed isn’t available in Heating: the fan sets its own airflow. Switch to Fan or Circulation to choose a speed');
    c.speed = v; delete c.mode;
  }
  if (cmd.target !== undefined) {
    const t = Math.round(Number(cmd.target));
    if (!isFinite(t)) throw bad('Bad temperature');
    c.target = Math.min(37, Math.max(1, t));
  }
  if (cmd.oscillation !== undefined) { const o = Number(cmd.oscillation); if (o !== 0 && !OSC_ANGLES.includes(o)) throw bad('Oscillation is 45°, 90°, 180°, 270°, 350° or off'); c.oscillation = o; }
  if (cmd.timer !== undefined) { const m = Number(cmd.timer); if (m !== 0 && !TIMERS.includes(m)) throw bad('The fan’s timer is 30 minutes, 1, 4 or 8 hours'); c.timer = m; }
  for (const k of ['childLock', 'beep']) if (cmd[k] !== undefined) c[k] = !!cmd[k];
  if (cmd.light !== undefined) {
    const l = typeof cmd.light === 'boolean' ? cmd.light : Math.round(Number(cmd.light) / 10) * 10;
    if (typeof l === 'number' && !(l >= 0 && l <= 100)) throw bad('The display light is Off, or 1 to 10');
    c.light = l;
  }
  if (cmd.displayIndex !== undefined) { if (!INDEXES.includes(cmd.displayIndex)) throw bad('Unknown reading'); c.displayIndex = cmd.displayIndex; }
  // after cleaning the pre-filter or fitting a new filter: start its count again, as the Air+ app does
  if (cmd.filterReset !== undefined) {
    if (!['clean', 'replace'].includes(cmd.filterReset)) throw bad('Reset the cleaning reminder or the filter life');
    if (st.features && st.features.filters === false) throw bad('This fan doesn’t report its filters, so reset it on the fan: hold the remote’s Oscillation and Timer buttons together for 3 seconds');
    c.filterReset = cmd.filterReset;
  }
  if (!Object.keys(c).length) throw bad('Nothing to change');
  if (st.online === false && !(c.power === false && source !== 'user')) throw bad(st.linkMessage ? `The fan isn’t connected: ${st.linkMessage}` : 'The fan isn’t connected right now');
  await dispatch(slot, c);
  logEvent(slot, source, label || describe(c));
  return view(slot);
}

/* One command at a time per fan. It takes a moment to answer, so changes that arrive while one is on its way are
   merged and go out together as a single command when it finishes. */
const cmdQ = {};
function dispatch(slot, c) {
  const q = cmdQ[slot] || (cmdQ[slot] = { busy: false, next: null });
  if (q.busy) {
    if (!q.next) { const n = { cmd: {} }; n.p = new Promise((res, rej) => { n.res = res; n.rej = rej; }); q.next = n; }
    Object.assign(q.next.cmd, c);
    return q.next.p;
  }
  q.busy = true;
  return adapter.command(slot, c).finally(() => {
    q.busy = false;
    const n = q.next; q.next = null;
    if (n) { if (adapter) dispatch(slot, n.cmd).then(n.res, n.rej); else n.rej(new Error('Not connected')); }
  });
}

const FUNC_TXT = { fan: 'Fan', circulation: 'Circulation', heat: 'Heating' };
const MODE_TXT = { auto: 'Auto', manual: 'Manual', sleep: 'Sleep', turbo: 'Turbo' };
const durTxt = (m) => (m < 60 ? `${m} min` : `${m / 60} h`);
function describe(c) {
  const p = [];
  if (c.power === true) p.push('Turned on'); if (c.power === false) p.push('Turned off');
  if (c.func) p.push(FUNC_TXT[c.func]);
  if (c.mode) p.push(`${MODE_TXT[c.mode]} mode`);
  if (c.speed !== undefined) p.push(`speed ${c.speed}`);
  if (c.target !== undefined) p.push(`heat to ${c.target}°`);
  if (c.oscillation !== undefined) p.push(c.oscillation ? `oscillation ${c.oscillation}°` : 'oscillation off');
  if (c.timer !== undefined) p.push(c.timer ? `off in ${durTxt(c.timer)}` : 'timer off');
  if (c.light !== undefined) p.push(`display light ${!c.light ? 'off' : c.light === true ? 'on' : c.light / 10}`);
  if (c.childLock !== undefined) p.push(`child lock ${c.childLock ? 'on' : 'off'}`);
  if (c.beep !== undefined) p.push(`beep ${c.beep ? 'on' : 'off'}`);
  if (c.filterReset) p.push(c.filterReset === 'clean' ? 'Filter cleaned: reminder reset' : 'New filter: filter life reset');
  if (c.displayIndex) p.push(`display shows ${{ pm25: 'PM2.5', allergen: 'allergens', gas: 'gas' }[c.displayIndex]}`);
  const s = p.join(' · ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* add / remove fans */
function createUnit(name) {
  const n = String(name || '').trim().slice(0, 40) || 'New Fan';
  if (slots().length >= 40) throw new Error('That’s as many fans as the app can hold');
  const ids = new Set(slots());
  let i = 1; while (ids.has(`unit${i}`)) i++;
  const slot = `unit${i}`;
  const pos = (db.prepare('SELECT MAX(pos) m FROM units').get().m || 0) + 1;
  db.prepare('INSERT INTO units (slot, name, pos) VALUES (?, ?, ?)').run(slot, n, pos);
  settings.forgetUnit(slot);   // left behind by a fan removed with an older version
  logEvent(slot, 'system', `Added ${n}`);
  return slot;
}
/* the list of fans changed: connect to the ones there are now and tell every open browser */
async function unitsChanged() {
  sumCache = { t: 0, v: null };
  await startAdapter();
  bus.emit('event', 'settings', settings.publicView());
  bus.emit('event', 'units', views());
}
async function addUnit(name) {
  const slot = createUnit(name);
  await unitsChanged();
  return view(slot);
}
/* add several at once, each with its IP address (e.g. every fan found by Find Fans) */
async function addUnits(list) {
  if (!Array.isArray(list) || !list.length) throw new Error('Nothing to add');
  if (list.length > 20) throw new Error('That’s too many at once');
  const links = {};
  for (const it of list) {
    const slot = createUnit(it && it.name);
    if (it && it.ip) links[slot] = { ip: String(it.ip).slice(0, 80) };
  }
  if (Object.keys(links).length) settings.update({ units: links });
  await unitsChanged();
  return views();
}
function erase(slot) {   // the fan and everything saved about it
  save();
  for (const [table, column] of [['units', 'slot'], ['energy', 'unit'], ['climate', 'unit'], ['schedules', 'unit'], ['timers', 'unit']]) db.prepare(`DELETE FROM ${table} WHERE ${column} = ?`).run(slot);
  settings.forgetUnit(slot);
  delete live[slot]; delete lastSeen[slot]; delete told[slot];
}
async function removeUnit(slot) {
  const all = slots();
  if (!all.includes(slot)) throw new Error('Unknown unit');
  if (all.length < 2) throw new Error('Keep at least one fan');
  const name = meta(slot).name;
  db.transaction(() => erase(slot))();
  logEvent(null, 'system', `Removed ${name}`);
  await unitsChanged();
  return views();
}

function setName(slot, name) {
  const n = String(name || '').trim().slice(0, 40);
  if (!n) throw new Error('Enter a name');
  saveName.run(n, slot);
}
function rename(slot, name) { setName(slot, name); return announce(slot); }
/* how fast the picture oscillates (the fan itself sets its own pace) */
function setSwingSpeed(slot, speed) {
  if (!SWING_SPEEDS.includes(speed)) throw Object.assign(new Error('Oscillation animation speed must be slow, normal or fast'), { status: 400 });
  setSwSpeed.run(speed, slot);
  return announce(slot);
}

/* borrow a connection that isn't the live one: to test settings before they are saved, or to scan during the demo */
async function borrow(s, use) {
  const a = createAdapter(s, slots());
  try { return await use(a); } finally { try { await a.stop(); } catch (e) {} }
}

module.exports = {
  FUNC_TXT, slots, create: createUnit, erase, setName, reload: unitsChanged, addUnit, addUnits, removeUnit, bus, views, view, announceAll: () => slots().forEach(announce), raw: (slot) => (live[slot] || {}).raw || {},
  startAdapter, startSampling, connection, command, rename, setSwingSpeed, logEvent,
  scan: (subnet) => (adapter && adapter.name === 'philips' ? adapter.scan(subnet) : borrow({ ...settings.get(), backend: 'philips' }, (a) => a.scan(subnet))),
  events: (n = 50) => listEvents.all(n),
  test: (s) => borrow(s, (a) => a.test()),
  stop: async () => { clearInterval(sampleTimer); clearInterval(watchTimer); if (adapter) await adapter.stop(); },
  names: () => Object.fromEntries(slots().map((s) => [s, meta(s).name])),
};
