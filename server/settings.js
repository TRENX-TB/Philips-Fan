'use strict';
/* Settings = environment defaults, overridden by anything saved from the UI (kv "settings").
   Secrets are never sent back to the browser — only whether they are set. */
const net = require('net');
const config = require('./config');
const { kvGet, kvSet } = require('./db');

const SECRET = [['ha', 'token']];
const own = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});

/* a fan is on a private network, so that's all that is ever searched */
function checkSubnet(s) {
  const p = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s), [a, b, c] = p ? p.slice(1).map(Number) : [];
  if (!p || b > 255 || c > 255) throw new Error('The network looks like 192.168.1');
  if (!(a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || a === 127)) throw new Error('Only a home network can be searched: 192.168.…, 10.… or 172.16–31.…');
}

/* Home Assistant's address, tidied: http(s) only, and nothing that could point the request elsewhere */
function haUrl(s) {
  s = String(s || '').trim();
  if (!s) return '';
  let u; try { u = new URL(/^[a-z]+:\/\//i.test(s) ? s : `http://${s}`); } catch (e) { u = null; }
  if (!u || !/^https?:$/.test(u.protocol) || u.username || u.password || u.search || u.hash) throw new Error('Home Assistant’s address looks like http://homeassistant.local:8123');
  return (u.origin + u.pathname).replace(/\/+$/, '');
}
/* The saved token only ever goes to the machine it was saved for. For another address it has to be entered again. */
function haToken(url, token) {
  token = String(token || '').trim();
  const saved = own(get().ha), name = (x) => { try { return new URL(x).hostname; } catch (e) { return ''; } };
  if (!token && saved.token && url && name(url) !== name(saved.url)) throw new Error('Enter the token again: the saved one is only used with the address it was saved for');
  return token || saved.token || '';
}

function defaults() {
  const u = (s) => ({ ...config.units[s] });
  return {
    timezone: '',                   // '' = the container's TZ
    updateCheck: true,              // look for a new version once a day (updates.js)
    currency: config.defaults.currency,
    tariff: 'flat',                 // flat | tou
    flatRate: config.defaults.rate,
    peakRate: config.defaults.rate,
    offPeakRate: Math.round(config.defaults.rate * 0.5 * 1000) / 1000,
    offPeakStart: '00:30',
    offPeakEnd: '07:30',
    subnet: config.subnet,
    ha: { url: config.ha.url, token: config.ha.token },   // only for Room Sensors
    units: { unit1: u('unit1'), unit2: u('unit2') },
    weather: { mode: config.weather.mode, lat: config.weather.lat, lon: config.weather.lon, place: config.weather.place },
    // AMF870: 2,200 W heater (PTC, Philips' rating), about 40 W for the fan at top speed, about 1 W asleep on Wi-Fi
    watts: { heat: 2200, fanMax: 40, standby: 1 },
  };
}

function merge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object') out[k] = merge(a[k], v);
    else if (v !== undefined) out[k] = v;
  }
  return out;
}

const askedForDemo = (saved) => saved.demo === true || (saved.demo === undefined && (config.mockMode || (saved.backend || config.backend) === 'mock'));
const hasFan = (s) => Object.values(s.units).some((u) => u.ip);
/* demo: the app's own switch. backend: what is in use because of it, 'mock' or 'philips' */
function get() {
  const saved = kvGet('settings', {}), s = merge(defaults(), saved);
  // before 2.2 the demo was the connection 'mock', MOCK_MODE, or what you got with nothing set
  s.demo = askedForDemo(saved) || (saved.demo === undefined && !hasFan(s) && kvGet('energy.demo', false));
  s.backend = s.demo ? 'mock' : 'philips';
  return s;
}
/* set up already: by an earlier version, or by the container's settings */
const configured = () => hasFan(get()) || askedForDemo(kvGet('settings', {}));

/* a name from the time zone database, like Europe/London */
function isZone(z) {
  if (typeof z !== 'string' || !/^[A-Za-z][A-Za-z0-9_+/-]{1,49}$/.test(z)) return false;
  try { return !!new Intl.DateTimeFormat('en', { timeZone: z }); } catch (e) { return false; }
}

/* Check what the app sends: only known settings, each in its own shape. Returns a tidy copy. */
function check(patch) {
  const p = JSON.parse(JSON.stringify(own(patch)));
  const allowed = ['timezone', 'updateCheck', 'demo', 'currency', 'tariff', 'flatRate', 'peakRate', 'offPeakRate', 'offPeakStart', 'offPeakEnd',
    'backend', 'subnet', 'ha', 'units', 'weather', 'watts'];
  for (const k of Object.keys(p)) if (!allowed.includes(k)) delete p[k];
  for (const k of ['ha', 'units', 'weather', 'watts']) if (k in p) p[k] = own(p[k]);
  if ('currency' in p) { p.currency = String(p.currency || '').trim(); if (!/^[^\s<>&"'`]{1,5}$/.test(p.currency)) throw new Error('A currency is up to 5 characters, like £ or EUR'); }
  for (const k of ['flatRate', 'peakRate', 'offPeakRate']) if (k in p) {
    const n = Number(p[k]); if (!(n >= 0) || n > 100) throw new Error('Rates must be a number between 0 and 100');
    p[k] = n;
  }
  for (const k of ['offPeakStart', 'offPeakEnd']) if (k in p && !/^([01]\d|2[0-3]):[0-5]\d$/.test(p[k])) throw new Error('Times must look like 23:30');
  if ('tariff' in p && !['flat', 'tou'].includes(p.tariff)) throw new Error('Unknown tariff');
  if ('backend' in p && !['mock', 'philips'].includes(p.backend)) throw new Error('Unknown connection type');
  for (const [k, what] of [['updateCheck', 'Checking for updates'], ['demo', 'Demo Mode']]) if (k in p && typeof p[k] !== 'boolean') throw new Error(`${what} is on or off`);
  if ('timezone' in p && p.timezone !== '' && !isZone(p.timezone)) throw new Error('Unknown time zone');
  if ('subnet' in p) { p.subnet = String(p.subnet || '').trim().split('.').slice(0, 3).join('.'); if (p.subnet) checkSubnet(p.subnet); }
  if (p.watts) {   // the estimate of what the fan draws: heater rating and the fan at top speed
    for (const k of Object.keys(p.watts)) if (!['heat', 'fanMax', 'standby'].includes(k)) delete p.watts[k];
    for (const k of Object.keys(p.watts)) { const v = Number(p.watts[k]); if (!(v >= 0 && v <= 5000)) throw new Error('Watts must be a number between 0 and 5000'); p.watts[k] = v; }
  }
  if (p.ha) {
    for (const k of Object.keys(p.ha)) if (!['url', 'token'].includes(k)) delete p.ha[k];
    if ('url' in p.ha) p.ha.url = haUrl(p.ha.url);
    if (!p.ha.token) delete p.ha.token; else p.ha.token = String(p.ha.token).trim();   // left blank: keep the saved one
  }
  if (p.weather) {
    const w = p.weather;
    for (const k of Object.keys(w)) if (!['mode', 'lat', 'lon', 'place'].includes(k)) delete w[k];
    if ('mode' in w && !['off', 'fallback', 'always'].includes(w.mode)) throw new Error('Unknown weather setting');
    for (const [k, lim] of [['lat', 90], ['lon', 180]]) if (k in w && w[k] !== '' && w[k] != null) {
      const n = Number(w[k]); if (!(Math.abs(n) <= lim)) throw new Error('That location doesn’t look right'); w[k] = Math.round(n * 1e4) / 1e4;
    }
    if ('place' in w) w.place = String(w.place || '').slice(0, 80);
  }
  for (const [slot, given] of Object.entries(p.units || {})) {
    if (!/^unit\d{1,3}$/.test(slot)) { delete p.units[slot]; continue; }
    const u = p.units[slot] = own(given);
    for (const k of Object.keys(u)) if (!['ip', 'roomTemp', 'roomHumidity'].includes(k)) delete u[k];
    for (const k of ['roomTemp', 'roomHumidity']) if (k in u) {
      u[k] = String(u[k] || '').trim();
      if (u[k] && !/^sensor\.[a-z0-9_]{1,200}$/i.test(u[k])) throw new Error('Pick a sensor from Home Assistant (sensor.…)');
    }
    if ('ip' in u) {
      u.ip = String(u.ip || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
      if (u.ip && !(/^[\d.]+(:\d+)?$/.test(u.ip) ? net.isIPv4(u.ip.split(':')[0]) : /^[a-z0-9.-]{1,80}(:\d{1,5})?$/i.test(u.ip))) throw new Error('Enter an IP address like 192.168.1.50');
      if (/:8123$/.test(u.ip)) throw new Error('That’s Home Assistant’s address. Enter the fan’s own IP address (Air+ shows it under the fan’s settings, or use Find Fans)');
    }
  }
  return p;
}

/* Save a partial update. */
function update(patch) {
  const p = check(patch);
  if (p.ha && p.ha.url) haToken(p.ha.url, p.ha.token);
  // the demo's switch and the connection it stands for go together: scripts, and versions before 2.2, only know the second
  if ('demo' in p) p.backend = p.demo ? 'mock' : 'philips'; else if ('backend' in p) p.demo = p.backend === 'mock';
  kvSet('settings', merge(kvGet('settings', {}), p));
  return get();
}

/* A fan's address and room sensors go when the fan does; its slot may be given to the next one added. */
function forgetUnit(slot) {
  const saved = kvGet('settings', {});
  if (saved.units && saved.units[slot]) { delete saved.units[slot]; kvSet('settings', saved); }
}

function publicView() {
  const s = JSON.parse(JSON.stringify(get()));
  for (const [grp, key] of SECRET) { s[grp][key + 'Set'] = !!s[grp][key]; delete s[grp][key]; }
  s.mockLocked = false;   // before 2.2 MOCK_MODE locked the demo on
  return s;
}

/* Price of one kWh at a moment, for the configured tariff */
function isOffPeak(ts, s = get()) {
  if (s.tariff !== 'tou') return false;
  const d = new Date(ts);
  const m = d.getHours() * 60 + d.getMinutes();
  const toMin = (hm) => { const [h, mm] = String(hm).split(':').map(Number); return h * 60 + mm; };
  const a = toMin(s.offPeakStart), b = toMin(s.offPeakEnd);
  return a <= b ? (m >= a && m < b) : (m >= a || m < b);   // the window may cross midnight
}
function rateAt(ts, s = get()) {
  if (s.tariff !== 'tou') return Number(s.flatRate) || 0;
  return Number(isOffPeak(ts, s) ? s.offPeakRate : s.peakRate) || 0;
}

module.exports = { get, configured, check, checkSubnet, haUrl, haToken, update, forgetUnit, publicView, rateAt, isOffPeak };
