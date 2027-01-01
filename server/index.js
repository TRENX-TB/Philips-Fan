'use strict';
const path = require('path');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const config = require('./config');
const dbm = require('./db');
const settings = require('./settings');
const units = require('./units');
const weather = require('./weather');
const sensors = require('./sensors');
const energy = require('./energy');
const scheduler = require('./scheduler');
const climate = require('./climate');
const zone = require('./timezone');
const firstRun = require('./first-run');
const backupData = require('./backup-data');
const updates = require('./updates')({ repo: 'TRENX-TB/philips-fan', current: config.version, enabled: () => settings.get().updateCheck, base: config.updateUrl });
const fs = require('fs');
const zlib = require('zlib');
const crypto = require('crypto');
const log = require('./log')('server');

const pub = path.join(__dirname, '..', 'public');
const html = fs.readFileSync(path.join(pub, 'index.html'));
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);
// at most 600 requests a minute from one address, counted before anything else is done. Docker's own check goes on
app.use(rateLimit({ windowMs: 60e3, limit: 600, standardHeaders: false, legacyHeaders: false, validate: false, skip: (req) => req.path === '/api/health',
  handler: (req, res) => { res.set('Retry-After', '60').status(429); const error = 'Too many requests. Try again in a minute.'; if (req.path.startsWith('/api/')) res.json({ error }); else res.type('text/plain').send(error); } }));
app.use(require('./security')({ name: 'Philips Fan', html: html.toString(), config, log,
  // what searches the network, asks other services or rewrites the data
  costlyPaths: /^\/api\/(connection\/test|philips\/scan|sensors\/list|weather\/(search|refresh)|energy\/recalculate|data\/clear|backup|reset|setup|update\/check)\/?$/i }));
// requests are small, except a backup that is imported
const small = express.json({ limit: '256kb' }), large = express.json({ limit: '32mb' });
app.use((req, res, next) => (req.method === 'POST' && req.path === '/api/backup' ? large : small)(req, res, next));

// answers are small; the larger ones (history, the first-screen bundle) are gzipped, which matters over a VPN or mobile data
const sendJson = (req, res, out) => {
  const body = JSON.stringify(out);
  res.set({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  if (body.length > 1400 && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))) {
    res.set({ 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
    return res.end(zlib.gzipSync(body, { level: 4 }));
  }
  res.end(body);
};
/* Errors made on purpose are plain ones, written for the person using the app. Anything else is a fault: that goes to the
   log, not to the browser. */
const fail = (req, res, e) => {
  const meant = (e.constructor === Error && !e.code) || (e.status >= 400 && e.status < 500);
  if (meant) log.debug(req.method, req.path, e.message); else log.error(req.method, req.path, e);
  if (!res.headersSent) res.status(meant ? e.status || 400 : 500).json({ error: meant ? e.message : 'Something went wrong. The log says more' });
};
/* the same for the parts that answer by themselves (setup.js, backup.js) */
const plainly = (fn) => async (...a) => {
  try { return await fn(...a); } catch (e) { if (e.constructor === Error && !e.code) throw e; log.error(e); throw Object.assign(new Error('Something went wrong. The log says more'), { status: 500 }); }
};
const wrap = (fn) => async (req, res) => {
  try { const out = await fn(req, res); if (out !== undefined && !res.headersSent) sendJson(req, res, out); } catch (e) { fail(req, res, e); }
};
/* The home network's first three parts, to pre-fill Find Fans: the saved ones, or those of the address the app was opened at. The
   server's own address comes after that: in a bridge network it is Docker's. */
function suggestSubnet(req) {
  const saved = settings.get().subnet, opened = /^(192\.168\.\d{1,3}|10\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3})\.\d{1,3}$/.exec(req.hostname || '');
  if (saved || opened) return saved || opened[1];
  for (const list of Object.values(require('os').networkInterfaces())) for (const a of list || []) {
    if (a.family === 'IPv4' && !a.internal && /^192\.168\./.test(a.address)) return a.address.split('.').slice(0, 3).join('.');
  }
  return '192.168.1';
}
const setup = require('./setup')({ ...firstRun, save: plainly(firstRun.save), erase: plainly(firstRun.erase) });
const slotOf = (req) => { const s = req.params.slot; if (!units.slots().includes(s)) throw Object.assign(new Error('Unknown unit'), { status: 404 }); return s; };
const started = Date.now();

/* ---------- state ---------- */
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/bootstrap', wrap((req) => ({
  units: units.views(),
  connection: units.connection(),
  settings: settings.publicView(),
  schedules: scheduler.list(),
  timers: scheduler.timers(),
  log: units.events(30),
  summary: energy.summary(),
  server: { version: config.version, tz: zone.current(), now: Date.now(), started, db: dbm.file, subnet: suggestSubnet(req) },
  setup: setup.state(),
  update: updates.status(),
})));

app.get('/api/stream', (req, res) => {
  if (units.bus.listenerCount('event') >= 100) return res.status(503).json({ error: 'Too many open pages' });
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
  send('hello', { now: Date.now() });
  units.bus.on('event', send);
  const ping = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => { clearInterval(ping); units.bus.off('event', send); });
});

/* ---------- units ---------- */
app.get('/api/units', wrap(() => units.views()));
app.get('/api/units/:slot/raw', wrap((req) => { const slot = slotOf(req); return { raw: units.raw(slot), device: units.view(slot).device }; }));
app.post('/api/units/:slot/command', wrap((req) => units.command(slotOf(req), req.body || {}, 'user')));
app.patch('/api/units/:slot', wrap((req) => {
  const slot = slotOf(req), b = req.body || {};
  let v = units.view(slot);
  if (b.name !== undefined) v = units.rename(slot, b.name);
  if (b.swingSpeed !== undefined) v = units.setSwingSpeed(slot, b.swingSpeed);
  return v;
}));
app.post('/api/units', wrap((req) => (Array.isArray((req.body || {}).units) ? units.addUnits(req.body.units) : units.addUnit((req.body || {}).name))));
app.delete('/api/units/:slot', wrap((req) => units.removeUnit(slotOf(req))));
app.post('/api/all-off', wrap(async () => {
  const errors = [];
  for (const s of units.slots()) { try { if (units.view(s).power) await units.command(s, { power: false }, 'user', 'Turned off (All Off)'); } catch (e) { errors.push(e.message); } }
  if (errors.length === units.slots().length) throw new Error(errors[0]);
  return units.views();
}));

/* ---------- schedules & timers ---------- */
app.get('/api/schedules', wrap(() => scheduler.list()));
app.post('/api/schedules', wrap((req) => scheduler.create(req.body || {})));
app.put('/api/schedules/:id', wrap((req) => scheduler.update(Number(req.params.id), req.body || {})));
app.delete('/api/schedules/:id', wrap((req) => { scheduler.remove(Number(req.params.id)); return { ok: true }; }));
app.post('/api/schedules/:id/run', wrap(async (req) => { await scheduler.runSchedule(Number(req.params.id)); return { ok: true }; }));
app.get('/api/timers', wrap(() => scheduler.timers()));
app.post('/api/timers', wrap((req) => scheduler.addTimer(req.body || {})));
app.delete('/api/timers/:id', wrap((req) => scheduler.cancelTimer(Number(req.params.id))));
app.get('/api/log', wrap((req) => units.events(Math.max(1, Math.min(200, Number(req.query.limit) || 50)))));

/* the whole log as a spreadsheet file, for one fan or all of them */
const sendCsv = (name, csv) => (req, res) => {
  const unit = units.slots().includes(req.query.unit) ? req.query.unit : null;
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}-${unit || 'all'}-${new Date().toISOString().slice(0, 10)}.csv"` });
  res.send(csv(unit, units.names()));
};

/* ---------- energy ---------- */
app.get('/api/energy', wrap((req) => {
  const view = ['day', 'week', 'month', 'year'].includes(req.query.view) ? req.query.view : 'day';
  return energy.series(view, req.query.date);
}));
app.get('/api/energy/summary', wrap(() => energy.summary()));
app.post('/api/energy/recalculate', wrap(() => ({ rows: energy.recalculateCosts(), summary: energy.summary() })));
app.get('/api/energy/export.csv', sendCsv('usage', energy.csv));

/* ---------- temperature & humidity history ---------- */
app.get('/api/climate', wrap((req) => {
  const unit = units.slots().includes(req.query.unit) ? req.query.unit : units.slots()[0];
  return climate.series(unit, req.query.view, req.query.date);
}));
app.get('/api/climate/export.csv', sendCsv('climate', climate.csv));
app.post('/api/data/clear', wrap((req) => {
  const what = (req.body || {}).what;
  if (!['climate', 'energy', 'all'].includes(what)) throw new Error('Pick what to clear');
  let n = 0;
  dbm.save();
  if (what === 'climate' || what === 'all') n += climate.clear();
  if (what === 'energy' || what === 'all') { n += dbm.db.prepare('DELETE FROM energy').run().changes; dbm.db.prepare("DELETE FROM kv WHERE key = 'energy.demo'").run(); }
  if (what === 'all') dbm.db.prepare('DELETE FROM events').run();
  dbm.db.exec('VACUUM'); dbm.db.pragma('wal_checkpoint(TRUNCATE)');
  units.logEvent(null, 'system', `Cleared ${what === 'all' ? 'all history' : what === 'climate' ? 'temperature & humidity history' : 'energy history'}`);
  return { removed: n };
}));
app.get('/api/data', wrap(() => {
  dbm.save();
  let size = 0;
  for (const f of [dbm.file, dbm.file + '-wal']) { try { size += fs.statSync(f).size; } catch (e) {} }
  const e = dbm.db.prepare('SELECT COUNT(*) n, MIN(hour) first FROM energy').get();
  return { file: dbm.file, bytes: size, energyHours: e.n, energySince: e.first ? e.first * 1000 : null, events: dbm.db.prepare('SELECT COUNT(*) n FROM events').get().n, ...climate.stats() };
}));

/* ---------- first start, starting again, erasing ---------- */
/* afterwards the schedules are planned again, in the time zone chosen, and the first readings are fetched without waiting for them */
const afresh = (handler) => async (req, res) => { await handler(req, res); if (res.statusCode === 200) { follow(); weather.refresh().catch(() => {}); sensors.refresh().catch(() => {}); } };
function follow() { zone.apply(); scheduler.rebuild(); units.bus.emit('event', 'timers', scheduler.timers()); }
app.post('/api/setup', afresh(setup.complete));
app.post('/api/reset', afresh(setup.reset));

/* ---------- backup ---------- */
const backup = require('./backup')({ name: 'philips-fan', version: 1, make: backupData.make, check: backupData.check,
  store: plainly(async (b) => { const done = await backupData.store(b, setup.needed()); follow(); return { ...done, timezone: settings.get().timezone, setup: setup.state() }; }) });
app.get('/api/backup', backup.download);
app.post('/api/backup', backup.upload);

/* ---------- a newer version ---------- */
app.get('/api/update', wrap(() => updates.status()));
app.post('/api/update/check', wrap(() => updates.check()));

/* ---------- settings ---------- */
app.get('/api/settings', wrap(() => settings.publicView()));
/* ---------- outdoor weather ---------- */
app.get('/api/weather', wrap(() => weather.status()));
app.get('/api/weather/search', wrap((req) => weather.search(req.query.q)));
/* ---------- room sensors (from Home Assistant) ---------- */
app.get('/api/sensors', wrap(() => sensors.status()));
app.post('/api/sensors/list', wrap((req) => sensors.list((req.body || {}).url, (req.body || {}).token)));
app.post('/api/weather/refresh', wrap(async () => { await weather.refresh(); return weather.status(); }));
app.put('/api/settings', wrap(async (req) => {
  const before = settings.get();
  const after = settings.update(req.body || {});
  const changed = (...keys) => keys.some((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
  const hosts = (s) => Object.entries(s.units).map(([slot, u]) => [slot, u.ip || '']).join();   // a room sensor is no reason to connect again
  if (changed('backend') || hosts(before) !== hosts(after)) {
    units.logEvent(null, 'system', changed('demo') ? `Demo Mode ${after.demo ? 'on' : 'off'}` : 'Connection changed');
    await units.startAdapter();
  }
  if (zone.apply()) { scheduler.rebuild(); units.logEvent(null, 'system', `Time zone changed to ${zone.current()}`); }
  if (changed('weather')) await weather.refresh();
  if (changed('ha', 'units')) await sensors.refresh();
  if (changed('watts')) units.announceAll();
  units.bus.emit('event', 'settings', settings.publicView());
  return settings.publicView();
}));
app.post('/api/connection/test', wrap(async (req) => {
  const cur = settings.get(), b = settings.check(req.body);
  const s = { ...cur, backend: b.backend || (b.demo === undefined ? cur.backend : b.demo ? 'mock' : 'philips'), units: { ...cur.units } };
  for (const [slot, u] of Object.entries(b.units || {})) s.units[slot] = { ...(s.units[slot] || {}), ...(u || {}) };
  return units.test(s);
}));
/* look for Philips fans on the network: each address x.x.x.1–254 is asked for its status (takes about 10 s) */
app.get('/api/philips/scan', wrap(async (req) => {
  const subnet = String(req.query.subnet || suggestSubnet(req)).trim();
  settings.checkSubnet(subnet);
  return { subnet, devices: await units.scan(subnet) };
}));

/* ---------- web app ---------- */
/* The app is one page. It is read once at start-up and, once the server is listening, compressed in the background (Brotli at its best
   level, and gzip), kept in memory and sent with a validator, so a phone that already has it gets a 304 and nothing else. */
const page = { gz: null, br: null, etag: `"${crypto.createHash('sha1').update(html).digest('base64url').slice(0, 20)}"` };
function compress() {
  zlib.gzip(html, { level: 9 }, (e, b) => { if (!e) page.gz = b; });
  zlib.brotliCompress(html, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: html.length } }, (e, b) => { if (!e) page.br = b; });
}
function sendPage(req, res) {
  const enc = String(req.headers['accept-encoding'] || '');
  res.set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', ETag: page.etag, Vary: 'Accept-Encoding' });
  if (req.headers['if-none-match'] === page.etag) return res.status(304).end();
  if (page.br && /\bbr\b/.test(enc)) return res.set('Content-Encoding', 'br').end(page.br);
  if (page.gz && /\bgzip\b/.test(enc)) return res.set('Content-Encoding', 'gzip').end(page.gz);
  res.end(html);
}
app.get(['/', '/index.html', '/setup'], setup.redirect, sendPage);
/* the fan's picture: your own, if there is a fan.webp in the data folder. A copy of the picture that came with the app before 2.2.6
   isn't your own: the update steps of those versions could leave one there, and it would hide the new one */
const OLD_PICTURE = '230bd15e9a5b4f7034b31f5203132a234e765360';
function ownPicture() {
  try { return crypto.createHash('sha1').update(fs.readFileSync(path.join(config.configDir, 'fan.webp'))).digest('hex') !== OLD_PICTURE; } catch (e) { return false; }   // there is none
}
app.get('/fan.webp', (req, res, next) => (ownPicture() ? res.set('Cache-Control', 'no-cache').sendFile('fan.webp', { root: config.configDir, cacheControl: false }) : next()));
app.use(express.static(pub, {
  index: false,
  // pictures are requested with a version (?v=…) that changes when they do, so they can be kept for good
  setHeaders: (res) => { res.set('Cache-Control', res.req.query.v ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'); },
}));
app.use((req, res) => (req.path.startsWith('/api/') ? res.status(404).json({ error: 'Not found' }) : sendPage(req, res)));
app.use((e, req, res, next) => fail(req, res, /^entity\./.test(e.type || '') ? Object.assign(new Error('That request can’t be read'), { status: e.status }) : e));   // Express knows an error handler by its four arguments

/* ---------- start ---------- */
(async () => {
  log.info(`Philips Fan ${config.version} · TZ ${zone.current()} · data ${dbm.file}${config.login.password ? ' · password on' : ''}`);
  // first of all, so the page opens whatever happens to a connection. 27339 is B-R-E-E-Z on a phone's keys. 3001 was the port before
  // 2.2, so an install from then goes on answering there
  const old = !dbm.kvGet('setup.fresh', false) || dbm.kvGet('port.old', false);
  const servers = await require('./listen')(app, { port: 27339, ...(old && { oldPort: 3001 }), log });
  for (const s of servers) { s.keepAliveTimeout = 75000; s.headersTimeout = 80000; }   // the phone keeps its connection open between taps: no new handshake per command
  setTimeout(compress, 500).unref();
  await units.startAdapter();
  units.startSampling();
  sensors.start(() => { units.bus.emit('event', 'sensors', sensors.status()); units.announceAll(); });
  weather.start(() => { units.bus.emit('event', 'weather', weather.status()); units.announceAll(); });
  scheduler.start();
  const tidy = () => { try { const n = climate.compact(); if (n) log.info(`compacted ${n} old 5-minute readings into hourly rows`); } catch (e) { log.warn('compact:', e.message); } };
  tidy(); setInterval(tidy, 6 * 3600e3);
  updates.start(() => units.bus.emit('event', 'update', updates.status()));
  const shutdown = async (sig) => {
    log.info(`${sig} received, shutting down`);
    scheduler.stop();
    try { await units.stop(); } catch (e) {}
    servers.forEach((s) => s.close());
    dbm.close();
    process.exit(0);
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
})().catch((e) => { log.error(e); process.exit(1); });
