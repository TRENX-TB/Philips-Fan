'use strict';
/* Demo backend: simulated Philips AMF870 fans. Each one is simulated as the fan's own status codes, starting from the
   status of a real one, and turned into the app's state by the same map the real connection uses (philips-map.js), so
   demo mode exercises the same path. The room warms while heating, PM2.5 and allergens drift, filter hours tick down,
   and the timer turns the fan off. State survives restarts. */
const { Adapter } = require('./base');
const { fromRaw, toRaw } = require('./philips-map');
const { kvGet, kvSet } = require('../db');

const TICK_MS = 4000;
const REAL = {   // from a real AMF870/35 (tools/fake-fan/status.json is a full one)
  ConnectType: 'Online', D01S03: 'Bedroom', D01S04: 'Pegasus', D01S05: 'AMF870/35', D01S12: '0.9.1', WifiVersion: 'AWS_Philips_AIR_Combo@86',
  DeviceId: 'demo-amf870', D03102: 1, D03103: 0, D0310A: 3, D0310C: 0, D0310D: 10, D0310E: 24, D03110: 0, D0312A: 1, D0312D: 100, D0312F: 100,
  D03120: 1, D03122: 2, D03125: 58, D03130: 100, D03134: 1, D03180: 1, D03221: 2, D03224: 212, D03240: 0, D0320F: 0,
  D05207: 720, D0520D: 364, D05408: 14400, D0540E: 8640, rssi: -38,
};

function outdoorAt(ts) {
  const d = new Date(ts);
  const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const season = 11 + 7 * Math.cos((2 * Math.PI * (doy - 200)) / 365);   // ≈4 °C in Jan, ≈18 °C in Jul
  const hour = d.getHours() + d.getMinutes() / 60;
  return season + 3.5 * Math.cos((2 * Math.PI * (hour - 15)) / 24);
}

class MockAdapter extends Adapter {
  constructor(settings, log, slots) {
    super('mock', settings, log, slots);
    const saved = kvGet('mock.fans', null) || {};
    this.sim = {};
    slots.forEach((s, i) => {
      this.sim[s] = saved[s] && saved[s].raw && saved[s].raw.D0310A ? saved[s] : {
        raw: { ...REAL, DeviceId: `demo-${s}`, D01S03: i ? `Fan ${i + 1}` : 'Bedroom', D03102: i ? 0 : 1, D0310A: i ? 1 : 3, D0310C: i ? 4 : 0, D0310D: i ? 4 : 10, D03224: i ? 194 : 212, D03125: i ? 52 : 58 },
        room: i ? 19.4 : 21.2, timerEnds: 0, lastSpeed: 4,
      };
    });
    this.last = Date.now();
  }
  async start() {
    this.setStatus('connected', 'Demo mode');
    this.tick(true);
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }
  async stop() { this.stopped = true; clearInterval(this.timer); this.save(); }
  save() { kvSet('mock.fans', this.sim); }

  tick(first) {
    const now = Date.now();
    const dt = first ? 0 : Math.min(30, (now - this.last) / 1000), dth = dt / 3600;
    this.last = now;
    const out = outdoorAt(now);
    for (const slot of this.slots) {
      const f = this.sim[slot], r = f.raw;
      const on = r.D03102 === 1, fn = r.D0310A, mode = r.D0310C;
      // the speed it runs at follows the setting (in Heating the fan picks its own airflow)
      let want = r.D0310D;
      if (on) {
        if (mode === 18) want = 10; else if (mode === 17) want = 1;
        else if (mode >= 1 && mode <= 10 && fn !== 3) want = mode;
        else if (mode === 0 && fn !== 3) want = Math.max(1, Math.min(10, 2 + Math.floor(r.D03221 / 6)));
        else if (fn === 3) want = f.room < r.D0310E - 0.3 ? 10 : 6;
      }
      r.D0310D = want === r.D0310D ? want : r.D0310D + Math.sign(want - r.D0310D) * Math.min(Math.abs(want - r.D0310D), Math.max(1, Math.round(dt / 0.8)));
      // the room: towards a "house" temperature, pushed up while heating (2.2 kW, a bedroom)
      const ambient = 0.25 * out + 0.75 * 17.5;
      const heating = on && fn === 3 && f.room < r.D0310E - 0.2;
      f.room += ((heating ? 1.6 : 0) + (ambient - f.room) * 0.18) * dth;
      if (on && fn === 3 && f.room > r.D0310E + 0.25) f.room = r.D0310E + 0.25;
      r.D03224 = Math.round((f.room + (Math.random() - 0.5) * 0.08) * 10);
      r.D03125 = Math.round(Math.max(32, Math.min(70, r.D03125 + (heating ? -0.4 : 0.15) * dth * 10 + (Math.random() < dt / 60 ? Math.sign(Math.random() - 0.5) : 0))));
      if (Math.random() < dt / 20) {
        const clean = on ? -1 : 1;
        r.D03221 = Math.max(1, Math.min(60, r.D03221 + (Math.random() < 0.6 ? clean : -clean)));
        r.D03120 = Math.max(1, Math.min(12, 1 + Math.floor(r.D03221 / 9)));
        r.D03122 = Math.max(1, Math.min(3, r.D03122 + (Math.random() < 0.12 ? (r.D03122 >= 2 ? -1 : 1) : 0)));
      }
      if (on) { r.D0520D = Math.max(0, r.D0520D - dth); r.D0540E = Math.max(0, r.D0540E - dth); }
      if (f.timerEnds && now >= f.timerEnds) { r.D03102 = 0; r.D03110 = 0; f.timerEnds = 0; }
      r.rssi = -38 + Math.round((Math.random() - 0.5) * 3);
      const st = fromRaw({ ...r, D0520D: Math.round(r.D0520D), D0540E: Math.round(r.D0540E) });
      st.timerEndsAt = f.timerEnds || null;
      st.raw = { simulator: true, ...r, D0520D: Math.round(r.D0520D), D0540E: Math.round(r.D0540E), roomExact: Math.round(f.room * 100) / 100, outdoor: Math.round(out * 10) / 10 };
      this.publish(slot, st);
    }
    if (!this._saveT || now - this._saveT > 600e3) { this._saveT = now; this.save(); }
  }

  async command(slot, cmd) {
    const f = this.sim[slot], r = f.raw;
    const data = toRaw(cmd, fromRaw(r), { lastSpeed: f.lastSpeed });
    Object.assign(r, data);
    if (data.D0310C >= 1 && data.D0310C <= 10) f.lastSpeed = data.D0310C;
    if (data.D0310C === 18) r.D0310A = 2;             // Turbo runs in Circulation with every outlet open
    if (data.D0310C === 17) r.D0312D = 0;             // Sleep turns the display light off
    if (cmd.timer !== undefined) f.timerEnds = cmd.timer ? Date.now() + cmd.timer * 60e3 : 0;
    await new Promise((res) => setTimeout(res, 180));   // a real fan answers in 0.1–0.2 s
    this.save();
    this.tick();
  }

  async test() { return { ok: true, devices: this.slots.map((s) => ({ slot: s, host: 'demo', name: this.sim[s].raw.D01S03, model: 'AMF870/35 (simulated)' })) }; }
}

module.exports = { MockAdapter, outdoorAt };
