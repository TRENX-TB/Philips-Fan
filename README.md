# Philips Fan

A self-hosted remote, air-quality monitor and energy tracker for **Philips Air Performer** fans, in one small Docker
container. It talks to the fan directly on your home network: no cloud, no account, no Home Assistant needed. Made for
phones and tablets (add it to your Home Screen), and it works in any modern browser.

Built and tested with the AMF870 3-in-1 purifier, fan and heater. Other models that speak the same protocol may connect, but
their controls aren't mapped.

<p>
  <img src="docs/remote.webp" width="19%" alt="The remote, with the fan, its live display and the air it moves">
  <img src="docs/controls.webp" width="19%" alt="Speed, function, mode, oscillation, light and timers">
  <img src="docs/usage.webp" width="19%" alt="Energy use by the hour">
  <img src="docs/history.webp" width="19%" alt="Room temperature through the day">
  <img src="docs/setup.webp" width="19%" alt="The setup page, with a map to choose the time zone">
</p>

- **Remote**: power, Fan / Circulation / Heating, modes, speed, heat target, oscillation, display light, child lock and timers.
  It answers at once and follows changes made on the fan, its own remote or the Air+ app.
- **Air quality**: PM2.5, allergens, gas, temperature and humidity, live and as history; filter reminders and resets.
- **Schedules and timers** that run on the server, so nothing needs to stay open.
- **Energy**: use and cost by day, week, month and year, with CSV export. The fan doesn't report its power, so this is an
  estimate from what it is doing.
- **Extras**: outdoor weather and air quality (Open-Meteo), room sensors from Home Assistant, several fans, three themes.
- **Set up in a minute**: a page on the first start finds your fans on the network. **Demo Mode** tries it all with a pretend one.
- **Backup** of names, history, schedules and rates to a file, and a check for new versions.

## Quick start

You need [Docker](https://docs.docker.com/get-docker/) (with Compose 2.24 or newer for the first way), on a machine in the same
network as the fan. Set the fan up in Philips' Air+ app first, so it is on your Wi-Fi.

```bash
git clone https://github.com/TRENX-TB/philips-fan.git
cd philips-fan
cp .env.example .env          # optional: your time zone goes in here
docker compose up -d --build
```

Open `http://localhost:27339`, or `http://YOUR-SERVER:27339` from another device. The first time, a setup page looks for your fans, or
starts the demo. Everything can be changed later under **More**, including **Demo Mode** (More → Connection).

> **Give your fan a fixed IP address.** In your router, reserve the address the fan has now (also called a static IP or DHCP
> reservation). Otherwise the router can give it a new one some day, and the app shows the fan as Offline until you enter the new
> address under **More → Connection**.

### Docker without Compose

```bash
docker build -t philips-fan .
docker run -d --name philips-fan --restart unless-stopped \
  -p 27339:27339 -v philips-fan-config:/config \
  -e TZ=Europe/London \
  --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges:true \
  philips-fan
```

If the fan connects but its changes arrive late or not at all, use the host's network: `--network host` instead of `-p`, or
`network_mode: host` instead of `ports:` in Compose.

### Unraid

```bash
cd /mnt/user/appdata
git clone https://github.com/TRENX-TB/philips-fan.git philips-fan-src
cd philips-fan-src
docker build -t philips-fan:latest .
cp unraid/my-philips-fan.xml /boot/config/plugins/dockerMan/templates-user/
```

Then **Docker → Add Container → Template → philips-fan**, check the port, the appdata folder and the time zone, and **Apply**. The last
command is for the first time only: it would replace the settings Unraid saved for the container.

**On br0 (a custom network)** the container has an IP address of its own, and Unraid ignores the port mapping. Give it a **Fixed IP
address** that nothing else uses, outside your router's DHCP range, and open `http://THAT-IP:27339`, not your server's address. The
container's log shows the address. Unraid itself usually can't reach br0 containers.

### On a phone

Open the app in the browser and choose **Share → Add to Home Screen** (iPhone, iPad) or **Install app** (Android).

## Security

The app is made for a home network. Out of the box **anyone on that network can use it**, as with a remote on the table.

- **Ask for a password:** set `APP_PASSWORD`. Over plain HTTP it crosses your network unencrypted, so use HTTPS where that matters.
- **From outside your home**, use a VPN such as WireGuard or Tailscale, or a reverse proxy with HTTPS and a login. Don't forward the
  port to the internet.
- **Behind a reverse proxy**, put the name you open it at in `ALLOWED_HOSTS` and set `TRUST_PROXY=1`. An unknown name is refused,
  because a website could otherwise point its own name at your server.
- A **Home Assistant token** you save is kept in `data.db`, unencrypted. Keep that file, and copies of it, to yourself.

[SECURITY.md](SECURITY.md) has the details, and how to report a problem.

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

## Your data

Everything is in one file, `data.db`, in `/config`: names, settings, schedules, readings and energy use. To back it up, stop the
container and copy the folder or volume.

**More → Export Backup** saves the names, history, schedules, rates and time zone as a file you can import on another server. It never
holds the Home Assistant token, addresses or your town.

A `fan.webp` of your own in `/config` replaces the drawn fan (485 × 1600, laid out like [`tools/art/fan.svg`](tools/art/fan.svg)).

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

On Unraid: `git pull`, `docker build --pull -t philips-fan:latest .`, then the container's **Edit → Apply** (a restart alone keeps the old
version).

**Its dependencies:** Dependabot opens pull requests every week for the npm and Python packages, the base image and the GitHub Actions,
and CI builds, tests and scans each one. By hand:

```bash
npm outdated; npm update                     # and the same in web-src
pip index versions aioairctrl                # Python versions are in helper/requirements.txt
npm audit; npm test
docker compose build --pull --no-cache
```

## API

Handy for automations. Send JSON; with `APP_PASSWORD` set, add it as HTTP Basic (`curl -u me:PASSWORD`).

| | | |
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

## Contributing

Bug reports and pull requests are welcome: [CONTRIBUTING.md](CONTRIBUTING.md) explains how the project is put together, how to run
it without a fan and what CI checks. [CHANGELOG.md](CHANGELOG.md) says what changed.

## Credits and licence

[MIT](LICENSE). The glass effect builds on the projects in [THIRD_PARTY.md](THIRD_PARTY.md), whose licences apply to those parts.
The connection to the fan uses [aioairctrl](https://github.com/kongo09/aioairctrl) (MIT). Weather data by
[Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0; free for non-commercial use). The time zone map comes from
[Natural Earth](https://www.naturalearthdata.com) and the [time zone database](https://www.iana.org/time-zones), both public domain.

This is an independent project. It is not made, endorsed or supported by Philips, Versuni or Apple; product names belong to
their owners and only say what the app works with.
