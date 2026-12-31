'use strict';
/* SQLite storage in a single file: /config/data.db
   units      – the fans: custom names + per-fan preferences
   kv         – settings (rates, connection) and small bits of state, as JSON
   energy     – kWh and cost per unit per local hour
   schedules  – recurring weekly schedules
   timers     – one-off countdown timers
   events     – activity history */
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('./config');
const log = require('./log')('db');

fs.mkdirSync(config.configDir, { recursive: true });
const file = path.join(config.configDir, 'data.db');
const db = new Database(file);
db.pragma('journal_mode = WAL');
// the file holds the Home Assistant token: the owner and group only (its -wal and -shm files follow it)
for (const f of [file, `${file}-wal`, `${file}-shm`]) { try { fs.chmodSync(f, 0o660); } catch (e) {} }
db.pragma('synchronous = NORMAL');
db.pragma('foreign_keys = ON');
db.pragma('temp_store = MEMORY');

db.exec(`
CREATE TABLE IF NOT EXISTS units (
  slot TEXT PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS energy (
  unit TEXT NOT NULL,
  hour INTEGER NOT NULL,          -- epoch seconds at the start of the local hour
  kwh REAL NOT NULL DEFAULT 0,
  cost REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (unit, hour)
);
CREATE TABLE IF NOT EXISTS schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit TEXT NOT NULL,             -- a unit's slot id, or all
  name TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  time TEXT NOT NULL,             -- HH:MM (local)
  days TEXT NOT NULL,             -- JSON array of weekdays, 0 = Sunday
  action TEXT NOT NULL,           -- JSON command
  last_run INTEGER,
  created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS timers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit TEXT NOT NULL,
  action TEXT NOT NULL,           -- JSON command
  label TEXT NOT NULL DEFAULT '',
  run_at INTEGER NOT NULL,        -- epoch ms
  created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  unit TEXT,
  source TEXT NOT NULL,           -- user | schedule | timer | system
  text TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS energy_hour ON energy(hour);
CREATE INDEX IF NOT EXISTS events_ts ON events(ts);
`);

if (!db.prepare("SELECT 1 FROM pragma_table_info('units') WHERE name = 'swing_speed'").get()) db.exec("ALTER TABLE units ADD COLUMN swing_speed TEXT NOT NULL DEFAULT 'normal'");
if (!db.prepare("SELECT 1 FROM pragma_table_info('units') WHERE name = 'pos'").get()) db.exec('ALTER TABLE units ADD COLUMN pos INTEGER NOT NULL DEFAULT 0');
// first run only: start with one fan (the setup, and More, add and remove them)
function seed() {
  if (!db.prepare('SELECT COUNT(*) n FROM units').get().n) db.prepare('INSERT INTO units (slot, name, pos) VALUES (?, ?, ?)').run('unit1', config.defaults.unit1Name, 1);
  // setup.fresh: a new install, with nothing to keep when it is set up (first-run.js), and no old port to answer on (index.js)
  db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('units.seeded', 'true'), ('setup.fresh', 'true')").run();
}
if (!db.prepare("SELECT 1 FROM kv WHERE key = 'units.seeded'").get()) seed();
/* Back to a new install. The space is overwritten, so a deleted token and readings can't be read back out of the file. */
function wipe() {
  const has = (key) => db.prepare('SELECT 1 FROM kv WHERE key = ?').get(key), old = has('port.old') || !has('setup.fresh');
  save();
  db.pragma('secure_delete = ON');
  db.transaction(() => {
    for (const t of ['units', 'kv', 'energy', 'climate', 'schedules', 'timers', 'events']) db.prepare(`DELETE FROM ${t}`).run();
    seed();
    if (old) db.prepare("INSERT INTO kv (key, value) VALUES ('port.old', 'true')").run();   // the container still has the old port mapped
  })();
  db.exec('VACUUM'); db.pragma('wal_checkpoint(TRUNCATE)');
}
// size: incremental auto-vacuum lets the file shrink again after old data is compacted or cleared
if (db.pragma('auto_vacuum', { simple: true }) !== 2) { db.pragma('auto_vacuum = INCREMENTAL'); db.exec('VACUUM'); }

const getKv = db.prepare('SELECT value FROM kv WHERE key = ?');
const qSlots = db.prepare('SELECT slot FROM units ORDER BY pos, rowid');
const setKv = db.prepare('INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');

/* Each minute's readings wait in memory, in temporary tables that the graphs read together with the saved ones, and go to the
   disk every 10 minutes, when the app stops, and before anything that needs them all in one place (an export, clearing) */
const savers = [];
const save = db.transaction(() => { for (const fn of savers) fn(); });
setInterval(() => { try { save(); } catch (e) { log.warn('saving the readings:', e.message); } }, 10 * 60e3).unref();

module.exports = {
  db,
  save,
  onSave(fn) { savers.push(fn); },
  file,
  wipe,
  kvGet(key, def) {
    const r = getKv.get(key);
    if (!r) return def;
    try { return JSON.parse(r.value); } catch (e) { return def; }
  },
  kvSet(key, value) { setKv.run(key, JSON.stringify(value)); },
  slots: () => qSlots.all().map((r) => r.slot),   // the fans, in the order they were added
  close() { try { save(); db.close(); } catch (e) { log.warn(e.message); } },
};
