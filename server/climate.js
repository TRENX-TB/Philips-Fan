'use strict';
/* Room log: temperature, humidity, outdoor temperature, and the fan's air-quality readings (PM2.5, allergen index,
   gas level) for each fan.
   Every minute's reading is folded into a 5-minute row (sum, count, min, max), saved in SQLite
   (/config/data.db) every 10 minutes, so averages over any period can be worked out exactly. */
const { db, slots, kvGet, kvSet, save, onSave } = require('./db');
const { outdoorAt } = require('./adapters/mock');

db.exec(`
CREATE TABLE IF NOT EXISTS climate (
  unit TEXT NOT NULL,
  ts INTEGER NOT NULL,              -- epoch seconds, start of the 5-minute slot
  t_sum REAL, t_n INTEGER NOT NULL DEFAULT 0, t_min REAL, t_max REAL,     -- indoor temperature
  h_sum REAL, h_n INTEGER NOT NULL DEFAULT 0, h_min REAL, h_max REAL,     -- humidity
  o_sum REAL, o_n INTEGER NOT NULL DEFAULT 0,                             -- outdoor temperature
  PRIMARY KEY (unit, ts)
);
CREATE INDEX IF NOT EXISTS climate_ts ON climate(ts);
`);
// air quality, added for the fan app: PM2.5 (µg/m³), allergen index (1–12), gas level (1–4)
// … and outside (Open-Meteo, the weather's town): PM2.5 and the European AQI
for (const [c, t] of [['p_sum', 'REAL'], ['p_n', 'INTEGER NOT NULL DEFAULT 0'], ['p_max', 'REAL'], ['a_sum', 'REAL'], ['a_n', 'INTEGER NOT NULL DEFAULT 0'], ['g_sum', 'REAL'], ['g_n', 'INTEGER NOT NULL DEFAULT 0'],
  ['op_sum', 'REAL'], ['op_n', 'INTEGER NOT NULL DEFAULT 0'], ['oq_sum', 'REAL'], ['oq_n', 'INTEGER NOT NULL DEFAULT 0']]) {
  if (!db.prepare("SELECT 1 FROM pragma_table_info('climate') WHERE name = ?").get(c)) db.exec(`ALTER TABLE climate ADD COLUMN ${c} ${t}`);
}
const COLS = 'unit, ts, t_sum, t_n, t_min, t_max, h_sum, h_n, h_min, h_max, o_sum, o_n, p_sum, p_n, p_max, a_sum, a_n, g_sum, g_n, op_sum, op_n, oq_sum, oq_n';

const SLOT = 300;
const pick = (a, b, fn) => `CASE WHEN ${b} IS NULL THEN ${a} WHEN ${a} IS NULL THEN ${b} ELSE ${fn}(${a}, ${b}) END`;
// climate_new: not on the disk yet (db.js). A slot can be in both; climate_all is the two together
db.exec(`CREATE TEMP TABLE climate_new (${COLS}, PRIMARY KEY (unit, ts));
  CREATE TEMP VIEW climate_all AS SELECT ${COLS} FROM climate UNION ALL SELECT ${COLS} FROM climate_new`);
const ADD = `ON CONFLICT(unit, ts) DO UPDATE SET
    t_sum = COALESCE(t_sum, 0) + COALESCE(excluded.t_sum, 0), t_n = t_n + excluded.t_n,
    t_min = ${pick('t_min', 'excluded.t_min', 'MIN')}, t_max = ${pick('t_max', 'excluded.t_max', 'MAX')},
    h_sum = COALESCE(h_sum, 0) + COALESCE(excluded.h_sum, 0), h_n = h_n + excluded.h_n,
    h_min = ${pick('h_min', 'excluded.h_min', 'MIN')}, h_max = ${pick('h_max', 'excluded.h_max', 'MAX')},
    o_sum = COALESCE(o_sum, 0) + COALESCE(excluded.o_sum, 0), o_n = o_n + excluded.o_n,
    p_sum = COALESCE(p_sum, 0) + COALESCE(excluded.p_sum, 0), p_n = p_n + excluded.p_n, p_max = ${pick('p_max', 'excluded.p_max', 'MAX')},
    a_sum = COALESCE(a_sum, 0) + COALESCE(excluded.a_sum, 0), a_n = a_n + excluded.a_n,
    g_sum = COALESCE(g_sum, 0) + COALESCE(excluded.g_sum, 0), g_n = g_n + excluded.g_n,
    op_sum = COALESCE(op_sum, 0) + COALESCE(excluded.op_sum, 0), op_n = op_n + excluded.op_n,
    oq_sum = COALESCE(oq_sum, 0) + COALESCE(excluded.oq_sum, 0), oq_n = oq_n + excluded.oq_n`;
const upsert = db.prepare(`INSERT INTO climate_new (${COLS})
  VALUES (@unit, @ts, @t, @tn, @t, @t, @h, @hn, @h, @h, @o, @on, @p, @pn, @p, @a, @an, @g, @gn, @op, @opn, @oq, @oqn) ${ADD}`);
const keep = db.prepare(`INSERT INTO climate (${COLS}) SELECT ${COLS} FROM climate_new WHERE true ${ADD}`), empty = db.prepare('DELETE FROM climate_new');
onSave(() => { keep.run(); empty.run(); });

const num = (v) => (v === null || v === undefined || !isFinite(v) ? null : Number(v));
function sample(unit, st, now = Date.now()) {
  const t = num(st.indoorTemp), h = num(st.humidity), o = num(st.outdoorTemp), p = num(st.pm25), a = num(st.allergen), g = num(st.gas), op = num(st.outdoorPm25), oq = num(st.outdoorAqi);
  if (t === null && h === null && o === null && p === null) return;
  const one = (v) => (v === null ? 0 : 1);
  upsert.run({ unit, ts: Math.floor(now / 1000 / SLOT) * SLOT, t, tn: one(t), h, hn: one(h), o, on: one(o), p, pn: one(p), a, an: one(a), g, gn: one(g), op, opn: one(op), oq, oqn: one(oq) });
}

/* ---------- periods ---------- */
const { MON, DOW, pad, ymd, parseDate, nav, csvText } = require('./periods');

/* day: 15-minute points · week: hourly averages · month: daily averages · year: weekly averages */
function buckets(view, d) {
  const y = d.getFullYear(), mo = d.getMonth(), da = d.getDate(), B = [];
  if (view === 'day') {
    for (let i = 0; i < 96; i++) { const a = new Date(y, mo, da, 0, i * 15); B.push({ a, b: new Date(y, mo, da, 0, i * 15 + 15), lab: i % 4 ? '' : pad(i / 4), long: `${pad(a.getHours())}:${pad(a.getMinutes())}` }); }
  } else if (view === 'week') {
    const s = new Date(y, mo, da - ((d.getDay() + 6) % 7));
    for (let i = 0; i < 168; i++) { const a = new Date(s.getFullYear(), s.getMonth(), s.getDate(), i); B.push({ a, b: new Date(s.getFullYear(), s.getMonth(), s.getDate(), i + 1), lab: i % 24 ? '' : DOW[a.getDay()], long: `${DOW[a.getDay()]} ${a.getDate()} ${MON[a.getMonth()]} ${pad(a.getHours())}:00` }); }
  } else if (view === 'month') {
    const n = new Date(y, mo + 1, 0).getDate();
    for (let i = 1; i <= n; i++) { const a = new Date(y, mo, i); B.push({ a, b: new Date(y, mo, i + 1), lab: i === 1 || i % 5 === 0 ? String(i) : '', long: `${DOW[a.getDay()]} ${i} ${MON[mo]}` }); }
  } else {
    for (let i = 0; i < 53; i++) {
      const a = new Date(y, 0, 1 + i * 7), b = new Date(y, 0, 8 + i * 7);
      if (a.getFullYear() !== y) break;
      const prevMon = i ? new Date(y, 0, 1 + (i - 1) * 7).getMonth() : -1;
      B.push({ a, b: b.getFullYear() !== y ? new Date(y + 1, 0, 1) : b, lab: a.getMonth() !== prevMon ? MON[a.getMonth()][0] : '', long: `Week of ${a.getDate()} ${MON[a.getMonth()]}` });
    }
  }
  return B;
}

const qRaw = db.prepare('SELECT ts, t_sum, t_n, t_min, t_max, h_sum, h_n, h_min, h_max, o_sum, o_n, p_sum, p_n, p_max, op_sum, op_n FROM climate_all WHERE unit = ? AND ts >= ? AND ts < ? ORDER BY ts');
const qHourly = db.prepare(`SELECT (ts / 3600) * 3600 AS ts, SUM(t_sum) t_sum, SUM(t_n) t_n, MIN(t_min) t_min, MAX(t_max) t_max,
  SUM(h_sum) h_sum, SUM(h_n) h_n, MIN(h_min) h_min, MAX(h_max) h_max, SUM(o_sum) o_sum, SUM(o_n) o_n,
  SUM(p_sum) p_sum, SUM(p_n) p_n, MAX(p_max) p_max, SUM(op_sum) op_sum, SUM(op_n) op_n
  FROM climate_all WHERE unit = ? AND ts >= ? AND ts < ? GROUP BY ts / 3600 ORDER BY ts`);

const SUMS = ['t_sum', 't_n', 'h_sum', 'h_n', 'o_sum', 'o_n', 'p_sum', 'p_n', 'op_sum', 'op_n'];
const blank = () => ({ ...Object.fromEntries(SUMS.map((k) => [k, 0])), t_min: null, t_max: null, h_min: null, h_max: null, p_max: null });
const lower = (a, b) => (a === null ? b : b === null ? a : Math.min(a, b));
const higher = (a, b) => (a === null ? b : b === null ? a : Math.max(a, b));
/* adds a row (or a whole bucket) to a bucket: sums and counts add up, the range widens */
function fold(x, r) {
  for (const k of SUMS) x[k] += r[k] || 0;
  x.t_min = lower(x.t_min, r.t_min); x.t_max = higher(x.t_max, r.t_max);
  x.h_min = lower(x.h_min, r.h_min); x.h_max = higher(x.h_max, r.h_max);
  x.p_max = higher(x.p_max, r.p_max);
  return x;
}
const r1 = (v) => (v === null ? null : Math.round(v * 10) / 10);
const mean = (sum, n) => (n ? r1(sum / n) : null);
const averages = (x) => ({
  t: mean(x.t_sum, x.t_n), tMin: r1(x.t_min), tMax: r1(x.t_max),
  h: mean(x.h_sum, x.h_n), hMin: r1(x.h_min), hMax: r1(x.h_max),
  o: mean(x.o_sum, x.o_n), p: mean(x.p_sum, x.p_n), pMax: r1(x.p_max), op: mean(x.op_sum, x.op_n),
});

function series(unit, view, dateStr) {
  view = ['day', 'week', 'month', 'year'].includes(view) ? view : 'day';
  const d = parseDate(dateStr);
  const B = buckets(view, d), { title, prev, next } = nav(view, d);
  const a = Math.floor(B[0].a / 1000), b = Math.floor(B[B.length - 1].b / 1000);
  const rows = (view === 'day' ? qRaw : qHourly).all(unit, a, b);
  const acc = B.map(blank);
  let i = 0;
  for (const r of rows) {
    const t = r.ts * 1000;
    while (i < B.length - 1 && t >= +B[i].b) i++;
    if (t < +B[i].a || t >= +B[i].b) continue;
    fold(acc[i], r);
  }
  const { o, ...summary } = averages(acc.reduce(fold, blank()));   // the outdoor average isn't part of the summary
  const now = Date.now(), end = +B[B.length - 1].b, start = +B[0].a;
  return {
    unit, view, date: ymd(d), title, prev, next, canNext: end <= now, current: start <= now && now < end,
    labels: B.map((x) => x.lab), long: B.map((x) => x.long), future: B.map((x) => +x.a > now), points: acc.map(averages), summary,
    averaged: view !== 'day',
  };
}

function csv(unit, names) {
  save();
  const rows = db.prepare(`SELECT ${COLS} FROM climate ${unit ? 'WHERE unit = ?' : ''} ORDER BY ts, unit`).all(...(unit ? [unit] : []));
  const out = ['time_local,unit,unit_name,indoor_avg_c,indoor_min_c,indoor_max_c,humidity_avg_pct,humidity_min_pct,humidity_max_pct,outdoor_avg_c,pm25_avg_ugm3,pm25_max_ugm3,allergen_avg,gas_avg,outdoor_pm25_ugm3,outdoor_eu_aqi,readings'];
  const f = (v) => (v === null || v === undefined ? '' : (Math.round(v * 100) / 100).toString());
  for (const r of rows) {
    const d = new Date(r.ts * 1000);
    out.push([`${ymd(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`, r.unit, csvText(names[r.unit] || r.unit),
      f(r.t_n ? r.t_sum / r.t_n : null), f(r.t_min), f(r.t_max), f(r.h_n ? r.h_sum / r.h_n : null), f(r.h_min), f(r.h_max), f(r.o_n ? r.o_sum / r.o_n : null),
      f(r.p_n ? r.p_sum / r.p_n : null), f(r.p_max), f(r.a_n ? r.a_sum / r.a_n : null), f(r.g_n ? r.g_sum / r.g_n : null),
      f(r.op_n ? r.op_sum / r.op_n : null), f(r.oq_n ? r.oq_sum / r.oq_n : null), Math.max(r.t_n, r.h_n, r.p_n || 0)].join(','));
  }
  return out.join('\n') + '\n';
}

/* Compaction: keep 5-minute detail for the last 14 days, fold anything older into one row per hour.
   Sums, counts, minimums and maximums are kept, so every average and range stays exact while the
   table stays small (about 9,000 rows per unit per year). Runs at start-up and every 6 hours, and only touches
   the hours that still have detail: everything before them is one row per hour already. */
function compact(keepDays = 14) {
  const cutoff = Math.floor(Date.now() / 1000 / 3600) * 3600 - keepDays * 86400;
  const { n: old, first } = db.prepare('SELECT COUNT(*) n, MIN(ts) first FROM climate WHERE ts < ? AND ts % 3600 != 0').get(cutoff);
  if (!old) return 0;
  const from = first - first % 3600;
  db.transaction(() => {
    db.exec('DROP TABLE IF EXISTS temp.climate_roll');
    db.exec(`CREATE TEMP TABLE climate_roll AS SELECT ${COLS} FROM climate WHERE 0`);
    db.prepare(`INSERT INTO temp.climate_roll (${COLS}) SELECT unit, (ts / 3600) * 3600, SUM(t_sum), SUM(t_n), MIN(t_min), MAX(t_max), SUM(h_sum), SUM(h_n), MIN(h_min), MAX(h_max), SUM(o_sum), SUM(o_n),
      SUM(p_sum), SUM(p_n), MAX(p_max), SUM(a_sum), SUM(a_n), SUM(g_sum), SUM(g_n), SUM(op_sum), SUM(op_n), SUM(oq_sum), SUM(oq_n)
      FROM climate WHERE ts >= ? AND ts < ? GROUP BY unit, ts / 3600`).run(from, cutoff);
    db.prepare('DELETE FROM climate WHERE ts >= ? AND ts < ?').run(from, cutoff);
    db.prepare(`INSERT INTO climate (${COLS}) SELECT ${COLS} FROM temp.climate_roll`).run();
  })();
  db.pragma('incremental_vacuum'); db.pragma('wal_checkpoint(TRUNCATE)');
  return old;
}
function clear() { save(); const n = db.prepare('DELETE FROM climate').run().changes; kvSet('climate.demo', false); return n; }

function stats() {
  save();
  const c = db.prepare('SELECT COUNT(*) n, MIN(ts) first, SUM(MAX(t_n, h_n)) readings FROM climate').get();
  return { climateRows: c.n, climateReadings: c.readings || 0, climateSince: c.first ? c.first * 1000 : null };
}

/* demo history so the History tab has something to show in demo mode */
function seedDemo(days = 400) {
  if (db.prepare('SELECT COUNT(*) n FROM climate').get().n > 0) return 0;
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const now = Date.now();
  const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - days);
  const units = slots();
  const ins = db.prepare(`INSERT OR REPLACE INTO climate (${COLS}) VALUES (?, ?, ?, 12, ?, ?, ?, 12, ?, ?, ?, 12, ?, 12, ?, ?, 12, ?, 12, ?, 12, ?, 12)`);
  let count = 0;
  const step = (t, unit, i, slot) => {
    const d = new Date(t), h = d.getHours() + d.getMinutes() / 60, out = outdoorAt(t);
    const occ = (h >= 6 && h < 8) || (h >= 21 && h < 24) ? 1 : 0;
    const free = 0.25 * out + 0.75 * (i ? 18.5 : 19);                // the room with the heater off
    const temp = (occ && out < 13 ? 21.5 + (free - 21.5) * 0.15 : free) + Math.sin(h / 24 * Math.PI * 2 - 2) * 0.6 + (rnd() - 0.5) * 0.4;
    const hum = 52 + (out > 18 ? 6 : 0) + Math.sin(t / 864e5 * 0.7) * 6 + (occ && out < 13 ? -5 : 0) + (rnd() - 0.5) * 3;
    // PM2.5: low most of the time; cooking in the evening and a few dusty days push it up, the purifier pulls it down
    const pm = Math.max(1, 3 + (h >= 18 && h < 20 ? 9 * rnd() : 0) + (Math.sin(t / 864e5 * 0.31) > 0.8 ? 14 * rnd() : 0) + 2 * rnd() - (occ ? 1.5 : 0));
    const al = Math.max(1, Math.min(12, 1 + Math.floor(pm / 9))), gas = Math.max(1, Math.min(4, 1 + (h >= 18 && h < 20 && rnd() < 0.5 ? 1 : 0) + (rnd() < 0.08 ? 1 : 0)));
    const spread = slot === 3600 ? 0.6 : 0.15;
    const opm = Math.max(1, 7 + 5 * Math.sin(t / 864e5 * 0.9) + 3 * Math.sin(t / 3600e3 / 5) + 2 * rnd());   // outside: traffic and weather
    ins.run(unit, Math.floor(t / 1000), temp * 12, temp - spread * rnd(), temp + spread * rnd(), hum * 12, hum - 2 * rnd(), hum + 2 * rnd(), out * 12, pm * 12, pm * (1 + 0.6 * rnd()), al * 12, gas * 12, opm * 12, opm * 2.6 * 12);
    count++;
  };
  db.transaction(() => {
    const fine = now - 2 * 864e5;
    for (let t = start.getTime(); t < fine; t += 3600e3) units.forEach((u, i) => step(t, u, i, 3600));
    for (let t = Math.floor(fine / 300e3) * 300e3; t < now - 300e3; t += 300e3) units.forEach((u, i) => step(t, u, i, 300));
  })();
  kvSet('climate.demo', true);
  return count;
}
function clearDemo() {
  if (!isDemo()) return 0;
  const n = db.prepare('DELETE FROM climate').run().changes;
  kvSet('climate.demo', false);
  return n;
}

const isDemo = () => kvGet('climate.demo', false);

module.exports = { COLS, isDemo, sample, series, csv, stats, seedDemo, clearDemo, compact, clear };
