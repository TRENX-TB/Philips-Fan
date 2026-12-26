# Contributing

For a bug, say which fan you have (model and firmware), how you run the app, and what the log says with `LOG_LEVEL=debug`.
Remove your fan's `DeviceId`, tokens and addresses first. For a larger change, open an issue before you start.

## Running it

You need Node 22 or newer and Python 3.12 or newer.

```
npm ci
npm run build                                 # makes public/index.html
npm run dev                                   # http://localhost:27339, with its data in ./config
```

With the stand-in fan, a real encrypted CoAP server that behaves like an AMF870 (its options are at the top of the file):

```
pip install -r helper/requirements.txt
python3 tools/fake-fan/fake_fan.py --host 127.0.0.1 --port 5683 --push-only
SCAN_SUBNET=127.0.0 npm run dev                # the setup page finds it at 127.0.0.1
```

`npm test` runs the tests. The ones that need the stand-in fan are left out when `aioairctrl` isn't installed; set
`PHILIPS_PYTHON` if it is in a virtual environment.

## How it is put together

| | |
|---|---|
| `server/index.js`, `security.js`, `listen.js` | the API and the page, what guards them, and the ports |
| `server/setup.js`, `first-run.js`; `backup.js`, `backup-data.js` | the setup page and the backup: how they work in any app, and what they hold in this one |
| `server/reach.js`, `updates.js`, `timezone.js` | connecting, online or offline; the check for a new version; the time zone |
| `server/units.js`, `scheduler.js`, `energy.js`, `climate.js` | live state and commands, schedules and timers, use and cost, history |
| `server/settings.js`, `config.js`, `db.js` | saved settings, environment variables, SQLite |
| `server/adapters/` | `philips.js` runs the helper, `mock.js` is the demo, `philips-map.js` explains the fan's codes |
| `helper/philips_bridge.py` | the encrypted link to the fans; talks to the server in lines of JSON |
| `web-src/` | the page: `template.html` is the UI kit (used unchanged), `src/` is this app, `build.py` puts them together. `wizard.js` runs the setup page, `setup-steps.js` says what it asks |
| `tools/` | the stand-in fan, and the vector sources of the icon and the fan's picture |
| `test/` | tests, with Node's own test runner |

## Before a pull request

- Run `npm run build && npm test`. CI also builds the image, starts it, and scans it for known vulnerabilities.
- Something new for people to see? Add it to `CHANGELOG.md`; a release also raises `version` in `package.json`. The app reads both
  to tell people about it.
- Settings, saved data and the API keep working for people who update.
- Keep it small: no new packages without a good reason, no dead code, comments that say why.
- Change `web-src/src/`, never `public/index.html`, which is built and not in the repository.
- Never commit real device IDs, addresses, tokens or manufacturers' pictures.
