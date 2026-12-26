/* ------------------------------ boot: the last of the scripts, once everything above is there ------------------------------ */
segSetters.enView = initSeg($i('en-view'), S.en.view, (v) => { S.en.view = v; S.en.pick = null; store('ev', v); loadEnergy(); });
segSetters.enMetric = initSeg($i('en-metric'), S.en.metric, (v) => { S.en.metric = v; store('em', v); renderEnergy(); });
segSetters.clView = initSeg($i('cl-view'), S.cl.view, (v) => { S.cl.view = v; S.cl.pick = null; store('cv', v); loadClimate(); });
segSetters.clMetric = initSeg($i('cl-metric'), S.cl.metric, (v) => { S.cl.metric = v; S.cl.pick = null; store('cm', v); renderClimate(); });
segSetters.rtTariff = initSeg($i('rt-tariff'), 'flat', (v) => { rateTariff = v; showTariff(); });
segSetters.unitIndex = initSeg($i('unit-index'), 'pm25', (k) => { LG.haptic(); send(unitScreenSlot, { displayIndex: k }); });
segSetters.theme = initSeg($i('seg-theme'), currentTheme(), (t) => setAppTheme(t));
// a button on the Remote that becomes the chosen one springs (a tap, or a change made on the fan)
new MutationObserver((ms) => {
  if (performance.now() < 3000) return;
  for (const m of ms) if (m.target.classList.contains('is-active') && !(m.oldValue || '').includes('is-active')) pop(m.target, 1.1);
}).observe($i('c-main'), { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
segSetters.ctone = initSeg($i('seg-ctone'), html.classList.contains('dark') ? 'dark' : 'light', (t) => setColourTone(t));
segSetters.unitSwSpeed = initSeg($i('unit-swspeed'), 'normal', async (sp) => {
  const slot = unitScreenSlot;
  if (S.units[slot]) S.units[slot].swingSpeed = sp;
  if (slot === S.sel) renderMain();
  try { S.units[slot] = await api('PATCH', `/api/units/${slot}`, { swingSpeed: sp }); } catch (e) { fail(e); }
});
segSetters.wxMode = initSeg($i('wx-mode'), 'fallback', async (m) => {
  try { S.settings = await api('PUT', '/api/settings', { weather: { mode: m } }); loadWeather(); refreshAllUnits(); } catch (e) { fail(e); }
});
segSetters.edPower = initSeg($i('ed-power'), 'on', (v) => { ed.action.power = v === 'on'; renderEditor(); });
segSetters.edFunc = initSeg($i('ed-func'), 'heat', (v) => { ed.action.func = v; renderEditor(); });

LG.start();
FanViz.init(); initTrack();
syncThemeUi();
try { const c = load('boot', null); if (c && c.server && c.units && c.units.length) applyBoot({ ...c, connection: { ...c.connection, state: 'connecting' } }, true); } catch (e) {}
(function boot(n) {   // if the server can't be reached, keep what's on screen and keep trying, a little less often each time
  bootstrap().then(() => { found(); connectStream(); }).catch((e) => { lost(); if (!n) fail(e); setTimeout(() => boot(n + 1), Math.min(15000, 1500 * (n + 1))); });
})(0);
