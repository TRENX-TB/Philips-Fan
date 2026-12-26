'use strict';
/* Export and import in one JSON file. The app says what goes in and checks what comes back:
     const backup = require('./backup')({ name: 'your-app', version: 1,
       make: () => ({ names: …, presets: …, history: … }),         never passwords, tokens, logins or addresses
       check: (data, { bad, text, number, list }) => clean,         look at EVERY value; return a new object with only what you checked
       store: (clean) => ({ added: 12 }) });                        in ONE transaction; what is there already wins
     app.get('/api/backup', backup.download);
     app.post('/api/backup', express.json({ limit: '32mb' }), backup.upload);      before the app's own small express.json() */
const SECRET = /pass(word|wd)?|token|secret|api_?key|credential|auth|cookie|e-?mail/i;

module.exports = function backup({ name, version, make, check, store }) {
  const format = `${name}-backup`;
  const bad = (why) => { throw Object.assign(new Error(`This backup can’t be used: ${why}`), { status: 400 }); };
  const help = {
    bad,
    text: (v, max = 80) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : bad('a name is missing')),
    number: (v, min, max) => (typeof v === 'number' && v >= min && v <= max ? v : bad('a number is out of range')),
    list: (v, max) => (Array.isArray(v) && v.length <= max ? v : bad('a list is damaged')),
  };
  /* a second pair of eyes: a field that sounds like a secret stops the export */
  function noSecrets(v) {
    if (Array.isArray(v)) v.forEach(noSecrets);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (SECRET.test(k)) throw new Error(`“${k}” doesn’t belong in a backup`); noSecrets(x); }
    return v;
  }
  return {
    download(req, res) {
      try {
        const out = { format, version, created: new Date().toISOString(), data: noSecrets(make()) };
        res.set({ 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="${format}-${out.created.slice(0, 10)}.json"` }).json(out);
      } catch (e) { res.status(400).json({ error: e.message }); }
    },
    async upload(req, res) {
      try {
        const b = req.body;
        if (!b || b.format !== format) bad('it wasn’t made by this app');
        if (!Number.isInteger(b.version) || b.version > version) bad('it was made by a newer version of the app. Update first');
        if (!b.data || typeof b.data !== 'object') bad('it is empty');
        res.json(await store(await check(b.data, help, b.version)));
      } catch (e) { res.status(e.status || 400).json({ error: e.message }); }
    },
  };
};
