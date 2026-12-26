'use strict';
/* Server-side schedules (node-cron, in the app's time zone) and countdown timers.
   Both are stored in SQLite, so they keep working with every browser closed and survive restarts. */
const cron = require('node-cron');
const { db } = require('./db');
const zone = require('./timezone');
const units = require('./units');
const { FUNCS, MODES, OSC_ANGLES } = require('./adapters/philips-map');
const log = require('./log')('scheduler');

const q = {
  all: db.prepare('SELECT * FROM schedules ORDER BY time, id'),
  get: db.prepare('SELECT * FROM schedules WHERE id = ?'),
  ins: db.prepare('INSERT INTO schedules (unit, name, enabled, time, days, action, created) VALUES (@unit, @name, @enabled, @time, @days, @action, @created)'),
  upd: db.prepare('UPDATE schedules SET unit=@unit, name=@name, enabled=@enabled, time=@time, days=@days, action=@action WHERE id=@id'),
  del: db.prepare('DELETE FROM schedules WHERE id = ?'),
  ran: db.prepare('UPDATE schedules SET last_run = ? WHERE id = ?'),
  timers: db.prepare('SELECT * FROM timers ORDER BY run_at'),
  timerIns: db.prepare('INSERT INTO timers (unit, action, label, run_at, created) VALUES (?, ?, ?, ?, ?)'),
  timerDel: db.prepare('DELETE FROM timers WHERE id = ?'),
  timerDelKind: db.prepare('DELETE FROM timers WHERE unit = ? AND action = ?'),
  due: db.prepare('SELECT * FROM timers WHERE run_at <= ? ORDER BY run_at'),
};

const MAX = 200;   // of each: far more than anyone uses, and a stop for a script gone wild
const tasks = new Map();
let timerLoop = null;

function cleanAction(a) {
  a = a || {};
  const out = { power: a.power !== false };
  if (out.power) {
    if (a.func) { if (!FUNCS.includes(a.func)) throw new Error('Unknown function'); out.func = a.func; }
    if (a.mode) { if (!MODES.includes(a.mode)) throw new Error('Unknown mode'); out.mode = a.mode; }
    if (a.speed !== undefined && a.speed !== null && a.speed !== '') {
      const v = Math.round(Number(a.speed)); if (!(v >= 1 && v <= 10)) throw new Error('Speed goes from 1 to 10');
      if (out.func === 'heat') throw new Error('Speed isn’t available in Heating: the fan sets its own airflow');
      out.speed = v; delete out.mode;
    }
    if (a.target !== undefined && a.target !== null && a.target !== '') { const t = Number(a.target); if (!(t >= 1 && t <= 37)) throw new Error('Temperature must be 1–37°'); out.target = Math.round(t); }
    if (a.oscillation !== undefined && a.oscillation !== null && a.oscillation !== '') { const o = Number(a.oscillation); if (o !== 0 && !OSC_ANGLES.includes(o)) throw new Error('Unknown oscillation'); out.oscillation = o; }
  }
  return out;
}

function clean(body) {
  const unit = body.unit;
  if (unit !== 'all' && !units.slots().includes(unit)) throw new Error('Pick a fan');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(body.time || '')) throw new Error('Pick a time');
  const days = [...new Set((Array.isArray(body.days) ? body.days : []).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
  if (!days.length) throw new Error('Pick at least one day');
  return {
    unit, time: body.time, days: JSON.stringify(days),
    name: String(body.name || '').trim().slice(0, 40),
    enabled: body.enabled === false ? 0 : 1,
    action: JSON.stringify(cleanAction(body.action)),
  };
}

function nextRun(s) {
  if (!s.enabled) return null;
  const [h, m] = s.time.split(':').map(Number);
  const now = new Date();
  for (let i = 0; i < 8; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m, 0, 0);
    if (s.days.includes(d.getDay()) && d > now) return d.getTime();
  }
  return null;
}

const shape = (r) => {
  const s = { ...r, enabled: !!r.enabled, days: JSON.parse(r.days), action: JSON.parse(r.action) };
  s.nextRun = nextRun(s);
  return s;
};
const list = () => q.all.all().map(shape);

async function runSchedule(id) {
  const r = q.get.get(id);
  if (!r || !r.enabled) return;
  const s = shape(r);
  q.ran.run(Date.now(), id);
  const slots = s.unit === 'all' ? units.slots() : [s.unit];
  for (const slot of slots) {
    try {
      await units.command(slot, s.action, 'schedule', `${s.name ? `“${s.name}”: ` : 'Schedule: '}${s.action.power ? 'turned on' : 'turned off'}${s.action.func ? ` · ${units.FUNC_TXT[s.action.func]}` : ''}${s.action.target && s.action.func === 'heat' ? ` · ${s.action.target}°` : ''}${s.action.speed ? ` · speed ${s.action.speed}` : ''}${s.action.mode ? ` · ${s.action.mode}` : ''}`);
    } catch (e) {
      log.warn(`schedule ${id} on ${slot} failed:`, e.message);
      units.logEvent(slot, 'schedule', `Schedule failed: ${e.message}`);
    }
  }
  units.bus.emit('event', 'schedules', list());
}

function rebuild() {
  for (const t of tasks.values()) { try { t.stop(); t.destroy && t.destroy(); } catch (e) {} }
  tasks.clear();
  for (const s of list()) {
    if (!s.enabled) continue;
    const [h, m] = s.time.split(':').map(Number);
    const expr = `${m} ${h} * * ${s.days.join(',')}`;
    tasks.set(s.id, cron.schedule(expr, () => runSchedule(s.id), { timezone: zone.current(), name: `schedule-${s.id}` }));
  }
  log.info(`${tasks.size} schedule(s) armed (TZ ${zone.current()})`);
  units.bus.emit('event', 'schedules', list());
}

function create(body) { if (q.all.all().length >= MAX) throw new Error('That’s as many schedules as the app can hold'); const r = q.ins.run({ ...clean(body), created: Date.now() }); rebuild(); return shape(q.get.get(r.lastInsertRowid)); }
function update(id, body) {
  const cur = q.get.get(id);
  if (!cur) throw new Error('Schedule not found');
  const merged = { ...shape(cur), ...body };
  q.upd.run({ ...clean(merged), id });
  rebuild();
  return shape(q.get.get(id));
}
/* several at once, from a backup or the setup: the ones that are here already are left out, and so are those that make no sense, unless
   strict: then the first one stops it. Returns how many were added. */
function add(bodies, strict) {
  const key = (r) => [r.unit, r.time, r.days, r.action].join('|'), have = new Set(q.all.all().map(key));
  let n = 0;
  for (const b of bodies) {
    let c; try { c = clean(b || {}); } catch (e) { if (strict) throw e; continue; }
    if (have.has(key(c)) || have.size >= MAX) continue;
    have.add(key(c)); q.ins.run({ ...c, created: Date.now() }); n++;
  }
  return n;
}
function remove(id) { q.del.run(id); rebuild(); }

/* ---------- timers ---------- */
const timerShape = (r) => ({ ...r, action: JSON.parse(r.action) });
const timers = () => q.timers.all().map(timerShape);

function addTimer({ unit, power, minutes, replace }) {
  if (!units.slots().includes(unit)) throw new Error('Pick a fan');
  const min = Number(minutes);
  if (!(min >= 1 && min <= 24 * 60)) throw new Error('Pick a time between 1 minute and 24 hours');
  if (q.timers.all().length >= MAX) throw new Error('That’s as many timers as the app can hold');
  const on = power !== false;
  if (replace) q.timerDelKind.run(unit, JSON.stringify({ power: on }));   // a new on-timer replaces the old on-timer, not the off-timer
  const label = on ? 'Turn on' : 'Turn off';
  q.timerIns.run(unit, JSON.stringify({ power: on }), label, Date.now() + min * 60e3, Date.now());
  units.logEvent(unit, 'timer', `${label} timer set for ${min >= 60 ? `${+(min / 60).toFixed(2)} h` : `${min} min`}`);
  units.bus.emit('event', 'timers', timers());
  return timers();
}
function cancelTimer(id) { q.timerDel.run(id); units.bus.emit('event', 'timers', timers()); return timers(); }

async function checkTimers() {
  const due = q.due.all(Date.now());
  if (!due.length) return;
  for (const t of due) {
    if (!q.timerDel.run(t.id).changes) continue;   // cancelled, or taken by the next check: one starts every 5 s, even while a slow fan is answering this one
    try { await units.command(t.unit, JSON.parse(t.action), 'timer', `Timer: ${t.label.toLowerCase()}`); }
    catch (e) { units.logEvent(t.unit, 'timer', `Timer failed: ${e.message}`); }
  }
  units.bus.emit('event', 'timers', timers());
}

function start() {
  rebuild();
  clearInterval(timerLoop);
  timerLoop = setInterval(() => checkTimers().catch((e) => log.error(e)), 5000);
  checkTimers().catch(() => {});
}
function stop() { clearInterval(timerLoop); for (const t of tasks.values()) { try { t.stop(); } catch (e) {} } }

module.exports = { start, stop, rebuild, add, list, create, update, remove, timers, addTimer, cancelTimer, runSchedule };
