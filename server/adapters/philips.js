'use strict';
/* Philips Air+ fans on the local network (encrypted CoAP, UDP 5683), through helper/philips_bridge.py.

   The helper keeps one live link per fan: it follows the fan's own pushed updates, checks that it's still there when
   they go quiet, and reconnects on its own. This side turns the fan's codes
   into the app's state (philips-map.js), sends commands, and restarts the helper if it ever exits. */
const path = require('path');
const { spawn } = require('child_process');
const readline = require('readline');
const { Adapter } = require('./base');
const { fromRaw, toRaw } = require('./philips-map');
const { kvGet, kvSet } = require('../db');

const HELPER = path.join(__dirname, '..', '..', 'helper', 'philips_bridge.py');
const PY = process.env.PHILIPS_PYTHON || 'python3';
// pushed updates that only move these are not news (the fan sends one every few seconds regardless)
const NOISE = new Set(['Runtime', 'free_memory', 'rssi', 'StatusType', 'D03R81', 'otacheck', 'wifilog', 'blelog']);

class PhilipsAdapter extends Adapter {
  constructor(settings, log, slots) {
    super('philips', settings, log, slots);
    this.proc = null; this.req = 0; this.waiting = new Map();
    this.link = {}; this.lastPub = {}; this.lastRaw = {};
    this.memo = kvGet('philips.memo', {});        // per fan: the last manual speed, when its timer was set, the light's switch
    this.restarts = 0;
  }
  host(slot) { return String((this.settings.units[slot] || {}).ip || '').trim(); }

  async start() {
    this.started = true;
    this.spawn();
    for (const s of this.slots) if (!this.host(s)) this.publish(s, { online: false });
    this.overall();
  }
  /* a helper that is up and ready (a connection test or a scan may use an adapter that was never started) */
  ensure() {
    if (!this.proc) this.spawn();
    return this.readyP || Promise.reject(new Error('The Philips helper could not start'));
  }
  spawn() {
    if (this.stopped && !this.temp) return;
    this.readyP = new Promise((res, rej) => { this.readyRes = res; this.readyRej = rej; setTimeout(() => rej(new Error('The Philips helper did not start')), 15000); });
    this.readyP.catch(() => {});
    const p = this.proc = spawn(PY, ['-u', HELPER], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, HA_TOKEN: '', APP_PASSWORD: '' } });   // -u: every line at once; it has no use for the secrets
    readline.createInterface({ input: p.stdout }).on('line', (l) => { let m; try { m = JSON.parse(l); } catch (e) { return; } this.onMsg(m); });
    readline.createInterface({ input: p.stderr }).on('line', (l) => { this.lastErr = l; this.log.debug('helper:', l); });
    p.on('error', (e) => { this.log.error(`can't start the Philips helper (${PY}): ${e.message}`); this.setStatus('error', 'The Philips helper is missing from this install'); });
    p.on('exit', (code) => {
      if (this.readyRej) this.readyRej(new Error(`The Philips helper stopped: ${this.lastErr || `exit ${code}`}`));
      if (this.proc !== p) return;
      this.proc = null;
      for (const [, w] of this.waiting) w.rej(new Error('The connection to the fan restarted, try again'));
      this.waiting.clear();
      if (this.stopped || this.temp) return;
      const wait = Math.min(30, 2 ** Math.min(5, this.restarts++));
      this.log.warn(`helper exited (${code}); restarting in ${wait} s`);
      setTimeout(() => this.spawn(), wait * 1000);
    });
  }
  write(o) { if (this.proc && this.proc.stdin.writable) this.proc.stdin.write(JSON.stringify(o) + '\n'); }
  call(op, args, ms = 90000) {   // the helper sends a command again if the fan misses it, up to 35 s in all, and may ask for a fresh status after it
    if (!this.proc) return Promise.reject(new Error('The connection to the fan is restarting, try again in a moment'));
    const req = ++this.req;
    return new Promise((res, rej) => {
      const t = setTimeout(() => { this.waiting.delete(req); rej(new Error("The fan didn't answer in time")); }, ms);
      this.waiting.set(req, { res: (v) => { clearTimeout(t); res(v); }, rej: (e) => { clearTimeout(t); rej(e); } });
      this.write({ op, req, ...args });
    });
  }

  onMsg(m) {
    if (m.ev === 'ready') {
      this.restarts = 0;
      if (this.readyRes) this.readyRes();
      this.readyRej = null;
      if (!this.temp) for (const s of this.slots) if (this.host(s)) this.write({ op: 'watch', id: s, host: this.host(s), lamp: (this.memo[s] || {}).lamp });
    } else if (m.ev === 'reply') {
      const w = this.waiting.get(m.req); if (!w) return;
      this.waiting.delete(m.req);
      if (m.ok) w.res(m.data); else w.rej(new Error(m.error || 'The fan refused that'));
    } else if (m.ev === 'link') {
      this.link[m.id] = m;
      if (m.state !== 'online' && this.state[m.id]) this.publish(m.id, { online: false, linkMessage: m.message || '' });
      this.overall();
    } else if (m.ev === 'status') {
      this.onStatus(m.id, m.status || {}, m.via);
    } else if (m.ev === 'log') {
      this.log[m.level === 'warn' ? 'warn' : m.level === 'info' ? 'info' : 'debug'](m.msg);
    }
  }

  onStatus(slot, raw, via) {
    if (!this.state[slot]) return;
    const prev = this.lastRaw[slot] || {};
    const news = Object.keys(raw).some((k) => !NOISE.has(k) && String(raw[k]) !== String(prev[k]));
    this.lastRaw[slot] = raw;
    const st = fromRaw(raw);
    const memo = this.memo[slot] || (this.memo[slot] = {});
    if (st.mode === 'manual' && st.speed && memo.lastSpeed !== st.speed) { memo.lastSpeed = st.speed; this.saveMemo(); }
    if (raw.D0312D !== undefined && memo.lamp !== raw.D0312D) { memo.lamp = raw.D0312D; this.saveMemo(); }   // so the helper can put it back after a nudge
    // the fan doesn't say how long its timer has left, so remember when it was set (from here, the remote or Air+)
    if (st.timer !== (memo.timer || 0)) { memo.timer = st.timer; memo.timerSetAt = st.timer ? Date.now() : null; this.saveMemo(); }
    st.timerEndsAt = st.timer && memo.timerSetAt ? memo.timerSetAt + st.timer * 60e3 : null;
    st.raw = raw;
    st.linkMessage = '';
    const now = Date.now();
    if (news || via === 'set' || !this.lastPub[slot] || now - this.lastPub[slot] > 30e3 || !this.state[slot].online) {
      this.lastPub[slot] = now;
      this.publish(slot, st);
    }
  }
  saveMemo() { kvSet('philips.memo', this.memo); }

  overall() {
    const watched = this.slots.filter((s) => this.host(s));
    if (!watched.length) return this.setStatus('error', 'Add your fan’s IP address under More → Connection');
    const on = watched.filter((s) => this.link[s] && this.link[s].state === 'online').length;
    if (on === watched.length) return this.setStatus('connected', watched.length > 1 ? `${on} fans on the local network` : 'Local network');
    if (on) return this.setStatus('partial', `${on} of ${watched.length} fans connected`);
    const l = this.link[watched[0]];
    this.setStatus(l && l.state === 'offline' ? 'error' : 'connecting', (l && l.message) || 'Connecting…');
  }

  async command(slot, cmd) {
    if (!this.host(slot)) throw new Error('Add this fan’s IP address under More → Connection first');
    const data = toRaw(cmd, this.state[slot], this.memo[slot] || {});
    if (!Object.keys(data).length) return;
    if (data.D0312F !== undefined) return this.setLight(slot, data);
    const REMOTE = 'Reset it on the fan instead: hold the remote’s Oscillation and Timer buttons together for 3 seconds.';
    const r = await this.call('set', { id: slot, data }).catch((e) => {
      if (cmd.filterReset && /didn.t accept/.test(e.message)) throw Object.assign(new Error(`The fan didn’t take the reset from the app. ${REMOTE}`), { status: 409 });
      throw e;
    });
    // a filter's hours start counting down again at once, so a reset counts when it reads within 2 hours of full
    const fresh = cmd.filterReset && r && r.status && Object.entries(data).every(([k, v]) => Math.abs(Number(r.status[k]) - v) <= 2);
    if (r && r.confirmed === false && !fresh) {
      this.log.info(`${slot}: sent ${JSON.stringify(data)}, not confirmed yet`);
      // a filter count either starts again or it doesn't: say so, with the way that always works
      if (cmd.filterReset) throw Object.assign(new Error(`The fan didn’t take the reset from the app. ${REMOTE}`), { status: 409 });
    }
  }

  /* A brightness: the switch first, then the level in a message of its own, the way the fan reads when Air+ sets it */
  async setLight(slot, { D0312F, ...rest }) {
    const set = (data) => this.call('set', { id: slot, data });
    const took = (data) => set(data).then((r) => !(r && r.confirmed === false), (e) => { if (/didn.t accept/.test(e.message)) return false; throw e; });
    if (Object.keys(rest).length && !(await took(rest))) await set(rest.D0312D === 10 ? { ...rest, D0312D: 100 } : rest);   // a fan that only knows off and on
    if (!(await took({ D0312F }))) throw Object.assign(new Error('The light is on, but the fan didn’t take that brightness'), { status: 409 });
  }

  async test() {
    this.temp = true;
    await this.ensure();
    const devices = [], errors = [];
    for (const s of this.slots) {
      const h = this.host(s); if (!h) continue;
      try { const st = await this.call('probe', { host: h }, 70000); devices.push({ slot: s, host: h, name: st.D01S03 || st.name, model: st.D01S05 || st.modelid, firmware: st.D01S12 }); }
      catch (e) { errors.push(`${h}: ${e.message}`); }
    }
    if (!devices.length && !errors.length) return { ok: false, error: 'Enter your fan’s IP address first', devices };
    return { ok: !errors.length, error: errors.join(' · ') || undefined, devices };
  }
  async scan(subnet) { if (!this.started) this.temp = true; await this.ensure(); return this.call('scan', { subnet }, 60000); }

  async stop() {
    this.stopped = true;
    const p = this.proc; this.proc = null;
    if (p) { try { p.stdin.end(); } catch (e) {} setTimeout(() => { try { p.kill('SIGTERM'); } catch (e) {} }, 1500); }
  }
}

module.exports = { PhilipsAdapter };
