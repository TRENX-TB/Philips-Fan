'use strict';
/* Philips Air Performer AMF870 ("Pegasus") — what the fan's status codes mean, and how app commands become codes.

   Mapped from a real AMF870/35 (firmware 0.9.1, Wi-Fi AWS_Philips_AIR_Combo@86), its real status
   responses and a live control test, checked against the AMF870 user manual and the Home Assistant
   integration philips_airpurifier_coap. The demo backend and the stand-in fake fan produce the same codes, so all
   three paths go through this one file.

     D03102 power 0/1                   D0310A function 1 Fan · 2 Circulation · 3 Heating
     D0310C mode 0 Auto · 1–10 Manual speed · 17 Sleep · 18 Turbo
     D0310D the speed the fan is running at (in Heating the fan sets its own airflow: the manual speeds are for Fan
            and Circulation only, and the remote's arrows set the temperature instead)
     D0310E heating target °C (1–37)    D0320F oscillation: 0 off, else the sweep angle in degrees (45/90/180/270/350)
     D03110 timer: 0 off · 1 30 min · 2 1 h · 5 4 h · 9 8 h (the remote's four steps)
     D03103 child lock · D0312D display light: 0 off, 100 on, 10 while Air+ sets the level · D0312F that level, 0–100 in tens (both seen on a real fan) · D03130 beep 0/100 · D03134 sensors in standby · D03180 Auto+ AI
     D0312A index shown on the display: 0 allergens · 1 PM2.5 · 2 gas
     D03224 room temperature ×10 · D03125 humidity % · D03221 PM2.5 µg/m³ · D03122 gas level · D03120 allergen index
     D0520D / D05207 filter cleaning: hours left / interval · D0540E / D05408 filter: hours left / lifetime
     D03240 error (E1 motor, E6 heater) · D01S03 name · D01S05 model · D01S12 firmware */

const FUNCS = ['fan', 'circulation', 'heat'];
const FUNC_CODE = { fan: 1, circulation: 2, heat: 3 };
const CODE_FUNC = { 1: 'fan', 2: 'circulation', 3: 'heat' };
const MODES = ['auto', 'manual', 'sleep', 'turbo'];
const OSC_ANGLES = [45, 90, 180, 270, 350];
// timer: minutes ↔ the fan's code
const TIMER_CODE = { 0: 0, 30: 1, 60: 2, 240: 5, 480: 9 };
const CODE_TIMER = { 0: 0, 1: 30, 2: 60, 3: 120, 4: 180, 5: 240, 6: 300, 7: 360, 8: 420, 9: 480, 10: 540, 11: 600, 12: 660, 13: 720 };
const TIMERS = [30, 60, 240, 480];
const INDEXES = ['allergen', 'pm25', 'gas'];

const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v));
const pct = (left, total) => (n(left) == null || !(n(total) > 0) ? null : Math.max(0, Math.min(100, Math.round((n(left) / n(total)) * 100))));

/* raw status → the app's fan state */
function fromRaw(raw) {
  const r = raw || {};
  const m = n(r.D0310C);
  const mode = m === 17 ? 'sleep' : m === 18 ? 'turbo' : m >= 1 && m <= 10 ? 'manual' : 'auto';
  const osc = n(r.D0320F) || 0;
  const err = n(r.D03240);
  const fn = CODE_FUNC[n(r.D0310A)] || 'fan';
  return {
    online: true,                                         // it answered here (its ConnectType is about Philips' cloud)
    power: n(r.D03102) === 1,
    func: fn,
    mode,
    speed: mode === 'manual' ? m : null,                  // the manual speed that's set (1–10)
    fanSpeed: n(r.D0310D),                                // the speed it's running at
    target: n(r.D0310E),
    oscillation: osc > 0 ? osc : 0,
    timer: CODE_TIMER[n(r.D03110)] ?? 0,
    light: n(r.D0312D) == null ? null : n(r.D0312D) ? n(r.D0312F) || 100 : 0,   // 0 off, else the level (10–100). The switch decides: a fan can be lit and report level 0
    childLock: n(r.D03103) === 1,
    beep: n(r.D03130) == null ? null : n(r.D03130) > 0,
    autoPlus: n(r.D03180) == null ? null : n(r.D03180) === 1,
    standbySensors: n(r.D03134) == null ? null : n(r.D03134) === 1,
    displayIndex: INDEXES[n(r.D0312A)] || null,
    indoorTemp: n(r.D03224) == null ? null : n(r.D03224) / 10,
    humidity: n(r.D03125),
    pm25: n(r.D03221),
    gas: n(r.D03122),
    allergen: n(r.D03120),
    filters: {
      clean: { hoursLeft: n(r.D0520D), hours: n(r.D05207), pct: pct(r.D0520D, r.D05207) },
      replace: { hoursLeft: n(r.D0540E), hours: n(r.D05408), pct: pct(r.D0540E, r.D05408) },
    },
    errorCode: err ? (err === 1 ? 'E1' : err === 6 ? 'E6' : `E${err}`) : null,
    rssi: n(r.rssi),
    device: { id: r.DeviceId || null, name: r.D01S03 || null, model: r.D01S05 || null, firmware: r.D01S12 || null, wifi: r.WifiVersion || null },
    features: { heat: true, oscillation: true, timer: true, light: true, childLock: true, purifier: true, humidity: r.D03125 != null, pm25: r.D03221 != null, gas: r.D03122 != null, allergen: r.D03120 != null, filters: r.D0540E != null },
    limits: { min: 1, max: 37 },
  };
}

/* An app command (already validated) → the codes to send. `cur` is the fan's current state, for commands that
   depend on it (picking Manual goes back to the last manual speed). */
function toRaw(cmd, cur = {}, memo = {}) {
  const d = {};
  if (cmd.power !== undefined) d.D03102 = cmd.power ? 1 : 0;
  if (cmd.func !== undefined) d.D0310A = FUNC_CODE[cmd.func];
  if (cmd.mode !== undefined) {
    if (cmd.mode === 'auto') d.D0310C = 0;
    else if (cmd.mode === 'sleep') d.D0310C = 17;
    else if (cmd.mode === 'turbo') d.D0310C = 18;
    else d.D0310C = Math.max(1, Math.min(10, Number(cmd.speed || memo.lastSpeed || cur.speed || cur.fanSpeed || 4)));
  }
  if (cmd.speed !== undefined) d.D0310C = Math.max(1, Math.min(10, Math.round(Number(cmd.speed))));
  if (cmd.target !== undefined) d.D0310E = Math.max(1, Math.min(37, Math.round(Number(cmd.target))));
  if (cmd.oscillation !== undefined) d.D0320F = Number(cmd.oscillation) || 0;
  if (cmd.timer !== undefined) d.D03110 = TIMER_CODE[Number(cmd.timer)] ?? 0;
  if (cmd.light !== undefined) {   // the switch turns it on and off (level 0 alone leaves it lit)
    const level = cmd.light === true ? 0 : Number(cmd.light), sw = Number(cur.raw && cur.raw.D0312D);
    if (!cmd.light) d.D0312D = 0;
    else if (!level) d.D0312D = 100;
    else {   // when Air+ sets it the switch reads 10 and only the level moves; with 100 sent along, the real fan didn't dim
      if (!(sw > 0 && sw < 100)) d.D0312D = 10;
      d.D0312F = level;
    }
  }
  if (cmd.childLock !== undefined) d.D03103 = cmd.childLock ? 1 : 0;
  if (cmd.beep !== undefined) d.D03130 = cmd.beep ? 100 : 0;
  if (cmd.displayIndex !== undefined) d.D0312A = INDEXES.indexOf(cmd.displayIndex);
  // a filter reset writes its hours left back to the full count (D05207 / D05408), as Philips' own app does
  const f = cur.filters || {};
  if (cmd.filterReset === 'clean') d.D0520D = Number(f.clean && f.clean.hours) || 720;
  if (cmd.filterReset === 'replace') d.D0540E = Number(f.replace && f.replace.hours) || 14400;   // the AMF870 reports 14400
  // turning on with other changes: power first in the same message (the fan applies them together)
  return d;
}

module.exports = { fromRaw, toRaw, FUNCS, MODES, OSC_ANGLES, TIMERS, INDEXES };
