/* The marbles: what they look like, and a small glass renderer.
   Each marble has a pattern wrapped round a ball. For every pixel we work out which bit of the pattern faces you,
   and (through the glass) which bit of the far side shows, so swirls really turn over as the marble rolls. */
(function (root) {
  const MP = root.MP = root.MP || {};
  const K = MP.marbleDetail || 1, TW = 256 * K, TH = 128 * K, TAU = Math.PI * 2;
  const { sin, cos, abs, min, max, floor, sqrt, atan2, hypot, PI } = Math;
  const sm = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const hash = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - floor(s); };
  const noise = (x, y, z) => {
    const X = floor(x), Y = floor(y), Z = floor(z), u = sm(0, 1, x - X), v = sm(0, 1, y - Y), w = sm(0, 1, z - Z), L = (a, b, t) => a + (b - a) * t;
    const h = (i, j, k) => hash(X + i, Y + j, Z + k);
    return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
  };
  const fbm = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1, y * 2.1, z * 2.1) * .3 + noise(x * 4.3, y * 4.3, z * 4.3) * .15;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // Ribbons that twist from pole to pole
  const ribbons = (cols, n, twist, width, wob) => (x, y, z) => {
    const a = (atan2(y, x) + z * twist + (wob ? (fbm(x * 2 + 5, y * 2, z * 2) - .5) * wob : 0)) / TAU * n, k = ((floor(a) % cols.length) + cols.length) % cols.length, f = abs(a - floor(a) - .5) * 2;
    return [...cols[k], sm(width, width - .22, f)];
  };

  // need = stars before it unlocks. The gold target marble is separate so it always stands out.
  const DESIGNS = [
    { id: 'bluejay', name: 'Blue Jay', need: 0, bio: 'Your first marble. Loyal, shiny, afraid of drains.', glass: [70, 150, 235], tex: ribbons([[255, 255, 255], [20, 60, 190]], 6, 2.4, .8, 1) },
    { id: 'pajamas', name: "Cat's Pajamas", need: 8, bio: 'A classic cat\'s eye. Sleeps 16 hours a day.', glass: [150, 225, 190], tex: (x, y, z) => { const a = atan2(y, x) + z * 1.1, f = abs(sin(a * 1.5)); return [...mix([10, 120, 70], [190, 240, 60], sm(.5, 1, f)), sm(.5, .75, f) * sm(1, .8, abs(z))]; } },
    { id: 'minty', name: 'Minty Fresh', need: 16, bio: 'Do not lick. You licked it, didn\'t you.', glass: [235, 255, 250], tex: ribbons([[225, 40, 70], [255, 255, 255], [40, 185, 140], [255, 255, 255]], 8, 3.2, 1.15) },
    { id: 'melon', name: 'Seedy Character', perfect: 'yard', bio: 'Has a rind sheet as long as your arm.', glass: [40, 140, 60], solid: 1, tex: (x, y, z) => { const a = atan2(y, x), f = sin(a * 7 + (fbm(x * 3, y * 3, z * 3 + 9) - .5) * 7); return [...mix([140, 210, 90], [18, 92, 45], sm(-.25, .25, f)), 1]; } },
    { id: 'grape', name: 'Grape Escape', need: 32, bio: 'Rolled out of a lunchbox in 1987. Never looked back.', glass: [130, 60, 200], tex: (x, y, z) => { const r = ribbons([[215, 150, 255], [70, 10, 130]], 5, -3, .75, 2.2)(x, y, z), g = hash(floor(x * 14), floor(y * 14), floor(z * 14)); return g > .985 ? [255, 245, 255, 1] : r; } },
    { id: 'earth', name: 'Little Earthling', perfect: 'dirt', bio: 'Home to eight billion very tiny complaints.', glass: [30, 110, 200], solid: 1, tex: (x, y, z) => { const n = fbm(x * 1.7 + 3, y * 1.7 + 7, z * 1.7), c = fbm(x * 3 + 20, y * 3, z * 5); let k = mix([18, 80, 180], [50, 150, 215], sm(.35, .52, n)); k = mix(k, mix([80, 170, 70], [190, 170, 90], sm(.58, .72, n)), sm(.51, .53, n)); k = mix(k, [255, 255, 255], max(sm(.56, .68, c) * .85, sm(.84, .92, abs(z)))); return [...k, 1]; } },
    { id: 'hothead', name: 'Hot Head', need: 40, bio: 'Working on it. Counting to ten.', glass: [60, 14, 14], solid: 1, tex: (x, y, z) => { const n = abs(fbm(x * 2.2, y * 2.2, z * 2.2 + 4) - .5) * 2; return [...mix([255, 120, 30], [42, 14, 22], sm(.03, .16, n)), 1]; } },
    { id: 'eye', name: 'Eye Contact', need: 56, bio: 'Is it looking at me? It is looking at me.', glass: [250, 246, 238], solid: 1, faces: 1, tex: (x, y, z) => { const f = atan2(hypot(y, z), x), a = atan2(z, y); let k = mix([255, 252, 244], [225, 90, 80], sm(.035, .01, abs(sin(a * 4 + sin(f * 9) * .5)) * .35) * sm(1, 1.8, f) * .7); k = mix(mix([60, 190, 170], [20, 95, 130], abs(sin(a * 13)) * .8), k, sm(.62, .66, f)); k = mix([16, 20, 34], k, sm(.27, .32, f)); return [...k, 1]; } },
    { id: 'disco', name: 'Disco Inferno', need: 64, bio: 'Peaked in 1977. Still peaking.', glass: [170, 180, 205], solid: 1, tex: (x, y, z) => { const la = Math.asin(max(-1, min(1, z))) / PI * 11, r = floor(la + .5), n = max(4, floor(cos(r / 11 * PI) * 22)), lo = (atan2(y, x) / TAU + .5) * n, h = hash(r, floor(lo), 3), e = max(abs(la + .5 - floor(la + .5) - .5), abs(lo - floor(lo) - .5)); const tint = [[255, 150, 220], [150, 225, 255], [255, 255, 255], [200, 170, 255], [120, 130, 160]][floor(h * 5)]; return [...mix(tint, [60, 60, 90], sm(.36, .46, e)), 1]; } },
    { id: 'cosmos', name: 'Small Universe', need: 80, bio: 'Contains everything, including this marble.', glass: [24, 18, 66], solid: 1, tex: (x, y, z) => { const n = fbm(x * 2, y * 2 + 5, z * 2), b = fbm(x * 2.5 + 9, y * 2.5, z * 2.5); let k = mix([12, 10, 44], [205, 60, 170], sm(.48, .75, n)); k = mix(k, [50, 200, 230], sm(.52, .78, b) * .8); const h = hash(floor(x * 17), floor(y * 17), floor(z * 17)); return [...(h > .965 ? [255, 255, 240] : k), 1]; } },
    { id: 'bigdeal', name: 'The Big Deal', need: 90, bio: 'All 90 stars. Other marbles whisper when it rolls in.', glass: [255, 235, 250], tex: (x, y, z) => { const a = (atan2(y, x) + z * 2.6 + fbm(x * 2, y * 2, z * 2) * 1.6) * 2; return [140 + 115 * sin(a), 140 + 115 * sin(a + 2.1), 140 + 115 * sin(a + 4.2), .55 + .4 * sin(a * 2.5)]; } },
    { id: 'pizza', name: 'Pizza Night', need: 24, bio: 'Extra pepperoni. Do not leave it in the box.', glass: [240, 180, 90], solid: 1, tex: (x, y, z) => { const n = min(...[[.7, .5, .5], [-.6, .6, -.5], [0, -.75, .66], [-.5, -.4, -.77], [.8, -.5, -.3], [-.8, 0, .6], [.15, .85, -.5], [.3, 0, .95], [.35, -.1, -.93]].map(p => hypot(x - p[0], y - p[1], z - p[2]))), h = fbm(x * 4, y * 4, z * 4); return [...mix(mix([190, 40, 30], [235, 90, 60], h), mix([255, 205, 90], [240, 140, 50], sm(.5, .75, h)), sm(.24, .28, n)), 1]; } },
    { id: 'sprinkles', name: 'Sprinkles', perfect: 'sand', bio: 'Technically a breakfast food.', glass: [255, 160, 200], solid: 1, tex: (x, y, z) => { const q = 7, X = floor(x * q), Y = floor(y * q), Z = floor(z * q), h = hash(X, Y, Z), f = hypot(x * q - X - .5, (y * q - Y - .5) * 1.3, z * q - Z - .5); return h > .45 && f < .42 ? [...[[255, 255, 255], [90, 200, 255], [255, 225, 80], [130, 90, 230], [90, 215, 130]][floor(h * 97) % 5], 1] : [255, 150, 195, 1]; } },
    { id: 'moon', name: 'Moon Pie', need: 48, bio: 'One small roll for a marble.', glass: [205, 205, 215], solid: 1, tex: (x, y, z) => { let v = 165 + fbm(x * 2.5, y * 2.5, z * 2.5) * 80; for (let i = 0; i < 16; i++) { const a = hash(i, 1, 2) * 6.28, c = hash(i, 4, 5) * 2 - 1, r = sqrt(1 - c * c), R = .1 + hash(i, 7, 8) * .22, q = hypot(x - cos(a) * r, y - sin(a) * r, z - c) / R; if (q < 1.2) v += q < .85 ? -42 : 34 * (1 - abs(q - 1) * 5); } return [v, v, v + 10, 1]; } },
    { id: 'yarn', name: 'Purrfect Yarn', perfect: 'toys', bio: 'Keep away from Cat\'s Pajamas.', glass: [230, 90, 120], solid: 1, tex: (x, y, z) => { const k = floor(fbm(x * 1.1 + 4, y * 1.1, z * 1.1) * 9), a = k * 1.7, s = sin((x * cos(a) + y * sin(a) + z * cos(a * 2)) * 34); return [...mix([165, 35, 75], [255, 140, 165], sm(-.8, .8, s)), 1]; } },
    { id: 'zebra', name: 'Zebra Crossing', perfect: 'site', bio: 'Looks both ways. Rolls anyway.', glass: [250, 250, 250], solid: 1, tex: (x, y, z) => [...mix([24, 22, 32], [250, 248, 242], sm(-.18, .18, sin(z * 13 + (fbm(x * 2, y * 2, z * 2) - .5) * 13))), 1] },
    { id: 'aurora', name: 'Northern Light', need: 72, bio: 'Best seen at 3am, in a hat.', glass: [20, 40, 80], tex: (x, y, z) => { const a = atan2(y, x) + fbm(x * 2, y * 2, z * 2) * 3, s = sin(a * 3 + z * 2); return [...mix([60, 255, 170], [170, 80, 255], sm(-.5, .8, z + s * .3)), sm(.1, .9, s) * .95]; } },
    // Won from the rivals in Marble Duel
    { id: 'anthill', beat: 'dirt', name: 'Ant Hill', bio: 'Antonia\'s own. Can lift fifty times its weight, allegedly.', glass: [190, 70, 50], tex: ribbons([[120, 25, 25], [255, 190, 130]], 6, 1.4, .8, 2.4) },
    { id: 'crabcake', beat: 'sand', name: 'Crab Cake', bio: 'Only rolls sideways. That is what it tells people.', glass: [255, 150, 110], tex: ribbons([[255, 240, 215], [240, 85, 60], [70, 190, 200]], 6, -2, .9, 1) },
    { id: 'snailmail', beat: 'yard', name: 'Snail Mail', bio: 'Please allow six to eight weeks for delivery.', glass: [170, 140, 240], tex: ribbons([[235, 220, 255], [95, 60, 190], [120, 200, 90]], 3, 9, .8) },
    { id: 'duckie', beat: 'toys', name: 'Rubber Duckie', bio: 'Squeaks if you squeeze it. Do not squeeze', glass: [255, 225, 80], solid: 1, tex: (x, y, z) => { const n = min(...[[.6, .6, .5], [-.7, .5, -.5], [.1, -.8, .6], [-.4, -.5, -.75], [.8, -.4, -.45], [-.75, -.1, .65], [.1, .75, -.65]].map(p => hypot(x - p[0], y - p[1], z - p[2]))); return [...mix([255, 120, 40], [255, 222, 70], sm(.27, .31, n)), 1]; } },
    { id: 'hardhat', beat: 'site', name: 'Hard Hat', bio: 'Must be worn at all times. Tricky, for a marble.', glass: [255, 150, 40], solid: 1, tex: (x, y, z) => [...mix([255, 200, 40], [38, 38, 48], sm(-.12, .12, sin((atan2(y, x) + z * 1.6) * 6))), 1] }
  ];
  const TARGET = { id: 'goldie', name: 'Goldie', glass: [255, 190, 40], tex: ribbons([[255, 250, 215], [235, 100, 10], [255, 225, 90]], 6, 2, .85, .8) };

  // A skin worn by a steely: the same pattern, faintly, under polished metal
  const metal = {}; const dress = (skin, type) => type !== 'steely' ? skin : metal[skin.id] = metal[skin.id] || { id: skin.id + '-steel', glass: [176, 184, 198], solid: 1, metal: 1, tex: (x, y, z) => { const c = skin.tex(x, y, z), k = c[3] === undefined ? 1 : c[3], b = mix(skin.glass, c, k); return [...mix([168, 176, 192], b, .42), 1]; } };
  // Shown in this order: by stars, then for perfect places, then from the rivals
  const rank = d => d.beat ? 200 : d.perfect ? 100 : d.need; DESIGNS.sort((a, b) => rank(a) - rank(b));

  const skins = {};
  function skin(d) {
    if (skins[d.id]) return skins[d.id];
    const t = new Uint8ClampedArray(TW * TH * 4);
    for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const z = (j + .5) / TH * 2 - 1, r = sqrt(1 - z * z), a = (i + .5) / TW * TAU - PI, c = d.tex(cos(a) * r, sin(a) * r, z), k = (j * TW + i) * 4; t[k] = c[0]; t[k + 1] = c[1]; t[k + 2] = c[2]; t[k + 3] = c[3] * 255; }
    return skins[d.id] = t;
  }

  // Everything about the ball that does not change as it rolls, worked out once per size
  const lenses = {};
  function lens(R) {
    if (lenses[R]) return lenses[R];
    const S = R * 2 + 2, n = S * S, L = { S, a: new Float32Array(n), f: new Float32Array(n * 3), b: new Float32Array(n * 3), light: new Float32Array(n), glow: new Float32Array(n), shine: new Float32Array(n), rim: new Float32Array(n) };
    const lx = -.45, ly = -.6, lz = .66;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const k = j * S + i, px = (i + .5 - S / 2) / R, py = (j + .5 - S / 2) / R, r = hypot(px, py); L.a[k] = max(0, min(1, (1 - r) * R + .5));
      if (!L.a[k]) continue;
      const c = r > .998 ? .998 / r : 1, x = px * c, y = py * c, z = sqrt(max(0, 1 - x * x - y * y));
      L.f.set([x, y, z], k * 3);
      // Bend the view ray into the glass and find where it leaves the back
      const e = 1 / 1.45, q = e * z - sqrt(1 - e * e * (1 - z * z)), dx = q * x, dy = q * y, dz = -e + q * z, l = -2 * (x * dx + y * dy + z * dz);
      L.b.set([x + dx * l, y + dy * l, z + dz * l], k * 3);
      const nl = x * lx + y * ly + z * lz; L.light[k] = .62 + .46 * max(0, nl);
      L.glow[k] = Math.pow(max(0, -(x * lx + y * ly) / .75), 2) * sm(1.02, .75, r) * .75;   // light gathered on the far side, as in real glass
      L.rim[k] = Math.pow(1 - z, 3);
      const hx = px + .36, hy = py + .44, u = hx * .8 + hy * .6, v = hy * .8 - hx * .6;
      L.shine[k] = sm(1.1, .55, hypot(u / .3, v / .19)) * .95 + sm(1, 0, hypot((px + .62) / .1, (py + .12) / .1)) * .5 + sm(.05, 0, abs(r - .86)) * sm(.6, .95, (x * -lx + y * -ly) / .75 / max(r, .01)) * .45;
    }
    return lenses[R] = L;
  }

  // Paints a marble into an ImageData. m is a 3x3 turn: screen direction to pattern direction.
  function paint(out, d, R, m) {
    const L = lens(R), T = skin(d), g = d.glass, o = out.data, n = L.S * L.S, solid = d.solid;
    const look = (A, k) => { const x = A[k], y = A[k + 1], z = A[k + 2], X = m[0] * x + m[1] * y + m[2] * z, Y = m[3] * x + m[4] * y + m[5] * z, Z = m[6] * x + m[7] * y + m[8] * z;
      let u = (atan2(Y, X) / TAU + .5) * TW | 0, v = (Z + 1) * .5 * TH | 0; if (u > TW - 1) u = TW - 1; if (v > TH - 1) v = TH - 1; if (v < 0) v = 0; return (v * TW + u) * 4; };
    for (let k = 0; k < n; k++) {
      const a = L.a[k], p = k * 4; if (!a) { o[p + 3] = 0; continue; }
      const f = look(L.f, k * 3), fa = T[f + 3] / 255 * (solid ? .96 : .9), b = solid ? f : look(L.b, k * 3), ba = solid ? 1 : T[b + 3] / 255 * .75;
      const li = L.light[k], gl = L.glow[k], sh = L.shine[k], rim = L.rim[k];
      for (let c = 0; c < 3; c++) {
        let v = g[c] * .85; v += (T[b + c] * .72 - v) * ba; v += (T[f + c] - v) * fa;
        v = v * li * (1 - rim * .45) + gl * (g[c] * .75 + 50) * (solid ? .45 : 1); o[p + c] = v + (255 - min(255, v)) * sh;
      }
      // Polished metal: a bright sky above, dark ground below, whichever way the marble turns
      if (d.metal) { const nx = L.f[k * 3], y = L.f[k * 3 + 1] + nx * .12 + nx * nx * .3 - .08, m2 = 175 + 75 * sm(-1, -.2, y) - 185 * sm(-.16, .1, y) + 150 * sm(.12, .8, y); for (let c = 0; c < 3; c++) o[p + c] = o[p + c] * .5 + (m2 + (c === 2 ? 10 : 0)) * .5 + (255 - o[p + c]) * sh * .6; }
      o[p + 3] = a * 255;
    }
  }
  const IDENT = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  // Roll a turn matrix by a movement of dx, dy (in marble widths) across the screen
  function rolled(m, dx, dy) {
    const a = hypot(dx, dy); if (a < 1e-5) return m;
    // Undo the roll of the ball: turn screen directions backwards about the axle
    const ux = -dy / a, uy = dx / a, c = cos(-a), s = sin(-a), t = 1 - c;
    const r = [t * ux * ux + c, t * ux * uy, s * uy, t * ux * uy, t * uy * uy + c, -s * ux, -s * uy, s * ux, c], o = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = m[i * 3] * r[j] + m[i * 3 + 1] * r[3 + j] + m[i * 3 + 2] * r[6 + j];
    return o;
  }
  const TILT = rolled(rolled(IDENT, .5, .35), -.2, .9);

  // A marble that remembers how it is turned, and draws itself
  class Ball {
    constructor(design) { this.design = design; this.turn = design.faces ? rolled([0, 0, 1, 1, 0, 0, 0, 1, 0], .22, .16) : TILT.slice(); this.R = 0; }
    roll(dx, dy) { this.turn = rolled(this.turn, dx, dy); this.old = true; }
    // The picture is only repainted when the marble has turned or changed size
    image(R) {
      R = max(4, Math.round(R));
      if (this.R !== R) { this.R = R; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = lens(R).S; this.g = this.cv.getContext('2d'); this.data = this.g.createImageData(this.cv.width, this.cv.height); this.old = true; }
      if (this.old || this.shown !== this.design) { paint(this.data, this.design, R, this.turn); this.g.putImageData(this.data, 0, 0); this.old = false; this.shown = this.design; }
      return this.cv;
    }
    // x, y, R in canvas pixels
    draw(g, x, y, R, alpha) { const i = this.image(R), k = R / this.R; if (alpha !== undefined) g.globalAlpha = alpha; g.drawImage(i, x - i.width * k / 2, y - i.height * k / 2, i.width * k, i.height * k); g.globalAlpha = 1; }
    // Soft shadow with a coloured glow in the middle, where light comes through the glass
    shadow(g, x, y, R, alpha) {
      const c = this.design.glass, k = alpha === undefined ? 1 : alpha, sx = x + R * .32, sy = y + R * .46;
      let q = g.createRadialGradient(sx, sy, R * .3, sx, sy, R * 1.2); q.addColorStop(0, `rgba(12,10,30,${.5 * k})`); q.addColorStop(.6, `rgba(12,10,30,${.34 * k})`); q.addColorStop(1, 'rgba(12,10,30,0)'); g.fillStyle = q; g.fillRect(sx - R * 1.3, sy - R * 1.3, R * 2.6, R * 2.6);
      if (this.design.solid) return;
      q = g.createRadialGradient(sx + R * .42, sy + R * .52, 0, sx + R * .42, sy + R * .52, R * .55); q.addColorStop(0, `rgba(${min(255, c[0] + 60)},${min(255, c[1] + 60)},${min(255, c[2] + 40)},${.6 * k})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(sx - R, sy - R, R * 2.6, R * 2.6);
    }
  }
  Object.assign(MP, { DESIGNS, TARGET, dress, Ball, designById: id => DESIGNS.find(d => d.id === id) || DESIGNS[0] });
})(typeof window === 'undefined' ? globalThis : window);
