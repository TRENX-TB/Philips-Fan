# Changelog

## 2.2.9

- The display light's brightness is set the way the Air+ app does it: the level on its own, without switching the light to full first.

## 2.2.8

- The display light turns off and on properly: the app now uses the fan's own light switch, not only the brightness. If a fan won't take a
  brightness, its light still turns on and off.
- **Beep** is on the Remote, next to the light: a menu with Beep On and Beep Off.

## 2.2.7

- The display on the drawn fan works like the real one: the room temperature on the right, always, and the speed or the heating target on
  the left for 3 seconds after you change it.
- Its air-quality bar is lit in every mode, not only Auto, and goes from blue through purple to red with the worst of PM2.5, allergens and gas.

## 2.2.6

- A new app icon that looks like the fan itself. On an iPhone, take the app off the Home Screen and add it again to see it.
- The fan on Remote is drawn again to look like the real one: the chrome ring, the air slots in sections, the scooped silver inside, the
  black ledge at the bottom of the loop, and the display in the middle. The air is as it was.
- A copy of the old drawn fan in the data folder no longer hides the new one. A picture of your own still does.

## 2.2.5

- Far fewer writes to the disk: the readings are saved together every 10 minutes, not every minute. The graphs stay up to date to the
  minute. If the power goes, at most the last 10 minutes of history are lost; a normal stop or update loses nothing.
- The ready-built image always has Alpine's latest security fixes.

## 2.2.4

- The chosen tab in the bar at the bottom is easier to see: a pale shade of the accent colour in the dark themes and a deep one in the
  light themes, whatever is behind the glass.
- The chosen tab no longer jumps to another colour when the lens lifts off the bar.

## 2.2.3

- The speed bar no longer grabs your finger when you scroll past it. Tap it or slide it sideways to set the speed; up or down scrolls the
  page and leaves the speed alone.
- The fan is now the first card on Remote, above Air Now. An order you chose yourself with **Edit** stays as it is.

## 2.2.2

- The theme button at the top is gone. Light, Dark and Colourful are under **More → Appearance**, and in the setup.
- Haptics are gone: the app no longer vibrates when you tap, and the switch for it is no longer under Appearance.

## 2.2.1

- Security, after GitHub's code scan: the limit on requests now covers every address of the app and counts refused ones too, a Home
  Assistant address that sends on to another machine isn't followed, and the login no longer uses a quick hash to compare the password.
- The limit on requests now uses the `express-rate-limit` package.

## 2.2.0

- **A setup page on the first start:** it looks for your fans on the network, and you name them. Your town, time zone, energy rates, schedules
  and theme are optional steps after that.
- **Connecting isn't Offline any more.** A fan says Connecting… while the app is still trying, and Offline when it hasn't answered after 45
  seconds. The dot beside a fan's name is about that fan.
- **Demo Mode is a switch in the app** (More → Connection). Your fan's address and history are kept.
- **Time zone:** choose it on a map with a pin or from a list (More → Time Zone). Schedules follow at once.
- **Software Update** (More): shows whether there is a newer version and what is new. Your server looks once a day; you can turn that off.
- **Backup:** export the names, history, schedules, rates and time zone to a file, and import them here or on a new install.
- **Reset:** start the setup again with everything kept, or erase everything.
- **The port is now 27339**, which few other apps use. Unraid's br0 works too, and the log shows the address to open.
- Find Fans asks each address more than once, so a fan whose Wi-Fi naps isn't missed.
- The page only runs its own scripts, the app runs as an ordinary user from the start, and it can be locked down further.

**Fixed**

- With Demo Mode on, made-up readings were added to your real history.
- Two timers due at the same moment could each run twice when a fan was slow to answer.
- With two fans and one of them offline, the app said "connecting" for ever.
- When the server itself couldn't be reached, the fans went on looking online.
- Choosing a room sensor made the app connect to the fans again.

**Updating from an earlier version**

- Your fans, settings and history are kept, and there is no setup page if a fan or the demo is already set up.
- The app still answers on port 3001 as well, so your container's port and bookmarks keep working.
- `PUID` or `PGID` other than 99 and 100 now only work when the container is started as root: see "Your data" in the README.

## 2.1.0

- The first version made ready for the public: no personal data, a drawn fan (put your own `fan.webp` in the data folder to replace it), a
  password if you want one, and protection from other websites.

## 2.0.2

- The app connects to a quiet fan by itself, without the Air+ app having been opened first.

## 2.0.0

- A new design on every screen.
