'use strict';
/* Starts the real server on a free port with its own empty data folder. Everything is stopped and removed afterwards. */
const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');

const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); });
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
async function until(what, fn, ms = 20000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) { const v = await fn().catch(() => null); if (v) return v; }
  throw new Error(`Waited too long for ${what}`);
}

/* env may name a data folder in CONFIG_DIR, to go on with one from before */
async function startServer(t, env = {}) {
  const port = await freePort(), dir = env.CONFIG_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'fan-test-'));
  const p = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'index.js')], {
    env: { PATH: process.env.PATH, PORT: port, CONFIG_DIR: dir, TZ: 'Etc/UTC', LOG_LEVEL: 'error', WEATHER_MODE: 'off', ...env }, stdio: ['ignore', 'inherit', 'inherit'],
  });
  const gone = new Promise((r) => { p.on('exit', r); }), stop = () => { p.kill(); return gone; };
  t.after(async () => { await stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${port}`;
  await until('the server', async () => (await fetch(`${base}/api/health`)).ok);
  const call = (method, url, body, headers = {}) => fetch(base + url, { method, redirect: 'manual', headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  return { base, port, dir, stop, call, json: async (...a) => (await call(...a)).json() };
}

module.exports = { startServer, freePort, until, sleep };
