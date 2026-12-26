'use strict';
/* First-boot setup, starting it again, and erasing everything, for an Express app. You give it:
     store        { get(key, default), set(key, value) }: anything that survives a restart (a SQLite table, a JSON file)
     configured   () => true when the app already has what it needs, so people who are updating never see the setup page
     save         async (answers) => …: check ALL of them and store them, all or nothing; throw new Error('why not') to refuse
     prefill      () => ({ … }): what the page starts from (names, addresses; never a password, only that there is one)
     erase        async () => …: delete everything, saved passwords included (leave it out if the app stores nothing worth erasing)
   const setup = require('./setup')({ store, configured, save, prefill, erase });
   app.get(['/', '/setup'], setup.redirect, sendPage);        the page is the same file at both addresses
   app.post('/api/setup', setup.complete);  app.post('/api/reset', setup.reset);
   In your first answer to the page:  { …, setup: setup.state() } */
module.exports = function firstBoot({ store, configured, save, prefill = () => ({}), erase }) {
  const needed = () => !store.get('setup.done', false);
  const done = () => { store.set('setup.done', true); store.set('setup.again', false); };
  if (needed() && configured()) done();
  const answer = (fn) => async (req, res) => {
    try { await fn(req.body || {}); res.json({ ok: true }); }
    catch (e) { res.status(e.status || 400).json({ error: e.message }); }
  };
  return {
    needed,
    state: () => (needed() ? { needed: true, again: store.get('setup.again', false), ...prefill() } : { needed: false }),
    redirect(req, res, next) {
      if (req.method !== 'GET' || needed() === (req.path === '/setup')) return next();
      res.set('Cache-Control', 'no-store').redirect(302, needed() ? '/setup' : '/');
    },
    complete: answer(async (body) => {
      if (!needed()) throw Object.assign(new Error('The app is already set up'), { status: 409 });
      if (body.cancel === true) { if (!store.get('setup.again', false)) throw new Error('Set the app up first'); }   // started again by mistake
      else await save(body);
      done();
    }),
    /* { what: 'setup' }: the setup page again, with everything kept    { what: 'everything', confirm: 'ERASE' }: as if newly installed */
    reset: answer(async ({ what, confirm }) => {
      if (what === 'setup') { store.set('setup.done', false); store.set('setup.again', true); return; }
      if (what !== 'everything' || !erase) throw new Error('Pick what to reset');
      if (confirm !== 'ERASE') throw new Error('Type ERASE to confirm');
      await erase();
      store.set('setup.done', false); store.set('setup.again', false);
    }),
  };
};
