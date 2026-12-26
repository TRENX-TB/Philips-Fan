/* ------------------------------ settings: updates, demo mode, backup, reset ------------------------------
   settingsExtras({ update, settings, save, reload }) once the server's first answer is there, and again when either changes:
     update     the answer of GET /api/update                settings   { demo, updateCheck }
     save(patch)   stores settings and returns the new ones     reload()   fetches everything again (after an import, or the demo) */
/* A backup is only read here to be sent to the app's own server, which checks all of it. Also used by the setup page. */
async function importBackup(file) {
  if (file.size > 32 * 1024 * 1024) throw new Error('That file is too big to be a backup');
  let data; try { data = JSON.parse(await file.text()); } catch (e) { throw new Error('That isn’t a backup file'); }
  return api('POST', '/api/backup', data);
}
function importedText(r) {
  const some = (n, what) => (n ? `${n.toLocaleString()} ${what}${n === 1 ? '' : 's'}` : ''), parts = [some(r.energy + r.climate, 'reading'), some(r.schedules, 'schedule'), some(r.units, 'fan')].filter(Boolean);
  return parts.length ? `Added ${parts.join(', ')}` : 'Everything in it was here already';
}

let extras = null;
function settingsExtras(state) {
  const first = !extras; extras = { ...extras, ...state };
  const { update: u, settings: st } = extras;
  if (u) {
    setText($i('up-sub'), u.newer ? `Version ${u.latest} is available` : u.latest ? 'Up to date' : 'Check for a new version');
    setClass($i('up-sub'), `row-sub${u.newer ? ' is-new' : ''}`);
    setText($i('up-now'), u.current); setText($i('up-latest'), u.latest || '—');
    setText($i('up-foot'), u.error ? `${u.error}.` : u.newer ? 'The app never updates itself: you do that on your server.' : u.latest ? 'You have the newest version.' : 'Tap Check Now to look.');
    $i('up-new').classList.toggle('hidden', !u.newer || !u.notes);
    $i('up-notes').innerHTML = esc(u.notes || '').replace(/\n/g, '<br>');   // text from outside: always escaped
    setSwitch($i('sw-update'), !!st.updateCheck);
  }
  setSwitch($i('sw-demo'), !!st.demo);
  if (!first) return;

  const on = (id, event, fn) => { const el = $i(id); el.addEventListener(event, (e) => { LG.haptic(); Promise.resolve(fn(e, el)).catch(fail); }); };
  const change = async (patch) => settingsExtras({ settings: await extras.save(patch) });
  on('up-check', 'click', async (e, el) => {
    el.disabled = true;
    try { settingsExtras({ update: await api('POST', '/api/update/check') }); LG.toast(extras.update.error || (extras.update.newer ? `Version ${extras.update.latest} is available` : 'Up to date'), extras.update.error ? 'warn' : 'ok'); } finally { el.disabled = false; }
  });
  on('up-auto', 'click', () => change({ updateCheck: !extras.settings.updateCheck }));
  on('dm-row', 'click', async () => { await change({ demo: !extras.settings.demo }); await extras.reload(); });
  on('bk-export', 'click', (e) => { if (extras.settings.demo) { e.preventDefault(); LG.toast('Turn Demo Mode off first', 'warn'); } });
  on('bk-file', 'change', async (e, el) => {
    if (!el.files[0]) return;
    setText($i('bk-sub'), 'Importing…');
    try { const r = await importBackup(el.files[0]); await extras.reload(); LG.toast(importedText(r), 'ok'); } finally { el.value = ''; setText($i('bk-sub'), 'Adds what isn’t here yet'); }
  });
  on('rs-setup', 'click', (e, el) => confirmTap(el, 'Tap Again to Start Setup', () => api('POST', '/api/reset', { what: 'setup' }).then(() => location.replace('/setup'), fail)));
  on('rs-word', 'input', (e, el) => { $i('rs-erase').disabled = el.value.trim().toUpperCase() !== 'ERASE'; });
  on('rs-erase', 'click', async (e, el) => { el.disabled = true; await api('POST', '/api/reset', { what: 'everything', confirm: 'ERASE' }); store('boot', null); location.replace('/setup'); });
}
