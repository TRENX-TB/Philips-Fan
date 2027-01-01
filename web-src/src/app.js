/* ============================== PHILIPS FAN — the app ==============================
   Built on the iOS 27 UI kit (template.html), whose engine comes before this in the page.
   Data comes from /api/bootstrap, then live updates arrive over Server-Sent Events (/api/stream). */

Object.assign(ICONS, {
  power: { d: 'M12 3.5v8M7.1 6.6a7.5 7.5 0 1 0 9.8 0', w: 2.2 },
  snow: 'M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9 4.5l3 2 3-2M9 19.5l3-2 3 2M4.6 10.7l3.1-1.9-.2-3.4M19.4 13.3l-3.1 1.9.2 3.4M4.6 13.3l3.1 1.9-.2 3.4M19.4 10.7l-3.1-1.9.2-3.4',
  fan: 'M12 13.6a1.6 1.6 0 1 0 0-3.2a1.6 1.6 0 0 0 0 3.2zM12 10.4C11.3 6.4 12.4 3 15.3 3c2.8 0 3.3 3.6.6 5.4l-2.6 1.7M13.4 12.8c3.8 1.4 6.2 4.1 4.7 6.6-1.4 2.4-4.7 1-4.9-2.2l-.2-3.1M10.6 12.8c-3.1 2.6-6.6 3.4-8 .9-1.4-2.4 1.5-4.6 4.4-3.2l2.8 1.4',
  auto: 'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM8.4 16.2l3.6-8.6 3.6 8.6M9.7 13.2h4.6',
  bolt: { d: 'M13.5 2.5L4.5 13.5h6.5l-1 8 9-11h-6.5z', w: 2 },
  thermo: 'M14 14.6V5a2 2 0 0 0-4 0v9.6a4 4 0 1 0 4 0zM12 9.5v7.5',
  chart: { d: 'M5 20v-6M10 20V9M15 20v-9M20 20V5M3 20.5h18', w: 2.3 },
  calendar: 'M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5zM4 10h16M8.5 3v4M15.5 3v4',
  filter: 'M5 4.5h14v15H5zM5 9.5h14M5 14.5h14M9.7 4.5v15M14.3 4.5v15',
  cpu: 'M7.5 7.5h9v9h-9zM10 3.5v4M14 3.5v4M10 16.5v4M14 16.5v4M3.5 10h4M3.5 14h4M16.5 10h4M16.5 14h4',
  pencil: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4',
  cloud: 'M7 18.5h10.5a4 4 0 0 0 .3-8A6 6 0 0 0 6.2 9.8 4.4 4.4 0 0 0 7 18.5z',
  coin: 'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM15 9a3.2 3.2 0 0 0-3-1.6c-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.3-3 2.3a3.3 3.3 0 0 1-3.1-1.7M12 6v1.4M12 16.6V18',
  download: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14',
  trash: 'M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13',
  trend: { d: 'M3.5 16.5l5-5.5 4 3.5 7.5-8.5M15 6h5v5M3.5 20.5h17', w: 2.2 },
  remote: 'M8.5 2.5h7a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2zM12 5.6a1.7 1.7 0 1 0 0 3.4a1.7 1.7 0 0 0 0-3.4zM9.8 12.5h.01M14.2 12.5h.01M9.8 15.5h.01M14.2 15.5h.01M9.8 18.5h4.4',
  more: { d: 'M6 12h.01M12 12h.01M18 12h.01', w: 3.4 },
  cloudsun: 'M8.5 3v1.4M3.9 5.4l1 1M2.5 10h1.4M13.1 5.4l-1 1M6.2 11.8a3 3 0 0 1 5.4-3.3M9.5 20h8a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.5 1.3A2.9 2.9 0 0 0 9.5 20z',
  rain: 'M7 15h10a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 6.6 9.2 2.9 2.9 0 0 0 7 15zM8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5',
  fog: 'M7 11h10a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 6.6 5.2M4 14.5h16M6 18h12M8 21.5h8',
  storm: 'M7 14h10a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 6.6 8.2 2.9 2.9 0 0 0 7 14zM12.6 14.5l-2.2 3.5h3.2l-2.2 3.5',
  sound: 'M4 9.5h3.2L12 5.5v13l-4.8-4H4zM15.5 9.3a4 4 0 0 1 0 5.4M18 6.8a7.5 7.5 0 0 1 0 10.4',
  silent: 'M4 9.5h3.2L12 5.5v13l-4.8-4H4zM15.5 9.5l5 5M20.5 9.5l-5 5',
  sleep: 'M19.5 14.2A7.8 7.8 0 1 1 9.8 4.5a6.2 6.2 0 0 0 9.7 9.7zM14.5 4h3.5l-3.5 4h3.5',
  timerOn: 'M12 21a8 8 0 1 0 0-16a8 8 0 0 0 0 16zM12 9v4l2.6 2.2M9.5 2.5h5',
  timerOff: 'M12 21a8 8 0 1 0 0-16a8 8 0 0 0 0 16zM12 9v4M9.5 2.5h5M5.8 7.2l12.4 12.4',
  // the fan's own symbols (as on its remote and in Air+)
  tower: 'M9 3.5h6a3 3 0 0 1 3 3v11.5a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 18V6.5a3 3 0 0 1 3-3zM10 7h4v7h-4zM6.5 21.5h11',
  fanFn: 'M12.5 3v18M12.5 3c2.3 0 2.8 1 2.8 2.4V21M4 9.5h6M4 13.5h6M6.2 7.4L4 9.5l2.2 2.1',
  circFn: 'M10.5 3v18M10.5 3c2.3 0 2.8 1 2.8 2.4V21M17 7.5h.01M20 10.5h.01M17 13.5h.01M20 16.5h.01M17 19.5h.01',
  heatFn: 'M13 3v18M13 3c2.3 0 2.8 1 2.8 2.4V21M8.5 8c-1.6 1 1.6 2 0 3s1.6 2 0 3M4.8 8c-1.6 1 1.6 2 0 3s1.6 2 0 3',
  turbo: 'M12 13.8a1.8 1.8 0 1 0 0-3.6a1.8 1.8 0 0 0 0 3.6zM12 4a8 8 0 0 1 8 8M20 12a8 8 0 0 1-8 8M12 20a8 8 0 0 1-8-8M4 12a8 8 0 0 1 8-8M15.5 7.2l-1.3-.6M8.5 16.8l1.3.6',
  manual: 'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM8.4 12h.01M12 12h.01M15.6 12h.01',
  osc: 'M12 20.5a1.5 1.5 0 1 0 0-3a1.5 1.5 0 0 0 0 3zM5.5 13.5a9.5 9.5 0 0 1 13 0M3 10.5a13 13 0 0 1 18 0M8 8l-3 5.5 5.5 1M16 8l3 5.5-5.5 1',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M6.5 11h11a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-6A1.5 1.5 0 0 1 6.5 11z',
  unlock: 'M7 11V8a5 5 0 0 1 9.6-2M6.5 11h11a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-6A1.5 1.5 0 0 1 6.5 11z',
  particles: 'M6 7h.01M11 5h.01M16 8h.01M8 12h.01M13 11h.01M18 13h.01M6 17h.01M11 16h.01M16 18h.01',
  pollen: 'M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
  warn: 'M12 3l9.5 17h-19zM12 10v4M12 17h.01',
  gas: 'M5 9.5c0-2 1.6-3.5 3.5-3.5.5-2 2.3-3 4-3 2.6 0 4.5 2 4.5 4.5 1.8.2 3 1.6 3 3.3 0 1.9-1.6 3.2-3.5 3.2H8.5C6.6 14 5 12 5 9.5zM7 18h10M9.5 21h5',
});
const trail = (name) => svg(name).replace('<svg', '<svg class="chev"');   // at the end of a list row: it opens a screen, or a menu
const CHEV = trail('chev'), UPDOWN = trail('updown');
GLens.PROPS.push('stroke-dasharray', 'stroke-dashoffset', 'shape-rendering', 'border-collapse', 'scrollbar-width');   // what this app's rings, charts and table use that the kit's glass pictures don't carry

/* ------------------------------ constants & state ------------------------------ */
let SLOTS = ['unit1'];   // replaced by the server's list of fans at start-up
/* what the fan is doing: the function (as Air+ calls it) sets the colour, the mode how it runs */
const FUNC = {
  fan: { label: 'Fan', icon: 'fanFn', color: '#0a84ff', verb: 'Fan' },
  circulation: { label: 'Circulation', icon: 'circFn', color: '#30b0c7', verb: 'Circulating' },
  heat: { label: 'Heating', icon: 'heatFn', color: '#ff9f0a', verb: 'Heating' },
};
const FMODE = {
  auto: { label: 'Auto', icon: 'auto', color: '#30d158' },
  manual: { label: 'Manual', icon: 'manual', color: '#64d2ff' },
  sleep: { label: 'Sleep', icon: 'sleep', color: '#5e5ce6' },
  turbo: { label: 'Turbo', icon: 'turbo', color: '#bf5af2' },
};
const FAN_TIMERS = [30, 60, 240, 480];          // the fan's own timer: the remote's four steps
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

const S = {
  units: {}, conn: { state: 'connecting', message: '' }, settings: null, schedules: [], timers: [], log: [], summary: null, server: {},
  update: null,
  sel: load('sel', 'unit1'),
  en: { view: load('ev', 'day'), date: null, metric: load('em', 'kwh'), table: false, data: null, pick: null },
  cl: { view: load('cv', 'day'), date: null, metric: load('cm', 'temp'), data: null, pick: null },
};
const pend = new Proxy({}, { get: (o, k) => o[k] || (o[k] = {}) });   // per unit, optimistic values: field -> { v, until, id }
let pendSeq = 0;

/* ------------------------------ formatting ------------------------------ */
const nm = (slot) => (S.units[slot] && S.units[slot].name) || `Fan ${String(slot).replace(/\D/g, '')}`;
const unitName = (u) => (u === 'all' ? 'All fans' : nm(u));
const t1 = (v) => (v == null || isNaN(v) ? '—' : `${Number(v).toFixed(1)}°`);
const cur = () => (S.settings && S.settings.currency) || '£';
const formats = {};   // toLocaleString(undefined, {…}) builds a formatter on every call; this builds one per number of decimals
const fixed = (v, dp) => (formats[dp] || (formats[dp] = new Intl.NumberFormat(undefined, { minimumFractionDigits: dp, maximumFractionDigits: dp }))).format(v);
function money(v, dp = 2) {
  const c = cur(), n = fixed(Number(v || 0), dp);
  return /^[A-Za-z]{2,}$|^kr$|^zł$/.test(c) ? `${n} ${c}` : `${c}${n}`;
}
function kwh(v, unit = true) {
  const n = Number(v || 0);
  const s = n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.round(n).toLocaleString();
  return unit ? `${s} kWh` : s;
}
function watts(w) { return w == null ? '—' : w >= 1000 ? `${(w / 1000).toFixed(2)} kW` : `${Math.round(w)} W`; }
function ago(ts) {
  if (!ts) return '—';
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 20) return 'Just now';
  if (s < 90) return '1 min ago';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
}
function countdown(ms) {
  const m = Math.max(0, Math.ceil(ms / 60000));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}
const hm = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function daysText(days) {
  const k = [...days].sort().join(',');
  if (k === '0,1,2,3,4,5,6') return 'Every day';
  if (k === '1,2,3,4,5') return 'Weekdays';
  if (k === '0,6') return 'Weekends';
  return DAY_ORDER.filter((d) => days.includes(d)).map((d) => DOW[d]).join(', ');
}
function actionText(a) {
  if (!a || a.power === false) return 'Off';
  const p = ['On'];
  if (a.func) p.push(FUNC[a.func].label);
  if (a.func === 'heat' && a.target != null) p.push(`${a.target}°`);
  if (a.speed) p.push(`speed ${a.speed}`); else if (a.mode) p.push(FMODE[a.mode].label);
  if (a.oscillation) p.push(`oscillate ${a.oscillation}°`);
  return p.length === 1 ? 'On (last settings)' : p.join(' · ');
}
const due = (f) => !!f && f.pct != null && f.pct <= 5;   // a filter at the end of its count
/* what to say about the link to a fan: [short, dot, class] */
const linkOf = (u) => (u.online ? ['Online', '', ''] : u.connecting ? ['Connecting…', 'off', ''] : ['Offline', 'red', 'bad']);
const rssiWord = (r) => r == null ? null : r >= -55 ? 'Excellent' : r >= -67 ? 'Good' : r >= -75 ? 'Fair' : 'Weak';

/* merged view: server state + optimistic local changes still in flight */
function U(slot) {
  const u = S.units[slot];
  if (!u) return null;
  const o = { ...u }, now = Date.now(), p = pend[slot];
  for (const [k, x] of Object.entries(p)) {
    if (x.done && u[k] === x.v) { delete p[k]; continue; }   // the server has caught up
    if (x.until > now) o[k] = x.v; else delete p[k];
  }
  return o;
}

/*__FANVIZ__*/

/* ------------------------------ theme: Light, Dark or Colourful ------------------------------ */
function currentTheme() { return html.classList.contains('colourful') ? 'colourful' : html.classList.contains('dark') ? 'dark' : 'light'; }

function setAppTheme(t) {
  if (!['light', 'dark', 'colourful'].includes(t)) t = 'dark';
  const wasC = html.classList.contains('colourful');
  html.classList.toggle('colourful', t === 'colourful');
  const base = t === 'colourful' ? load('ctone', 'dark') : t;   // Colourful has its own light or dark style
  sset(LG_KEY + 'theme', base);
  applyTheme(base);
  store('apptheme', t);
  if (t === 'colourful') setMood(moodNow(), true);
  if (wasC !== (t === 'colourful')) refreshGlass();
  syncThemeUi();
}
function setColourTone(tone) {
  store('ctone', tone === 'light' ? 'light' : 'dark');
  if (currentTheme() === 'colourful') { sset(LG_KEY + 'theme', load('ctone', 'dark')); applyTheme(load('ctone', 'dark')); syncThemeUi(); }
}
/* the fan picture: Full, Side or Top (Debug) */
function setPic(v) { html.dataset.pic = v; store('picture', v); requestAnimationFrame(() => { FanViz.resize(); refreshGlass(); }); }
/* Debug: what the renderer is doing, every second while the screen is open */
function debugStats() {
  if (LG.screen !== 'debug') return;
  const st = FanViz.stats(), box = $i('dbg-stats'), v = (k, t) => setText(box.querySelector(`[data-v="${k}"]`), t);
  v('air', !st.gl ? 'Off (no WebGL)' : st.scale < 1 ? 'Reduced for this device' : 'Full quality');
  v('ms', st.ms ? `${st.ms.toFixed(1)} ms · ${Math.round(1000 / Math.max(st.ms, 1000 / 120))} fps` : '—');
  v('glass', GLens.ok ? 'Liquid Glass (WebGL)' : 'Blur');
  v('screen', `${innerWidth}×${innerHeight} @${devicePixelRatio}x`);
  setTimeout(debugStats, 1000);
}
function syncThemeUi() {
  const t = currentTheme();
  if (segSetters.theme) segSetters.theme(t);
  if (segSetters.ctone) segSetters.ctone(html.classList.contains('dark') ? 'dark' : 'light');
  $i('colour-tone')?.classList.toggle('hidden', t !== 'colourful');
  if (t === 'colourful') $i('meta-theme-color')?.setAttribute('content', getComputedStyle(html).getPropertyValue('--mbg').trim() || '#000000');
}
/* the glass keeps a picture of every screen; tell it that all of them changed (two separate changes of something it watches) */
let glassT = 0;
function refreshGlass() {
  if (glassT) return;
  const k = html.dataset.icons;
  html.dataset.icons = `${k}~`; glassT = setTimeout(() => { html.dataset.icons = k; glassT = 0; }, 0);
}
function moodNow() { const u = U(S.sel); return !u || !u.power || !u.online ? 'off' : FUNC[u.func] ? u.func : 'fan'; }
let moodT;
function setMood(m, force) {
  if (!force && html.classList.contains(`mood-${m}`)) return;
  // Colourful: the backdrop slides to the new colour (the glass is re-photographed once it has arrived)
  const fade = !force && canAnimate() && html.classList.contains('colourful') && /\bmood-/.test(html.className);
  if (fade) { html.classList.add('mood-fade'); clearTimeout(moodT); moodT = setTimeout(() => html.classList.remove('mood-fade'), 364); }
  ['fan', 'circulation', 'heat', 'off'].forEach((x) => html.classList.toggle(`mood-${x}`, x === m));
  store('mood', m);
  if (html.classList.contains('colourful')) { setTimeout(syncThemeUi, fade ? 322 : 0); refreshGlass(); }
}

/* ============================== Demo on This Device (Debug) ==============================
   Not the app's Demo Mode (More → Connection), which every device sees. This device only: the fan the app shows is simulated, commands change it here and never reach the server,
   and the real fan's updates are kept aside until it is turned off. */
let demo = null, demoT = 0;
const real = {};
function setDemo(on) {
  if (on === !!demo) return;
  if (on) {
    const r = S.units[S.sel] || {};
    real[S.sel] = r;
    demo = { ...r, slot: S.sel, name: r.name || 'Fan', online: true, linkMessage: '', power: true, func: 'fan', mode: 'auto', speed: null, fanSpeed: 3, oscillation: 90, light: 100, timer: 0, timerEndsAt: null,
      filters: { clean: { hours: 720, hoursLeft: 31, pct: 4 }, replace: { hours: 14400, hoursLeft: 8700, pct: 60 } },   // a pre-filter due a clean, to try the reset
      pm25: r.pm25 ?? 6, allergen: r.allergen ?? 2, gas: r.gas ?? 1, humidity: r.humidity ?? 52, indoorTemp: r.indoorTemp ?? 20.5, target: r.target ?? 22, errorCode: 0 };
    S.units[S.sel] = demo; demoT = setInterval(demoTick, 2000);
    LG.toast('Demo on this device is on: your fan isn’t sent anything', 'ok');
  } else {
    clearInterval(demoT); demo = null;
    if (real[S.sel]) S.units[S.sel] = real[S.sel];
    bootstrap().catch(() => {});
    LG.toast('Demo on this device is off', 'ok');
  }
  html.classList.toggle('demo', !!demo);
  setSwitch($i('sw-demo-here'), !!demo); $i('demo-acts').classList.toggle('hidden', !demo);
  renderUnit(S.sel); renderNames();
}
/* fan state from the server: kept aside for the shown fan while Demo Mode is on */
function takeUnit(v) { if (demo && v.slot === S.sel) { real[v.slot] = v; return demo; } return v; }
function demoCommand(c) {
  const u = demo;
  if ('power' in c) u.power = !!c.power;
  if (c.func) { u.func = c.func; u.power = true; if (c.func === 'heat') { u.mode = 'auto'; u.speed = null; } }
  if (c.speed != null) { u.speed = c.speed; u.mode = 'manual'; u.fanSpeed = c.speed; u.power = true; }
  if (c.mode) { u.mode = c.mode; if (c.mode !== 'manual') u.speed = null; u.fanSpeed = { sleep: 1, turbo: 10 }[c.mode] || u.speed || u.fanSpeed; }
  for (const k of ['target', 'oscillation', 'childLock', 'beep', 'autoPlus', 'standbySensors', 'displayIndex']) if (k in c) u[k] = c[k];
  if ('light' in c) u.light = c.light === true ? 100 : Number(c.light) || 0;
  if ('timer' in c) { u.timer = c.timer; u.timerEndsAt = c.timer ? Date.now() + c.timer * 60000 : null; }
  if (c.filterReset) { const f = u.filters[c.filterReset]; Object.assign(f, { hoursLeft: f.hours, pct: 100 }); }
  demoTick(true);
  return u;
}
/* the room answers the fan: the air clears while it runs, heating warms the room, and it drifts back when off */
function demoTick(quiet) {
  const u = demo; if (!u) return;
  const near = (v, to, step) => Math.abs(to - v) <= step ? to : v + Math.sign(to - v) * step;
  if (u.timerEndsAt && u.timerEndsAt <= Date.now()) { u.power = false; u.timer = 0; u.timerEndsAt = null; }
  if (u.online && !quiet) {
    const on = u.power, heat = on && u.func === 'heat', clean = on ? 0.4 + (u.fanSpeed || 1) * 0.35 : 0;
    u.pm25 = Math.round(near(u.pm25, on ? 2 : 14, on ? clean : 0.3));
    u.allergen = Math.round(near(u.allergen, on ? 1 : 4, on ? Math.max(1, clean / 2) : 0.2));
    if (on && u.gas > 1 && Math.random() < 0.25) u.gas -= 1;
    u.indoorTemp = Math.round(near(u.indoorTemp, heat ? u.target : 19, heat ? 0.2 : 0.05) * 10) / 10;
    u.humidity = Math.round(near(u.humidity, heat ? 42 : 52, 0.3));
  }
  if (u.power && u.mode === 'auto') u.fanSpeed = u.func === 'heat' ? (u.indoorTemp < u.target ? 10 : 3) : Math.min(10, Math.max(1, Math.round(u.pm25 / 6) + 1));
  if (u.power && u.mode === 'turbo') u.fanSpeed = 10;
  u.powerW = !u.power ? 1 : u.func === 'heat' ? (u.indoorTemp < u.target ? 2200 : 400) : Math.round(4 + (u.fanSpeed || 1) * 3.6);
  if (!quiet) LG.whenIdle(() => renderUnit(S.sel));
}
function demoAct(kind) {
  const u = demo; if (!u) return;
  if (kind === 'dirty') Object.assign(u, { pm25: 85, allergen: 9, gas: 3 });
  if (kind === 'cold') Object.assign(u, { indoorTemp: 14.5, humidity: 60 });
  if (kind === 'offline') { u.online = !u.online; u.linkMessage = u.online ? '' : 'The fan isn’t answering (is it plugged in and on the Wi-Fi?)'; $i('demo-acts').querySelector('[data-demo="offline"]').textContent = u.online ? 'Go Offline' : 'Come Back'; }
  demoTick(true); renderUnit(S.sel);
}

/* ------------------------------ sending commands ------------------------------ */
/* a command goes to the server or, in Demo Mode, to the simulated fan; the answer is the fan's new state */
async function deliver(slot, cmd) {
  if (!demo || slot !== S.sel) return api('POST', `/api/units/${slot}/command`, cmd);
  if (!demo.online) throw new Error('The fan is offline (demo on this device)');
  await new Promise((r) => setTimeout(r, 120));
  return demoCommand(cmd);
}
async function send(slot, cmd) {
  const id = ++pendSeq, until = Date.now() + 45000;   // a slow fan can take a while to confirm: keep showing the new value until it does or fails
  if (cmd.func === 'heat') { delete pend[slot].speed; delete pend[slot].mode; }
  for (const [k, v] of Object.entries(cmd)) pend[slot][k] = { v, until, id };
  renderUnit(slot);
  try {
    const v = await deliver(slot, cmd);
    // keep showing the new values until the fan reports them itself (a moment later)
    for (const k of Object.keys(cmd)) if (pend[slot][k] && pend[slot][k].id === id) Object.assign(pend[slot][k], { done: true, until: Date.now() + 6000 });
    S.units[slot] = v;
  } catch (e) {
    for (const k of Object.keys(cmd)) if (pend[slot][k] && pend[slot][k].id === id) delete pend[slot][k];
    fail(e);
  }
  renderUnit(slot);
}

/* the heating target and the speed: − / + and the speed track (quick taps, or a drag, go out as one change) */
const nudgeT = {};
function nudge(slot, key, value) {
  const u = U(slot), val = key === 'target' ? clamp(Math.round(value), 1, 37) : clamp(Math.round(value), 1, 10);
  const p = { v: val, until: Date.now() + 10000, id: ++pendSeq };
  pend[slot][key] = p;
  if (key === 'speed') pend[slot].mode = { ...p, v: 'manual' };   // a speed is always Manual on the fan
  renderUnit(slot);
  clearTimeout(nudgeT[slot]);
  nudgeT[slot] = setTimeout(() => send(slot, u.power ? { [key]: val } : { [key]: val, power: true }), 380);
}
/* the speed track: a tap sets that speed; a drag to the side follows the finger and sends once on release; up or down scrolls the page */
let spdDrag = 0;
function renderTrack(n, auto) {
  const tr = $i('spd-track');
  if (tr._n != null && tr._n !== n && n && canAnimate()) play(tr.querySelector('i'), [{ transform: 'scale(1.7, 1.45)' }, { transform: 'none' }], { duration: 364 });   // the handle bulges as it lands
  tr._n = n;
  setVar(tr, '--v', String(n));
  tr.classList.toggle('auto', auto);
  tr.setAttribute('aria-valuenow', String(n || 0));
}
function trackAt(ev) { const r = $i('spd-track').getBoundingClientRect(); return clamp(Math.ceil(((ev.clientX - r.left) / r.width) * 10), 1, 10); }
function initTrack() {
  const tr = $i('spd-track');
  const show = (n) => { if (n !== spdDrag) { spdDrag = n; renderTrack(n, false); setNum(R($i('c-main'), 'spdbig'), String(n)); } };
  let from = null;   // where the press began, until it is let go
  const grab = (ev) => { tr.setPointerCapture(ev.pointerId); tr.classList.add('dragging'); show(trackAt(ev)); };
  const held = () => tr.classList.contains('dragging');
  const far = (ev) => Math.hypot(ev.clientX - from.x, ev.clientY - from.y) > 10;
  tr.addEventListener('pointerdown', (ev) => {
    if (from || ev.button) return;
    from = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
    if (ev.pointerType === 'mouse') grab(ev);   // a finger may be about to scroll: wait and see which way it goes
  });
  tr.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== from?.id) return;
    if (held()) show(trackAt(ev));
    else if (far(ev) && Math.abs(ev.clientX - from.x) > 2 * Math.abs(ev.clientY - from.y)) grab(ev);
  });
  const end = (ev) => {
    if (ev.pointerId !== from?.id) return;
    const n = ev.type !== 'pointerup' ? 0 : held() ? spdDrag : far(ev) ? 0 : trackAt(ev);   // a scroll changes nothing
    from = null; spdDrag = 0; tr.classList.remove('dragging');
    if (n) nudge(S.sel, 'speed', n); else renderUnit(S.sel);
  };
  tr.addEventListener('pointerup', end); tr.addEventListener('pointercancel', end);
  tr.addEventListener('keydown', (ev) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key]; if (d) { ev.preventDefault(); nudge(S.sel, 'speed', (shownSpeed(U(S.sel)) || 1) + d); } });
}
/* the speed the track shows: the chosen one in Manual, otherwise what the fan is running at */
const shownSpeed = (u) => (u.mode === 'manual' ? u.speed : u.fanSpeed) || 0;

/* ------------------------------ live status of one fan (More → the fan) ------------------------------ */
function statusCol(slot) {
  const n = esc(nm(slot));
  const row = (key, ic, color, label, kw = '') => `<div class="row static" data-st="${key}" data-kw="${n} ${kw}"><span class="row-lead"><span class="tile" style="--t:${color}">${svg(ic)}</span><span class="row-text"><span class="row-label">${label}</span><span class="row-sub hidden" data-sub></span></span></span><span class="row-value tnum" data-v>—</span></div>`;
  return `
  <div class="stack-lg" data-unit="${slot}">
    <div class="hidden" data-r="alerts"><div class="section-label"><span>Needs Attention</span></div><div class="card overflow-hidden iconed" data-r="alertlist"></div></div>
    <div>
      <div class="section-label"><span>Room &amp; Air</span></div>
      <div class="card overflow-hidden iconed">
        ${row('indoor', 'thermo', '#ff9f0a', 'Temperature', 'room temperature')}
        ${row('humidity', 'drop', '#0a84ff', 'Humidity', 'relative humidity')}
        ${row('pm25', 'particles', '#5e5ce6', 'PM2.5', 'particles dust air quality')}
        ${row('allergen', 'pollen', '#30d158', 'Allergen Index', 'iai pollen')}
        ${row('gas', 'gas', '#8e8e93', 'Gas', 'voc smell odour')}
        ${row('outdoor', 'cloud', '#30b0c7', 'Outdoor', 'outside temperature weather')}
      </div>
    </div>
    <div>
      <div class="section-label"><span>Running</span></div>
      <div class="card overflow-hidden iconed">
        ${row('mode', 'fanFn', '#0a84ff', 'Doing', 'function mode')}
        ${row('speed', 'fan', '#30b0c7', 'Running At', 'fan speed')}
        ${row('power', 'bolt', '#ffcc00', 'Power Draw', 'watts consumption')}
        ${row('today', 'chart', '#30d158', 'Used Today', 'energy kwh')}
        ${row('timer', 'timerOff', '#ff9f0a', 'Timer', 'off timer countdown')}
      </div>
    </div>
    <div>
      <div class="section-label"><span>Filters</span></div>
      <div class="card overflow-hidden iconed">
        ${row('fclean', 'filter', '#5e5ce6', 'Filter Cleaning', 'clean filter')}
        ${row('freplace', 'filter', '#ff9f0a', 'Filter Lifetime', 'replace filter hepa')}
      </div>
      <div class="section-foot">After cleaning or replacing a filter, reset it on the fan: hold the remote’s Oscillation and Timer buttons together for 3 seconds.</div>
    </div>
    <div>
      <div class="section-label"><span>Connection</span></div>
      <div class="card overflow-hidden iconed">
        ${row('online', 'wifi', '#30d158', 'State', 'online offline connection')}
        ${row('rssi', 'wifi', '#0a84ff', 'Wi-Fi Signal', 'rssi strength')}
        ${row('error', 'warn', '#ff453a', 'Error Code', 'fault e1 e6 motor heater')}
        ${row('seen', 'clock', '#8e8e93', 'Last Update', 'updated')}
        <button class="row" data-raw="${slot}" data-kw="${n} raw data json diagnostics codes"><span class="row-lead"><span class="tile" style="--t:#30b0c7">${svg('grid')}</span><span class="row-label">All Reported Values</span></span><span class="row-trail">${CHEV}</span></button>
      </div>
      <div class="section-foot" data-r="pfoot"></div>
    </div>
  </div>`;
}

const R = (root, key) => root && root.querySelector(`[data-r="${key}"]`);

/* ------------------------------ motion: springy, and still when Reduce Motion is on ------------------------------ */
let spring;
function play(el, frames, opts) {
  spring = spring || getComputedStyle(html).getPropertyValue('--spring').trim() || 'cubic-bezier(.34,1.4,.64,1)';
  return el.animate(frames, { easing: spring, ...opts });
}
/* lands a little off its size (s) and springs to rest; Reduce Motion skips it */
function pop(el, s = 1.14) {
  if (el && canAnimate()) play(el, [{ transform: `scale(${s})` }, { transform: 'none' }], { duration: 392 });
}
/* a number that changes springs once */
function setNum(el, t, asHtml) {
  const before = el.textContent;
  (asHtml ? setHTML : setText)(el, t);
  if (before && before !== '—' && before !== el.textContent) pop(el, 1.12);
}
/* Fan / Circulation ↔ Heating: the two controls trade places while the card eases to its new height and everything below glides with it */
function swapCtl(heat, animate) {
  const inn = $i(heat ? 'heat-ctl' : 'spd-ctl'), out = $i(heat ? 'spd-ctl' : 'heat-ctl'), card = $i('c-main');
  if (!inn.classList.contains('hidden')) { out.classList.add('hidden'); return; }
  const go = animate && canAnimate() && card.offsetHeight > 0;
  let kids, tops, h0;
  if (go) {
    [card, ...card.children].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    kids = [...card.children].filter((el) => el.offsetParent);
    tops = kids.map((el) => el.getBoundingClientRect().top); h0 = card.offsetHeight;
  }
  inn.classList.remove('hidden'); out.classList.add('hidden');
  if (!go) return;
  play(inn, [{ opacity: 0, transform: 'translateY(12px) scale(.94)' }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: 'none' }], { duration: 420 });
  kids.forEach((el, i) => { const d = tops[i] - el.getBoundingClientRect().top; if (Math.abs(d) > 0.5) play(el, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 420 }); });
  const h1 = card.offsetHeight;
  if (h1 !== h0) play(card, [{ height: `${h0}px` }, { height: `${h1}px` }], { duration: 420 });
}
let risen = false;
function rise(screen) {   // first load: the first items rise in one after another; after that a screen change is a plain fade
  if (!canAnimate()) return;
  const items = [...$i(`screen-${screen}`).querySelectorAll(':scope > #home-grid > *, :scope .stack-lg > *, :scope .stack > *')]
    .filter((el) => { const r = el.getBoundingClientRect(); return el.offsetParent && r.bottom > 0 && r.top < innerHeight; });
  if (risen) { items.forEach((el) => play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 210, easing: 'ease-out', fill: 'backwards' })); return; }
  risen = true;
  items.slice(0, 8).forEach((el, i) => play(el, [{ opacity: 0, transform: 'translateY(22px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 455, delay: i * 38.5, fill: 'backwards' }));
}
let mainKey;
const segSetters = {};

/* ------------------------------ the Remote card (always the fan picked at the top) ------------------------------ */
const oscText = (o) => (o ? `${o}°` : 'Off');
function renderMain() {
  const slot = S.sel, u = U(slot);
  if (!u) return;
  const card = $i('c-main');
  const fn = FUNC[u.func] || FUNC.fan, md = FMODE[u.mode] || FMODE.auto;
  const on = !!u.power, heat = u.func === 'heat';
  card.classList.toggle('is-off', !on);
  const key = `${on}${u.func}`, first = !mainKey;
  if (mainKey && mainKey !== key) { pop(R(card, 'tile'), 1.18); if (mainKey.startsWith('true') !== on) pop($i('fan-img'), 0.95); }   // a new function, or the fan switching on or off
  mainKey = key;
  setVar(R(card, 'tile'), '--t', on ? fn.color : '#8e8e93');
  setIcon(R(card, 'tile').firstElementChild, fn.icon);
  setSwitch(R(card, 'sw'), on);
  setText(R(card, 'name'), u.name);
  // Heating sets its own airflow, so its line leaves the speed out (it would only crowd the line)
  const parts = heat ? [`Heating to ${u.target}°`] : [fn.verb, u.mode === 'manual' ? '' : md.label, u.fanSpeed ? `speed ${u.fanSpeed}` : ''];
  const cap = u.connecting ? 'Connecting…' : !u.online ? (u.linkMessage ? `Offline · ${u.linkMessage}` : 'Offline')
    : !on ? 'Off' : [...parts, u.oscillation ? `Oscillating ${u.oscillation}°` : ''].filter(Boolean).join(' · ');
  setText(R(card, 'cap'), demo ? `Demo · ${cap}` : cap);
  // Heating: the remote's − / + set the temperature. Fan and Circulation: ten speed buttons (a tap picks Manual at that speed)
  swapCtl(heat, !first && LG.screen === 'home');
  setNum(R(card, 'target'), `${u.target ?? '—'}<span class="deg">°</span>`, true);
  card.querySelector('[data-tstep="-1"]').disabled = u.target <= 1;
  card.querySelector('[data-tstep="1"]').disabled = u.target >= 37;
  const manual = u.mode === 'manual', sp = on ? shownSpeed(u) : 0;
  setNum(R(card, 'spdbig'), sp ? String(sp) : '—');
  setText(R(card, 'spdcap'), !on ? 'Off' : manual ? 'Speed' : u.mode === 'auto' ? 'Auto speed' : u.mode === 'sleep' ? 'Sleep · quietest' : 'Turbo · top speed');
  if (!spdDrag) renderTrack(sp, on && !manual);
  card.querySelector('[data-sstep="-1"]').disabled = on && manual && sp <= 1;
  card.querySelector('[data-sstep="1"]').disabled = on && sp >= 10;
  setText(R(card, 'tsub'), [u.indoorTemp != null ? `Room ${t1(u.indoorTemp)}` : '', u.humidity != null ? `${u.humidity}% RH` : '', on && u.powerW != null ? watts(u.powerW) : ''].filter(Boolean).join(' · ') || '—');
  $$('[data-setfunc]', card).forEach((b) => b.classList.toggle('is-active', b.dataset.setfunc === u.func));
  $$('[data-setmode]', card).forEach((b) => b.classList.toggle('is-active', b.dataset.setmode === u.mode));
  setText(R(card, 'funcv'), fn.label);
  setText(R(card, 'modev'), u.mode === 'manual' && u.speed ? `Manual · ${u.speed}` : md.label);
  $$('[data-osc]', card).forEach((b) => b.classList.toggle('is-active', Number(b.dataset.osc) === Number(u.oscillation || 0)));
  setText(R(card, 'oscv'), oscText(u.oscillation));
  const opt = (k) => card.querySelector(`[data-opt="${k}"]`);
  const lt = card.querySelector('[data-light]');
  lt.classList.toggle('is-active', !!u.light);
  setText(R(card, 'lightv'), u.light ? `Light ${u.light / 10}` : 'Light Off');
  lt.querySelector('select').value = String(u.light || 0);
  const bp = card.querySelector('[data-beep]');
  bp.classList.toggle('is-active', !!u.beep);
  setText(R(card, 'beepv'), u.beep ? 'Beep On' : 'Beep Off');
  setIcon(bp.querySelector('[data-icon], svg') || bp.firstElementChild, u.beep ? 'sound' : 'silent');
  bp.querySelector('select').value = u.beep ? '1' : '0';
  opt('childLock').classList.toggle('is-active', !!u.childLock);
  setIcon(opt('childLock').querySelector('[data-icon], svg') || opt('childLock').firstElementChild, u.childLock ? 'lock' : 'unlock');
  renderTimers();
  FanViz.update(u, slot);
  setMood(moodNow());
  renderQuick();
}

function renderUnit(slot) {
  if (!S.units[slot]) return;
  renderUnitRows();
  updateBadge();
  if (slot === S.sel) { renderConn(); renderMain(); if (LG.screen === 'history') renderClimate(); if (LG.screen === 'filters') renderFilters(U(slot)); }
  if (LG.screen === 'unit' && unitScreenSlot === slot) { renderStatus(slot); renderUnitScreen(); }
}

/* the fan picker in the header: one button, a native menu of every fan */
function unitSub(u) {
  if (!u.online) return linkOf(u)[0];
  const fn = FUNC[u.func] || FUNC.fan;
  return `${u.power ? (u.func === 'heat' ? `Heating · ${u.target}°` : `${fn.label} · ${u.mode === 'manual' ? `speed ${u.speed}` : (FMODE[u.mode] || FMODE.auto).label}`) : 'Off'}${u.indoorTemp != null ? ` · Room ${t1(u.indoorTemp)}` : ''}`;
}
function renderUnitPicker() {
  const sel = $i('unit-sel');
  const opts = SLOTS.map((s) => `<option value="${s}">${esc(nm(s))}</option>`).join('');
  setHTML(sel, opts);
  if (sel.value !== S.sel) sel.value = S.sel;
  setText($i('status-text'), S.units[S.sel] ? nm(S.sel) : 'Connecting…');
  html.classList.toggle('one-fan', SLOTS.length < 2);   // one fan: nothing to pick, so no picker
}

function stRow(col, key, value, cls = '', sub = null, hidden = false) {
  const r = col.querySelector(`[data-st="${key}"]`);
  r.classList.toggle('hidden', hidden);
  const v = r.querySelector('[data-v]');
  if (typeof value === 'string' && value.startsWith('<')) setHTML(v, value); else setText(v, value);
  setClass(v, `row-value tnum ${cls}`.trim());
  const s = r.querySelector('[data-sub]');
  s.classList.toggle('hidden', !sub);
  if (sub) setText(s, sub);
}

function renderStatus(slot) {
  const u = U(slot);
  const col = $(`#unit-status [data-unit="${slot}"]`);
  if (!u || !col) return;
  stRow(col, 'indoor', t1(u.indoorTemp), '', u.indoorSource === 'sensor' ? 'From the room sensor' : null);
  stRow(col, 'humidity', u.humidity != null ? `${u.humidity}%` : 'Not reported', '', u.humiditySource === 'sensor' ? 'From the room sensor' : null);
  stRow(col, 'pm25', u.pm25 != null ? `${u.pm25} µg/m³` : 'Not reported', u.pm25 > 35 ? 'warn' : '', u.pm25 != null ? pmWord(u.pm25) : null);
  stRow(col, 'allergen', u.allergen != null ? `${u.allergen} / 12` : 'Not reported', u.allergen > 6 ? 'warn' : '');
  stRow(col, 'gas', u.gas != null ? `Level ${u.gas}` : 'Not reported', u.gas > 2 ? 'warn' : '');
  stRow(col, 'outdoor', u.outdoorTemp != null ? t1(u.outdoorTemp) : 'Set your town', '', u.outdoorTemp != null ? `From the weather${S.wx && S.wx.place ? ` · ${S.wx.place.split(',')[0]}` : ''}` : null);
  const fn = FUNC[u.func] || FUNC.fan;
  stRow(col, 'mode', u.power ? `${fn.label} · ${(FMODE[u.mode] || FMODE.auto).label}${u.func === 'heat' ? ` · ${u.target}°` : ''}` : 'Off');
  stRow(col, 'speed', u.power && u.fanSpeed ? `Speed ${u.fanSpeed}` : '—', '', u.func === 'heat' && u.power ? 'In Heating the fan sets its own airflow' : null);
  stRow(col, 'power', watts(u.powerW), '', 'Estimated from what the fan is doing');
  stRow(col, 'today', `${kwh(u.todayKwh)} · ${money(u.todayCost)}`);
  stRow(col, 'timer', u.timer ? (u.timerEndsAt ? `Off in ${countdown(u.timerEndsAt - Date.now())}` : `Off after ${durText(u.timer)}`) : 'Off');
  const F = u.filters || {}, fc = F.clean || {}, fr = F.replace || {};
  stRow(col, 'fclean', fc.pct == null ? 'Not reported' : `${fc.pct}%`, due(fc) ? 'warn' : 'ok', fc.hoursLeft != null ? `Clean in about ${hoursText(fc.hoursLeft)} of use` : null);
  stRow(col, 'freplace', fr.pct == null ? 'Not reported' : `${fr.pct}%`, due(fr) ? 'warn' : 'ok', fr.hoursLeft != null ? `Replace in about ${hoursText(fr.hoursLeft)} of use` : null);
  const [link, dot, cls] = linkOf(u);
  stRow(col, 'online', `<span class="dot ${dot}"></span>${link}`, cls, u.online ? (u.backend === 'mock' ? 'Demo' : 'On your network') : u.connecting ? null : u.linkMessage || null);
  stRow(col, 'rssi', u.rssi != null ? `${u.rssi} dBm` : '—', u.rssi != null && u.rssi < -75 ? 'warn' : '', rssiWord(u.rssi));
  stRow(col, 'error', u.errorCode ? `${u.errorCode}${u.errorCode === 'E1' ? ' · motor' : u.errorCode === 'E6' ? ' · heater' : ''}` : 'None', u.errorCode ? 'bad' : 'ok');
  stRow(col, 'seen', ago(u.lastSeen));
  setText(R(col, 'pfoot'), u.device && (u.device.model || u.device.id) ? [u.device.model, u.device.firmware ? `firmware ${u.device.firmware}` : '', u.device.wifi].filter(Boolean).join(' · ') : '');
  const alerts = [];
  if (!u.online && !u.connecting) alerts.push(['warn', '#ff453a', 'Fan offline', u.linkMessage || 'No answer from the fan — is it plugged in and on the Wi-Fi?']);
  if (u.errorCode) alerts.push(['warn', '#ff453a', `Error ${u.errorCode}`, u.errorCode === 'E1' ? 'The fan reports a motor fault' : u.errorCode === 'E6' ? 'The fan reports a heater fault' : 'Reported by the fan']);
  if (due(fc)) alerts.push(['filter', '#ff9f0a', 'Clean the filter', 'The fan is asking for a filter clean']);
  if (due(fr)) alerts.push(['filter', '#ff9f0a', 'Replace the filter', 'The filter is near the end of its life (FYM860)']);
  if (u.rssi != null && u.rssi < -78) alerts.push(['wifi', '#ff9f0a', 'Weak Wi-Fi signal', `${u.rssi} dBm`]);
  R(col, 'alerts').classList.toggle('hidden', !alerts.length);
  setHTML(R(col, 'alertlist'), alerts.map(([ic, c, l, s2]) => `<div class="row static"><span class="row-lead"><span class="tile" style="--t:${c}">${svg(ic)}</span><span class="row-text"><span class="row-label">${esc(l)}</span><span class="row-sub">${esc(s2)}</span></span></span></div>`).join(''));
}
const hoursText = (h) => (h >= 48 ? `${Math.round(h / 24)} days` : `${Math.round(h)} hours`);
const pmWord = (v) => (v <= 12 ? 'Good' : v <= 35 ? 'Fair' : v <= 55 ? 'Poor' : 'Very poor');
const filterDue = (u) => { const F = (u && u.filters) || {}; return due(F.clean) || due(F.replace); };
const needsCare = (u) => !!(u && ((!u.online && !u.connecting) || u.errorCode || filterDue(u)));

function updateBadge() {
  const bad = SLOTS.some((s) => needsCare(S.units[s]));
  $i('badge-status').classList.toggle('hidden', !bad);
}

/* names shown in many places */
function renderNames() {
  $$('[data-unitname]').forEach((e) => setText(e, nm(e.dataset.unitname)));
  fillUnitSelect();
  renderUnitRows();
  renderUnitPicker();
  renderConnIps();
}
function fillUnitSelect() {   // the schedule editor's fan menu
  const sel = $i('ed-unit'), v = sel.value;
  setHTML(sel, SLOTS.map((s) => `<option value="${s}">${esc(nm(s))}</option>`).join('') + (SLOTS.length > 1 ? '<option value="all">All fans</option>' : ''));
  if (v) sel.value = v;
  if (sel.selectedIndex < 0) sel.selectedIndex = 0;
  mirror(sel);
}
function mirror(sel) { const lbl = sel.closest('.row') && sel.closest('.row').querySelector('.row-value'); if (lbl && sel.selectedIndex >= 0) setText(lbl, sel.options[sel.selectedIndex].text); }

function renderUnitRows() {
  const box = $i('set-units');
  if (!box) return;
  setHTML(box, SLOTS.map((s) => {
    const u = S.units[s] || {};
    const fn = FUNC[u.func] || FUNC.fan;
    const care = needsCare(u);
    return `<button class="row" data-unitset="${s}" data-kw="status rename name fan filter ip"><span class="row-lead grow"><span class="tile" style="--t:${u.power && u.online ? fn.color : '#8e8e93'}">${svg('tower')}</span><span class="row-text"><span class="row-label truncate">${esc(nm(s))}</span><span class="row-sub truncate">${esc(u.slot ? unitSub(u) : '—')}</span></span></span><span class="row-trail">${care ? '<span class="dot red"></span>' : ''}${CHEV}</span></button>`;
  }).join('') + `<button class="row" id="unit-add" data-kw="add new fan"><span class="row-lead"><span class="tile">${svg('plus')}</span><span class="row-label accent">Add Fan</span></span></button>`);
}

/* ------------------------------ which unit the Remote, Usage and History show ------------------------------ */
function setSel(slot) {
  if (!SLOTS.includes(slot)) return;
  S.sel = slot; store('sel', slot);
  renderConn(); renderMain(); loadQuick(true);
  S.en.pick = null; S.cl.pick = null;
  renderEnergy();
  if (LG.screen === 'history') loadClimate(); else S.cl.data = null;
}

/* ------------------------------ connection pill ------------------------------ */
function renderConn() {
  const c = S.conn || {}, u = S.units[S.sel], on = c.state === 'connected', bad = c.state === 'error' || c.state === 'partial';
  const said = bad ? c.message || 'Offline' : on ? 'Connected' : 'Connecting…';
  const [link, dot] = u ? linkOf(u) : ['Connecting…', 'off'];   // the dot is about the fan it stands beside
  setClass($i('status-dot'), `dot ${dot}`.trim());
  setAttr($i('nav-status-pill'), 'title', `${nm(S.sel)}: ${link}`);
  renderUnitPicker();
  setText($i('set-conn-sub'), S.settings && S.settings.demo ? 'Demo Mode is on' : said);
  setText($i('cn-status'), S.settings && S.settings.demo ? 'Demo' : said);
  setClass($i('cn-status'), `row-value truncate ${on ? 'ok' : c.state === 'partial' ? 'warn' : bad ? 'bad' : ''}`.trim());
}

/* ------------------------------ outdoor weather (Open-Meteo) ------------------------------ */
S.wx = null;
async function loadWeather() { try { S.wx = await api('GET', '/api/weather'); renderWeather(); } catch (e) {} }
function renderWeather() {
  const w = S.wx;
  if (!w) return;
  renderWxCard();
  const c = w.current;
  setText($i('set-weather-sub'), w.mode === 'off' ? 'Off' : !w.place ? 'Choose your town' : c ? `${w.place.split(',')[0]} · ${t1(c.temp)} · ${c.text || ''}`.replace(/ · $/, '') : `${w.place.split(',')[0]} · waiting for the first reading`);
  setText($i('wx-now'), c ? `${t1(c.temp)} · ${c.text || 'Now'}` : w.place ? 'No reading yet' : 'No location set');
  setText($i('wx-now-sub'), c ? `${w.place || ''}${c.humidity != null ? ` · ${c.humidity}% humidity outside` : ''} · ${ago(c.at).toLowerCase()}` : w.error ? `Couldn’t reach the weather service: ${w.error}` : w.place ? w.place : 'Search for your town below');
  if (segSetters.wxMode) segSetters.wxMode(w.mode);
  setText($i('wx-mode-foot'), w.mode === 'always' ? 'Always uses the weather for the outdoor temperature, even for units that report their own.'
    : w.mode === 'off' ? 'Outdoor temperature only comes from the units themselves.'
    : 'If Missing fills in the outdoor temperature only for units that don’t report their own.');
}
async function searchPlaces() {
  const q = $i('wx-q').value.trim(), box = $i('wx-results');
  if (q.length < 2) return;
  box.classList.remove('hidden');
  setHTML(box, `<div class="row static"><span class="row-label" style="color:var(--label2)">Searching…</span></div>`);
  try {
    const r = await api('GET', `/api/weather/search?q=${encodeURIComponent(q)}`);
    setHTML(box, r.length ? r.map((p) => `<button class="row" data-place="${esc(JSON.stringify(p))}"><span class="row-lead grow"><span class="tile" style="--t:#30b0c7">${svg('cloud')}</span><span class="row-text"><span class="row-label truncate">${esc(p.name)}</span><span class="row-sub truncate">${esc(p.region)}</span></span></span><span class="row-trail">${CHEV}</span></button>`).join('')
      : `<div class="row static"><span class="row-label" style="color:var(--label2)">Nothing found for “${esc(q)}”. Try the nearest town.</span></div>`);
  } catch (e) { box.classList.add('hidden'); fail(e); }
}
async function savePlace(p) {
  try {
    S.settings = await api('PUT', '/api/settings', { weather: { lat: p.lat, lon: p.lon, place: [p.name, p.region.split(',')[0]].filter(Boolean).join(', '), mode: S.wx && S.wx.mode === 'off' ? 'fallback' : (S.wx && S.wx.mode) || 'fallback' } });
    $i('wx-results').classList.add('hidden'); $i('wx-q').value = '';
    LG.toast(`Weather for ${p.name}`, 'ok');
    loadWeather(); refreshAllUnits();
  } catch (e) { fail(e); }
}

/* ------------------------------ Home: weather card ------------------------------ */
function wxIcon(code, day = true) {
  const c = Number(code);
  const [ic, col] = c <= 1 ? (day ? ['sun', '#ffb800'] : ['moon', '#8e9bff']) : c === 2 ? (day ? ['cloudsun', '#ff9f0a'] : ['cloud', '#9aa1ad']) : c === 3 ? ['cloud', '#9aa1ad']
    : c <= 48 ? ['fog', '#9aa1ad'] : c <= 67 || (c >= 80 && c <= 82) ? ['rain', '#3d9bff'] : c <= 77 || c <= 86 ? ['snow', '#5ac8fa'] : ['storm', '#bf5af2'];
  return `<span class="wxi" style="color:${col};display:inline-flex">${svg(ic)}</span>`;
}
function renderWxCard() {
  renderOutdoor();
  const box = $i('wxc-body'); if (!box) return;
  const w = S.wx, c = w && w.current, fc = w && w.forecast;
  setText($i('wxc-place'), w && w.place ? `Weather · ${w.place.split(',')[0]}` : 'Weather');
  if (!w || !w.place) {
    setHTML(box, `<div class="wxc-empty">Set your town to see the weather and the forecast here.<br><button class="tint-btn chip" data-push="weather">Choose Town</button></div>`);
    return;
  }
  if (!c || !fc) { setHTML(box, `<div class="wxc-empty">${w.error ? `Couldn’t reach the weather service. It will try again shortly.` : 'Getting the forecast…'}</div>`); return; }
  const today = fc.days[0] || {};
  const r = (v) => (v == null ? '—' : `${Math.round(v)}°`);
  const now = `<div class="wxc-now">${wxIcon(c.code, c.day)}<span class="wxc-temp tnum">${r(c.temp)}</span><span class="wxc-text"><span class="l1 truncate">${esc(c.text || '')}</span><span class="l2">H ${r(today.hi)} · L ${r(today.lo)}${c.humidity != null ? ` · ${c.humidity}% humidity` : ''}</span></span></div>`;
  const hrs = fc.hours.filter((_, i) => i % 2 === 0).slice(0, 6).map((h, i) => `<div class="wxc-h"><span>${i === 0 ? 'Now' : esc(h.time.slice(11, 13))}</span>${wxIcon(h.code, h.day)}<span class="t tnum">${r(i === 0 ? c.temp : h.temp)}</span><span class="r">${h.rain >= 20 ? `${h.rain}%` : ''}</span></div>`).join('');
  const days = fc.days.slice(0, 5), lo = Math.min(...days.map((d) => d.lo)), hi = Math.max(...days.map((d) => d.hi)), span = Math.max(1, hi - lo);
  const dname = (iso, i) => { if (i === 0) return 'Today'; const [y, m, d] = iso.split('-').map(Number); return DOW[new Date(y, m - 1, d).getDay()]; };
  const rows = days.map((d, i) => `<div class="wxc-d"><span>${dname(d.date, i)}</span>${wxIcon(d.code)}<span class="rp">${d.rain >= 20 ? `${d.rain}%` : ''}</span><span class="lo tnum">${r(d.lo)}</span><span class="wxc-bar"><i style="left:${((d.lo - lo) / span) * 100}%;right:${100 - ((d.hi - lo) / span) * 100}%"></i></span><span class="tnum">${r(d.hi)}</span></div>`).join('');
  setHTML(box, now + `<div class="wxc-hours">${hrs}</div><div class="wxc-days">${rows}</div>`);
}

/* ------------------------------ room sensors (any Home Assistant sensor, e.g. Tuya) ------------------------------ */
S.rs = null; let rsList = [];
async function loadSensors() { try { S.rs = await api('GET', '/api/sensors'); renderSensorsSub(); if (LG.screen === 'sensors') renderSensorUnits(); } catch (e) {} }
function renderSensorsSub() {
  const st = S.settings, n = SLOTS.reduce((a, s) => a + ['roomTemp', 'roomHumidity'].filter((k) => ((st && st.units[s]) || {})[k]).length, 0);
  setText($i('set-sensors-sub'), n ? `${n} sensor${n === 1 ? '' : 's'} from Home Assistant${S.rs && S.rs.error ? ' · check connection' : ''}` : 'Use a Tuya or other sensor from Home Assistant');
}
function openSensors() {
  const st = S.settings;
  $i('rs-url').value = (st && st.ha.url) || '';
  $i('rs-token').value = ''; $i('rs-token').placeholder = st && st.ha.tokenSet ? 'Saved — leave blank to keep' : 'Token';
  renderSensorUnits(); loadSensors();
  if (st && st.ha.url && st.ha.tokenSet && !rsList.length) findSensors(true);
}
function renderSensorUnits() {
  const st = S.settings; if (!st) return;
  const opts = (kind, cur) => {
    const list = rsList.filter((x) => x.kind === kind);
    if (cur && !list.some((x) => x.id === cur)) list.unshift({ id: cur, name: cur, value: '', unit: '' });
    return `<option value="">The unit’s own reading</option>${list.map((x) => `<option value="${esc(x.id)}"${x.id === cur ? ' selected' : ''}>${esc(x.name)}${x.value !== '' ? ` (${esc(x.value)}${esc(x.unit)})` : ''}</option>`).join('')}`;
  };
  const now = (slot) => {
    const r = (S.rs && S.rs.units[slot]) || {}, p = [];
    if (r.roomTemp && r.roomTemp.v != null) p.push(`${t1(r.roomTemp.unit && /F/.test(r.roomTemp.unit) ? (r.roomTemp.v - 32) * 5 / 9 : r.roomTemp.v)}`);
    if (r.roomHumidity && r.roomHumidity.v != null) p.push(`${Math.round(r.roomHumidity.v)}% humidity`);
    return p.length ? `Now ${p.join(' · ')} from the sensor` : '';
  };
  const html = SLOTS.map((s) => {
    const u = st.units[s] || {};
    return `<div><div class="section-label"><span>${esc(nm(s))}</span></div><div class="card overflow-hidden iconed">
      <label class="row"><span class="row-lead grow"><span class="tile" style="--t:#ff9f0a">${svg('thermo')}</span><span class="row-text"><span class="row-label">Temperature</span><span class="row-sub truncate" data-rsv></span></span></span><span class="row-trail">${UPDOWN}</span><select class="native-select" data-rs="${s}.roomTemp">${opts('temp', u.roomTemp)}</select></label>
      <label class="row"><span class="row-lead grow"><span class="tile" style="--t:#0a84ff">${svg('drop')}</span><span class="row-text"><span class="row-label">Humidity</span><span class="row-sub truncate" data-rsv></span></span></span><span class="row-trail">${UPDOWN}</span><select class="native-select" data-rs="${s}.roomHumidity">${opts('hum', u.roomHumidity)}</select></label>
    </div><div class="section-foot">${esc(now(s)) || (u.roomTemp || u.roomHumidity ? 'Waiting for the first reading' : 'Using the unit’s own sensor.')}</div></div>`;
  }).join('');
  setHTML($i('rs-units'), html);
  $$('[data-rs]').forEach(showSensor);
}
const showSensor = (sel) => setText(sel.closest('.row').querySelector('[data-rsv]'), sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].text : '');
async function findSensors(quiet) {
  const btn = $i('rs-find'); btn.disabled = true; setText(btn.lastChild, 'Finding…');
  try {
    const r = await api('POST', '/api/sensors/list', { url: $i('rs-url').value.trim(), token: $i('rs-token').value.trim() });
    rsList = r.sensors || r;
    const moved = r.url && r.url !== $i('rs-url').value.trim();
    if (moved) $i('rs-url').value = r.url;
    renderSensorUnits();
    const found = `${rsList.filter((x) => x.kind === 'temp').length} temperature and ${rsList.filter((x) => x.kind === 'hum').length} humidity sensors`;
    if (!quiet || moved) LG.toast(moved ? `Home Assistant is at ${r.url} · found ${found}. Tap Save Sensors to keep it.` : `Found ${found}`, 'ok');
  } catch (e) { if (!quiet) fail(e); }
  btn.disabled = false; setText(btn.lastChild, 'Find Sensors');
}
async function saveSensors() {
  const units = {};
  $$('[data-rs]').forEach((sel) => { const [s, k] = sel.dataset.rs.split('.'); (units[s] = units[s] || {})[k] = sel.value; });
  const ha = { url: $i('rs-url').value.trim() }; if ($i('rs-token').value.trim()) ha.token = $i('rs-token').value.trim();
  try {
    S.settings = await api('PUT', '/api/settings', { ha, units });
    LG.toast('Sensors saved', 'ok');
    $i('rs-token').value = ''; $i('rs-token').placeholder = S.settings.ha.tokenSet ? 'Saved — leave blank to keep' : 'Token';
    loadSensors(); refreshAllUnits(); renderSensorsSub();
  } catch (e) { fail(e); }
}

/* ------------------------------ schedules & history ------------------------------ */
/* Timers for the fan on the Remote. Off Timer is the fan's own (as on its remote: 30 minutes, 1, 4 or 8 hours), so it
   works even if the server is down; On Timer runs on the server. Tap a button, pick how long; tap again to cancel. */
const TIMER_MINS = [30, 60, 90, 120, 180, 240, 300, 360, 480, 600, 720];
const durText = (m) => (m < 60 ? `${m} min` : `${+(m / 60).toFixed(1)} hour${m === 60 ? '' : 's'}`);
function timerOf(slot, on) { return S.timers.filter((t) => t.unit === slot && (t.action.power !== false) === on).sort((a, b) => a.run_at - b.run_at)[0]; }
const shortLeft = (ms) => countdown(ms).replace(/ h /, 'h ').replace(/ min$/, 'm').replace(/ h$/, 'h');
function renderTimers() {
  const card = $i('c-main'), slot = S.sel, u = U(slot);
  if (!card || !u) return;
  const parts = [];
  // the fan's own off timer
  const offBtn = card.querySelector('[data-timer="off"]');
  offBtn.classList.toggle('is-active', !!u.timer);
  setText(R(card, 'toff'), u.timer ? `Off ${u.timerEndsAt ? shortLeft(u.timerEndsAt - Date.now()) : durText(u.timer)}` : 'Off Timer');
  if (u.timer && u.timerEndsAt) parts.push(`Off at ${hm(u.timerEndsAt)}`);
  setHTML(offBtn.querySelector('select'), `<option value="" disabled selected>${u.power ? 'Turn off in…' : 'Turns off after…'}</option>${u.timer ? '<option value="cancel">Cancel timer</option>' : ''}${FAN_TIMERS.map((m) => `<option value="${m}">${durText(m)}</option>`).join('')}`);
  // the server's on timer
  const onBtn = card.querySelector('[data-timer="on"]'), t = timerOf(slot, true);
  onBtn.classList.toggle('is-active', !!t);
  setText(R(card, 'ton'), t ? `On ${shortLeft(t.run_at - Date.now())}` : 'On Timer');
  if (t) parts.unshift(`On at ${hm(t.run_at)}`);
  setHTML(onBtn.querySelector('select'), `<option value="" disabled selected>Turn on in…</option>${t ? '<option value="cancel">Cancel timer</option>' : ''}${TIMER_MINS.map((m) => `<option value="${m}">${durText(m)}</option>`).join('')}`);
  setText(R(card, 'timerv'), parts.join(' · '));
}

function renderSchedules() {
  const list = S.schedules;
  setHTML($i('sched-list'), list.length ? list.map((s) => {
    const on = s.action.power !== false;
    return `<div class="row" role="button" tabindex="0" data-sched="${s.id}" data-kw="schedule ${esc(s.name)}">
      <span class="row-lead grow"><span class="tile" style="--t:${on ? (FUNC[s.action.func] || { color: '#30d158' }).color : '#8e8e93'}">${svg(on ? (FUNC[s.action.func] || { icon: 'power' }).icon : 'power')}</span>
      <span class="row-text"><span class="row-label">${s.time} · ${esc(daysText(s.days))}</span><span class="row-sub">${s.name ? `${esc(s.name)} — ` : ''}${esc(unitName(s.unit))} → ${esc(actionText(s.action))}</span></span></span>
      <span class="row-trail"><button class="sw-btn" data-schedtoggle="${s.id}" aria-label="Enabled"><span class="switch" role="switch" aria-checked="${s.enabled}"><span class="knob"></span></span></button>${CHEV}</span></div>`;
  }).join('') : `<div class="row static"><span class="row-lead"><span class="tile" style="--t:#8e8e93">${svg('calendar')}</span><span class="row-text"><span class="row-label" style="color:var(--label2)">No schedules yet</span><span class="row-sub">Tap Add, e.g. weekdays 06:30 → Heating 21°</span></span></span></div>`);
  setText($i('sched-foot'), `Schedules run on the server in its time zone (${S.server.tz || '—'}), so they work with this page closed.`);
}

const SRC = { user: ['hand', '#0a84ff'], schedule: ['calendar', '#bf5af2'], timer: ['timer', '#ff9f0a'], system: ['gear', '#8e8e93'] };
function renderHistory() {
  const list = S.log.slice(0, 8);
  setHTML($i('history-list'), list.length ? list.map((e) => {
    const [ic, c] = SRC[e.source] || SRC.system;
    return `<div class="row static"><span class="row-lead grow"><span class="tile" style="--t:${c}">${svg(ic)}</span><span class="row-text"><span class="row-label log-text">${esc(e.text)}</span><span class="row-sub truncate">${e.unit ? esc(nm(e.unit)) + ' · ' : ''}${esc(ago(e.ts))}</span></span></span></div>`;
  }).join('') : `<div class="row static"><span class="row-label" style="color:var(--label2)">Nothing yet</span></div>`);
}

/* ------------------------------ energy ------------------------------ */
function renderSummary() {
  const s = S.summary, u = S.sel, z = { kwh: 0, cost: 0 };
  if (!s) return;
  const td = s.today[u] || z, mo = s.month[u] || z, al = s.all[u] || z;
  setText($i('sum-today'), money(td.cost));
  setText($i('sum-today-sub'), kwh(td.kwh));
  setText($i('sum-month'), money(mo.cost));
  setText($i('sum-month-sub'), kwh(mo.kwh));
  setHTML($i('sum-all'), `${kwh(al.kwh, false)}<small class="stat-unit"> kWh</small>`);
  const since = s.all.since ? new Date(s.all.since) : null;
  setText($i('sum-all-sub'), since ? `since ${since.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}` : 'No data yet');
}

function rateText() {
  const st = S.settings;
  if (!st) return '—';
  return st.tariff === 'tou' ? `${money(st.peakRate, 3)} peak · ${money(st.offPeakRate, 3)} off-peak` : `${money(st.flatRate, 3)} per kWh`;
}

async function loadEnergy() {
  const e = S.en;
  try {
    const d = await ask(`/api/energy?view=${e.view}${e.date ? `&date=${e.date}` : ''}`);
    e.data = d; e.date = d.date;
    if (e.pick != null && e.pick >= d.labels.length) e.pick = null;
    LG.whenIdle(renderEnergy);
  } catch (err) { fail(err); }
}

function niceStep(max, n = 4) {
  const raw = max / n;
  const mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}
function barPath(x, y, w, h, r) {
  if (h <= 0 || w <= 0) return '';
  r = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/* bar chart of the selected unit's energy (or cost) */
function chartSVG(d, w, h) {
  const e = S.en, metric = e.metric;
  const v1 = d.units[S.sel][metric], n = d.labels.length;
  const max = Math.max(0, ...v1);
  const step = niceStep(max || (metric === 'cost' ? 0.2 : 0.4));
  const top = step * Math.max(1, Math.ceil((max || step) / step));
  const dp = Math.min(3, (String(+step.toPrecision(3)).split('.')[1] || '').length);
  const fmt = (v) => (metric === 'cost' ? money(v, Math.max(dp, step < 1 ? 2 : 0)) : fixed(v, dp));
  const pad = { l: Math.max(30, fmt(top).length * 6.6 + 8), r: 4, t: 8, b: 22 };
  const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b, base = pad.t + ph;
  const slot = pw / n, gap = Math.max(2, Math.min(slot * 0.3, 14)), bw = slot - gap;
  const y = (v) => pad.t + ph - (v / top) * ph;
  let s = '';
  for (let v = 0; v <= top + 1e-9; v += step) {
    const yy = Math.round(y(v)) + 0.5;
    if (v > 0) s += `<line class="grid" x1="${pad.l}" x2="${w - pad.r}" y1="${yy}" y2="${yy}"/>`;
    s += `<text x="${pad.l - 6}" y="${yy + 3.5}" text-anchor="end">${esc(fmt(v))}</text>`;
  }
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(pw / (d.view === 'month' ? 22 : 30)))));
  for (let i = 0; i < n; i++) {
    const x = pad.l + i * slot + gap / 2;
    const dim = e.pick != null && e.pick !== i ? ' dim' : '';
    if (!d.future[i]) s += `<path class="u1${dim}" d="${barPath(x, y(v1[i]), bw, base - y(v1[i]), 4)}"/>`;
    const show = d.view === 'month' ? (i === 0 || (i + 1) % 5 === 0) : i % every === 0;
    if (show) s += `<text x="${pad.l + i * slot + slot / 2}" y="${h - 6}" text-anchor="middle">${esc(d.labels[i])}</text>`;
    s += `<rect class="hit" data-i="${i}" x="${pad.l + i * slot}" y="${pad.t}" width="${slot}" height="${ph + pad.b}"/>`;
  }
  s += `<line class="base" x1="${pad.l}" x2="${w - pad.r}" y1="${base + 0.5}" y2="${base + 0.5}"/>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${s}</svg>`;
}

function renderEnergy() {
  const e = S.en, d = e.data, u = S.sel;
  renderSummary();
  setText($i('en-tariff-sub'), rateText());
  setAttr($i('en-export'), 'href', `/api/energy/export.csv?unit=${u}`);
  if (!d) return;
  if (!d.units[u]) { e.data = null; if (LG.screen === 'energy') loadEnergy(); return; }
  segSetters.enView(e.view); segSetters.enMetric(e.metric);
  const T = d.units[u];
  setText($i('en-title'), d.title);
  setText($i('en-total'), `${kwh(T.totalKwh)} · ${money(T.totalCost)}`);
  $i('en-next').disabled = !d.canNext;
  const box = $i('en-chart');
  box.classList.toggle('hidden', e.table);
  $i('en-table').classList.toggle('hidden', !e.table);
  const w = Math.round(box.clientWidth || $i('en-card').clientWidth - 32);
  if (!e.table && w > 50) setHTML(box, chartSVG(d, w, box.clientHeight || 210));
  if (e.table) {
    setHTML($i('en-table'), `<table class="en-table"><thead><tr><th>${d.view === 'day' ? 'Hour' : d.view === 'year' ? 'Month' : 'Day'}</th><th>kWh</th><th>Cost</th></tr></thead><tbody>${d.labels.map((l, i) => d.future[i] ? '' : `<tr><td>${esc(d.long[i])}</td><td>${kwh(T.kwh[i], false)}</td><td>${money(T.cost[i])}</td></tr>`).join('')}</tbody></table>`);
  }
  if (e.pick != null && !d.future[e.pick]) {
    const i = e.pick;
    setHTML($i('en-read'), `<b>${esc(d.long[i])}</b><br>${kwh(T.kwh[i])} · ${money(T.cost[i])}`);
  } else setHTML($i('en-read'), `Tap a bar for details<br>&nbsp;`);
  setHTML($i('en-legend'), `<span class="key" style="--c:var(--u1)"><i></i><span class="truncate">${esc(nm(u))}</span><b>${e.metric === 'cost' ? money(T.totalCost) : kwh(T.totalKwh)}</b></span><button class="chip${e.table ? ' is-active' : ''}" id="en-tablebtn">${e.table ? 'Chart' : 'Table'}</button>`);
  const days = Math.max(1, d.days);
  setText($i('en-break-label'), d.title);
  const rows = [['chart', '#0a84ff', 'Energy used', kwh(T.totalKwh)], ['coin', '#30d158', 'Cost', money(T.totalCost)], ['clock', '#ff9f0a', d.view === 'day' ? 'Per hour on average' : 'Per day on average', d.view === 'day' ? kwh(T.totalKwh / 24) : `${kwh(T.totalKwh / days)} · ${money(T.totalCost / days)}`]];
  if (d.tariff === 'tou') rows.push(['moon', '#5e5ce6', 'Off-peak / peak', `${kwh(T.offPeakKwh)} / ${kwh(T.totalKwh - T.offPeakKwh)}`]);
  setHTML($i('en-breakdown'), rows.map(([ic, c, l, val]) => `<div class="row static"><span class="row-lead"><span class="tile" style="--t:${c}">${svg(ic)}</span><span class="row-label">${esc(l)}</span></span><span class="row-value tnum">${esc(val)}</span></div>`).join(''));
  setText($i('en-foot'), 'Cost uses the rate in force when the energy was used. Philips fans don’t report their power, so use is estimated from what the fan is doing (heater and speed). Change the figures under Rates.');
}

/* ------------------------------ Home: quick-view cards (Room Now, Energy Today) ------------------------------ */
const Q = { en: null, cl: null, t: 0 };
async function loadQuick(force) {
  if (!force && Date.now() - Q.t < 50e3 && Q.cl && Q.cl.unit === S.sel) { renderQuick(); return; }
  Q.t = Date.now();
  try {
    const [en, cl] = await Promise.all([ask('/api/energy?view=day'), ask(`/api/climate?unit=${S.sel}&view=day`)]);
    Object.assign(Q, { en, cl });
    LG.whenIdle(renderQuick);
  } catch (e) {}
}
/* Air Now: the fan's own readings, big, with what they mean and the filters */
const AQ_COL = ['#30d158', '#64d2ff', '#ffd60a', '#ff9f0a', '#ff453a'];
function pmLevel(v) { return v == null ? null : v <= 12 ? 0 : v <= 25 ? 1 : v <= 35 ? 2 : v <= 55 ? 3 : 4; }
const LEVEL_WORD = ['Excellent', 'Good', 'Fair', 'Poor', 'Very poor'];
function renderAirNow(u) {
  const box = $i('c-air'); if (!box) return;
  const lv = pmLevel(u.pm25), allergenHigh = u.allergen != null && u.allergen > 6, gasHigh = u.gas != null && u.gas >= 3;
  const level = lv == null ? null : Math.max(lv, allergenHigh ? 3 : u.allergen > 3 ? 2 : 0, gasHigh ? 2 : 0);
  setVar(box, '--aq', level == null ? '#8e8e93' : AQ_COL[level]);
  setText(R(box, 'word'), u.connecting ? 'Connecting…' : !u.online ? 'Offline' : level == null ? '—' : `${LEVEL_WORD[level]}${u.power ? ' · purifying' : ''}`);
  const why = [];
  if (u.pm25 != null) why.push(`PM2.5 ${pmWord(u.pm25).toLowerCase()}`);
  if (u.allergen != null) why.push(`allergens ${u.allergen <= 3 ? 'low' : u.allergen <= 6 ? 'moderate' : 'high'}`);
  if (u.gas != null) why.push(`gas ${u.gas <= 1 ? 'low' : u.gas <= 2 ? 'fair' : 'high'}`);
  setText(R(box, 'sub'), u.connecting ? '' : !u.online ? (u.linkMessage || '') : `${why.join(' · ')}`.replace(/^./, (c) => c.toUpperCase()) || '—');
  setText(R(box, 'pm'), u.pm25 == null ? '—' : String(u.pm25));
  setVar(R(box, 'mark'), '--x', String(u.pm25 == null ? 0 : Math.min(1, u.pm25 / 75)));
  const set = (k, v) => setText(box.querySelector(`[data-aq="${k}"] [data-v]`), v);
  set('allergen', u.allergen == null ? '—' : `${u.allergen}`);
  set('gas', u.gas == null ? '—' : `L${u.gas}`);
  set('hum', u.humidity == null ? '—' : `${u.humidity}%`);
  set('temp', t1(u.indoorTemp));
  renderFilters(u);
}
/* the filter rings, on Air Now and on the Filters screen */
function renderFilters(u) {
  const F = u.filters || {};
  $$('[data-flt]').forEach((el) => {
    const k = el.dataset.flt, f = F[k] || {};
    setText(el.querySelector('[data-v]'), f.pct == null ? '—' : `${f.pct}%`);
    setVar(el, '--p', String(f.pct == null ? 0 : f.pct / 100));
    el.classList.toggle('due', due(f));
    setText(el.querySelector('[data-s]'), f.pct == null ? 'Not reported' : due(f) ? (k === 'clean' ? 'Clean it now' : 'Replace it now (FYM860)') : `About ${hoursText(f.hoursLeft)} of use left`);
    const h = el.querySelector('[data-hrs]');
    if (h) setText(h, f.hours ? `${Math.round(f.hoursLeft ?? 0)} of ${f.hours} hours` : '');
  });
}
/* Reset a filter, as the Air+ app does: tap, then tap again to confirm */
async function resetFilter(btn) {
  const k = btn.dataset.freset, slot = S.sel;
  try {
    S.units[slot] = await deliver(slot, { filterReset: k });
    renderUnit(slot);
    const f = (S.units[slot].filters || {})[k] || {};
    LG.toast(k === 'clean' ? `Cleaning reminder reset: next clean in about ${hoursText(f.hours || 720)} of use` : `Filter life reset: about ${hoursText(f.hours || 14400)} of use`, 'ok');
  } catch (e) { fail(e); }
}
/* Outdoor Air: Open-Meteo for the weather's town — the European AQI, pollutants, pollen, the next 24 hours */
const EAQI_COL = (v) => (v == null ? '#8e8e93' : v <= 20 ? '#30d158' : v <= 40 ? '#64d2ff' : v <= 60 ? '#ffd60a' : v <= 80 ? '#ff9f0a' : v <= 100 ? '#ff453a' : '#bf5af2');
function renderOutdoor() {
  const box = $i('c-out'); if (!box) return;
  const w = S.wx, a = w && w.air, u = U(S.sel) || {};
  setText(R(box, 'place'), a && a.place && !a.demo ? `Outdoor Air · ${a.place.split(',')[0]}` : a && a.demo ? 'Outdoor Air · demo' : 'Outdoor Air');
  if (!a) {
    setHTML(R(box, 'body'), `<div class="wxc-empty">${w && w.place ? (w.airError ? 'Couldn’t reach the air-quality service. It will try again shortly.' : 'Getting the outdoor air quality…') : 'Set your town to see the air quality outside, next to yours indoors.'}${w && w.place ? '' : '<br><button class="tint-btn chip" data-push="weather">Choose Town</button>'}</div>`);
    return;
  }
  const c = w.current || {}, f1 = (v) => (v == null ? '—' : Math.round(v));
  const inside = u.pm25 != null && a.pm25 != null ? (u.pm25 < a.pm25 ? `Indoors is cleaner: PM2.5 ${u.pm25} inside, ${f1(a.pm25)} outside` : u.pm25 > a.pm25 ? `PM2.5 is higher indoors (${u.pm25}) than outside (${f1(a.pm25)})` : 'PM2.5 is the same inside and out') : '';
  const pol = Object.entries(a.pollen || {}).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
  const polTxt = pol.length ? pol.slice(0, 2).map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)} ${v < 10 ? 'low' : v < 50 ? 'moderate' : 'high'}`).join(' · ') : 'None in the air';
  const hrs = (a.hours || []).slice(0, 24), mx = Math.max(60, ...hrs.map((h) => h.aqi || 0));
  const bars = hrs.map((h, i) => `<i style="height:${Math.max(6, ((h.aqi || 0) / mx) * 100)}%;background:${EAQI_COL(h.aqi)}" title="${esc(h.time.slice(11, 13))}:00 · AQI ${h.aqi ?? '—'}"></i>`).join('');
  setHTML(R(box, 'body'), `
    <div class="wxc-now"><span class="wxc-temp tnum" style="color:${EAQI_COL(a.aqi)}">${f1(a.aqi)}</span><span class="wxc-text"><span class="l1">${esc(a.word || '—')}</span><span class="l2">European air quality index${c.temp != null ? ` · ${t1(c.temp)}` : ''}</span></span></div>
    <div class="qv-row four">
      <div class="qv"><span class="qv-lbl">PM2.5</span><span class="qv-val tnum">${f1(a.pm25)}</span></div><div class="qv"><span class="qv-lbl">PM10</span><span class="qv-val tnum">${f1(a.pm10)}</span></div>
      <div class="qv"><span class="qv-lbl">NO₂</span><span class="qv-val tnum">${f1(a.no2)}</span></div><div class="qv"><span class="qv-lbl">Ozone</span><span class="qv-val tnum">${f1(a.o3)}</span></div>
    </div>
    <div class="oa-pollen"><span>Pollen</span><span>${esc(polTxt)}</span></div>
    <div class="oa-hours" aria-label="Air quality index for the next 24 hours">${bars}</div>
    <div class="oa-axis"><span>Now</span><span>+6 h</span><span>+12 h</span><span>+18 h</span><span>+24 h</span></div>
    <div class="qv-foot">${esc(inside ? `${inside} · µg/m³` : 'µg/m³ · Open-Meteo, every 30 minutes')}</div>`);
}
/* the Home widgets: at most once a frame, and only while Home is showing (it renders again when Home comes back) */
let quickQ = 0;
function renderQuick() {
  if (quickQ) return;
  quickQ = requestAnimationFrame(() => { quickQ = 0; if (LG.screen === 'home' && !document.hidden) drawQuick(); });
}
function drawQuick() {
  const u = U(S.sel) || {}, z = { kwh: 0, cost: 0 };
  renderAirNow(u); renderOutdoor();
  setText($i('qv-temp'), t1(u.indoorTemp)); setText($i('qv-hum'), u.humidity != null ? `${u.humidity}%` : '—'); setText($i('qv-out'), t1(u.outdoorTemp));
  const sm = S.summary || {}, td = (sm.today || {})[S.sel] || z, mo = (sm.month || {})[S.sel] || z;
  setText($i('qv-en-cost'), money(td.cost)); setText($i('qv-en-kwh'), kwh(td.kwh));
  setText($i('qv-mo-cost'), money(mo.cost)); setText($i('qv-mo-kwh'), kwh(mo.kwh));
  // today's room temperature: one thin line, low–high marked at the ends of the scale
  const cl = Q.cl, sp = $i('qv-spark'), w = Math.round(sp.clientWidth || 280), h = 78;
  if (cl && cl.unit === S.sel && w > 50) {
    const P = cl.points.map((p, i) => (cl.future[i] ? null : p.t));
    const vals = P.filter((x) => x != null);
    if (vals.length > 1) {
      let lo = Math.min(...vals), hi = Math.max(...vals); if (hi - lo < 1) { lo -= 0.5; hi += 0.5; }
      const X = (i) => 2 + (i / (P.length - 1)) * (w - 34), Y = (v) => 6 + (1 - (v - lo) / (hi - lo)) * (h - 22);
      let d = '', pen = false;
      P.forEach((v, i) => { if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`; pen = true; });
      const last = P.reduce((a, v, i) => (v != null ? i : a), -1);
      setHTML(sp, `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path class="ln t" d="${d}"/>${last >= 0 ? `<circle class="dotp t" cx="${X(last)}" cy="${Y(P[last])}" r="3.5"/>` : ''}<text class="tick" x="${w}" y="${Y(hi) + 4}" text-anchor="end">${Math.round(hi)}°</text><text class="tick" x="${w}" y="${Y(lo) + 4}" text-anchor="end">${Math.round(lo)}°</text><text class="tick" x="2" y="${h - 1}">00:00</text><text class="tick" x="${w - 34}" y="${h - 1}" text-anchor="end">24:00</text></svg>`);
      setText($i('qv-room-foot'), `Today ${cl.summary.tMin != null ? `${cl.summary.tMin.toFixed(1)}–${cl.summary.tMax.toFixed(1)}°, average ${cl.summary.t.toFixed(1)}°` : ''}`);
    } else { setHTML(sp, ''); setText($i('qv-room-foot'), 'No readings logged today yet'); }
  }
  // today's energy, hour by hour: thin bars with rounded tops, sitting on the baseline
  const en = Q.en, bx = $i('qv-bars'), bw0 = Math.round(bx.clientWidth || 280);
  if (en && en.units[S.sel] && bw0 > 50) {
    const k = en.units[S.sel].kwh, n = k.length, max = Math.max(0.05, ...k), now = new Date().getHours();
    const slot = bw0 / n, bw = Math.max(2, slot - 2), base = h - 16;
    let s2 = '';
    for (let i = 0; i < n; i++) {
      if (en.future[i]) continue;
      const bh = (k[i] / max) * (base - 4);
      s2 += `<path class="bar${i === now ? ' now' : ' past'}" d="${barPath(i * slot + 1, base - bh, bw, bh, Math.min(4, bw / 2))}"/>`;
    }
    s2 += `<line class="base" x1="0" x2="${bw0}" y1="${base + 0.5}" y2="${base + 0.5}"/>`;
    ['00', '06', '12', '18'].forEach((l, j) => { s2 += `<text class="tick" x="${(j * 6 * slot) + 1}" y="${h - 2}">${l}</text>`; });
    setHTML(bx, `<svg viewBox="0 0 ${bw0} ${h}" width="${bw0}" height="${h}" aria-hidden="true">${s2}</svg>`);
    const pk = k.reduce((a, v, i) => (!en.future[i] && v > k[a] ? i : a), 0);
    setText($i('qv-en-foot'), k[pk] > 0 ? `Busiest hour ${String(pk).padStart(2, '0')}:00 · ${kwh(k[pk])}` : 'Nothing used yet today');
  }
}

/* ------------------------------ history: room temperature & humidity ------------------------------ */
async function loadClimate() {
  const c = S.cl;
  try {
    const d = await ask(`/api/climate?unit=${S.sel}&view=${c.view}${c.date ? `&date=${c.date}` : ''}`);
    c.data = d; c.date = d.date;
    if (c.pick != null && c.pick >= d.points.length) c.pick = null;
    LG.whenIdle(renderClimate);
  } catch (err) { fail(err); }
}

function lineChartSVG(d, w, h) {
  const c = S.cl, temp = c.metric === 'temp', pm = c.metric === 'pm', P = d.points, n = P.length;
  const key = temp ? 't' : pm ? 'p' : 'h', lo = temp ? 'tMin' : pm ? 'p' : 'hMin', hi = temp ? 'tMax' : pm ? 'pMax' : 'hMax';
  const vals = [];
  P.forEach((p, i) => { if (d.future[i]) return; for (const v of [p[key], d.averaged ? p[lo] : null, d.averaged ? p[hi] : null, temp ? p.o : null, pm ? p.op : null]) if (v != null) vals.push(v); });
  let mn = vals.length ? Math.min(...vals) : (temp ? 15 : pm ? 0 : 40), mx = vals.length ? Math.max(...vals) : (temp ? 25 : pm ? 20 : 60);
  if (pm) mn = 0;
  const step = niceStep(Math.max(temp ? 2 : 5, mx - mn), 4);
  mn = Math.floor(mn / step) * step; mx = Math.ceil(mx / step) * step;
  if (mx === mn) mx = mn + step;
  const fmt = (v) => (temp ? `${v.toFixed(step < 1 ? 1 : 0)}°` : pm ? `${Math.round(v)}` : `${Math.round(v)}%`);
  const pad = { l: 36, r: 6, t: 8, b: 22 };
  const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
  const X = (i) => pad.l + (n === 1 ? pw / 2 : (i / (n - 1)) * pw), Y = (v) => pad.t + ph - ((v - mn) / (mx - mn)) * ph;
  let s = '';
  for (let v = mn; v <= mx + 1e-9; v += step) {
    const yy = Math.round(Y(v)) + 0.5;
    s += `<line class="grid" x1="${pad.l}" x2="${w - pad.r}" y1="${yy}" y2="${yy}"/><text x="${pad.l - 6}" y="${yy + 3.5}" text-anchor="end">${esc(fmt(v))}</text>`;
  }
  let lastX = -1e9;
  P.forEach((p, i) => { if (d.labels[i] && X(i) - lastX >= 30) { lastX = X(i); s += `<text x="${X(i)}" y="${h - 6}" text-anchor="${i === 0 ? 'start' : 'middle'}">${esc(d.labels[i])}</text>`; } });
  // continuous runs (gaps where nothing was logged)
  const runs = (get) => { const out = []; let cur = []; P.forEach((p, i) => { const v = get(p); if (v == null || d.future[i]) { if (cur.length) out.push(cur); cur = []; } else cur.push([X(i), Y(v)]); }); if (cur.length) out.push(cur); return out; };
  const line = (r) => r.map(([x, y], j) => `${j ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
  if (d.averaged) {
    // min–max band behind the average
    const band = []; let cur = [];
    P.forEach((p, i) => { if (p[lo] == null || d.future[i]) { if (cur.length) band.push(cur); cur = []; } else cur.push(i); });
    if (cur.length) band.push(cur);
    for (const r of band) s += `<path class="band ${key}" d="${r.map((i, j) => `${j ? 'L' : 'M'}${X(i).toFixed(1)},${Y(P[i][hi]).toFixed(1)}`).join('')}${r.slice().reverse().map((i) => `L${X(i).toFixed(1)},${Y(P[i][lo]).toFixed(1)}`).join('')}Z"/>`;
  }
  if (temp) for (const r of runs((p) => p.o)) s += `<path class="ln o" d="${line(r)}"/>`;
  if (pm) for (const r of runs((p) => p.op)) s += `<path class="ln o" d="${line(r)}"/>`;
  for (const r of runs((p) => p[key])) s += r.length > 1 ? `<path class="ln ${key}" d="${line(r)}"/>` : `<circle class="dotp ${key}" cx="${r[0][0]}" cy="${r[0][1]}" r="3"/>`;
  if (c.pick != null && P[c.pick] && P[c.pick][key] != null) {
    const x = X(c.pick);
    s += `<line class="cursor" x1="${x}" x2="${x}" y1="${pad.t}" y2="${pad.t + ph}"/>`;
    if (temp && P[c.pick].o != null) s += `<circle class="dotp o" cx="${x}" cy="${Y(P[c.pick].o)}" r="4"/>`;
    if (pm && P[c.pick].op != null) s += `<circle class="dotp o" cx="${x}" cy="${Y(P[c.pick].op)}" r="4"/>`;
    s += `<circle class="dotp ${key}" cx="${x}" cy="${Y(P[c.pick][key])}" r="5"/>`;
  }
  s += `<rect class="hitz" x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph + pad.b}" data-n="${n}" data-l="${pad.l}" data-w="${pw}"/>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${s}</svg>`;
}

function renderClimate() {
  const c = S.cl, d = c.data, u = U(S.sel) || {};
  setAttr($i('cl-export'), 'href', `/api/climate/export.csv?unit=${S.sel}`);
  const temp = c.metric === 'temp', pm = c.metric === 'pm';
  setText($i('cl-now'), temp ? t1(u.indoorTemp) : pm ? (u.pm25 != null ? `${u.pm25}` : '—') : u.humidity != null ? `${u.humidity}%` : '—');
  setText($i('cl-now-sub'), temp ? (u.outdoorTemp != null ? `Outdoor ${t1(u.outdoorTemp)}` : nm(S.sel)) : pm ? (u.pm25 != null ? `µg/m³${u.outdoorPm25 != null ? ` · ${Math.round(u.outdoorPm25)} out` : ` · ${pmWord(u.pm25)}`}` : nm(S.sel)) : (u.indoorTemp != null ? `at ${t1(u.indoorTemp)}` : nm(S.sel)));
  if (!d || d.unit !== S.sel) return;
  segSetters.clView(c.view); segSetters.clMetric(c.metric);
  const sm = d.summary, f = (v) => (v == null ? '—' : temp ? `${v.toFixed(1)}°` : pm ? `${Math.round(v)}` : `${Math.round(v)}%`);
  setText($i('cl-avg-cap'), 'Average');
  setText($i('cl-avg'), f(temp ? sm.t : pm ? sm.p : sm.h));
  setText($i('cl-avg-sub'), pm ? `µg/m³ · ${d.title}` : d.title);
  setText($i('cl-range'), temp ? (sm.tMin != null ? `${Math.round(sm.tMin)}–${Math.round(sm.tMax)}°` : '—') : pm ? (sm.pMax != null ? `${Math.round(sm.pMax)}` : '—') : (sm.hMin != null ? `${Math.round(sm.hMin)}–${Math.round(sm.hMax)}%` : '—'));
  setText($i('cl-range-sub'), pm ? 'Highest · µg/m³' : 'Low – high');
  setText($i('cl-title'), d.title);
  setText($i('cl-total'), `${temp ? 'Temperature' : pm ? 'PM2.5' : 'Humidity'} · ${d.view === 'day' ? '15-minute readings' : d.view === 'week' ? 'hourly averages' : d.view === 'month' ? 'daily averages' : 'weekly averages'}`);
  $i('cl-next').disabled = !d.canNext;
  const box = $i('cl-chart'), w = Math.round(box.clientWidth || $i('cl-card').clientWidth - 32);
  if (w > 50) setHTML(box, lineChartSVG(d, w, box.clientHeight || 210));
  const p = c.pick != null ? d.points[c.pick] : null;
  if (p && (temp ? p.t : pm ? p.p : p.h) != null) {
    const rng = d.averaged ? (temp ? ` (${f(p.tMin)} – ${f(p.tMax)})` : pm ? ` (peak ${f(p.pMax)})` : ` (${f(p.hMin)} – ${f(p.hMax)})`) : '';
    setHTML($i('cl-read'), `<b>${esc(d.long[c.pick])}</b><br>${d.averaged ? 'Average ' : ''}${f(temp ? p.t : pm ? p.p : p.h)}${pm ? ' µg/m³' : ''}${rng}${temp && p.o != null ? ` · Outdoor ${f(p.o)}` : ''}${pm && p.op != null ? ` · Outside ${f(p.op)}` : ''}`);
  } else setHTML($i('cl-read'), `${d.view === 'day' ? 'Tap the chart for a reading' : pm ? 'Line = average, shaded = up to the highest' : 'Line = average, shaded = lowest to highest'}<br>&nbsp;`);
  setHTML($i('cl-legend'), temp
    ? `<span class="key" style="--c:rgb(var(--tc))"><i></i>Room</span>${d.averaged ? '<span class="key band" style="--c:rgb(var(--tc) / .3)"><i></i>Range</span>' : ''}<span class="key dash" style="--c:rgb(var(--oc))"><i></i>Outdoor</span>`
    : pm ? `<span class="key" style="--c:rgb(var(--pc))"><i></i>Indoors (µg/m³)</span>${d.averaged ? '<span class="key band" style="--c:rgb(var(--pc) / .3)"><i></i>Up to the highest</span>' : ''}<span class="key dash" style="--c:rgb(var(--oc))"><i></i>Outside</span>`
    : `<span class="key" style="--c:rgb(var(--hc))"><i></i>Humidity</span>${d.averaged ? '<span class="key band" style="--c:rgb(var(--hc) / .3)"><i></i>Range</span>' : ''}`);
}

async function renderData() {
  try {
    const r = await ask('/api/data');
    const since = (ms) => (ms ? new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
    setText($i('ab-db'), r.file);
    setText($i('ab-size'), r.bytes > 1e6 ? `${(r.bytes / 1e6).toFixed(1)} MB` : `${Math.round(r.bytes / 1e3)} KB`);
    setText($i('ab-cl'), `${r.climateReadings.toLocaleString()} readings since ${since(r.climateSince)}`);
    setText($i('ab-en'), `${r.energyHours.toLocaleString()} hours logged since ${since(r.energySince)}`);
  } catch (e) {}
}

/* ------------------------------ sub screens ------------------------------ */
let unitScreenSlot = 'unit1';
function openUnit(slot, origin) {
  unitScreenSlot = slot;
  $i('unit-scan-list').classList.add('hidden');
  setHTML($i('unit-status'), statusCol(slot));
  renderStatus(slot); renderUnitScreen();
  LG.push('unit', nm(slot), origin);
}
function renderUnitScreen() {
  const u = S.units[unitScreenSlot];
  if (!u) return;
  $i('unit-remove').classList.toggle('is-disabled', SLOTS.length < 2);
  setText($i('unit-remove-foot'), SLOTS.length < 2 ? 'The last fan can’t be removed. Add another first.' : 'Removes the fan and its logged history from this app. The fan itself is not changed.');
  setText($i('unit-title'), u.name);
  if (document.activeElement !== $i('unit-name')) $i('unit-name').value = u.name;
  segSetters.unitSwSpeed(u.swingSpeed || 'normal');
  segSetters.unitIndex(u.displayIndex || 'pm25');
  setSwitch($i('unit-beep-sw'), !!u.beep);
  setText($i('unit-model'), (u.device && u.device.model) || '—');
  setText($i('unit-fw'), (u.device && u.device.firmware) || '—'); setText($i('unit-wifi'), (u.device && u.device.wifi) || '');
  setText($i('unit-devid'), (u.device && u.device.id) || '—');
  const ipNow = (S.settings && S.settings.units[unitScreenSlot] && S.settings.units[unitScreenSlot].ip) || '';
  if (document.activeElement !== $i('unit-ip')) $i('unit-ip').value = ipNow;
  setText($i('unit-ip-foot'), S.settings && S.settings.demo ? 'Demo Mode is on. An address saved here is used when you turn it off.'
    : 'The fan’s address on your network. Reserve it in your router (a static IP), or it can change and the app loses the fan.');
}

/* Find Fans: ask every address on the network (x.x.x.1–254) whether it's a Philips fan */
async function scanInto(list, subnet, pick) {
  list.classList.remove('hidden');
  setHTML(list, `<div class="row static"><span class="row-lead"><span class="tile" style="--t:#0a84ff">${svg('search')}</span><span class="row-text"><span class="row-label">Looking on ${esc(subnet)}.1–254…</span><span class="row-sub">Takes about 10 seconds</span></span></span></div>`);
  try {
    const r = await api('GET', `/api/philips/scan?subnet=${encodeURIComponent(subnet)}`);
    const owner = (ip) => SLOTS.find((s) => ((S.settings.units[s] || {}).ip || '') === ip);
    setHTML(list, r.devices.length ? r.devices.map((d) => `<div class="row" role="button" tabindex="0" data-ip="${esc(d.host)}" data-ipname="${esc(d.name || '')}">
      <span class="row-lead grow"><span class="tile" style="--t:${owner(d.host) ? 'rgb(var(--accent))' : '#30b0c7'}">${svg('tower')}</span><span class="row-text"><span class="row-label truncate">${esc(d.name || 'Philips fan')}${d.model ? ` · ${esc(d.model)}` : ''}</span><span class="row-sub mono truncate">${esc(d.host)}${owner(d.host) ? ` · ${esc(nm(owner(d.host)))}` : ''}</span></span></span>
      <span class="row-trail">${pick ? (owner(d.host) === pick ? `<span class="check">${svg('check')}</span>` : CHEV) : (owner(d.host) ? `<span class="check" style="visibility:visible;color:rgb(var(--ios-green))">${svg('check')}</span>` : `<button class="tint-btn chip" data-ipadd="${esc(d.host)}">Add</button>`)}</span></div>`).join('')
      : `<div class="row static"><span class="row-lead"><span class="tile" style="--t:#8e8e93">${svg('info')}</span><span class="row-text"><span class="row-label">No fans found on ${esc(r.subnet)}</span><span class="row-sub">Check the fan is on the Wi-Fi (Air+ shows it), or type its IP address</span></span></span></div>`);
  } catch (e) { list.classList.add('hidden'); fail(e); }
}
function scanSubnet() { return (S.settings && S.settings.subnet) || S.server.subnet || '192.168.1'; }
async function saveIp(slot, ip) {
  const patch = { units: { [slot]: { ip: String(ip || '').trim() } } };
  try {
    S.settings = await api('PUT', '/api/settings', patch);
    LG.toast(`${nm(slot)} → ${ip}`, 'ok');
    renderUnitScreen(); renderConnIps(); renderUnitRows();
    $i('unit-scan-list').classList.add('hidden');
  } catch (e) { fail(e); }
}

function flatten(o, pre = '', out = []) {
  if (o && typeof o === 'object' && !Array.isArray(o)) {
    const keys = Object.keys(o);
    if (!keys.length && pre) out.push([pre, '{}']);
    for (const k of keys) flatten(o[k], pre ? `${pre}.${k}` : k, out);
  } else if (Array.isArray(o)) out.push([pre, JSON.stringify(o)]);
  else out.push([pre, o === null ? 'null' : String(o)]);
  return out;
}
let rawData = null;
async function openRaw(slot, origin) {
  setText($i('raw-title'), `${nm(slot)}`);
  setHTML($i('raw-list'), '<div class="row static"><span class="row-label" style="color:var(--label2)">Loading…</span></div>');
  LG.push('raw', 'Reported Values', origin);
  try {
    rawData = await api('GET', `/api/units/${slot}/raw`);
    const u = S.units[slot] || {};
    const norm = { power: u.power, func: u.func, mode: u.mode, speed: u.speed, fanSpeed: u.fanSpeed, target: u.target, oscillation: u.oscillation, timer: u.timer, light: u.light, childLock: u.childLock, indoorTemp: u.indoorTemp, humidity: u.humidity, pm25: u.pm25, allergen: u.allergen, gas: u.gas, powerW: u.powerW, rssi: u.rssi, errorCode: u.errorCode };
    const rows = flatten({ reported: rawData.raw, normalised: norm });
    setHTML($i('raw-list'), rows.length ? rows.map(([k, v]) => `<div class="row static" data-kw="raw"><span class="raw-key mono">${esc(k)}</span><span class="raw-val mono">${esc(v)}</span></div>`).join('') : '<div class="row static"><span class="row-label">No data reported</span></div>');
  } catch (e) { fail(e); }
}

function renderRates() {
  const st = S.settings;
  if (!st) return;
  $i('rt-cur').value = st.currency; if ($i('rt-cur').value !== st.currency) { const o = document.createElement('option'); o.value = o.textContent = st.currency; $i('rt-cur').appendChild(o); $i('rt-cur').value = st.currency; }
  mirror($i('rt-cur'));
  $$('.rt-sym').forEach((e) => setText(e, st.currency));
  $i('rt-flat-rate').value = st.flatRate; $i('rt-peak').value = st.peakRate; $i('rt-off').value = st.offPeakRate;
  $i('rt-off-start').value = st.offPeakStart; $i('rt-off-end').value = st.offPeakEnd;
  rateTariff = st.tariff; segSetters.rtTariff(st.tariff); showTariff();
  const w = st.watts || {};
  $i('rt-w-heat').value = w.heat ?? 2200; $i('rt-w-fan').value = w.fanMax ?? 40;
}
let rateTariff = 'flat';
function showTariff() { $i('rt-flat').classList.toggle('hidden', rateTariff !== 'flat'); $i('rt-tou').classList.toggle('hidden', rateTariff !== 'tou'); }

/* Connection: your fans by IP address, or the demo */
function renderConnIps() {
  const box = $i('cn-ips');
  if (!box || !S.settings) return;
  const cur = {};
  $$('[data-cnip]').forEach((i) => { cur[i.dataset.cnip] = i.value; });
  setHTML(box, SLOTS.map((s) => `<div class="row block"><span class="row-label" data-unitname="${s}">${esc(nm(s))}</span><input class="field mono" data-cnip="${s}" placeholder="192.168.1.50" inputmode="decimal" autocapitalize="off" spellcheck="false" value="${esc(cur[s] ?? ((S.settings.units[s] || {}).ip || ''))}"></div>`).join(''));
}
function renderConnForm() {
  const st = S.settings;
  if (!st) return;
  $i('cn-subnet').value = st.subnet || ''; $i('cn-subnet').placeholder = S.server.subnet || '192.168.1';
  renderConnIps();
  $$('[data-cnip]').forEach((i) => { i.value = (st.units[i.dataset.cnip] || {}).ip || ''; });
  renderDemo();
}
function renderDemo() {
  const on = S.settings.demo;
  $$('.conn-real').forEach((g) => g.classList.toggle('hidden', on));
  setText($i('cn-foot'), on ? 'A pretend AMF870 that behaves like the real one. Your fan’s address and history are kept, and yours isn’t sent anything.'
    : 'The app talks to the fan directly on your network (encrypted, the way Air+ does at home): no cloud and no Home Assistant needed. Changes made on the fan, on its remote or in Air+ show here too.');
}
function connPayload() {
  const units = Object.fromEntries(SLOTS.map((s) => [s, {}]));
  $$('[data-cnip]').forEach((i) => { const s = i.dataset.cnip, ip = i.value.trim(); if (ip !== ((S.settings.units[s] || {}).ip || '')) units[s].ip = ip; });   // only an address that was changed
  return { subnet: $i('cn-subnet').value.trim(), units };
}

/* the time zone: saved with a button, so the pin can be moved around first */
let zoneChosen = '';
function openZone() { zoneChosen = S.server.tz; zonePicker($i('zone-box'), zoneChosen, (z) => { zoneChosen = z; }); }
$i('zone-save').addEventListener('click', async () => {
  try { S.settings = await api('PUT', '/api/settings', { timezone: zoneChosen }); await bootstrap(); LG.toast('Time zone saved', 'ok'); LG.back(); } catch (e) { fail(e); }
});

/* schedule editor */
let ed = null;
function openEditor(id, origin) {
  const s = id ? S.schedules.find((x) => x.id === id) : null;
  ed = s ? JSON.parse(JSON.stringify(s)) : { id: null, unit: S.sel, name: '', time: '06:30', days: [1, 2, 3, 4, 5], enabled: true, action: { power: true, func: 'heat', target: 21 } };
  const a = ed.action;
  if (a.power !== false) { a.func = a.func || 'fan'; a.target = a.target ?? 21; }
  else Object.assign(a, { func: 'heat', target: 21 });
  setText($i('ed-title'), s ? 'Edit Schedule' : 'New Schedule');
  fillUnitSelect(); $i('ed-unit').value = ed.unit; mirror($i('ed-unit'));
  $i('ed-time').value = ed.time;
  $i('ed-speed').value = a.speed ? String(a.speed) : a.mode || 'auto'; mirror($i('ed-speed'));
  $i('ed-osc').value = a.oscillation == null ? '' : String(a.oscillation); mirror($i('ed-osc'));
  $i('ed-del').classList.toggle('hidden', !s);
  renderEditor();
  LG.push('sched', s ? 'Edit Schedule' : 'New Schedule', origin);
}
function renderEditor() {
  setHTML($i('ed-days'), DAY_ORDER.map((d) => `<button class="chip${ed.days.includes(d) ? ' is-active' : ''}" data-day="${d}" aria-pressed="${ed.days.includes(d)}">${DOW[d].slice(0, 2)}</button>`).join(''));
  const on = ed.action.power !== false, heat = ed.action.func === 'heat';
  segSetters.edPower(on ? 'on' : 'off');
  segSetters.edFunc(ed.action.func || 'fan');
  $$('.ed-on').forEach((r) => r.classList.toggle('hidden', !on));
  $$('.ed-heat').forEach((r) => r.classList.toggle('hidden', !on || !heat));
  $$('.ed-fan').forEach((r) => r.classList.toggle('hidden', !on || heat));
  setText($i('ed-temp'), `${ed.action.target}°`);
}

/* ------------------------------ events ------------------------------ */
document.addEventListener('click', async (e) => {
  const t = e.target;
  if (LG.edit && LG.edit.on && t.closest('#home-grid')) return;
  const goto = t.closest('[data-goto]');
  if (goto) { LG.switchTab(goto.dataset.goto); return; }

  const us = t.closest('[data-unitset]');
  if (us) { e.stopPropagation(); openUnit(us.dataset.unitset, us); return; }
  if (t.closest('#unit-add')) { addFan(); return; }
  const pl = t.closest('[data-place]');
  if (pl) { savePlace(JSON.parse(pl.dataset.place)); return; }
  const clr = t.closest('[data-clear]');
  if (clr) { clearData(clr); return; }
  // Find Fans results: add a new fan with that address, or use it for the fan being edited
  const ipa = t.closest('[data-ipadd]');
  if (ipa) {
    e.stopPropagation();
    const row = ipa.closest('[data-ip]'), name = (row && row.dataset.ipname) || 'Fan';
    try {
      const free = SLOTS.find((s2) => !((S.settings.units[s2] || {}).ip));
      if (free) { const inp = $(`[data-cnip="${free}"]`); if (inp) inp.value = ipa.dataset.ipadd; LG.toast(`${nm(free)} → ${ipa.dataset.ipadd}. Tap Save & Connect`, 'ok'); }
      else { setUnits(await api('POST', '/api/units', { units: [{ name, ip: ipa.dataset.ipadd }] })); S.settings = await api('GET', '/api/settings'); renderConnForm(); LG.toast(`${name} added`, 'ok'); }
    } catch (err) { fail(err); }
    return;
  }
  const ipb = t.closest('[data-ip]');
  if (ipb) {
    if (LG.screen === 'unit') { $i('unit-ip').value = ipb.dataset.ip; saveIp(unitScreenSlot, ipb.dataset.ip); }
    else { const free = SLOTS.find((s2) => !($(`[data-cnip="${s2}"]`) || {}).value) || SLOTS[0]; const inp = $(`[data-cnip="${free}"]`); if (inp) inp.value = ipb.dataset.ip; LG.toast(`${nm(free)} → ${ipb.dataset.ip}. Tap Save & Connect`, 'ok'); }
    return;
  }

  const slot = S.sel, u = U(slot);
  if (t.closest('[data-power]')) { e.stopPropagation(); send(slot, { power: !u.power }); return; }
  const ts = t.closest('[data-tstep]');
  if (ts) { nudge(slot, 'target', Number(u.target) + Number(ts.dataset.tstep)); return; }
  const ss = t.closest('[data-sstep]');
  if (ss) { nudge(slot, 'speed', (shownSpeed(u) || 1) + Number(ss.dataset.sstep)); return; }
  const fn = t.closest('[data-setfunc]');
  if (fn) { send(slot, u.power ? { func: fn.dataset.setfunc } : { func: fn.dataset.setfunc, power: true }); return; }
  const md = t.closest('[data-setmode]');
  if (md) { const m = md.dataset.setmode; send(slot, u.power ? { mode: m } : { mode: m, power: true }); if (m === 'turbo') LG.toast('Turbo: Circulation at top speed, every outlet open', 'info'); return; }
  const oc = t.closest('[data-osc]');
  if (oc) { send(slot, { oscillation: Number(oc.dataset.osc) }); return; }
  const op = t.closest('[data-opt]');
  if (op) {
    const k = op.dataset.opt;
    if (k === 'childLock') { send(slot, { childLock: !u.childLock }); LG.toast(u.childLock ? 'Child lock off' : 'Child lock on: the buttons on the fan are locked (the app and remote still work)', 'ok'); }
    return;
  }
  const raw = t.closest('[data-raw]');
  if (raw) { openRaw(raw.dataset.raw, raw); return; }
  const stg = t.closest('[data-schedtoggle]');
  if (stg) {
    e.stopPropagation();
    const id = Number(stg.dataset.schedtoggle), sc = S.schedules.find((x) => x.id === id);
    setSwitch(stg.querySelector('.switch'), !sc.enabled);
    try { await api('PUT', `/api/schedules/${id}`, { enabled: !sc.enabled }); } catch (err) { fail(err); setSwitch(stg.querySelector('.switch'), sc.enabled); }
    return;
  }
  const sc = t.closest('[data-sched]');
  if (sc) { openEditor(Number(sc.dataset.sched), sc); return; }
  const push = t.closest('[data-push]');
  if (push) {
    const name = push.dataset.push;
    if (name === 'rates') renderRates();
    if (name === 'debug') setTimeout(debugStats, 400);
    if (name === 'filters') renderFilters(U(S.sel) || {});
    if (name === 'conn') { $i('cn-found-wrap').classList.add('hidden'); renderConnForm(); }
    if (name === 'weather') { $i('wx-results').classList.add('hidden'); loadWeather(); }
    if (name === 'sensors') openSensors();
    if (name === 'zone') openZone();
    LG.push(name, ($i(`screen-${name}`) && $i(`screen-${name}`).dataset.title) || 'Connection', push);
    return;
  }
  const day = t.closest('[data-day]');
  if (day) { const d = Number(day.dataset.day); ed.days = ed.days.includes(d) ? ed.days.filter((x) => x !== d) : [...ed.days, d]; renderEditor(); return; }
  if (t.closest('#en-tablebtn')) { S.en.table = !S.en.table; renderEnergy(); return; }
  const hit = t.closest('#en-chart .hit');
  if (hit) { const i = Number(hit.dataset.i); S.en.pick = S.en.pick === i ? null : i; renderEnergy(); }
});
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('div[role=button]')) { e.preventDefault(); e.target.click(); } });

// desktop: hovering a bar shows its read-out
$i('en-chart').addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const hit = e.target.closest && e.target.closest('.hit');
  const i = hit ? Number(hit.dataset.i) : null;
  if (i !== S.en.pick) { S.en.pick = i; renderEnergy(); }
});
$i('en-chart').addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && S.en.pick != null) { S.en.pick = null; renderEnergy(); } });

// header: All Off (tap twice)
let allOffArm = 0;
$i('hdr-alloff').addEventListener('click', async () => {
  if (Date.now() - allOffArm > 3000) { allOffArm = Date.now(); LG.toast(SLOTS.length > 1 ? 'Tap again to turn every fan off' : 'Tap again to turn it off', 'warn'); return; }
  allOffArm = 0;
  if (demo) { await send(S.sel, { power: false }); return; }
  try { const v2 = await api('POST', '/api/all-off'); v2.forEach((x) => { S.units[x.slot] = x; renderUnit(x.slot); }); LG.toast(SLOTS.length > 1 ? 'All fans off' : 'Turned off', 'ok'); } catch (err) { fail(err); }
});

$i('screen-filters').addEventListener('click', (ev) => { const b = ev.target.closest('[data-freset]'); if (b) confirmTap(b, 'Tap Again to Reset', () => resetFilter(b)); });
segSetters.pic = initSeg($i('dbg-pic'), html.dataset.pic || 'top', setPic);
$i('demo-row').addEventListener('click', () => { setDemo(!demo); });
$i('demo-acts').addEventListener('click', (ev) => { const b = ev.target.closest('[data-demo]'); if (b) { demoAct(b.dataset.demo); } });
// room sensors
$i('rs-units').addEventListener('change', (e) => { showSensor(e.target); });
$i('rs-find').addEventListener('click', () => { findSensors(false); });
$i('rs-save').addEventListener('click', () => { saveSensors(); });

// outdoor weather
$i('wx-search').addEventListener('click', () => { searchPlaces(); });
$i('wx-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); searchPlaces(); } });

// timers: Off Timer is the fan's own, On Timer runs on the server
$i('c-main').querySelector('[data-light] select').addEventListener('change', (e) => { send(S.sel, { light: Number(e.target.value) }); });
$i('c-main').querySelector('[data-beep] select').addEventListener('change', (e) => { send(S.sel, { beep: e.target.value === '1' }); });
$$('[data-timer] select').forEach((sel) => sel.addEventListener('change', async () => {
  const kind = sel.closest('[data-timer]').dataset.timer, sl = S.sel, v2 = sel.value;
  sel.value = '';
  try {
    if (kind === 'off') {
      if (v2 === 'cancel') { await send(sl, { timer: 0 }); LG.toast('Off timer cancelled', 'ok'); }
      else if (v2) { await send(sl, { timer: Number(v2) }); LG.toast(`${nm(sl)} turns off in ${durText(Number(v2))}`, 'ok'); }
    } else if (v2 === 'cancel') { const t = timerOf(sl, true); if (t) S.timers = await api('DELETE', `/api/timers/${t.id}`); LG.toast('On timer cancelled', 'ok'); }
    else if (v2 && demo) LG.toast('On Timer runs on the server, so the demo on this device doesn’t simulate it', 'warn');
    else if (v2) { S.timers = await api('POST', '/api/timers', { unit: sl, power: true, minutes: Number(v2), replace: true }); LG.toast(`${nm(sl)} turns on in ${durText(Number(v2))}`, 'ok'); }
    renderTimers();
  } catch (err) { fail(err); }
}));
$i('unit-sel').addEventListener('change', (e) => { setSel(e.target.value); });

// add / remove fans (More)
async function addFan() {
  try {
    const nu = await api('POST', '/api/units', { name: `Fan ${SLOTS.length + 1}` });
    S.units[nu.slot] = nu; if (!SLOTS.includes(nu.slot)) SLOTS = [...SLOTS, nu.slot];
    renderNames(); LG.toast(`${nu.name} added`, 'ok');
    openUnit(nu.slot, $(`[data-unitset="${nu.slot}"]`));
    $i('unit-name').focus(); $i('unit-name').select();
  } catch (err) { fail(err); }
}
$i('unit-remove').addEventListener('click', (e) => { if (SLOTS.length < 2) return; confirmTap(e.currentTarget, `Tap Again to Remove ${nm(unitScreenSlot)}`, async () => {
  const sl = unitScreenSlot, name = nm(sl);
  try { setUnits(await api('DELETE', `/api/units/${sl}`)); LG.toast(`${name} removed`, 'warn'); LG.back(); } catch (err) { fail(err); }
}); });

// clear logged data (More → Clear History)
const CLEAR = { climate: ['Tap Again to Clear Room & Air Quality', 'Room & air quality history cleared'], energy: ['Tap Again to Clear Energy Use', 'Energy history cleared'], all: ['Tap Again to Clear Everything', 'All logged data cleared'] };
function clearData(btn) {
  const what = btn.dataset.clear;
  confirmTap(btn, CLEAR[what][0], async () => {
    try {
      await api('POST', '/api/data/clear', { what });
      LG.toast(CLEAR[what][1], 'warn');
      S.en.data = null; S.cl.data = null; S.en.pick = S.cl.pick = null;
      renderData(); refreshSummary(); refreshAllUnits();
    } catch (err) { fail(err); }
  });
}

['rt-cur', 'ed-unit', 'ed-speed', 'ed-osc'].forEach((id) => $i(id).addEventListener('change', () => { mirror($i(id)); }));

// the fan's screen
$i('unit-name-save').addEventListener('click', async () => {
  try { S.units[unitScreenSlot] = await api('PATCH', `/api/units/${unitScreenSlot}`, { name: $i('unit-name').value }); $i('unit-name').blur(); renderNames(); renderUnit(unitScreenSlot); LG.toast('Name saved', 'ok'); } catch (err) { fail(err); }
});
$i('unit-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $i('unit-name-save').click(); });
$i('unit-beep').addEventListener('click', () => { const u = U(unitScreenSlot); setSwitch($i('unit-beep-sw'), !u.beep); send(unitScreenSlot, { beep: !u.beep }); });
$i('unit-scan').addEventListener('click', () => { scanInto($i('unit-scan-list'), scanSubnet(), unitScreenSlot); });
$i('unit-ip-save').addEventListener('click', () => { saveIp(unitScreenSlot, $i('unit-ip').value); });
$i('unit-ip').addEventListener('keydown', (e) => { if (e.key === 'Enter') $i('unit-ip-save').click(); });
$i('raw-copy').addEventListener('click', async () => { LG.toast((await copyText(JSON.stringify(rawData, null, 2))) ? 'Copied' : 'Copy failed', 'ok'); });

// rates
$i('rt-cur').addEventListener('change', () => $$('.rt-sym').forEach((x) => setText(x, $i('rt-cur').value)));
$i('rt-save').addEventListener('click', async () => {
  const n = (id) => Number(String($i(id).value).replace(',', '.'));
  try {
    S.settings = await api('PUT', '/api/settings', { currency: $i('rt-cur').value, tariff: rateTariff, flatRate: n('rt-flat-rate'), peakRate: n('rt-peak'), offPeakRate: n('rt-off'), offPeakStart: $i('rt-off-start').value, offPeakEnd: $i('rt-off-end').value, watts: { heat: n('rt-w-heat'), fanMax: n('rt-w-fan') } });
    LG.toast('Rates saved', 'ok'); renderEnergy(); refreshAllUnits();
  } catch (err) { fail(err); }
});
$i('rt-recalc').addEventListener('click', (e) => confirmTap(e.currentTarget, 'Tap Again to Recalculate', async () => {
  try { const r = await api('POST', '/api/energy/recalculate'); S.summary = r.summary; LG.toast(`Re-priced ${r.rows.toLocaleString()} hours`, 'ok'); loadEnergy(); } catch (err) { fail(err); }
}));

// connection
$i('cn-scan').addEventListener('click', async () => {
  $i('cn-found-wrap').classList.remove('hidden');
  await scanInto($i('cn-found'), $i('cn-subnet').value.trim() || scanSubnet(), null);
});
$i('cn-test').addEventListener('click', async (e) => {
  const btn = e.currentTarget; btn.disabled = true; setText(btn.lastChild, 'Testing…');
  try {
    const r = await api('POST', '/api/connection/test', connPayload());
    const n = (r.devices || []).length;
    if (r.ok) LG.toast(`Connected · ${(r.devices || []).map((d) => `${d.name || 'Fan'} (${d.model || 'Philips'})`).join(', ')}`, 'ok');
    else LG.toast(n ? `Found ${n} · ${r.error}` : r.error || 'No answer', 'warn');
  } catch (err) { fail(err); }
  btn.disabled = false; setText(btn.lastChild, 'Test Connection');
});
$i('cn-save').addEventListener('click', async () => {
  try { S.settings = await api('PUT', '/api/settings', connPayload()); renderConnForm(); LG.toast('Saved · connecting…', 'ok'); } catch (err) { fail(err); }
});

// schedule editor
$('#sched-add-top').addEventListener('click', (e) => openEditor(null, e.currentTarget));
$i('ed-tdown').addEventListener('click', () => { ed.action.target = clamp(Number(ed.action.target) - 1, 1, 37); renderEditor(); });
$i('ed-tup').addEventListener('click', () => { ed.action.target = clamp(Number(ed.action.target) + 1, 1, 37); renderEditor(); });
$i('ed-save').addEventListener('click', async () => {
  const on = ed.action.power !== false, f = ed.action.func || 'fan';
  let action = { power: false };
  if (on) {
    action = { power: true, func: f };
    if (f === 'heat') action.target = ed.action.target;
    else { const sp = $i('ed-speed').value; if (/^\d+$/.test(sp)) action.speed = Number(sp); else action.mode = sp; }
    if ($i('ed-osc').value !== '') action.oscillation = Number($i('ed-osc').value);
  }
  const body = { unit: $i('ed-unit').value, name: ed.name || '', time: $i('ed-time').value, days: ed.days, enabled: ed.id ? ed.enabled : true, action };
  try {
    if (ed.id) await api('PUT', `/api/schedules/${ed.id}`, body); else await api('POST', '/api/schedules', body);
    LG.toast('Schedule saved', 'ok'); LG.back();
  } catch (err) { fail(err); }
});
$i('ed-del').addEventListener('click', (e) => confirmTap(e.currentTarget, 'Tap Again to Delete', async () => {
  try { await api('DELETE', `/api/schedules/${ed.id}`); LG.toast('Schedule deleted', 'warn'); LG.back(); } catch (err) { fail(err); }
}));

// history chart: tap / drag / hover anywhere on the chart for the nearest reading
function pickClimate(e) {
  const r = e.target.closest && e.target.closest('.hitz');
  if (!r) return;
  const box = r.getBoundingClientRect(), n = Number(r.dataset.n);
  const i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - box.left) / box.width) * (n - 1))));
  if (i !== S.cl.pick) { S.cl.pick = i; renderClimate(); }
}
$i('cl-chart').addEventListener('click', (e) => { pickClimate(e); });
$i('cl-chart').addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) pickClimate(e); });
$i('cl-chart').addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && S.cl.pick != null) { S.cl.pick = null; renderClimate(); } });

// ‹ › and Today, on Usage and History
for (const [id, st, reload] of [['en', S.en, loadEnergy], ['cl', S.cl, loadClimate]]) {
  const go = (date) => { st.date = date; st.pick = null; reload(); };
  $i(`${id}-prev`).addEventListener('click', () => { if (st.data) go(st.data.prev); });
  $i(`${id}-next`).addEventListener('click', () => { if (st.data && st.data.canNext) go(st.data.next); });
  $i(`${id}-today`).addEventListener('click', () => { go(null); });
}

/* ------------------------------ data loading & live updates ------------------------------ */
/* As the app starts, the screen it opens on asks for its own data at the same moment as everything else is asked for.
   When everything else arrives that data is only just in, so it is used again instead of being asked for twice. */
let early = new Map();   // path → answer, until then
function ask(path) {
  if (!early) return api('GET', path);
  if (!early.has(path)) {
    const p = api('GET', path); early.set(path, p);
    p.then((d) => { if (early && d.date) early.set(`${path}&date=${d.date}`, p); },   // asking for the day it answered with is the same question
      () => { if (early) early.delete(path); });
  }
  return early.get(path);
}
async function refreshAllUnits() { try { setUnits(await api('GET', '/api/units')); } catch (e) {} }
/* the server's list of units is the truth: units can be added and removed */
function setUnits(list) {
  const before = SLOTS.join(',');
  S.units = {};
  list.forEach((u) => { S.units[u.slot] = takeUnit(u); });
  SLOTS = list.map((u) => u.slot);
  if (!SLOTS.includes(S.sel)) setSel(SLOTS[0]);
  if (SLOTS.join(',') !== before) { renderNames(); if (LG.screen === 'conn') renderConnForm(); }
  SLOTS.forEach(renderUnit);
}
// (the first one comes with everything else, below)
async function refreshSummary() { if (!S.summary) return; try { S.summary = await api('GET', '/api/energy/summary'); renderSummary(); renderQuick(); } catch (e) {} }

/* Everything for the first screen arrives in one answer. It is also kept on the device, so the next time the app
   opens it paints at once from what was there last time and is brought up to date a moment later. */
async function bootstrap() { applyBoot(await api('GET', '/api/bootstrap'), false); }
function applyBoot(b, cached) {
  if (!cached) store('boot', b);
  S.units = {}; b.units.forEach((u) => { S.units[u.slot] = takeUnit(cached && !u.online ? { ...u, connecting: true } : u); });   // kept from last time: it may be back by now
  SLOTS = b.units.map((u) => u.slot);
  if (!SLOTS.includes(S.sel)) { S.sel = SLOTS[0]; store('sel', S.sel); }
  Object.assign(S, { conn: b.connection, settings: b.settings, schedules: b.schedules, timers: b.timers, log: b.log, summary: b.summary, server: b.server, update: b.update });
  setText($i('ab-version'), b.server.version); setText($i('ab-tz'), b.server.tz.replace(/_/g, ' ')); setText($i('ab-db'), b.server.db);
  if (!cached && LG.screen === 'history') loadClimate();
  if (!cached && LG.screen === 'settings') renderData();
  renderNames(); SLOTS.forEach(renderUnit); renderConn(); renderSchedules(); renderHistory(); renderSummary(); renderEnergy();
  if (cached) return;
  if (b.setup.needed) { early = null; if (LG.screen !== 'setup') startSetup(b.setup); return; }
  settingsExtras({ update: S.update, settings: S.settings, save: async (patch) => (S.settings = await api('PUT', '/api/settings', patch)), reload: async () => { S.en.data = S.cl.data = null; await bootstrap(); if (LG.screen === 'conn') renderConnForm(); } });
  if (LG.screen === 'energy') loadEnergy();
  if (LG.screen === 'home') loadQuick(true);
  early = null;
  loadWeather(); loadSensors();
}

/* No word from the server itself for a while: nothing on screen can be trusted as live any more. */
let lostT = 0;
function lost() {
  lostT = lostT || setTimeout(() => {
    lostT = 0;
    if (document.hidden) return;
    const say = 'Can’t reach your server';
    S.conn = { ...S.conn, state: 'error', message: say };
    SLOTS.forEach((s) => { S.units[s] = takeUnit({ ...S.units[s], online: false, connecting: false, linkMessage: say }); renderUnit(s); });
  }, 45000);
}
function found() { clearTimeout(lostT); lostT = 0; }

let es = null, esWasOpen = false;
function connectStream() {
  try { if (es) es.close(); } catch (e) {}
  es = new EventSource('/api/stream');
  es.addEventListener('hello', () => { found(); if (esWasOpen) bootstrap().catch(() => {}); esWasOpen = true; });
  es.addEventListener('unit', (e) => { const v = JSON.parse(e.data); if (!SLOTS.includes(v.slot)) return; const old = S.units[v.slot]; S.units[v.slot] = takeUnit(v); if (S.units[v.slot] === demo) return; LG.whenIdle(() => { renderUnit(v.slot); if (!old || old.name !== v.name) renderNames(); }); });
  es.addEventListener('sensors', (e) => { S.rs = JSON.parse(e.data); LG.whenIdle(() => { renderSensorsSub(); }); });
  es.addEventListener('weather', (e) => { S.wx = JSON.parse(e.data); LG.whenIdle(renderWeather); });
  es.addEventListener('units', (e) => { const list = JSON.parse(e.data); LG.whenIdle(() => setUnits(list)); });
  es.addEventListener('connection', (e) => { S.conn = JSON.parse(e.data); renderConn(); });
  es.addEventListener('timers', (e) => { S.timers = JSON.parse(e.data); LG.whenIdle(renderTimers); });
  es.addEventListener('schedules', (e) => { S.schedules = JSON.parse(e.data); LG.whenIdle(renderSchedules); });
  es.addEventListener('settings', (e) => { S.settings = JSON.parse(e.data); LG.whenIdle(() => { renderEnergy(); renderConn(); renderUnitRows(); renderDemo(); settingsExtras({ settings: S.settings }); }); });
  es.addEventListener('update', (e) => { S.update = JSON.parse(e.data); LG.whenIdle(() => settingsExtras({ update: S.update })); });
  es.addEventListener('log', (e) => { S.log.unshift(JSON.parse(e.data)); S.log = S.log.slice(0, 50); LG.whenIdle(renderHistory); });
  es.onerror = lost;   // it tries again by itself
}

LG.on('show', (screen) => {
  rise(screen);
  if (screen === 'energy') { refreshSummary(); loadEnergy(); }
  if (screen === 'home') { refreshSummary(); loadQuick(); renderQuick(); }
  if (screen === 'schedule') { renderSchedules(); renderHistory(); }
  if (screen === 'settings') { renderUnitRows(); renderData(); }
  if (screen === 'history') loadClimate();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) bootstrap().catch(() => {}); });

// slow clocks: "last update", timer countdowns, history times, energy refresh
setInterval(() => {
  LG.whenIdle(() => {
    if (LG.screen === 'schedule') renderHistory();
    if (LG.screen === 'home') renderMain();
    if (LG.screen === 'unit') renderStatus(unitScreenSlot);
  });
}, 15000);
setInterval(() => {
  if (document.hidden) return;
  if (LG.screen === 'energy' && S.en.data && S.en.data.current) { refreshSummary(); loadEnergy(); }
  if (LG.screen === 'history' && S.cl.data && S.cl.data.current) loadClimate();
  if (LG.screen === 'home') { refreshSummary(); loadQuick(true); }
}, 60000);
let rsT = 0;
addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { if (LG.screen === 'energy') renderEnergy(); if (LG.screen === 'history') renderClimate(); if (LG.screen === 'home') renderQuick(); }, 150); });
