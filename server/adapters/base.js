'use strict';
/* Every backend turns its device data into this one normalised shape, so the rest of the app
   (UI, scheduler, energy tracking) never needs to know where the data came from.

   {
     online, power, func: fan|circulation|heat, mode: auto|manual|sleep|turbo, speed (manual speed 1–10 or null),
     fanSpeed (the speed it is running at), target (heating °C), oscillation (0 = off, else degrees), timer (minutes, 0 = off),
     light (0–100), childLock, beep, autoPlus, standbySensors, displayIndex,
     indoorTemp, humidity, pm25, gas, allergen,
     filters: { clean: { hoursLeft, hours, pct }, replace: { hoursLeft, hours, pct } },
     errorCode, rssi, features: {…}, limits: { min, max }, device: { id, name, model, firmware, wifi }, raw: {…as reported…}
   } */
const EventEmitter = require('events');

function blankState() {
  return {
    online: false, power: false, func: 'fan', mode: 'auto', speed: null, fanSpeed: null, target: 22, oscillation: 0, timer: 0,
    light: null, childLock: false, beep: null, autoPlus: null, standbySensors: null, displayIndex: null,
    indoorTemp: null, humidity: null, pm25: null, gas: null, allergen: null, outdoorTemp: null,
    filters: { clean: { hoursLeft: null, hours: null, pct: null }, replace: { hoursLeft: null, hours: null, pct: null } },
    errorCode: null, rssi: null,
    features: { heat: true, oscillation: true, timer: true, light: true, childLock: true, purifier: true, humidity: false, pm25: false, gas: false, allergen: false, filters: false },
    limits: { min: 1, max: 37 },
    device: { id: null, name: null, model: null, firmware: null, wifi: null },
    raw: {},
  };
}

class Adapter extends EventEmitter {
  constructor(name, settings, log, slots = ['unit1']) {
    super();
    this.name = name;
    this.settings = { ...settings, units: { ...settings.units } };
    for (const s of slots) this.settings.units[s] = this.settings.units[s] || {};
    this.log = log;
    this.slots = slots;
    this.state = Object.fromEntries(slots.map((s) => [s, blankState()]));
    this.status = { state: 'connecting', message: 'Starting…' };
    this.stopped = false;
  }
  setStatus(state, message = '') {
    if (this.status.state === state && this.status.message === message) return;
    this.status = { state, message };
    this.emit('status', this.status);
  }
  publish(slot, patch) {
    const cur = this.state[slot];
    const next = { ...cur, ...patch };
    for (const k of ['filters', 'features', 'limits', 'device']) if (patch[k]) next[k] = { ...cur[k], ...patch[k] };
    this.state[slot] = next;
    this.emit('state', slot, next);
  }
  async start() {}
  async stop() { this.stopped = true; }
  async command() { throw new Error('Not supported by this connection'); }
  async test() { return { ok: true, devices: [] }; }
  async scan() { return []; }
}

module.exports = { Adapter };
