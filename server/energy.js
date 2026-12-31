'use strict';
/* Energy accounting.
   Philips fans don't report their power, so every minute each fan's draw is estimated from what it is doing and
   integrated over time. kWh and cost are stored per unit per local hour; cost uses the rate that applied at that
   moment (flat or peak/off-peak). */
const { db, slots, kvGet, kvSet, save, onSave } = require('./db');
const settings = require('./settings');
const { outdoorAt } = require('./adapters/mock');

// energy_new: not on the disk yet (db.js). An hour can be in both; energy_all is the two together
db.exec(`CREATE TEMP TABLE energy_new (unit, hour, kwh, cost, PRIMARY KEY (unit, hour));
  CREATE TEMP VIEW energy_all AS SELECT unit, hour, kwh, cost FROM energy UNION ALL SELECT unit, hour, kwh, cost FROM energy_new`);
const ADD = 'ON CONFLICT(unit, hour) DO UPDATE SET kwh = kwh + excluded.kwh, cost = cost + excluded.cost';
const upsert = db.prepare(`INSERT INTO energy_new VALUES (?, ?, ?, ?) ${ADD}`);
const keep = db.prepare(`INSERT INTO energy (unit, hour, kwh, cost) SELECT unit, hour, kwh, cost FROM energy_new WHERE true ${ADD}`), empty = db.prepare('DELETE FROM energy_new');
onSave(() => { keep.run(); empty.run(); });
const rowsBetween = db.prepare('SELECT unit, hour, kwh, cost FROM energy_all WHERE hour >= ? AND hour < ? ORDER BY hour');

const hourStart = (ts) => { const d = new Date(ts); d.setMinutes(0, 0, 0); return Math.floor(d.getTime() / 1000); };

function add(unit, ts, kwh) {
  if (!(kwh > 0)) return;
  upsert.run(unit, hourStart(ts), kwh, kwh * settings.rateAt(ts));
}

/* --- sampling --- */
const last = {};   // unit -> when it was last sampled
function sample(unit, watts, now = Date.now()) {
  const dt = last[unit] ? Math.min(now - last[unit], 5 * 60e3) : 0;   // never bridge long gaps (restart, outage)
  add(unit, now - dt / 2, (watts * dt) / 3.6e9);
  last[unit] = now;
}

/* What the fan draws, estimated from its state. The heater is a 2,200 W PTC
   element (Philips' rating for the AMF870): full power while the room is well below the target, easing off as it
   gets close, off once it's there. The fan motor follows the fan laws (power rises steeply with speed) up to about
   40 W at speed 10. Both figures can be changed under Usage → Rates. */
function estimateWatts(st, w = (settings.get().watts || {})) {
  if (!st || !st.online) return 0;
  const heatW = w.heat == null ? 2200 : w.heat, fanMax = w.fanMax == null ? 40 : w.fanMax, standby = w.standby == null ? 1 : w.standby;
  if (!st.power) return standby;
  const sp = Math.max(1, Math.min(10, st.fanSpeed || (st.mode === 'sleep' ? 1 : st.mode === 'turbo' ? 10 : st.speed || 5)));
  const fan = 2 + (fanMax - 2) * Math.pow(sp / 10, 2.4);
  let heat = 0;
  if (st.func === 'heat') {
    const gap = st.target - (st.indoorTemp == null ? st.target - 2 : st.indoorTemp);
    heat = gap >= 1.5 ? heatW : gap > -0.3 ? heatW * Math.max(0.2, (gap + 0.3) / 1.8) : 0;
  }
  return Math.round(fan + heat + 1);
}

/* --- periods --- */
const { MON, DOW, pad, ymd, parseDate, nav, csvText } = require('./periods');

function period(view, dateStr) {
  const d = parseDate(dateStr);
  const y = d.getFullYear(), mo = d.getMonth(), da = d.getDate();
  const buckets = [];
  if (view === 'day') {
    for (let h = 0; h < 24; h++) buckets.push({ start: new Date(y, mo, da, h), end: new Date(y, mo, da, h + 1), label: pad(h), long: `${pad(h)}:00–${pad(h + 1)}:00` });
  } else if (view === 'week') {
    const off = (d.getDay() + 6) % 7;   // weeks start on Monday
    const s = new Date(y, mo, da - off);
    for (let i = 0; i < 7; i++) {
      const a = new Date(s.getFullYear(), s.getMonth(), s.getDate() + i);
      buckets.push({ start: a, end: new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1), label: DOW[a.getDay()], long: `${DOW[a.getDay()]} ${a.getDate()} ${MON[a.getMonth()]}` });
    }
  } else if (view === 'month') {
    const n = new Date(y, mo + 1, 0).getDate();
    for (let i = 1; i <= n; i++) buckets.push({ start: new Date(y, mo, i), end: new Date(y, mo, i + 1), label: String(i), long: `${DOW[new Date(y, mo, i).getDay()]} ${i} ${MON[mo]}` });
  } else {
    for (let i = 0; i < 12; i++) buckets.push({ start: new Date(y, i, 1), end: new Date(y, i + 1, 1), label: MON[i][0], long: `${MON[i]} ${y}` });
  }
  const start = buckets[0].start, end = buckets[buckets.length - 1].end;
  return { view, date: ymd(d), ...nav(view, d), start, end, buckets };
}

function series(view, dateStr) {
  const p = period(view, dateStr);
  const s = settings.get();
  const rows = rowsBetween.all(Math.floor(p.start / 1000), Math.floor(p.end / 1000));
  const out = {};
  for (const u of slots()) out[u] = { kwh: p.buckets.map(() => 0), cost: p.buckets.map(() => 0), offPeakKwh: 0, totalKwh: 0, totalCost: 0 };
  let i = 0;
  for (const r of rows) {   // rows come in time order, so the bucket only ever moves forward
    const t = r.hour * 1000;
    while (i < p.buckets.length - 1 && t >= p.buckets[i].end.getTime()) i++;
    if (!out[r.unit]) continue;
    const o = out[r.unit];
    o.kwh[i] += r.kwh; o.cost[i] += r.cost; o.totalKwh += r.kwh; o.totalCost += r.cost;
    if (settings.isOffPeak(t + 1800e3, s)) o.offPeakKwh += r.kwh;
  }
  const now = Date.now();
  const daysInRange = Math.max(1, Math.min(now, p.end.getTime()) - p.start.getTime()) / 864e5;
  return {
    view: p.view, date: p.date, title: p.title, prev: p.prev, next: p.next,
    canNext: p.end.getTime() <= now,
    current: p.start.getTime() <= now && now < p.end.getTime(),
    days: Math.round(daysInRange * 10) / 10,
    labels: p.buckets.map((b) => b.label),
    long: p.buckets.map((b) => b.long),
    future: p.buckets.map((b) => b.start.getTime() > now),
    units: out,
    tariff: s.tariff, currency: s.currency,
  };
}

const sumBetween = db.prepare('SELECT unit, SUM(kwh) kwh, SUM(cost) cost FROM energy_all WHERE hour >= ? AND hour < ? GROUP BY unit');
const sumAll = db.prepare('SELECT unit, SUM(kwh) kwh, SUM(cost) cost, MIN(hour) first FROM energy_all GROUP BY unit');
function summary() {
  const t0 = parseDate();
  const m0 = new Date(t0.getFullYear(), t0.getMonth(), 1);
  const pack = (rows) => {
    const o = { total: { kwh: 0, cost: 0 } };
    for (const u of slots()) o[u] = { kwh: 0, cost: 0 };
    for (const r of rows) if (o[r.unit]) { o[r.unit] = { kwh: r.kwh || 0, cost: r.cost || 0 }; o.total.kwh += r.kwh || 0; o.total.cost += r.cost || 0; }
    return o;
  };
  const far = Math.floor(Date.now() / 1000) + 86400;
  const all = sumAll.all();
  const first = all.reduce((m, r) => (r.first && (!m || r.first < m) ? r.first : m), null);
  return {
    today: pack(sumBetween.all(Math.floor(t0 / 1000), far)),
    month: pack(sumBetween.all(Math.floor(m0 / 1000), far)),
    all: { ...pack(all), since: first ? first * 1000 : null },
    currency: settings.get().currency,
  };
}

function recalculateCosts() {
  save();
  const s = settings.get();
  const rows = db.prepare('SELECT unit, hour, kwh FROM energy').all();
  const upd = db.prepare('UPDATE energy SET cost = ? WHERE unit = ? AND hour = ?');
  db.transaction(() => { for (const r of rows) upd.run(r.kwh * settings.rateAt(r.hour * 1000 + 1800e3, s), r.unit, r.hour); })();
  return rows.length;
}

function csv(unit, names) {
  save();
  const rows = db.prepare(`SELECT unit, hour, kwh, cost FROM energy ${unit ? 'WHERE unit = ?' : ''} ORDER BY hour, unit`).all(...(unit ? [unit] : []));
  const lines = ['hour_start_local,unit,unit_name,kwh,cost'];
  for (const r of rows) {
    const d = new Date(r.hour * 1000);
    const ts = `${ymd(d)} ${pad(d.getHours())}:00`;
    lines.push(`${ts},${r.unit},${csvText(names[r.unit] || r.unit)},${r.kwh.toFixed(4)},${r.cost.toFixed(4)}`);
  }
  return lines.join('\n') + '\n';
}

/* Demo history so the graphs have something to show on a fresh install in demo mode: a bedroom fan heater used on
   cold mornings and evenings, and as a fan on warm afternoons */
function seedDemoHistory(days = 400) {
  const n = db.prepare('SELECT COUNT(*) n FROM energy').get().n;
  if (n > 0) return 0;
  let seed = 20260101;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const s = settings.get();
  const now = Date.now();
  const startDay = new Date(); startDay.setHours(0, 0, 0, 0); startDay.setDate(startDay.getDate() - days);
  const units = slots();
  let count = 0;
  db.transaction(() => {
    for (let t = startDay.getTime(); t < now - 3600e3; t += 3600e3) {
      const d = new Date(t), h = d.getHours(), wk = d.getDay() === 0 || d.getDay() === 6;
      const out = outdoorAt(t + 1800e3);
      const cold = Math.max(0, Math.min(1, (13 - out) / 10)), warm = Math.max(0, Math.min(1, (out - 18) / 6));
      units.forEach((u, i) => {
        const occ = (h >= 6 && h <= 7) || (h >= 21 && h <= 23) || (wk && h >= 9 && h <= 11) ? 1 : 0;
        const size = i ? 0.6 : 1;
        const heatOn = occ * (rnd() < 0.8 ? 1 : 0) * cold;
        let kwh = 0.001 + heatOn * size * (0.7 + 1.1 * rnd());
        if (!heatOn && warm && h >= 13 && h <= 23 && rnd() < 0.7) kwh += 0.012 + 0.02 * rnd();
        upsert.run(u, Math.floor(t / 1000), kwh, kwh * settings.rateAt(t + 1800e3, s));
        count++;
      });
    }
  })();
  save();
  kvSet('energy.demo', true);
  return count;
}

/* Demo usage must not mix with real readings: wipe it the first time a real connection is used */
function clearDemoHistory() {
  if (!isDemo()) return 0;
  const n = db.prepare('DELETE FROM energy').run().changes;
  kvSet('energy.demo', false);
  return n;
}

const isDemo = () => kvGet('energy.demo', false);

module.exports = { isDemo, clearDemoHistory, sample, estimateWatts, series, summary, recalculateCosts, csv, seedDemoHistory };
