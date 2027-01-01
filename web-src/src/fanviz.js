/* ------------------------------ the fan: its picture + live air and display ------------------------------
   The fan itself is a picture (/fan.webp: the loop see-through, the display's glass dark; yours, if there is one in the data
   folder, at the same proportions). What moves is drawn around it:
   - the air, by the GPU: jets from the vents down both edges of the head, travelling outwards and widening as they go
     (Fan); a soft plume rising from behind the head (Circulation: the back outlet); both at once in Turbo. The pace and
     strength follow the speed the fan reports. Oscillation sweeps the jets from one side to the other across the
     chosen angle, slowly and smoothly, like the real tower turning;
   - heating: no glow on the body (the real fan has none), only warm air;
   - the display: drawn live on the picture's own glass — PM2.5 (or allergens / gas), the room temperature, the
     mode and function icons — and it follows the display light setting.
   Nothing is ever drawn over the fan's body (only through the loop), the page DOM never changes per frame, and it all
   stops when the picture is off screen or another tab is showing. */
const FAN_META = __FAN_META__;
const FanViz = (() => {
  const PAL = {   // [core, edge] per theme
    fan: { dark: [[160, 214, 255], [56, 140, 255]], light: [[80, 160, 255], [20, 105, 225]], glow: '64 150 255' },
    circulation: { dark: [[170, 236, 238], [48, 176, 199]], light: [[70, 196, 210], [20, 146, 166]], glow: '48 190 205' },
    heat: { dark: [[255, 206, 140], [255, 112, 40]], light: [[255, 158, 70], [236, 92, 18]], glow: '255 130 40' },
  };
  const v = { level: 0, ph: 0, nx: [0, 0], vis: false, kind: null, speed: 1, side: 1, up: 0, lean: 0, oph: 0, osc: 0, pace: 'normal', heat: 0, slot: null };
  let stage, img, canvas, dcv, dctx, copy, fade, raf = 0, lastT = 0, glx = null;
  const photo = new Image();
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dark = () => document.documentElement.classList.contains('dark');

  function init() {
    stage = $i('fan-stage'); img = $i('fan-img'); canvas = $i('fan-air'); dcv = $i('fan-disp'); copy = $i('fan-copy'); fade = $i('fan-fade');
    { const [dx, dy, dr] = FAN_META.display, p = $i('fan-pic').style;   // where the display's glass is on the picture
      p.setProperty('--dx', dx); p.setProperty('--dy', dy); p.setProperty('--dr', dr); p.setProperty('--ar', FAN_META.w / FAN_META.h); }
    dctx = dcv.getContext('2d');
    glx = mkGL(canvas);
    new IntersectionObserver((es) => { v.vis = es[0].isIntersecting; kick(); }, { threshold: 0.01 }).observe(stage);
    new ResizeObserver(resize).observe(stage);
    resize();
    photo.onload = forGlass; photo.src = img.style.backgroundImage.slice(5, -2);   // url("…"): the file the page itself shows
  }
  /* The air is soft, so it is drawn at one pixel per CSS pixel (a quarter of the work on a Retina screen) and scaled up
     by the GPU; a device that still can't keep up drops to a lower scale once, and the fine streamlines go. */
  let scale = 1, slowFor = 0, fine = 1, ms = 0;
  function resize() {
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(1, devicePixelRatio || 1) * scale;
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ir = img.getBoundingClientRect();
    Object.assign(v, { dpr, W: r.width, H: r.height, box: { x: ir.left - r.left, y: ir.top - r.top, w: ir.width, h: ir.height } });
    // the display's place on the glass is pure CSS (see init); only its pixel resolution is set here
    const ds = Math.round(dcv.getBoundingClientRect().width * Math.min(3, devicePixelRatio || 1));
    if (dcv.width !== ds) { dcv.width = dcv.height = ds; dsig = ''; }
    drawDisplay(); forGlass();
    if (!raf) draw(performance.now(), 0);
  }

  /* What the glass sees of the picture. The kit photographs the page, and such a photo can't hold another photo, nor the fade at
     the foot of the picture. Two hidden canvases carry them (the glass draws every canvas itself, in this order): the fan, then
     the display and the air, then the fade. Drawn again only when something about them changed. */
  let gsig = '';
  function forGlass() {
    if (!v.box || !photo.naturalWidth) return;
    const k = Math.min(2, devicePixelRatio || 1), b = v.box, dk = dark(), off = stage.classList.contains('offline'), card = getComputedStyle(stage.parentNode).backgroundColor;
    const sig = [k, v.W, v.H, b.x, b.y, b.w, b.h, dk, off, card].join();
    if (sig === gsig) return;
    gsig = sig;
    copy.width = Math.round(v.W * k); copy.height = Math.round(v.H * k);
    const c = copy.getContext('2d');
    c.globalAlpha = off ? 0.55 : 1; c.shadowColor = `rgba(0,0,0,${dk ? 0.55 : 0.28})`; c.shadowBlur = (dk ? 22 : 18) * k; c.shadowOffsetY = 14 * k;   // as .fan-img has them
    c.drawImage(photo, b.x * k, b.y * k, b.w * k, b.h * k);
    const f = fade.getContext('2d'), g = f.createLinearGradient(0, 0, 0, fade.height);
    g.addColorStop(0, 'transparent'); g.addColorStop(1, '#000');
    f.globalCompositeOperation = 'copy'; f.fillStyle = card; f.fillRect(0, 0, 1, fade.height);
    f.globalCompositeOperation = 'destination-in'; f.fillStyle = g; f.fillRect(0, 0, 1, fade.height);
    GLens.liveDirty();
  }

  /* ---------------- the display ---------------- */
  let du = null;
  let held = {}, setUntil = 0;   // the speed or target just chosen: the real display shows it for 3 seconds
  function noteSet(u, slot) {
    const val = !u.power ? null : u.func === 'heat' ? u.target : u.mode === 'manual' ? u.speed : null, key = `${slot} ${u.func}`;
    if (held.key === key && held.val != null && val != null && val !== held.val) { setUntil = Date.now() + 3000; clearTimeout(held.t); held.t = setTimeout(drawDisplay, 3050); }
    else if (held.key !== key || val == null) setUntil = 0;
    held.key = key; held.val = val;
  }
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', L: 'def', '-': 'g', ' ': '' };
  function seg7(c, ch, x, y, w, h) {
    const on = SEG[ch] || '', t = w * 0.26, k = t / 2, g = t * 0.14, hh = h / 2;
    const H = (x0, y0, x1) => [[x0, y0], [x0 + k, y0 - k], [x1 - k, y0 - k], [x1, y0], [x1 - k, y0 + k], [x0 + k, y0 + k]];   // across
    const V = (x0, y0, y1) => [[x0, y0], [x0 + k, y0 + k], [x0 + k, y1 - k], [x0, y1], [x0 - k, y1 - k], [x0 - k, y0 + k]];   // down
    const L = x + k, Rr = x + w - k, T = y + k, B = y + h - k, M = y + hh;
    const P = { a: H(L + g, T, Rr - g), g: H(L + g, M, Rr - g), d: H(L + g, B, Rr - g),
      f: V(L, T + g, M - g), b: V(Rr, T + g, M - g), e: V(L, M + g, B - g), c: V(Rr, M + g, B - g) };
    c.save(); c.transform(1, 0, -0.08, 1, y * 0.08 + h * 0.04, 0);   // the display's slight slant
    c.beginPath();
    for (const s of on) { const q = P[s]; c.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 6; i++) c.lineTo(q[i][0], q[i][1]); c.closePath(); }
    c.fill(); c.restore();
  }
  function icon(c, name, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s / 24, s / 24); c.translate(-12, -12);
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2.1; c.lineCap = 'round'; c.lineJoin = 'round';
    const P = (d) => c.stroke(new Path2D(d));
    if (name === 'wifi') { P('M3.5 9.5a12 12 0 0 1 17 0M6.5 12.8a7.6 7.6 0 0 1 11 0M9.6 16a3.2 3.2 0 0 1 4.8 0'); c.beginPath(); c.arc(12, 19, 1.4, 0, 7); c.fill(); }
    else if (name === 'power') P('M12 4v7M7.4 7.2a7 7 0 1 0 9.2 0');
    else if (name === 'auto') { c.beginPath(); c.arc(12, 12, 8.5, 0, 7); c.stroke(); P('M8.8 16l3.2-8 3.2 8M9.9 13.4h4.2'); }
    else if (name === 'sleep') P('M18.5 14.2A7.4 7.4 0 1 1 9.8 5.5a5.8 5.8 0 0 0 8.7 8.7z');
    else if (name === 'turbo') P('M12 12m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M12 4a8 8 0 0 1 8 8M20 12a8 8 0 0 1-8 8M12 20a8 8 0 0 1-8-8M4 12a8 8 0 0 1 8-8');
    else if (name === 'manual') { c.beginPath(); c.arc(12, 12, 8.5, 0, 7); c.stroke(); for (const xx of [8.5, 12, 15.5]) { c.beginPath(); c.arc(xx, 12, 1.2, 0, 7); c.fill(); } }
    else if (name === 'heat' || name === 'fan' || name === 'circ') {   // the fan from the side, and how its air goes
      c.fill(new Path2D('M19 24V3.5Q19 0 16.8 0Q15.7 0 15.7 1.5V12.5Q15.7 14.5 14 14.5H10.3V24zM10.3 3.2Q10.5 0 14.3 0V3.2z'));
      c.lineWidth = 1.7;
      if (name === 'fan') P('M13.5 7H4.8M13.5 10.8H4.8M7 4.8L4.8 7');
      else if (name === 'heat') P('M13.5 6c-2.5 0-2.5 2-4.5 2S7 6 4.8 6M13.5 10.5c-2.5 0-2.5 2-4.5 2S7 10.5 4.8 10.5');
      else for (const [xx, yy] of [[5, 6], [8.5, 6], [12, 6], [5, 10.5], [8.5, 10.5], [12, 10.5], [22, 16], [25.5, 14], [22, 19.5], [25.5, 18], [25.5, 22]]) { c.beginPath(); c.arc(xx, yy, 1.05, 0, 7); c.fill(); }
    }
    else if (name === 'brush') P('M5 4h14M8 4v7M12 4v7M16 4v7M4.5 11h15l-1.5 3.5h-12zM12 14.5V20');
    else if (name === 'cyl') P('M7 6c0-2 10-2 10 0v12c0 2-10 2-10 0zM7 6c0 2 10 2 10 0');
    else if (name === 'lock') { P('M7 11V8a5 5 0 0 1 10 0v3'); c.beginPath(); c.roundRect(5.5, 11, 13, 9.5, 2); c.stroke(); }
    c.restore();
  }
  let dsig = '';
  function drawDisplay() {
    if (!dctx || !dcv.width) return;
    const u = du, set = Date.now() < setUntil, room = u && (u.fanTemp ?? u.indoorTemp);   // the fan's own reading, as on the real one
    const sig = u ? [dcv.width, u.online, u.power, u.light, u.mode, u.func, u.displayIndex, u.pm25, u.allergen, u.gas, set && held.val, room == null ? '' : Math.round(room), u.childLock, due((u.filters || {}).clean), due((u.filters || {}).replace)].join() : '';
    if (sig === dsig) return;   // only when what it shows has changed
    dsig = sig;
    const c = dctx, S = dcv.width, R = S / 2;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S);
    if (!u || !u.online) return;
    c.save(); c.beginPath(); c.arc(R, R, R * 0.95, 0, 7); c.clip();
    const lit = u.power && u.light !== 0;
    // the real LCD's own colours: cool white segments, red for the heater and the filter warnings
    const W1 = '#bfeaff', DIM = 'rgba(191,234,255,.22)', RED = '#ff3b30', LOCK = '#a8c8f0';
    const X = (f) => R + R * f;                                // positions as fractions of the radius, from the centre
    // like the real one: in standby only Wi-Fi and the power key are lit, softly
    if (!u.power || !lit) {
      icon(c, 'wifi', X(0.02), X(-0.74), R * 0.16, DIM);
      icon(c, 'power', X(-0.03), X(0.73), R * 0.19, u.power ? 'rgba(191,234,255,.45)' : DIM);
      c.restore(); return;
    }
    c.globalAlpha = 0.4 + 0.6 * Math.min(100, Math.max(0, u.light == null ? 100 : u.light)) / 100;   // the display light level
    c.shadowColor = 'rgba(120,210,255,.6)'; c.shadowBlur = R * 0.05;   // the segments' glow
    const F = u.filters || {};
    const idx = u.displayIndex || 'pm25', IS = R * 0.15, TS = Math.round(R * 0.095);
    // the icons, where the real display has them
    if (due(F.clean)) icon(c, 'brush', X(-0.2), X(-0.74), IS, RED);
    icon(c, 'wifi', X(0.02), X(-0.74), IS, W1);
    if (due(F.replace)) icon(c, 'cyl', X(0.24), X(-0.74), IS, RED);
    c.font = `800 ${TS}px -apple-system, system-ui, sans-serif`; c.textAlign = 'center'; c.fillStyle = W1;
    if (!set && idx === 'pm25') { c.fillText('PM', X(-0.42), X(-0.55)); c.fillText('2.5', X(-0.42), X(-0.55) + TS); }
    if (!set && idx === 'gas') c.fillText('GAS', X(-0.21), X(-0.5));
    if (!set && u.mode === 'auto') icon(c, 'auto', X(0), X(-0.54), IS, W1);
    if (u.mode === 'turbo') icon(c, 'turbo', X(0.22), X(-0.54), IS, W1);
    if (u.mode === 'sleep') icon(c, 'sleep', X(0.17), X(-0.35), IS * 0.85, W1);
    if (u.childLock) icon(c, 'lock', X(-0.675), X(0.34), IS * 0.9, LOCK);
    if (u.func === 'circulation') icon(c, 'circ', X(-0.28), X(0.35), R * 0.18, W1);   // only the running function is lit
    else if (u.func === 'heat') icon(c, 'heat', X(0.19), X(0.35), R * 0.18, RED);
    else icon(c, 'fan', X(-0.03), X(0.35), R * 0.18, W1);
    icon(c, 'power', X(-0.03), X(0.73), R * 0.18, W1);
    // the numbers: three cells for the reading (PM2.5, allergen index or gas level; two digits, a third from 100) or, for
    // 3 seconds, the speed or target just chosen; and two for the room temperature. Each fills its cells from the right
    const val = idx === 'allergen' ? u.allergen : idx === 'gas' ? u.gas : u.pm25;
    const left = (set ? String(held.val) : val == null ? '--' : idx === 'gas' ? `L${Math.max(1, Math.min(4, Math.round(val)))}` : String(Math.min(999, Math.round(val))).padStart(2, '0')).padStart(3, ' ');
    const right = (room == null ? '--' : String(Math.max(0, Math.min(99, Math.round(room))))).padStart(2, ' ');
    const dW = R * 0.22, dH = R * 0.45, top = X(-0.24);
    const cell = (i) => X([-0.7, -0.45, -0.2, 0.225, 0.48][i]);
    c.fillStyle = W1;
    [...left, ...right].forEach((ch, i) => seg7(c, ch, cell(i), top, dW, dH));
    c.font = `700 ${Math.round(R * 0.13)}px -apple-system, system-ui, sans-serif`; c.textAlign = 'left'; c.fillText('°C', X(0.54), X(-0.3));
    if (!set) {   // the air-quality bar: the worst of the three readings, in the manual's four colours from blue (good) to red
      const pm = u.pm25 || 0, q = Math.max(pm <= 12 ? 0 : pm <= 35 ? 1 : pm <= 55 ? 2 : 3, (u.gas || 1) - 1, Math.ceil((u.allergen || 1) / 3) - 1);
      c.fillStyle = c.shadowColor = ['#1f3dff', '#7b45ff', '#c4489a', '#ff3b30'][Math.min(3, Math.round(q))];
      c.beginPath(); c.roundRect(X(-0.7), X(-0.37), R * 0.72, R * 0.08, R * 0.04); c.fill();
    }
    c.restore();
  }

  /* ---------------- state ---------------- */
  function kindOf(u) { return !u || !u.power || !u.online ? null : u.func === 'heat' ? 'heat' : u.func === 'circulation' ? 'circulation' : 'fan'; }
  function update(u, slot) {
    if (!stage) return;
    const on = !!(u.power && u.online);
    stage.classList.toggle('on', on);
    stage.classList.toggle('offline', !u.online);
    const k = kindOf(u);
    v.kind = k;
    setVar(stage, '--glow', (PAL[k || (u.func === 'heat' ? 'heat' : u.func === 'circulation' ? 'circulation' : 'fan')]).glow);
    // how the air goes: the side jets (front outlets) and the plume from the back outlet
    v.side = !k ? 0 : u.mode === 'turbo' ? 1 : k === 'circulation' ? (u.fanSpeed >= 7 ? 0.55 : 0.25) : 1;   // at higher speeds more air leaves the front
    v.up = !k ? 0 : u.mode === 'turbo' ? 0.9 : k === 'circulation' ? 1 : 0;
    const sp = Math.max(1, Math.min(10, u.fanSpeed || u.speed || (u.mode === 'sleep' ? 1 : u.mode === 'turbo' ? 10 : 4)));
    v.speed = 0.38 + 0.12 * sp;                         // pace of the air: speed 1 drifts, 10 races
    v.strength = 0.55 + 0.05 * sp;
    v.osc = on ? Number(u.oscillation) || 0 : 0;
    v.pace = u.swingSpeed || 'normal';
    if (slot !== v.slot) { v.slot = slot; v.level = 0; v.lean = 0; }
    noteSet(u, slot); du = u; drawDisplay(); forGlass();
    kick();
  }

  /* ---------------- the air, drawn by the GPU ---------------- */
  const VS = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';
  const FS = `precision highp float;
uniform vec3 uRes;     // stage w, h (CSS px), dpr
uniform vec4 uBox;     // the picture's box: x, y, w, h
uniform vec4 uVent;    // vents: x left, x right, y top, y bottom (fractions of the picture)
uniform vec4 uHole;    // the loop's hole: x0, y0, x1, y1 (fractions of the picture)
uniform vec4 uT;       // band phase, drift 0, drift 1, time
uniform vec4 uK;       // level, side strength, up strength, dark
uniform vec2 uLean;    // oscillation: lean (-1 left … 1 right), amount
uniform float uFine;   // 1: draw the fine streamlines (dropped on slow devices)
uniform vec3 uCore; uniform vec3 uEdge;
uniform sampler2D uRows; uniform sampler2D uNoise;
float dec(vec4 t){ return (t.r * 65280.0 + t.g * 255.0) / 65535.0; }
float bands(float p, float ph){ float b = 0.0; for (int j = 0; j < 3; j++) { float d = fract(p - ph + float(j) / 3.0) - 0.5; b += exp(-d * d / 0.012); } return 0.68 + 0.42 * min(1.0, b); }
void over(inout vec4 acc, vec3 c, float a){ if (uK.w > 0.5) { acc.rgb += c * a; acc.a += a; } else { acc.rgb = c * a + acc.rgb * (1.0 - a); acc.a = a + acc.a * (1.0 - a); } }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uRes.z - gl_FragCoord.y) / uRes.z;
  vec2 q = (p - uBox.xy) / uBox.zw;                    // position in the picture
  // never over the fan's body (the loop's hole is open)
  // the outline is measured at 64 heights; between two of them it is interpolated, so the dome's curve stays a curve
  float row = clamp(q.y, 0.0, 1.0) * 63.0, r0 = floor(row), ft = row - r0;
  vec4 ra = texture2D(uRows, vec2((r0 + 0.5) / 64.0, 0.5)), rb = texture2D(uRows, vec2((min(r0 + 1.0, 63.0) + 0.5) / 64.0, 0.5));
  float xl = mix(dec(vec4(ra.r, ra.g, 0.0, 0.0)), dec(vec4(rb.r, rb.g, 0.0, 0.0)), ft);
  float xr = mix(dec(vec4(ra.b, ra.a, 0.0, 0.0)), dec(vec4(rb.b, rb.a, 0.0, 0.0)), ft);
  float inBody = (q.y > ${FAN_META.top} && q.y < 1.0) ? smoothstep(xl - 0.006, xl + 0.006, q.x) * (1.0 - smoothstep(xr - 0.006, xr + 0.006, q.x)) : 0.0;
  float inHole = smoothstep(uHole.x, uHole.x + 0.02, q.x) * (1.0 - smoothstep(uHole.z - 0.02, uHole.z, q.x)) * smoothstep(uHole.y, uHole.y + 0.03, q.y) * (1.0 - smoothstep(uHole.w - 0.03, uHole.w, q.y));
  float open = 1.0 - inBody * (1.0 - inHole);
  if (open < 0.002) { gl_FragColor = vec4(0.0); return; }
  float lvl = uK.x;
  vec4 acc = vec4(0.0);
  float vy0 = uBox.y + uVent.z * uBox.w, vy1 = uBox.y + uVent.w * uBox.w, vyc = (vy0 + vy1) * 0.5, vh = (vy1 - vy0) * 0.5;
  // 1. the jets from the vents down both edges of the head, travelling outwards
  for (int i = 0; i < 2; i++) {
    float side = i == 0 ? -1.0 : 1.0;
    float vx = uBox.x + (i == 0 ? uVent.x : uVent.y) * uBox.z;
    float d = (p.x - vx) * side;                        // distance out from the vent
    if (d < 0.0) continue;
    float favour = 1.0 + 0.22 * uLean.x * side * uLean.y;   // oscillating: the side it's turned towards reaches a little further (both always blow)
    float len = uBox.w * (0.34 + 0.12 * favour) * (0.75 + 0.25 * uK.y);
    float t = d / len;
    float spread = vh * (1.0 + 1.35 * t) + 6.0;
    float dy = (p.y - vyc - uLean.x * uLean.y * d * 0.05) / spread;   // and both jets sweep the same way as it turns
    float lat = 1.0 - smoothstep(0.55, 1.0, abs(dy));
    float fade = pow(max(1.0 - t, 0.0), 1.5) * smoothstep(0.0, 0.08, t);
    float n0 = texture2D(uNoise, vec2(d / 70.0 - uT.y, dy * 1.6 + side * 0.37) ).r;
    float n1 = texture2D(uNoise, vec2(d / 44.0 - uT.z, dy * 3.1 + 0.61 + side)).r;
    float streak = 0.35 + 0.65 * (n1 * 0.6 + n0 * 0.4);
    float a = 0.44 * lvl * uK.y * fade * lat * streak * bands(t, uT.x) * favour;
    over(acc, mix(uCore, uEdge, t), a);
    // a few fine streamlines in each jet
    if (uFine > 0.5) for (int k = 0; k < 4; k++) {
      float lane = (float(k) - 1.5) / 1.6;
      float wave = sin(uT.w * 0.9 + float(k) * 1.7 + d * 0.02) * 0.06;
      float w = 1.0 - smoothstep(0.0, 0.035, abs(dy - lane * (0.55 + 0.15 * t) - wave));
      over(acc, mix(uCore, uEdge, t), 0.16 * lvl * uK.y * fade * w * bands(t, uT.x + 0.13 * float(k)) * favour);
    }
  }
  // 2. through the loop: the air passing the hole, a soft moving haze
  float hz = texture2D(uNoise, vec2(q.x * 3.0 - uT.y * 0.5, q.y * 1.4 + uT.z * 0.3)).r;
  over(acc, uCore, 0.13 * lvl * max(uK.y, uK.z) * inHole * (0.4 + 0.6 * hz));
  // 3. the back outlet (Circulation, Turbo): a plume rising from behind the head and spreading
  if (uK.z > 0.001) {
    float top = uBox.y + 0.06 * uBox.w;
    float rise = (top - p.y) / (uBox.w * 0.42);
    float cx = uBox.x + uBox.z * 0.5 + uLean.x * uLean.y * max(rise, 0.0) * uBox.z * 0.9;
    float wdt = uBox.z * (0.42 + 1.1 * max(rise, 0.0));
    float lat = 1.0 - smoothstep(0.45, 1.0, abs(p.x - cx) / wdt);
    float fade = pow(max(1.0 - rise, 0.0), 1.3) * smoothstep(-0.12, 0.08, rise);
    float n = texture2D(uNoise, vec2((p.x - cx) / 60.0, rise * 2.2 - uT.y * 0.8)).r;
    over(acc, mix(uCore, uEdge, clamp(rise, 0.0, 1.0)), 0.36 * lvl * uK.z * fade * lat * (0.35 + 0.65 * n) * bands(max(rise, 0.0), uT.x * 0.8));
  }
  acc *= open;
  gl_FragColor = vec4(min(acc.rgb, vec3(1.0)), min(acc.a, 1.0));
}`;
  function mkGL(cv) {
    try {
      const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
      if (!gl) return null;
      const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const U = {}; ['uRes', 'uBox', 'uVent', 'uHole', 'uT', 'uK', 'uLean', 'uFine', 'uCore', 'uEdge', 'uRows', 'uNoise'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
      const tex = (unit, wrap) => {
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
        return t;
      };
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      // the body's left and right edge for 64 rows of the picture, 16-bit each
      const rows = new Uint8Array(64 * 4);
      FAN_META.rows.forEach(([l, r], i) => { const a = Math.round(l * 65535), b = Math.round(r * 65535); rows[i * 4] = a >> 8; rows[i * 4 + 1] = a & 255; rows[i * 4 + 2] = b >> 8; rows[i * 4 + 3] = b & 255; });
      tex(0, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, rows);
      tex(1, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, noiseBytes());
      gl.uniform1i(U.uRows, 0); gl.uniform1i(U.uNoise, 1);
      gl.activeTexture(gl.TEXTURE0);
      gl.clearColor(0, 0, 0, 0);
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); glx = null; });
      cv.addEventListener('webglcontextrestored', () => { glx = mkGL(cv); kick(); });
      return { gl, U };
    } catch (e) { console.warn('fan air: no WebGL', e); return null; }
  }
  // tileable cloud noise as bytes (the air's streaky, turbulent texture)
  // four octaves of smooth value noise (grids of 4, 8, 16 and 32 random values, blended bilinearly), made once
  function noiseBytes() {
    const N = 256, out = new Uint8Array(N * N), sm = (x) => x * x * (3 - 2 * x);
    const layers = [[4, 0.45], [8, 0.3], [16, 0.17], [32, 0.08]].map(([f, w]) => {
      const G = Float32Array.from({ length: f * f }, () => Math.random()), i0 = new Uint8Array(N), t = new Float64Array(N);
      for (let k = 0; k < N; k++) { const g = (k / N) * f; i0[k] = Math.floor(g); t[k] = sm(g - i0[k]); }
      return { f, w, G, i0, t };
    });
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let val = 0;
      for (const { f, w, G, i0, t } of layers) {
        const p = i0[x], q = i0[y], p1 = (p + 1) % f, r0 = (q % f) * f, r1 = ((q + 1) % f) * f, a = G[r0 + p % f], c = G[r1 + p % f];
        const top = a + (G[r0 + p1] - a) * t[x], bot = c + (G[r1 + p1] - c) * t[x];
        val += (top + (bot - top) * t[y]) * w;
      }
      out[y * N + x] = Math.round(255 * (0.18 + 0.82 * Math.max(0, Math.min(1, (val - 0.28) * 2.4))));
    }
    return out;
  }

  const OSC_PERIOD = { slow: 1.5, normal: 1, fast: 0.65 };
  function draw(t, dt) {
    if (!glx || !v.W || !v.box) return false;
    const { gl, U } = glx;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const flowing = !!v.kind;
    if (dt) v.level += ((flowing ? 1 : 0) - v.level) * Math.min(1, dt * (flowing ? 1.4 : 3.5));
    else v.level = flowing ? 1 : 0;
    // oscillation: the phase only moves forward; a wider angle takes longer to sweep (about 7° a second, like the real one)
    const oscOn = v.osc > 0;
    if (dt && oscOn) v.oph += dt * (2 * Math.PI) / (Math.max(10, (2 * v.osc) / 7) * (OSC_PERIOD[v.pace] || 1));
    const want = oscOn ? Math.sin(v.oph) : 0;
    v.lean += (want - v.lean) * (dt ? Math.min(1, dt * 2.14) : 1);
    const amount = Math.min(1, (v.osc || 0) / 120) * 0.75 + (oscOn ? 0.25 : 0);
    v.amt = (v.amt || 0) + ((oscOn ? amount : 0) - (v.amt || 0)) * (dt ? Math.min(1, dt * 1.71) : 1);
    if (v.level < 0.01) return Math.abs(v.lean) > 0.01;
    if (v.kind) v.lastKind = v.kind;
    const dk = dark(), kind = v.kind || v.lastKind || 'fan';
    let [core, edge] = PAL[kind][dk ? 'dark' : 'light'];
    const tgt = [...core, ...edge];
    if (!v.col || !dt || v.colDk !== dk) v.col = tgt; else { const e = Math.min(1, dt * 4.29); v.col = v.col.map((c, i) => c + (tgt[i] - c) * e); }
    v.colDk = dk; core = v.col.slice(0, 3); edge = v.col.slice(3, 6);
    v.sideS = v.sideS == null || !dt ? v.side : v.sideS + (v.side - v.sideS) * Math.min(1, dt * 2.86);
    v.upS = v.upS == null || !dt ? v.up : v.upS + (v.up - v.upS) * Math.min(1, dt * 2.86);
    if (dt) { v.ph = (v.ph + dt * (0.25 + 0.42 * v.speed)) % 1e4; v.nx[0] += dt * 0.55 * v.speed; v.nx[1] += dt * 0.9 * v.speed; v.tt = (v.tt || 0) + dt; }
    const b = v.box, H = FAN_META.hole, Vt = FAN_META.vents;
    gl.uniform3f(U.uRes, v.W, v.H, canvas.width / v.W);
    gl.uniform4f(U.uBox, b.x, b.y, b.w, b.h);
    gl.uniform4f(U.uVent, Vt[0], Vt[1], Vt[2], Vt[3]);
    gl.uniform4f(U.uHole, H[0], H[1], H[2], H[3]);
    gl.uniform4f(U.uT, v.ph % 1, v.nx[0] % 64, v.nx[1] % 64, (v.tt || 0) % 1000);
    gl.uniform4f(U.uK, v.level * (dk ? 0.95 : 0.9) * v.strength, v.sideS, v.upS, dk ? 1 : 0);
    gl.uniform2f(U.uLean, v.lean, v.amt || 0);
    gl.uniform1f(U.uFine, fine);
    gl.uniform3f(U.uCore, core[0] / 255, core[1] / 255, core[2] / 255);
    gl.uniform3f(U.uEdge, edge[0] / 255, edge[1] / 255, edge[2] / 255);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }

  function loop(t) {
    raf = 0;
    const dt = Math.min(0.1, lastT ? (t - lastT) / 1000 : 0);
    lastT = t;
    const active = v.vis && LG.screen === 'home' && !document.hidden;
    if (!active) { lastT = 0; return; }
    const rm = reduced();
    // keep the frame rate: if frames keep taking over 24 ms for two seconds, draw the air at a lower scale (once)
    if (dt) ms = ms ? ms + (dt * 1000 - ms) * 0.05 : dt * 1000;
    if (dt) { slowFor = dt > 0.024 ? slowFor + dt : Math.max(0, slowFor - dt * 0.5); if (slowFor > 2 && scale > 0.6) { scale = 0.6; fine = 0; slowFor = 0; resize(); GLens.liveGap = 100; } }
    const busy = draw(t, rm ? 0 : dt);
    if (GLens.ok) GLens.liveDirty();   // the glass shows the moving air when it is behind it
    if (busy && !rm) raf = requestAnimationFrame(loop); else lastT = 0;
  }
  function kick() { if (!raf && stage) { lastT = 0; raf = requestAnimationFrame(loop); } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { gsig = ''; forGlass(); } kick(); });   // a phone may have dropped the canvases meanwhile
  LG.on('show', (s) => { if (s === 'home') { v.level = 0; resize(); kick(); } });   // the air fades back in
  new MutationObserver(() => { forGlass(); kick(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return { init, update, resize, stats: () => ({ gl: !!glx, scale, fine, ms }) };
})();
