#!/usr/bin/env python3
"""Build the app's single page, public/index.html, from the iOS 27 UI kit and the app's own parts.

    python3 build.py template.html src <out/index.html> [--dev]

  template.html       the kit, exactly as it comes (ios27-template.html): its <head>, its styles and its engine (navigation,
                      tab bar, glass) are used; its demo screens and demo code are not
  src/*.css           this app's styles, after the kit's: app.css, then the setup's and the time zone map's
  src/body.html       the markup
  src/*.js            the app, after the kit's engine, in the order of SCRIPTS below; fanviz.js (the fan's picture, air and display)
                      goes into app.js where it says /*__FANVIZ__*/, with the picture's positions from fan-meta.json

The page is minified with esbuild (run `npm install` once in web-src). `--dev` leaves everything readable, for looking at it
in a browser. To move to a newer kit, replace template.html and build again.
"""
import hashlib, pathlib, re, shutil, subprocess, sys

args = [a for a in sys.argv[1:] if not a.startswith('--')]
DEV = '--dev' in sys.argv
kit, src, out = map(pathlib.Path, args)
read = lambda name: (src / name).read_text()


def swap(text, old, new):
    if text.count(old) != 1: sys.exit(f'{kit.name}: expected once, found {text.count(old)} times: {old}\nHas the kit changed?')
    return text.replace(old, new)


def esbuild(text, *flags):
    exe = shutil.which('esbuild') or str(pathlib.Path(__file__).parent / 'node_modules' / '.bin' / 'esbuild')
    if not pathlib.Path(exe).exists(): sys.exit('esbuild is missing: run `npm install` in web-src (or build with --dev)')
    r = subprocess.run([exe, '--minify', '--target=safari16', '--legal-comments=none', '--log-level=warning', *flags], input=text, capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr)
    return r.stdout.strip()


# the kit's three parts, and what every app changes in its <head>: the name, the icons and the prefix of its saved settings
head, styles, engine = re.fullmatch(r"(.*?\n)<style>\n(.*?)</style>\n.*\n<script>\n('use strict';\n.*?)/\* =+ YOUR APP =.*", kit.read_text(), re.S).groups()
head = swap(head, 'content="My App"', 'content="Fan"')
head = swap(head, '<title>My App</title>', '''<title>Philips Fan</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">''')
head = swap(head, "var LG_KEY = 'lg_';", "var LG_KEY = 'pf_';")
# no 30 fps cap at Glass Quality Low (and nothing lower for the engine to step down to from there)
engine = swap(engine, 'snap: 1, fps: 30 }', 'snap: 1, fps: 0 }')
engine = swap(engine, "if (!T.fps) this.keepUp(", "if (this.level() !== 'low') this.keepUp(")
engine = swap(engine, 'no colour split, 30 fps', 'no colour split')
# the lens on the tab bar draws the chosen tab in the same colour as the tab itself (--tab-on in app.css)
engine = swap(engine, 'const acc = this.palette().acc, d = document', "const acc = getComputedStyle(html).getPropertyValue('--tab-on'), d = document")
# no haptics: nothing vibrates, and there is no switch for it
engine, cuts = re.subn(r"let hapticsOn = .*?\nhapticInput\.addEventListener[^\n]*\n", 'function haptic() {}\n', engine, flags=re.S)
engine, more = re.subn(r"function toggleHaptics\(\) \{.*?\n\}\n", '', engine, flags=re.S)
if (cuts, more) != (1, 1): sys.exit(f'{kit.name}: the haptics are not where they were. Has the kit changed?')
engine = swap(engine, " hapticsOn = true; setSwitchId('sw-haptics', true);", '')
engine = swap(engine, "    setSwitchId('sw-haptics', hapticsOn);\n", '')
engine = swap(engine, '  haptic: () => haptic(),\n', '')
styles = re.sub(r'/\* Hidden haptic switch.*?\*/\n#haptic \{[^\n]*\n', '', styles)

SCRIPTS = ['app.js', 'time-zone.js', 'settings-extras.js', 'wizard.js', 'setup-steps.js', 'boot.js']   # boot.js starts it all, so it's last
css, body = styles + ''.join(map(read, ['app.css', 'setup.css', 'time-zone.css'])), read('body.html')
fanviz = read('fanviz.js').replace('__FAN_META__', (kit.parent / 'fan-meta.json').read_text().strip())
script = engine + '\n'.join(map(read, SCRIPTS)).replace('/*__FANVIZ__*/', fanviz)

if not DEV:
    # one function: whatever nothing calls is dropped. The page's own markup calls a few functions by name (onclick="…"), and
    # the console may want the engine, so those are handed out on window
    names = sorted(set(re.findall(r'\bon[a-z]+=\\?["\']\s*([A-Za-z_]\w*)\(', body + script)))
    script = esbuild(script + '\n' + ''.join(f'window.{n} = {n};' for n in names) + 'window.LG = LG;', '--bundle', '--format=iife')
    head, body = (re.sub(r'<!--.*?-->\n?', '', t, flags=re.S) for t in (head, body))      # comments, and the indentation (it only ever
    body = re.sub(r'\n\s+', '\n', re.sub(r'[ \t]+\n', '\n', body))                        # collapses to one space)
    css = esbuild(css, '--loader=css')

html = '\n'.join([head.rstrip('\n'), f'<style>\n{css}\n</style>', '</head>', '<body>', body, f'<script>\n{script}\n</script>', '</body>', '</html>', ''])
pic = out.parent / 'fan.webp'
html = html.replace('__PICV__', hashlib.sha1(pic.read_bytes()).hexdigest()[:10] if pic.exists() else '1')
out.write_text(html); print('wrote', out, len(html), 'bytes' + (' (dev)' if DEV else ''))
