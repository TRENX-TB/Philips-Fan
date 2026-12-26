'use strict';
/* Outdoor weather and outdoor air quality from Open-Meteo (free, no account or key) for a place picked in
   the app. Used for a unit's outdoor temperature when the unit doesn't report one ("fallback"), or always
   ("always"). Refreshed every 15 minutes. */
const settings = require('./settings');
const log = require('./log')('weather');

const MODES = ['off', 'fallback', 'always'];
const API = process.env.WEATHER_API_URL || 'https://api.open-meteo.com';            // overridable for testing
const GEO = process.env.WEATHER_GEO_URL || 'https://geocoding-api.open-meteo.com';
const AQ = process.env.AIR_API_URL || 'https://air-quality-api.open-meteo.com';
const CODES = [[0, 'Clear'], [1, 'Mainly clear'], [2, 'Partly cloudy'], [3, 'Overcast'], [48, 'Fog'], [57, 'Drizzle'], [67, 'Rain'],
  [77, 'Snow'], [82, 'Showers'], [86, 'Snow showers'], [99, 'Thunderstorms']];
const describe = (c) => (c == null ? null : (CODES.find(([max]) => c <= max) || [0, 'Unknown'])[1]);

let cur = null, forecast = null, timer = null, onChange = () => {}, lastErr = null;
let air = null, airErr = null, airT = 0;   // outdoor air quality (Open-Meteo, same place), refreshed every 30 minutes
let readFor = '';                          // the place all of this is for

/* European AQI bands (EEA, 2024): 0–20 good, 20–40 fair, 40–60 moderate, 60–80 poor, 80–100 very poor, above extremely poor */
const AQI_BANDS = [[20, 'Good'], [40, 'Fair'], [60, 'Moderate'], [80, 'Poor'], [100, 'Very poor'], [1e9, 'Extremely poor']];
const aqiWord = (v) => (v == null ? null : AQI_BANDS.find(([m]) => v <= m)[1]);
const POLLEN = ['grass', 'birch', 'alder', 'mugwort', 'olive', 'ragweed'];

async function getJson(url, who) {
  const r = await fetch(url, { signal: AbortSignal.timeout(10000) }).catch(() => { throw new Error(`${who} didn’t answer`); });
  if (!r.ok) throw new Error(`${who} answered ${r.status}`);
  return r.json();
}
/* where the hour we are in starts in a list of hourly times */
const thisHour = (times, now) => Math.max(0, (times || []).findIndex((t) => t >= String(now || '').slice(0, 13)));

async function refreshAir(w) {
  const vars = 'european_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,' + POLLEN.map((k) => `${k}_pollen`).join(',');
  const url = `${AQ}/v1/air-quality?latitude=${Number(w.lat)}&longitude=${Number(w.lon)}&current=${vars}&hourly=european_aqi,pm2_5&forecast_days=2&timezone=auto`;
  try {
    const j = await getJson(url, 'air quality service'), c = j.current || {}, h = j.hourly || {}, start = thisHour(h.time, c.time);
    const pollen = {};
    for (const k of POLLEN) if (c[`${k}_pollen`] != null) pollen[k] = c[`${k}_pollen`];
    air = {
      aqi: c.european_aqi ?? null, word: aqiWord(c.european_aqi), pm25: c.pm2_5 ?? null, pm10: c.pm10 ?? null, no2: c.nitrogen_dioxide ?? null, o3: c.ozone ?? null,
      pollen, hours: (h.time || []).slice(start, start + 24).map((t, i) => ({ time: t, aqi: (h.european_aqi || [])[start + i] ?? null, pm25: (h.pm2_5 || [])[start + i] ?? null })),
      at: Date.now(), place: w.place || null,
    };
    airErr = null; airT = Date.now();
  } catch (e) { airErr = e.message; log.warn(`air quality refresh failed: ${e.message}`); }
}
/* demo mode with no town chosen: a believable outdoor reading so the card has something to show */
function demoAir() {
  const t = Date.now() / 36e5, base = 14 + 8 * Math.sin(t / 5) + 4 * Math.sin(t / 1.7);
  const hours = Array.from({ length: 24 }, (_, i) => { const v = 14 + 8 * Math.sin((t + i) / 5) + 4 * Math.sin((t + i) / 1.7); return { time: new Date(Date.now() + i * 36e5).toISOString().slice(0, 13), aqi: Math.round(v * 1.6), pm25: Math.round(v * 0.55 * 10) / 10 }; });
  return { aqi: Math.round(base * 1.6), word: aqiWord(Math.round(base * 1.6)), pm25: Math.round(base * 0.55 * 10) / 10, pm10: Math.round(base * 0.9), no2: Math.round(base * 0.8), o3: Math.round(48 + 6 * Math.sin(t / 3)), pollen: { grass: 3, birch: 0 }, hours, at: Date.now(), place: 'Demo', demo: true };
}

/* the next 24 hours and the next 7 days, in the place's own local time (Open-Meteo returns local times) */
function shapeForecast(j) {
  const h = j.hourly || {}, d = j.daily || {}, start = thisHour(h.time, (j.current || {}).time);
  const hours = (h.time || []).slice(start, start + 24).map((t, i) => ({
    time: t, temp: (h.temperature_2m || [])[start + i] ?? null, code: (h.weather_code || [])[start + i] ?? null,
    rain: (h.precipitation_probability || [])[start + i] ?? null, day: (h.is_day || [])[start + i] !== 0,
  }));
  const days = (d.time || []).map((t, i) => ({
    date: t, code: (d.weather_code || [])[i] ?? null, hi: (d.temperature_2m_max || [])[i] ?? null, lo: (d.temperature_2m_min || [])[i] ?? null,
    rain: (d.precipitation_probability_max || [])[i] ?? null, text: describe((d.weather_code || [])[i]),
  }));
  return { hours, days, utcOffset: j.utc_offset_seconds || 0 };
}
const cfg = () => settings.get().weather || {};
const located = (w) => Number.isFinite(Number(w.lat)) && Number.isFinite(Number(w.lon)) && w.lat !== '' && w.lon !== '' && w.lat != null && w.lon != null;
const active = () => { const w = cfg(); return w.mode !== 'off' && located(w); };

async function refresh() {
  const w = cfg(), place = located(w) ? `${w.lat},${w.lon}` : '';
  if (place !== readFor) {   // another town, or none any more: the old one's readings are no use
    readFor = place; cur = null; forecast = null; air = null; airT = 0; lastErr = null;
    if (!place) onChange();
  }
  if (!place) return null;   // with a town, the forecast card works even when the weather is "Off" for the units
  const url = `${API}/v1/forecast?latitude=${Number(w.lat)}&longitude=${Number(w.lon)}&current=temperature_2m,relative_humidity_2m,weather_code,is_day`
    + '&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=7&timezone=auto';
  try {
    const j = await getJson(url, 'weather service'), c = j.current || {};
    cur = { temp: c.temperature_2m ?? null, humidity: c.relative_humidity_2m ?? null, code: c.weather_code ?? null, text: describe(c.weather_code), day: c.is_day !== 0, at: Date.now(), place: w.place || null };
    forecast = shapeForecast(j);
    lastErr = null;
    if (Date.now() - airT > 25 * 60e3) await refreshAir(w);
    onChange();
  } catch (e) {
    lastErr = e.message;
    log.warn(`refresh failed: ${e.message}`);
  }
  return cur;
}

function start(cb) {
  if (cb) onChange = cb;
  clearInterval(timer);
  refresh();
  timer = setInterval(refresh, 15 * 60e3);
}

/* a reading older than two hours is too stale to show as "now" */
const fresh = () => (cur && Date.now() - cur.at < 2 * 3600e3 ? cur : null);
const freshAir = () => (air && Date.now() - air.at < 3 * 3600e3 ? air : !located(cfg()) && settings.get().demo ? demoAir() : null);

/* fill in (or replace) a unit's outdoor temperature from the weather, per the chosen mode */
function apply(st) {
  if (!st) return st;
  const a = freshAir();
  if (a) st = { ...st, outdoorPm25: a.pm25, outdoorAqi: a.aqi };
  const w = cfg(), c = fresh();
  if (!c || !active() || c.temp == null) return st.outdoorTemp != null ? { ...st, outdoorSource: 'unit' } : st;
  if (w.mode === 'always' || st.outdoorTemp == null) return { ...st, outdoorTemp: Math.round(c.temp * 10) / 10, outdoorSource: 'weather' };
  return { ...st, outdoorSource: 'unit' };
}

function status() {
  const w = cfg();
  return { mode: MODES.includes(w.mode) ? w.mode : 'fallback', place: w.place || null, lat: located(w) ? Number(w.lat) : null, lon: located(w) ? Number(w.lon) : null,
    active: active(), current: fresh(), forecast: fresh() ? forecast : null, error: lastErr, source: 'Open-Meteo', air: freshAir(), airError: airErr };
}

/* look a place up by name (town, city, or postcode where the service knows it) */
async function search(q) {
  q = String(q || '').trim().slice(0, 80);
  if (q.length < 2) return [];
  const j = await getJson(`${GEO}/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`, 'The place search');
  return (j.results || []).map((p) => ({ name: p.name, region: [p.admin1, p.country].filter(Boolean).join(', '), lat: p.latitude, lon: p.longitude, timezone: p.timezone || null }));
}

module.exports = { start, refresh, apply, status, search };
