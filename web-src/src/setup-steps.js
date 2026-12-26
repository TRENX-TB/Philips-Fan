/* ------------------------------ the first start: what this app asks ------------------------------
   Shown at /setup until the server says it isn't needed any more (server/first-run.js). How a wizard works is in wizard.js.
   Welcome, the fans found on the network, the optional steps (location, rates, schedules, theme), Ready. */

/* the rows a step is built from */
const wizField = (label, path, value, attrs = '') => `<div class="row block"><label class="row-label" for="f-${path}">${label}</label><input class="field" id="f-${path}" data-bind="${path}" value="${esc(value ?? '')}" autocomplete="off" autocapitalize="off" spellcheck="false" ${attrs}></div>`;
const wizTime = (label, path, value) => `<div class="row"><label class="row-label" for="f-${path}">${label}</label><input class="field" type="time" id="f-${path}" data-bind="${path}" value="${esc(value)}"></div>`;
const wizSelect = (label, path, value, options, { icon: ic, color, redraw } = {}) => `<label class="row"><span class="row-lead grow">${ic ? `<span class="tile" style="--t:${color}">${svg(ic)}</span>` : ''}<span class="row-text"><span class="row-label truncate">${label}</span><span class="row-sub row-value truncate"></span></span></span><span class="row-trail">${UPDOWN}</span>
  <select class="native-select" data-bind="${path}"${redraw ? ' data-redraw' : ''} aria-label="${label}">${options.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const wizStatic = (ic, color, label, sub, end = '') => `<div class="row static"><span class="row-lead grow"><span class="tile" style="--t:${color}">${svg(ic)}</span><span class="row-text"><span class="row-label truncate">${esc(label)}</span><span class="row-sub truncate">${esc(sub)}</span></span></span>${end}</div>`;
const isAddress = (s) => (/^[\d.]+(:\d+)?$/.test(s) ? /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}(:\d{1,5})?$/ : /^[a-z0-9.-]{1,80}(:\d{1,5})?$/i).test(s);

/* from: what the server has already, { again, demo, units: [{ slot, name, ip }] } */
function startSetup(from) {
  const st = S.settings, skip = { to: 'ready', label: 'Skip the Rest' };
  let found = null, places = null, keys = 0;
  const unit = (u) => ({ key: `k${++keys}`, name: '', ip: '', ...u });
  const data = {
    demo: from.demo,
    units: from.units.map(unit), subnet: S.server.subnet,
    // the container's time zone, unless nobody has set it: then this phone's or computer's
    timezone: from.again || !/^(Etc\/)?UTC$/.test(S.server.tz) ? S.server.tz : deviceZone() || S.server.tz,
    place: st.weather.place && st.weather.lat !== '' && st.weather.lat != null ? { name: st.weather.place, lat: st.weather.lat, lon: st.weather.lon } : null, placeQuery: '',
    rates: ratesOf(st), schedules: [], kept: from.units.length ? S.schedules.length : 0,
    look: currentTheme(),
  };
  function ratesOf(s) { return { currency: s.currency, tariff: s.tariff, flatRate: String(s.flatRate), peakRate: String(s.peakRate), offPeakRate: String(s.offPeakRate), offPeakStart: s.offPeakStart, offPeakEnd: s.offPeakEnd }; }

  /* ---------- the fans ---------- */
  const spare = () => (found || []).filter((x) => !data.units.some((u) => u.ip.trim() === x.host));
  function add(x) {
    const name = (x.name || 'Fan').slice(0, 36), used = data.units.map((u) => u.name.trim().toLowerCase());
    let n = 1; while (used.includes((n > 1 ? `${name} ${n}` : name).toLowerCase())) n++;
    const blank = data.units.find((u) => !u.ip.trim());   // one that is still without an address, from a backup or an earlier version
    if (blank) blank.ip = x.host; else data.units.push(unit({ name: n > 1 ? `${name} ${n}` : name, ip: x.host }));
  }
  async function look() {
    const r = await api('GET', `/api/philips/scan?subnet=${encodeURIComponent(data.subnet.trim())}`);
    found = r.devices;
    if (data.units.every((u) => !u.slot || !u.ip)) spare().forEach(add);   // a new install takes them all; otherwise you choose
  }

  const welcome = {
    id: 'welcome', title: 'Welcome', wait: 'Looking for Your Fans…',
    text: 'One remote for your Philips fans, with air quality, schedules, energy use and history. It takes a minute to set up.',
    body: (d) => `<div><div class="card overflow-hidden iconed"><button class="row" data-flip="demo"><span class="row-lead"><span class="tile" style="--t:#ff9f0a">${svg('tower')}</span><span class="row-text"><span class="row-label">Demo Mode</span><span class="row-sub">A pretend fan to try it with</span></span></span><span class="switch" role="switch" aria-checked="${d.demo}" aria-label="Demo Mode"><span class="knob"></span></span></button></div>
      <div class="section-foot">${d.demo ? 'You can connect your own fan later, under More → Connection.' : 'Leave this off to connect your own fan. It has to be plugged in and on the Wi-Fi, which you set up in Philips’ Air+ app.'}</div></div>
      ${d.demo ? '' : `<div><div class="card overflow-hidden iconed"><label class="row"><span class="row-lead"><span class="tile" style="--t:#0a84ff">${svg('upload')}</span><span class="row-text"><span class="row-label">Import a Backup</span><span class="row-sub">Names, history, schedules and rates</span></span></span><span class="row-trail">${CHEV}</span><input class="native-select" type="file" data-file="restore" accept=".json,application/json" aria-label="Import a Backup"></label></div>
      <div class="section-foot">Made with Export Backup in this app.</div></div>`}
      ${from.again ? '<button class="fill-btn big-btn" data-do="cancel">Leave Everything as It Is</button>' : ''}`,
    async leave() { if (!found && !data.units.some((u) => u.ip)) await look().catch((e) => { found = []; fail(e); }); },   // without a search you can still type it in
    actions: {
      async cancel() { await api('POST', '/api/setup', { cancel: true }); location.replace('/'); },
      async restore(file) {
        const r = await importBackup(file);
        S.settings = await api('GET', '/api/settings');
        Object.assign(data, { units: r.setup.units.map(unit), rates: ratesOf(S.settings), kept: data.kept + r.schedules, timezone: r.timezone || data.timezone });
        LG.toast(importedText(r), 'ok');
      },
    },
  };
  const fans = {
    id: 'fans', title: 'Your Fans', skip,
    text: 'Give each one a name. What comes after this is optional.',
    body: (d) => `${d.units.length || spare().length ? '' : `<div class="card"><div class="empty">${icon('search')}<div>No fans were found. Check that yours is plugged in and works in Air+, then search again, or type in its address.</div></div></div>`}
      ${spare().length ? `<div><div class="section-label"><span>Found</span></div><div class="card overflow-hidden iconed">${spare().map((x, i) => wizStatic('tower', '#30b0c7', x.name || 'Philips fan', [x.model, x.host].filter(Boolean).join(' · '), `<button class="tint-btn chip" data-do="add:${i}">Add</button>`)).join('')}</div></div>` : ''}
      ${d.units.map((u, i) => `<div><div class="section-label"><span>Fan ${i + 1}</span><button data-remove="units.${i}">Remove</button></div><div class="card overflow-hidden">
        ${wizField('Name', `units.${i}.name`, u.name, 'maxlength="40" placeholder="e.g. Bedroom"').replace('autocapitalize="off"', 'autocapitalize="words"')}
        ${wizField('IP address', `units.${i}.ip`, u.ip, 'inputmode="decimal" maxlength="86" placeholder="192.168.1.50"')}</div></div>`).join('')}
      ${d.units.length ? '<div class="card"><div class="prose"><b>Give your fan a fixed IP address.</b> In your router, reserve the one it has now (also called a static IP). Otherwise it can get a new one, and the app loses the fan.</div></div>' : ''}
      <button class="fill-btn big-btn" data-add="units"><span data-icon="plus"></span>Add by Hand</button>
      <div><div class="section-label"><span>Search</span></div><div class="card form flex gap-2"><input class="field" data-bind="subnet" value="${esc(d.subnet)}" inputmode="decimal" autocomplete="off" aria-label="Network to search" placeholder="192.168.1"><button class="tint-btn chip" data-do="find" data-enter data-busy="Looking…">${found ? 'Search Again' : 'Find Fans'}</button></div>
      <div class="section-foot">The first three parts of your network’s addresses. Air+ and your router show a fan’s own.${d.units.some((u) => u.slot) ? ' Removing a fan that was here before also deletes its history.' : ''}</div></div>`,
    check(d) {
      if (!d.units.length) return { say: 'Add at least one fan' };
      const twice = (k) => { const list = d.units.map((u) => u[k].trim().toLowerCase()); return list.findIndex((v, i) => list.indexOf(v) !== i); };
      for (const [i, u] of d.units.entries()) {
        if (!u.name.trim()) return { at: `units.${i}.name`, say: 'Give it a name, like Bedroom' };
        if (!u.ip.trim()) return { at: `units.${i}.ip`, say: 'Enter its IP address' };
        if (!isAddress(u.ip.trim())) return { at: `units.${i}.ip`, say: 'That isn’t an address. It looks like 192.168.1.50' };
      }
      const name = twice('name'), ip = twice('ip');
      return name >= 0 ? { at: `units.${name}.name`, say: 'Another one already has this name' } : ip >= 0 ? { at: `units.${ip}.ip`, say: 'Another fan already has this address' } : null;
    },
    actions: { add(i) { add(spare()[Number(i)]); }, async find() { await look(); LG.toast(found.length ? `Found ${found.length} fan${found.length === 1 ? '' : 's'}` : 'No fans found', found.length ? 'ok' : 'warn'); } },
  };

  /* ---------- optional ---------- */
  const location_ = {
    id: 'location', title: 'Location', skip,
    text: 'Your town gives you the weather and the air outside on the Remote. The time zone is what schedules and charts follow.',
    body: (d) => `<div><div class="section-label"><span>Weather</span></div>
        ${d.place ? `<div class="card overflow-hidden iconed"><div class="row static"><span class="row-lead grow"><span class="tile" style="--t:#30b0c7">${svg('cloud')}</span><span class="row-label truncate">${esc(d.place.name)}</span></span><button class="fill-btn chip" data-do="noPlace">Change</button></div></div>`
    : `<div class="card form flex gap-2"><input class="field" data-bind="placeQuery" value="${esc(d.placeQuery)}" placeholder="Town or city" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="search" aria-label="Town or city"><button class="tint-btn chip" data-do="search" data-enter data-busy="…">Search</button></div>
        ${places ? `<div class="card overflow-hidden iconed mt-3">${places.map((p, i) => `<button class="row" data-do="choose:${i}"><span class="row-lead grow"><span class="tile" style="--t:#30b0c7">${svg('cloud')}</span><span class="row-text"><span class="row-label truncate">${esc(p.name)}</span><span class="row-sub truncate">${esc(p.region)}</span></span></span><span class="row-trail">${CHEV}</span></button>`).join('') || '<div class="row static"><span class="row-sub">Nothing found. Try the nearest town.</span></div>'}</div>` : ''}`}
        <div class="section-foot">From Open-Meteo, a free service. Your server asks it for the weather of the town you choose.</div></div>
      <div><div class="section-label"><span>Time Zone</span></div><div id="setup-zone"></div><div class="section-foot">Tap the map or drag the pin: it takes the time zone of that place.</div></div>`,
    drawn: (root, d) => zonePicker(root.querySelector('#setup-zone'), d.timezone, (z) => { d.timezone = z; }),
    actions: {
      async search() { const q = data.placeQuery.trim(); if (q.length < 2) throw new Error('Type the name of your town'); places = await api('GET', `/api/weather/search?q=${encodeURIComponent(q)}`); },
      choose(i) { const p = places[Number(i)]; data.place = { name: [p.name, p.region.split(',')[0]].filter(Boolean).join(', '), lat: p.lat, lon: p.lon }; if (p.timezone) data.timezone = p.timezone; places = null; data.placeQuery = ''; },
      noPlace() { data.place = null; },
    },
  };

  const price = (label, path, value, sym) => `<div class="row block"><label class="row-label" for="f-${path}">${label}</label><div class="field-row"><span class="field-pre">${esc(sym)}</span><input class="field tnum" id="f-${path}" data-bind="${path}" inputmode="decimal" value="${esc(value)}" autocomplete="off"><span class="row-hint">per kWh</span></div></div>`;
  const number = (v) => Number(String(v).replace(',', '.'));
  const rates = {
    id: 'rates', title: 'Energy Rates', skip,
    text: 'What you pay for electricity, so Usage can show the cost. It’s on your bill.',
    body: ({ rates: r }) => `<div class="card overflow-hidden iconed">${wizSelect('Currency', 'rates.currency', r.currency, [...$i('rt-cur').options].map((o) => [o.value, o.text]), { icon: 'coin', color: '#30d158', redraw: true })}
        <div class="row block"><span class="row-lead"><span class="tile" style="--t:#ff9f0a">${svg('clock')}</span><span class="row-label">Tariff</span></span><div class="seg" data-seg="rates.tariff" data-redraw style="--n:2"><span class="seg-thumb"></span><button data-v="flat">Flat Rate</button><button data-v="tou">Peak / Off-Peak</button></div></div></div>
      <div class="card overflow-hidden">${r.tariff === 'flat' ? price('Rate', 'rates.flatRate', r.flatRate, r.currency)
    : price('Peak rate', 'rates.peakRate', r.peakRate, r.currency) + price('Off-peak rate', 'rates.offPeakRate', r.offPeakRate, r.currency) + wizTime('Off-peak starts', 'rates.offPeakStart', r.offPeakStart) + wizTime('Off-peak ends', 'rates.offPeakEnd', r.offPeakEnd)}</div>`,
    check({ rates: r }) {
      const bad = (r.tariff === 'flat' ? ['flatRate'] : ['peakRate', 'offPeakRate']).find((k) => String(r[k]).trim() === '' || !(number(r[k]) >= 0 && number(r[k]) <= 100));
      if (bad) return { at: `rates.${bad}`, say: 'Enter a price, like 0.25' };
      const t = r.tariff === 'tou' && ['offPeakStart', 'offPeakEnd'].find((k) => !/^\d\d:\d\d$/.test(r[k]));
      return t ? { at: `rates.${t}`, say: 'Choose a time' } : null;
    },
  };

  const steps = (a, b, unit_) => Array.from({ length: b - a + 1 }, (_, i) => [String(a + i), `${unit_ === '°' ? '' : unit_}${a + i}${unit_ === '°' ? '°' : ''}`]);
  const SPEEDS = [['auto', 'Auto'], ['sleep', 'Sleep (quietest)'], ...steps(1, 10, 'Speed '), ['turbo', 'Turbo']];
  const schedules = {
    id: 'schedules', title: 'Schedules', skip,
    text: 'Turn fans on or off by themselves. They run on your server, so every phone can be switched off.',
    body: (d) => `${d.kept ? `<div class="card"><div class="prose">${d.kept === 1 ? 'The schedule you already have is kept.' : `The ${d.kept} schedules you already have are kept.`}</div></div>` : ''}
      ${d.schedules.map((s, i) => `<div><div class="section-label"><span>Schedule ${i + 1}</span><button data-remove="schedules.${i}">Remove</button></div><div class="card overflow-hidden">
        <div class="row block"><div class="seg" data-seg="schedules.${i}.power" data-redraw style="--n:2"><span class="seg-thumb"></span><button data-v="on">Turn On</button><button data-v="off">Turn Off</button></div></div>
        ${d.units.length > 1 ? wizSelect('Fan', `schedules.${i}.unit`, s.unit, [['all', 'All fans'], ...d.units.map((u) => [u.key, u.name])]) : ''}
        ${wizTime('Time', `schedules.${i}.time`, s.time)}
        <div class="row block"><div class="days">${DAY_ORDER.map((n) => `<button class="chip${s.days.includes(n) ? ' is-active' : ''}" data-do="day:${i}.${n}" aria-pressed="${s.days.includes(n)}">${DOW[n].slice(0, 2)}</button>`).join('')}</div></div>
        ${s.power === 'on' ? wizSelect('Function', `schedules.${i}.func`, s.func, Object.entries(FUNC).map(([k, f]) => [k, f.label]), { redraw: true }) + (s.func === 'heat' ? wizSelect('Heat to', `schedules.${i}.target`, s.target, steps(5, 30, '°')) : wizSelect('Speed', `schedules.${i}.speed`, s.speed, SPEEDS)) : ''}</div></div>`).join('')}
      <button class="fill-btn big-btn" data-add="schedules"><span data-icon="plus"></span>Add Schedule</button>`,
    check(d) {
      for (const [i, s] of d.schedules.entries()) {
        if (!/^\d\d:\d\d$/.test(s.time)) return { at: `schedules.${i}.time`, say: 'Choose a time' };
        if (!s.days.length) return { at: `schedules.${i}.time`, say: 'Choose at least one day' };
      }
      return null;
    },
    actions: { day(what) { const [i, n] = what.split('.').map(Number), s = data.schedules[i]; s.days = s.days.includes(n) ? s.days.filter((x) => x !== n) : [...s.days, n]; } },
  };
  const actionOf = (s) => (s.power === 'off' ? { power: false } : { power: true, func: s.func, ...(s.func === 'heat' ? { target: Number(s.target) } : /^\d+$/.test(s.speed) ? { speed: Number(s.speed) } : { mode: s.speed }) });

  const theme = {
    id: 'theme', title: 'Theme',
    text: 'How the app looks on this device. Every phone, tablet and computer can have its own.',
    body: (d) => `<div class="card overflow-hidden iconed"><div class="row block"><span class="row-lead"><span class="tile" style="--t:#3a3a3c">${svg('moon')}</span><span class="row-text"><span class="row-label">Theme</span><span class="row-sub">Colourful follows what the fan is doing</span></span></span>
        <div class="seg" id="setup-theme" style="--n:3"><span class="seg-thumb"></span><button data-v="light">Light</button><button data-v="dark">Dark</button><button data-v="colourful">Colourful</button></div></div>
        ${d.look === 'colourful' ? '<div class="row block"><span class="row-sub">Colourful Style</span><div class="seg" id="setup-tone" style="--n:2"><span class="seg-thumb"></span><button data-v="light">Light</button><button data-v="dark">Dark</button></div></div>' : ''}
        <div class="row block"><span class="row-lead"><span class="tile">${svg('palette')}</span><span class="row-label">Accent Colour</span></span><div class="swatches" role="radiogroup" aria-label="Accent Colour">${ACCENTS.map(([k, c]) => `<button class="swatch" style="--c:${c}" role="radio" aria-checked="${k === (html.dataset.accent || 'green')}" aria-label="${k}" data-do="accent:${k}"></button>`).join('')}</div></div></div>
      <div class="section-foot">More, like the Liquid Glass and the text size, is under More → Appearance.</div>`,
    drawn(root, d) {
      d.look = currentTheme();   // the button at the top changes it too
      initSeg(root.querySelector('#setup-theme'), d.look, (v) => { setAppTheme(v); d.look = v; setTimeout(() => root.dispatchEvent(new Event('wizarddraw')), canAnimate() ? 300 : 0); });
      const tone = root.querySelector('#setup-tone');
      if (tone) initSeg(tone, load('ctone', 'dark'), setColourTone);
    },
    actions: { accent(k) { setAccent(k); } },
  };

  const ready = {
    id: 'ready', title: 'Ready', text: 'Check this over. Everything can be changed later under More.',
    body(d) {
      const r = d.rates, paid = (v) => `${r.currency}${number(v)}`, n = d.schedules.length + d.kept;
      return `<div><div class="section-label"><span>Fans</span></div><div class="card overflow-hidden iconed">${d.units.map((u) => wizStatic('tower', '#0a84ff', u.name, u.ip)).join('')}</div></div>
      <div><div class="section-label"><span>The Rest</span></div><div class="card overflow-hidden iconed">${wizStatic('cloud', '#30b0c7', 'Weather', d.place ? d.place.name : 'Not set')}${wizStatic('clock', '#ff9f0a', 'Time Zone', d.timezone.replace(/_/g, ' '))}
        ${wizStatic('coin', '#30d158', 'Energy Rates', r.tariff === 'flat' ? `${paid(r.flatRate)} per kWh` : `${paid(r.peakRate)} peak, ${paid(r.offPeakRate)} off-peak`)}${wizStatic('calendar', '#5e5ce6', 'Schedules', n ? String(n) : 'None yet')}</div></div>`;
    },
  };

  createWizard({
    screen: 'setup', title: 'Set Up', data,
    blank: { units: () => unit(), schedules: (d) => ({ unit: d.units.length > 1 ? 'all' : d.units[0].key, power: d.schedules.length % 2 ? 'off' : 'on', func: 'heat', target: '21', speed: 'auto', time: d.schedules.length % 2 ? '22:00' : '07:00', days: [1, 2, 3, 4, 5] }) },
    steps: (d) => (d.demo ? [{ ...welcome, next: 'Start the Demo', leave: null }] : [welcome, fans, location_, rates, schedules, theme, ready]),
    async finish(d) {
      const r = d.rates;
      await api('POST', '/api/setup', d.demo ? { demo: true, timezone: d.timezone } : {
        demo: false, units: d.units.map(({ slot, key, name, ip }) => ({ ...(slot && { slot }), key, name: name.trim(), ip: ip.trim() })), subnet: d.subnet.trim(), timezone: d.timezone,
        rates: { ...r, flatRate: number(r.flatRate), peakRate: number(r.peakRate), offPeakRate: number(r.offPeakRate) },
        ...(d.place && { weather: { lat: d.place.lat, lon: d.place.lon, place: d.place.name } }),
        // a schedule for a fan that has been removed since goes with it
        schedules: d.schedules.filter((s) => s.unit === 'all' || d.units.some((u) => u.key === s.unit)).map((s) => ({ unit: s.unit, time: s.time, days: s.days, action: actionOf(s) })),
      });
      store('boot', null);         // what was kept from before the setup
      location.replace('/');       // the app starts afresh with what was just set up
    },
  });
}
