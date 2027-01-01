<p align="center"><img src="docs/icon.png" width="104" alt=""></p>

<h1 align="center">Philips Fan</h1>

<p align="center">
  <b>A remote, air-quality monitor and energy tracker for Philips Air Performer fans.</b><br>
  Self-hosted in one small Docker container.
</p>

<p align="center">
  <a href="https://github.com/TRENX-TB/philips-fan/actions/workflows/ci.yml"><img src="https://github.com/TRENX-TB/philips-fan/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/TRENX-TB/philips-fan/actions/workflows/codeql.yml"><img src="https://github.com/TRENX-TB/philips-fan/actions/workflows/codeql.yml/badge.svg" alt="CodeQL"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-blue.svg" alt="Licence: MIT"></a>
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> · <a href="#quick-start">Quick start</a> · <a href="#settings">Settings</a> ·
  <a href="#security">Security</a> · <a href="#updating">Updating</a> · <a href="#if-something-doesnt-work">Help</a>
</p>

<p align="center"><img src="docs/hero.webp" width="100%" alt="The remote on an iPad with the air it cleans, and on an iPhone while the fan is heating"></p>

Control your Philips Air Performer fan from one page. The app talks to the fan directly on your home network: no cloud, no account, no
Home Assistant needed. It opens like an app from your Home Screen, and works in any modern browser.

**Works with:** Philips Air Performer AMF870, the 3-in-1 purifier, fan and heater, and the only one it has been tested with · Tuya /
Smart Life room sensors (through Home Assistant) · Open-Meteo weather and air quality · Docker, Docker Compose and Unraid

> An independent hobby project. It isn't made, approved or supported by Philips or Versuni, and their names belong to them. It isn't
> connected with Apple either: the Liquid Glass look is recreated here in CSS and JavaScript.

## What it does

- **Remote:** power, Fan / Circulation / Heating, modes, speed, heat target, oscillation, display light, beep, child lock and timers, with a
  picture of the fan and the air it moves. It answers at once and follows changes made on the fan, its own remote or the Air+ app.
- **Air quality:** PM2.5, allergens, gas, temperature and humidity, live and as history; filter reminders and resets.
- **Several fans**, chosen with the button at the top.
- **Schedules and timers** that run on the server, so nothing needs to stay open.
- **Energy:** use and cost by day, week, month and year, with CSV export. The fan doesn't report its power, so this is an estimate from
  what it is doing.
- **Room sensors:** use a **Tuya / Smart Life**, Zigbee or any other temperature and humidity sensor that is in Home Assistant.
- **Weather and outdoor air** for your town, from Open-Meteo.
- **A setup page** on the first start finds your fans on the network.
- **Made for iPhone and iPad:** a floating tab bar at the bottom on a phone; tabs along the top and cards side by side on an iPad or
  computer. Add it to your Home Screen and it opens like an app.
- **Liquid Glass:** see-through bars, buttons and menus in the style of iOS 27, in Light, Dark and Colourful, with ten accent colours. Under
  **Appearance** you choose how clear the glass is, simpler glass for older devices, coloured or monochrome icons, and the size.
- **Backup and reset:** export the names, history, schedules and rates to a file and import them again; run the setup again, or erase
  everything.
- **Tells you about new versions** (and can be told not to). It never updates itself.
- **Demo Mode** with a pretend fan, so you can try it without one.

## Screenshots

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/iphone-small.webp">
    <img src="docs/iphone.webp" width="100%" alt="Four iPhones: energy use by the hour, the room temperature through the day, the schedules, and the settings">
  </picture><br>
  <sub>On an iPhone: Usage, History, Schedule and More</sub>
</p>

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/ipad-small.webp">
    <img src="docs/ipad.webp" width="100%" alt="Two iPads: energy use in the dark theme and fine dust indoors and outside in the light theme">
  </picture><br>
  <sub>On an iPad: Usage, and the air in the room next to the air outside</sub>
</p>

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/details-small.webp">
    <img src="docs/details.webp" width="100%" alt="Four iPhones: functions, modes and oscillation; the air outside; the filters; the fan's own page">
  </picture><br>
  <sub>Up close: every control, the air outside, the filters, and the fan's own page</sub>
</p>

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/themes-small.webp">
    <img src="docs/themes.webp" width="100%" alt="The remote in four looks: Light, Dark, and Colourful in its dark and its light style">
  </picture><br>
  <sub>Light, Dark and Colourful, which follows what the fan is doing: red for heating, blue for cooling</sub>
</p>

<p align="center"><sub>All pictures show made-up data.</sub></p>

## What you need

- [Docker](https://docs.docker.com/get-docker/), with Compose 2.24 or newer for the first way below, on a machine in the same network as the
  fan
- Your fan on the Wi-Fi: set it up in Philips' Air+ app first
- A fixed IP address for the fan, see [Connecting your fan](#connecting-your-fan)

No fan at hand? Demo Mode needs nothing.

## Quick start

### Docker Compose

```bash
git clone https://github.com/TRENX-TB/philips-fan.git
cd philips-fan
cp .env.example .env          # optional: your time zone goes in here
docker compose up -d --build
```

Open `http://YOUR-SERVER:27339`.

### Docker without Compose

```bash
docker build -t philips-fan .
docker run -d --name philips-fan --restart unless-stopped \
  -p 27339:27339 -v philips-fan-config:/config \
  -e TZ=Europe/London \
  --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges:true \
  philips-fan
```

### Unraid

```bash
wget -O /boot/config/plugins/dockerMan/templates-user/my-philips-fan.xml \
  https://raw.githubusercontent.com/TRENX-TB/philips-fan/main/unraid/my-philips-fan.xml
```

Then **Docker → Add Container → Template → philips-fan**, check the port, the appdata folder and the time zone, and **Apply**. Unraid downloads
the ready-built image (for Intel and AMD servers). The command is for the first time only: it would replace the settings Unraid saved for the
container.

**On br0 (a custom network)** the container has an IP address of its own, and Unraid ignores the port mapping. Give it a **Fixed IP
address** that nothing else uses, outside your router's DHCP range, and open `http://THAT-IP:27339`, not your server's address. The
container's log shows the address. Unraid itself usually can't reach br0 containers.

### The first start

A setup page looks for your fans, or starts the demo. Your town, energy rates, schedules and the theme are optional steps after that.
Everything can be changed later under **More**, including **Demo Mode** (More → Connection).

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/setup-small.webp">
    <img src="docs/setup.webp" width="100%" alt="Four steps of the setup on an iPhone: Welcome, Your Fans, Location with a map, and Theme">
  </picture><br>
  <sub>The setup page: Welcome, your fans, your town and time zone, and the theme</sub>
</p>

### On your iPhone and iPad

Open the app in Safari and choose **Share → Add to Home Screen**. On Android it's **Install app** in the browser's menu.

## Connecting your fan

> **Give your fan a fixed IP address.** In your router, reserve the address the fan has now (also called a static IP or DHCP
> reservation). Otherwise the router can give it a new one some day, and the app shows the fan as Offline until you enter the new
> address under **More → Connection**.

**Find Fans** under **More → Connection** searches your network again, for example for a second fan. You can also type an address in.

If the fan connects but its changes arrive late or not at all, use the host's network: `--network host` instead of `-p`, or
`network_mode: host` instead of `ports:` in Compose.

<details><summary><b>Room sensors and weather</b></summary>

**More → Room Sensors** takes the room's temperature or humidity from any Home Assistant sensor instead of the fan's own. For a **Tuya**
sensor, add Home Assistant's Tuya integration and scan its QR code with the Smart Life app; the app doesn't talk to Tuya directly.

**More → Outdoor Weather** gets the weather and the air quality for your town from [Open-Meteo](https://open-meteo.com): free, without an
account. Only the coordinates of the town are sent.
</details>

<details><summary><b>How energy is counted</b></summary>

Readings are saved to the disk every 10 minutes, and when the app stops.

Philips fans don't report their power, so every minute it is estimated from what the fan is doing: the heater (2,200 W on the AMF870) eases
off as the room reaches the target, and the fan itself draws a few watts at low speed up to about 40 W at speed 10. Both figures can be
changed under **Usage → Rates**. The cost uses the rate at that moment; **Recalculate History** prices everything again.
</details>

<details><summary><b>A picture of your own</b></summary>

A `fan.webp` of your own in `/config` replaces the drawn fan (485 × 1600, laid out like [`tools/art/fan.svg`](tools/art/fan.svg)).
</details>

## Settings

All optional. With Compose they go in `.env`; with `docker run`, use `-e NAME=value`. What you save in the app wins over them.

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `27339` | Where to open the app. With Compose the port outside the container |
| `CONFIG_PATH` | a volume | A folder for the data instead of a volume. Compose only |
| `TZ` | `Etc/UTC` | Time zone of schedules, timers and charts, until one is chosen in the app |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn` or `error` |
| **Who may use it** | | |
| `APP_PASSWORD`, `APP_USERNAME` | none, any | Ask for a login |
| `ALLOWED_HOSTS` | none | Names the app may be opened at, besides IP addresses and home names (`*` = any) |
| `FRAME_ANCESTORS` | none | Sites that may show the app in a frame, e.g. a dashboard |
| `TRUST_PROXY` | `0` | How many reverse proxies stand in front of it |
| **First run** | | |
| `UNIT1_IP`, `UNIT2_IP` | none | Your fans' addresses. With one here there is no setup page |
| `SCAN_SUBNET` | your network | Where Find Fans looks, e.g. `192.168.1` |
| `UNIT1_NAME` | `Bedroom` | The first fan's name |
| `CURRENCY`, `RATE_PER_KWH` | `£`, `0.245` | Currency and price |
| `WEATHER_MODE` | `always` | `off`, `fallback` or `always` |
| `WEATHER_LAT`, `WEATHER_LON`, `WEATHER_PLACE` | none | Your town |
| `HA_URL`, `HA_TOKEN` | none | Home Assistant, for room sensors |
| **Rarely needed** | | |
| `PUID`, `PGID`, `UMASK` | `99`, `100`, `002` | Owner of the files, when started as root: see below |
| `CONFIG_DIR` | `/config` | The data folder inside the container |
| `MOCK_MODE`, `BACKEND` | none | From before 2.2: `true` and `mock` start with the demo |
| `UPDATE_URL`, `WEATHER_API_URL`, `WEATHER_GEO_URL`, `AIR_API_URL`, `PHILIPS_PYTHON`, `PHILIPS_QUIET_S` | the real ones | For testing |

## Security

The app is made for a home network. Out of the box **anyone on that network can use it**, as with a remote on the table.

- **Ask for a password:** set `APP_PASSWORD`. Over plain HTTP it crosses your network unencrypted, so use HTTPS where that matters.
- **From outside your home**, use a VPN such as WireGuard or Tailscale, or a reverse proxy with HTTPS and a login. Don't forward the
  port to the internet.
- **Behind a reverse proxy**, put the name you open it at in `ALLOWED_HOSTS` and set `TRUST_PROXY=1`. An unknown name is refused,
  because a website could otherwise point its own name at your server.
- A **Home Assistant token** you save is kept in `data.db`, unencrypted. Keep that file, and copies of it, to yourself.

[SECURITY.md](SECURITY.md) has the details, and how to report a problem.

## Your data

Everything is in one file, `data.db`, in `/config`: names, settings, schedules, readings and energy use. To back it up, stop the
container and copy the folder or volume.

**More → Export Backup** saves the names, history, schedules, rates and time zone as a file you can import on another server. It never
holds the Home Assistant token, addresses or your town.

The app runs as the user `99:100`, not as root. A volume needs nothing. **A folder of your own must belong to that user:**

```bash
sudo chown -R 99:100 /path/to/folder
```

To keep the files under another user, start the container as root with that user in `PUID` and `PGID`; it hands the folder over
and stops being root before the app starts: `docker run --user 0:0 -e PUID=1000 -e PGID=1000 …`, without `--cap-drop` and
`--security-opt` (in Compose: `user: "0:0"`, and remove those two).

## Updating

**More → Software Update** shows whether there is a newer version, and what is new in it. The container can't update itself, on purpose:
it has no rights over Docker.

```bash
git pull
docker compose up -d --build
```

On Unraid: **Docker → Check for Updates**, then **apply update** beside philips-fan. If you built the image on the server yourself, change
**Repository** to `ghcr.io/trenx-tb/philips-fan:latest` under the container's **Edit** once, and **Apply**; your settings and history stay.

**Its dependencies:** Dependabot opens pull requests every week for the npm and Python packages, the base image and the GitHub Actions,
and CI builds, tests and scans each one. By hand:

```bash
npm outdated; npm update                     # and the same in web-src
pip index versions aioairctrl                # Python versions are in helper/requirements.txt
npm audit; npm test
docker compose build --pull --no-cache
```

## If something doesn't work

- **The page doesn't open.** The container's log says which address to open. On br0 that is the container's own address, not your server's.
- **"This address isn't on the app's list."** You opened the app by a name it doesn't know. Add it to `ALLOWED_HOSTS`.
- **"Philips Fan can't write to its data folder."** The line below it in the log is the command that puts it right, see [Your data](#your-data).
- **No fans were found.** The fan has to be plugged in, work in the Air+ app, and be on the same network as your server. Search again, or type
  its address in: Air+ and your router show it.
- **The fan says Connecting or Offline.** It is Connecting while the app is still trying, and Offline after 45 seconds. Most often the router
  gave the fan a new address: enter it under **More → Connection**.
- **The app can't reset a filter.** Reset it on the fan: hold the remote's Oscillation and Timer buttons together for 3 seconds.
- **Something else?** Set `LOG_LEVEL=debug`, try again, and [open an issue](https://github.com/TRENX-TB/philips-fan/issues) with your version,
  your fan's model and firmware, and what the log says. Take out its `DeviceId`, tokens and addresses first.

## API

Everything the page does goes through a small JSON API, which scripts can use too. With a password set, send it as HTTP Basic
(`curl -u me:PASSWORD`).

| Method | Path | |
|---|---|---|
| GET | `/api/units` | all fans and their readings |
| POST | `/api/units/unit1/command` | `{"power": true, "func": "heat", "target": 22}`, `{"func": "fan", "speed": 6, "oscillation": 90}`, `{"mode": "sleep"}`, `{"timer": 60}`, `{"light": 0, "childLock": true}` |
| POST | `/api/all-off` | every fan off |
| GET, POST, PUT, DELETE | `/api/schedules[/:id]` | weekly schedules |
| GET, POST, DELETE | `/api/timers[/:id]` | `{"unit": "unit1", "power": true, "minutes": 60}` |
| GET | `/api/energy?view=day&date=2026-01-31` | use and cost: `day`, `week`, `month`, `year` |
| GET | `/api/climate?unit=unit1&view=day` | room and air history |
| GET | `/api/stream` | live changes (Server-Sent Events) |
| GET | `/api/health` | health check, no password |

## How it is put together

```
server/                 Node and Express: API, schedules, history, energy, and the connection to the fan
helper/                 the encrypted link to the fan, in Python
web-src/                the page's source and its build script; public/index.html is built from it
test/                   npm test
tools/                  a stand-in fan for tests, and the drawings of the fan and the icon
unraid/                 template for Unraid
Dockerfile, docker-compose.yml, .env.example
```

`npm ci && npm run build && npm run dev` starts it on `http://localhost:27339`, and `npm test` runs the tests.

## Sources and dependencies

**Libraries the app uses** (exact versions are in `package-lock.json` and `helper/requirements.txt`)

| | For | Licence |
|---|---|---|
| [Express](https://github.com/expressjs/express) | the web server and API | MIT |
| [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit) | the limit on requests | MIT |
| [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) | the database ([SQLite](https://sqlite.org), public domain) | MIT |
| [node-cron](https://github.com/node-cron/node-cron) | schedules | ISC |
| [aioairctrl](https://github.com/kongo09/aioairctrl) | the connection to the fan | MIT |
| [aiocoap](https://codeberg.org/aiocoap/aiocoap) | the protocol the fan speaks | MIT, BSD |
| [PyCryptodome](https://github.com/Legrandin/pycryptodome) | its encryption | BSD, public domain |
| [esbuild](https://github.com/evanw/esbuild) | only to build the page | MIT |

**In the image:** [Node.js](https://github.com/nodejs/docker-node) and Python on [Alpine Linux](https://alpinelinux.org),
[tini](https://github.com/krallin/tini) and [su-exec](https://github.com/ncopa/su-exec).

**Projects and services it builds on**

- [Home Assistant](https://www.home-assistant.io): room sensors, with its [Tuya integration](https://www.home-assistant.io/integrations/tuya/)
- [Open-Meteo](https://open-meteo.com): weather, air quality and town search (CC BY 4.0; free for non-commercial use)
- [Natural Earth](https://www.naturalearthdata.com) and the [time zone database](https://www.iana.org/time-zones): the time zone map, both
  public domain
- [liquid_prism](https://github.com/rehmatsg/liquid_prism), [liquid_glass_widgets](https://github.com/sdegenaar/liquid_glass_widgets)
  and [liquidum](https://github.com/mohamedalsamrai/liquidum): the glass effect

## Contributing

Bug reports, fixes and support for more fans are welcome: [CONTRIBUTING.md](CONTRIBUTING.md) says how, and how to run it without a fan.
[CHANGELOG.md](CHANGELOG.md) has all the changes.

## Licence

[MIT](LICENSE). The glass effect builds on three open-source projects, credited in [THIRD_PARTY.md](THIRD_PARTY.md): keep that file
with the app.
