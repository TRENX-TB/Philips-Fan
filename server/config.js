'use strict';
/* Environment configuration. The fans, the demo, the weather and the rates can also be changed in the app,
   and what is saved there wins. */
const path = require('path');

const env = process.env;
const bool = (v, d = false) => (v === undefined || v === '' ? d : /^(1|true|yes|on)$/i.test(String(v)));
const num = (v, d) => (v === undefined || v === '' || isNaN(Number(v)) ? d : Number(v));
const str = (v, d = '') => (v === undefined ? d : String(v));

const unitEnv = (n) => ({
  ip: str(env[`UNIT${n}_IP`]),          // the fan's IP address on the local network (e.g. 192.168.1.50)
});

const config = {
  version: require('../package.json').version,
  configDir: path.resolve(str(env.CONFIG_DIR, '/config')),
  tz: str(env.TZ, Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'),
  // who may use the app (security.js)
  login: { username: str(env.APP_USERNAME), password: str(env.APP_PASSWORD) },   // without a name, any name will do
  allowedHosts: str(env.ALLOWED_HOSTS).toLowerCase().split(/[\s,]+/).filter(Boolean),   // domain names the app may be opened with
  frameAncestors: str(env.FRAME_ANCESTORS).replace(/[;,]+/g, ' ').trim(),                // sites that may show it in a frame
  trustProxy: num(env.TRUST_PROXY, 0),            // how many reverse proxies stand in front of it
  updateUrl: str(env.UPDATE_URL) || undefined,    // for the tests: where to look for a new version instead of GitHub
  // start with the demo, until its switch in the app is used
  mockMode: bool(env.MOCK_MODE, false),
  // mock is the same as MOCK_MODE=true; philips, the only other connection, is what you get anyway
  backend: str(env.BACKEND, '').toLowerCase(),
  ha: {
    url: str(env.HA_URL).replace(/\/+$/, ''),
    token: str(env.HA_TOKEN),
  },
  weather: {
    mode: str(env.WEATHER_MODE) || 'always',     // off | fallback (only when a unit doesn't report it) | always
    lat: str(env.WEATHER_LAT), lon: str(env.WEATHER_LON), place: str(env.WEATHER_PLACE),
  },
  subnet: str(env.SCAN_SUBNET),   // first three parts of the LAN, for the fan scan
  units: { unit1: unitEnv(1), unit2: unitEnv(2) },
  defaults: {
    unit1Name: str(env.UNIT1_NAME, 'Bedroom'),
    currency: str(env.CURRENCY, '£'),
    rate: num(env.RATE_PER_KWH, 0.245),
  },
};

module.exports = config;
