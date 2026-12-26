'use strict';
/* What stands between the network and the app, in the order it is checked:
   1. headers that tell the browser what the page may load and who may frame it
   2. a limit on requests per address
   3. the address the app was opened at, so a website can't point its own name at it (DNS rebinding)
   4. an optional login (APP_PASSWORD)
   5. changes must come from the app's own page or from a script, not from another website (CSRF) */
const crypto = require('crypto');
const net = require('net');

/* app.use(require('./security')({ name, html, config, log }));      before everything else, express.json() included
     html      the page, as text: its scripts are fingerprinted. If it changes, start again
     config    { login: { username, password }, allowedHosts: [], frameAncestors: '' }      from APP_USERNAME, APP_PASSWORD, ALLOWED_HOSTS, FRAME_ANCESTORS
     costlyPaths   the routes that make the server do a lot (scans, tests of a connection, backup, reset)
     openPaths     what may be fetched without the login: nothing in it may say anything about the home */
module.exports = function security({ name, html, config, log = console,
  costlyPaths = /^\/api\/(connection\/test|scan|backup|reset|setup|update\/check)\/?$/i,
  openPaths = /^\/(api\/health|manifest\.webmanifest|favicon[\w.-]*|icon-\d+\.png|apple-touch-icon\.png)$/ }) {
  /* names that only exist on a home network, and any plain IP address */
  const LOCAL_NAME = /^[^.]+$|\.(local|lan|home|internal|localdomain|home\.arpa|ts\.net)$/;
  const urlOf = (s) => { try { return new URL(s); } catch (e) { return null; } };
  function allowedHost(header) {
    if (!header || config.login.password || config.allowedHosts.includes('*')) return true;   // with a login, a borrowed name gets a stranger nowhere
    const u = urlOf(`http://${header}`);
    if (!u) return false;
    const host = u.hostname.replace(/\.$/, '');
    return !!net.isIP(host.replace(/^\[|\]$/g, '')) || LOCAL_NAME.test(host) || config.allowedHosts.includes(host);
  }

  /* Browsers say which page a change comes from. Scripts (curl, Home Assistant) say nothing, and are let through. */
  function fromOurPage(req) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
    const site = req.headers['sec-fetch-site'];   // only sent over https and to localhost
    if (site) return site === 'same-origin' || site === 'none';
    if (!req.headers.origin) return true;
    const from = urlOf(req.headers.origin);
    return !!from && (from.host === req.headers.host || config.allowedHosts.includes(from.hostname));
  }

  /* ---------- login ---------- */
  const { username, password } = config.login, expected = password ? Buffer.from(`${username}:${password}`) : null;
  function same(given) {   // compared in full, whatever its length, so the time it takes says nothing about how much was right
    const padded = Buffer.alloc(expected.length);
    given.copy(padded);
    return crypto.timingSafeEqual(padded, expected) && given.length === expected.length;
  }
  function login(req) {   // 'ok', 'none' (nothing sent yet) or 'wrong'
    if (!expected) return 'ok';
    const m = /^Basic\s+(\S+)$/i.exec(req.headers.authorization || '');
    if (!m) return 'none';
    let given = Buffer.from(m[1], 'base64').toString('utf8');
    if (!username) given = given.slice(given.indexOf(':'));   // without APP_USERNAME any name will do
    return same(Buffer.from(given)) ? 'ok' : 'wrong';
  }

  /* ---------- limits ---------- */
  function counter(ms) {   // how often each key was seen in the current window
    const seen = new Map();
    setInterval(() => seen.clear(), ms).unref();
    return {
      get: (key) => seen.get(key) || 0,
      add(key) { if (seen.size > 5000) seen.clear(); const n = (seen.get(key) || 0) + 1; seen.set(key, n); return n; },
    };
  }
  const PER_MINUTE = 600, COSTLY_PER_MINUTE = 60, WRONG_LOGINS = 10;
  const requests = counter(60e3), costly = counter(60e3), wrong = counter(5 * 60e3);

  /* ---------- headers ---------- */
  /* The page's scripts are written into it, so the browser is given the fingerprint of each one, and of each button's
     onclick: anything else that finds its way into the page doesn't run. */
  function pagePolicy(html) {
    const accents = [...new Set([...html.matchAll(/data-accent="?(\w+)/g)].map((m) => m[1]))];   // setAccent('${name}') is one button per colour
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/gi)].map((m) => m[1]);
    const handlers = [...html.matchAll(/ on[a-z]+="([^"]+)"/g)].flatMap(([, code]) => (/\$\{\w+\}/.test(code) ? accents.map((a) => code.replace(/\$\{\w+\}/, a)) : [code]));
    const prints = [...new Set([...scripts, ...handlers])].map((s) => `'sha256-${crypto.createHash('sha256').update(s).digest('base64')}'`);
    return [
      "default-src 'none'",
      `script-src 'unsafe-hashes' ${prints.join(' ')}`,
      "style-src 'unsafe-inline'",
      "img-src 'self' data: blob:",   // the glass takes its pictures as data: images
      "connect-src 'self'",
      "manifest-src 'self'",
      "base-uri 'none'",
      "form-action 'none'",
      `frame-ancestors 'self' ${config.frameAncestors}`.trim(),
    ].join('; ');
  }

  function guard(html) {
    const policy = pagePolicy(html);
    const refuse = (req, res, status, error) => (req.path.startsWith('/api/') ? res.status(status).json({ error }) : res.status(status).type('text/plain').send(error));
    return (req, res, next) => {
      res.set({
        'Content-Security-Policy': policy,
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      });
      if (openPaths.test(req.path)) return next();
      const tooMany = () => refuse(req, res.set('Retry-After', '60'), 429, 'Too many requests. Try again in a minute.');
      if (requests.add(req.ip) > PER_MINUTE) return tooMany();
      if (!allowedHost(req.headers.host)) {
        log.warn(`refused a request for "${String(req.headers.host).slice(0, 80)}": add it to ALLOWED_HOSTS if it is yours`);
        return refuse(req, res, 403, 'This address isn’t on the app’s list. If it’s yours, add it to the ALLOWED_HOSTS setting of the container.');
      }
      if (wrong.get(req.ip) >= WRONG_LOGINS) return refuse(req, res.set('Retry-After', '300'), 429, 'Too many wrong passwords. Try again in 5 minutes.');
      const who = login(req);
      if (who !== 'ok') {
        if (who === 'wrong' && wrong.add(req.ip) === WRONG_LOGINS) log.warn(`${WRONG_LOGINS} wrong passwords from ${req.ip}`);
        return refuse(req, res.set('WWW-Authenticate', `Basic realm="${name}", charset="UTF-8"`), 401, 'Sign in first');
      }
      if (!fromOurPage(req)) return refuse(req, res, 403, 'That request came from another website');
      if (costlyPaths.test(req.path) && costly.add(req.ip) > COSTLY_PER_MINUTE) return tooMany();
      next();
    };
  }

  return guard(html);
};
