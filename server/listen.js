'use strict';
/* Open the app's port. On a network of its own (Unraid's br0) or the host's, port mappings do nothing: Unraid then passes its "Web UI Port"
   in TCP_PORT_<port in the container>. The app answers there as well as on its own port, so either address works.
     await require('./listen')(app, { port: 24801, oldPort: 3000 });
   port: an uncommon one, different for each app. oldPort: the one before, for installs that still have it mapped (leave it out for new apps) */
const os = require('os');

module.exports = async function listen(app, { port: usual, oldPort, log = console }) {
  const valid = (p) => Number.isInteger(p) && p > 0 && p < 65536;
  const own = valid(Number(process.env.PORT)) ? Number(process.env.PORT) : usual;
  const ports = new Set([own, ...[own, usual, oldPort].map((p) => Number(process.env[`TCP_PORT_${p}`])).filter(valid), ...(oldPort && !process.env.PORT ? [oldPort] : [])]);
  const servers = [];
  for (const p of ports) {
    try { servers.push(await new Promise((resolve, reject) => { const s = app.listen(p, (e) => (e ? reject(e) : resolve(s))); s.on('error', reject); })); }
    catch (e) { log.warn(`port ${p}: ${e.code === 'EADDRINUSE' ? 'already in use' : e.message}`); }
  }
  if (!servers.length) throw new Error('No port could be opened. Set another one in PORT');
  const at = Object.values(os.networkInterfaces()).flat().filter((a) => a.family === 'IPv4' && !a.internal).map((a) => `http://${a.address}:${servers[0].address().port}`);
  log.info(`listening on ${servers.map((s) => `:${s.address().port}`).join(' and ')} · with a network address of its own (br0, host), open ${at.join(' or ')}`);
  return servers;
};
