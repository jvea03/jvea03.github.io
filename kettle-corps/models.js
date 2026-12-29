// Kettle Corps: every model is built from simple shapes and merged, with its own paint, metal and glow stored on each corner.
const M = (() => {
  const T = THREE, C = c => new T.Color(c).convertSRGBToLinear();
  // Finishes: metal, roughness, glow.
  const ENAMEL = [.1, .28, 0], COPPER = [.92, .33, 0], IRON = [.7, .55, 0], MATT = [0, .9, 0], LAMP = [0, .5, 5], FIRE = [0, .8, 3.2];
  class Kit {
    constructor() { this.p = []; this.n = []; this.c = []; this.f = []; }
    add(g, color, fin = MATT, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
      g = g.index ? g.toNonIndexed() : g; const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
      g.applyMatrix4(m); const k = C(color), P = g.attributes.position.array, Nn = g.attributes.normal.array;
      for (let i = 0; i < P.length; i += 3) { this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(Nn[i], Nn[i + 1], Nn[i + 2]); this.c.push(k.r, k.g, k.b); this.f.push(...fin); }
      return this;
    }
    box(w, h, d, color, fin, ...at) { return this.add(new T.BoxGeometry(w, h, d), color, fin, ...at); }
    tube(a, b, h, seg, color, fin, ...at) { return this.add(new T.CylinderGeometry(a, b, h, seg), color, fin, ...at); }
    ball(r, color, fin, ...at) { return this.add(new T.SphereGeometry(r, 12, 9), color, fin, ...at); }
    ring(r, w, color, fin, ...at) { return this.add(new T.TorusGeometry(r, w, 7, 26), color, fin, ...at); }
    studs(n, f, color = '#8a7a60', r = .045) { for (let i = 0; i < n; i++) this.add(new T.IcosahedronGeometry(r, 0), color, COPPER, ...f(i / Math.max(1, n - 1), i)); return this; }
    done() { const g = new T.BufferGeometry(), a = (n, v, k) => g.setAttribute(n, new T.Float32BufferAttribute(v, k)); a('position', this.p, 3); a('normal', this.n, 3); a('color', this.c, 3); a('fin', this.f, 3); return g; }
  }
  // Leaves close to the camera thin out, so they never hide the crawler.
  const finish = (o = {}, thin) => { const m = new T.MeshStandardMaterial({ vertexColors: true, ...o }); m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec3 fin; varying vec3 vFin;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFin = fin;');
    s.fragmentShader = 'varying vec3 vFin;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vFin.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFin.x;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * vFin.z;');
    if (thin) s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '{ float q = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (length(vViewPosition) < 5. + 10. * q) discard; }');
  }; m.customProgramCacheKey = () => 'fin' + !!thin; return m; };
  const solid = finish(), burnt = finish({ color: 0x2a2624 });

  const TEAM = [{ main: '#1f55c4', dark: '#16337a', trim: '#f2f4f5' }, { main: '#d8392b', dark: '#7e1d1a', trim: '#ffe3b8' }];
  // One side of the running gear: links pulled tight around a set of wheels [z, y, radius].
  const track = (wheels, w) => {
    const all = wheels.flatMap(([z, y, r]) => Array.from({ length: 28 }, (_, i) => [z + Math.cos(i / 28 * 6.2832) * r, y + Math.sin(i / 28 * 6.2832) * r])).sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = l => { const h = []; for (const p of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 1e-5) h.pop(); h.push(p); } h.pop(); return h; }, pts = [...half(all), ...half([...all].reverse())]; pts.push(pts[0]);
    const p = [], u = []; let len = 0, th = .09;
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), v0 = len / .7, v1 = (len + d) / .7, nx = (b[1] - a[1]) / d * th, ny = -(b[0] - a[0]) / d * th; len += d;
      const quad = (A, B, D, E, u0, u1) => { p.push(...A, ...B, ...D, ...A, ...D, ...E); u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); }, o = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]], n = [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny]];
      quad([-w, o[0][1], o[0][0]], [w, o[0][1], o[0][0]], [w, o[1][1], o[1][0]], [-w, o[1][1], o[1][0]], 0, 1);
      quad([w, n[0][1], n[0][0]], [-w, n[0][1], n[0][0]], [-w, n[1][1], n[1][0]], [w, n[1][1], n[1][0]], 0, 1);
      for (const s of [-w, w]) { const q = [[s, o[0][1], o[0][0]], [s, n[0][1], n[0][0]], [s, n[1][1], n[1][0]], [s, o[1][1], o[1][0]]]; if (s > 0) q.reverse(); s > 0 ? quad(q[3], q[2], q[1], q[0], 0, .06) : quad(...q, 0, .06); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g;
  };
  const link = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#3b3733'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#5d554b'; for (const y of [2, 34]) x.fillRect(2, y, 60, 18); x.fillStyle = '#8d8071'; for (const y of [6, 38]) x.fillRect(6, y, 52, 5); x.fillStyle = '#181513'; for (const y of [22, 54]) x.fillRect(0, y, 64, 9); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; return t; })();

  const cache = {}, BRASS = '#d9a04a', CU = '#c8703c', FE = '#4b4a4d', SOOT = '#2c2b2f', CREAM = '#f1e6cc', WOOD = '#7a5433', CLOTH = '#b8a27a', TAU = Math.PI * 2, HP = Math.PI / 2;
  // Shared pieces.
  const slabOf = (k, pts, hw, color, fin, x = 0) => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); const g = new T.ExtrudeGeometry(s, { depth: hw * 2 - .1, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 2 }); g.translate(0, 0, -hw + .05); return k.add(g, color, fin, x, 0, 0, 0, -HP); };
  const lathe = (k, r, h, pts, color, fin, y = 0, x = 0, z = 0) => k.add(new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a * r, b * h)), 30), color, fin, x, y, z);
  const wheel = (k, x, y, z, r, w, rim, hub) => { k.tube(r, r, w, 18, rim, IRON, x, y, z, 0, 0, HP).tube(r * .68, r * .68, w * 1.06, 14, hub, ENAMEL, x, y, z, 0, 0, HP).tube(r * .24, r * .24, w * 1.25, 8, BRASS, COPPER, x, y, z, 0, 0, HP); };
  const stack = (k, out, x, y, z, r, h, color, fin = IRON) => { k.tube(r * .82, r, h, 14, color, fin, x, y + h / 2, z).tube(r * 1.4, r * .95, r * 1.1, 14, BRASS, COPPER, x, y + h, z).tube(r * .85, r * .85, .02, 12, '#151210', MATT, x, y + h + r * .56, z); out.push([x, y + h + r * .8, z]); };
  const lamp = (k, x, y, z, r) => k.ball(r, BRASS, COPPER, x, y, z).tube(r * .74, r * .74, r * .6, 14, '#ffe9b0', LAMP, x, y, z + r * .78, HP);
  const grate = (k, y, z, w, h, n) => { k.box(w, h, .12, '#26201e', IRON, 0, y, z); for (let i = 0; i < n; i++) k.box(w * .86, h * .5 / n, .05, '#ff7a22', FIRE, 0, y - h * .4 + h * .8 * i / Math.max(1, n - 1), z - .07); };
  const barrel = (g, x, z, L, a, b, color = FE, fin = IRON) => g.tube(b, a, L, 16, color, fin, x, 0, z + L / 2, HP);
  const mouth = (g, x, z, r, flare = 1.6) => g.tube(r * flare, r * 1.1, .24, 16, BRASS, COPPER, x, 0, z, HP).tube(r * .8, r * .8, .02, 12, '#0c0a09', MATT, x, 0, z + .13, HP);
  const arch = (k, r, y, z, tilt, grip) => k.add(new T.TorusGeometry(r, .065, 7, 20, Math.PI), FE, IRON, 0, y, z, tilt).tube(.1, .1, r * .8, 10, grip, ENAMEL, 0, y + Math.cos(tilt) * r, z + Math.sin(tilt) * r, 0, 0, HP);

  // Every crawler has a body of its own. They fill the same space that shots are checked against.
  // Each fills hull k, pot t and spout g, and returns its wheels, the half width of its treads and its chimney tops.
  const BUILD = {
    // A two-tone runabout: three big wheels under mudguards, one tall chimney, a round pot and a needle of a spout.
    whistler({ k, t, g, P, w, l, r, ph, B, out }) {
      const tw = .27, X = w - tw, W = [[-1.3, .56, .5], [0, .56, .5], [1.3, .56, .5]];
      slabOf(k, [[-1.95, .75], [-1.6, .38], [1.35, .38], [2.05, .82], [1.15, 1.32], [-1.5, 1.45], [-1.95, 1.2]], .84, P.main, ENAMEL); slabOf(k, [[-1.3, 1.4], [1.1, 1.34], [2.07, .84], [2.09, .74], [1.2, 1.37], [-1.3, 1.46]], .26, CREAM, ENAMEL);
      for (const e of [-1, 1]) { for (const [z, y, q] of W) { wheel(k, e * X, y, z, q * .9, tw * 1.7, FE, CREAM); for (let i = 0; i < 6; i++) { const a = .5 + i * .43; k.box(tw * 2 + .1, .05, .32, i % 5 ? P.main : CREAM, ENAMEL, e * X, y + Math.sin(a) * .76, z + Math.cos(a) * .76, HP - a); } } k.tube(.035, .035, 2.6, 6, BRASS, COPPER, e * .9, 1.36, 0, HP); }
      lamp(k, 0, 1.12, 1.72, .25); stack(k, out, 0, 1.4, -1.6, .17, 1.35, CREAM, ENAMEL); k.ring(.2, .04, BRASS, COPPER, 0, 1.95, -1.6, HP).ring(.2, .04, BRASS, COPPER, 0, 2.4, -1.6, HP); grate(k, .88, -1.98, .9, .42, 3); k.tube(.36, .36, .16, 18, SOOT, MATT, .62, 1.3, -1.92, HP).tube(.2, .2, .18, 14, CREAM, ENAMEL, .62, 1.3, -1.92, HP);
      lathe(t, r, ph, [[.62, 0], [.9, .16], [1, .42]], CREAM, ENAMEL); lathe(t, r, ph, [[1, .42], [.95, .66], [.72, .88], [.42, .98], [0, 1]], P.main, ENAMEL); t.ring(r, .05, BRASS, COPPER, 0, ph * .42, 0, HP); arch(t, .62, ph * .74, -.1, -.3, CREAM);
      t.tube(.05, .07, .75, 8, BRASS, COPPER, .42, ph + .2, -.35).tube(.15, .05, .2, 12, BRASS, COPPER, .42, ph + .62, -.35).ball(.07, P.main, ENAMEL, .42, ph + .78, -.35); for (const e of [-1, 1]) t.box(.04, .5, .62, CREAM, ENAMEL, e * .5, ph * .72, -.82, -.35);
      barrel(g, 0, r * .8, B, .13, .075); for (let i = 0; i < 5; i++) g.ring(.17 - i * .008, .03, CU, COPPER, 0, 0, r * .95 + i * .13); mouth(g, 0, r + B - .12, .085, 1.9); g.ball(.24, CREAM, ENAMEL, 0, 0, r * .84); return [W, tw];
    },
    // The honest one: a square engine with a cab front, bins of coal and the classic kettle on top.
    stoker({ k, t, g, P, w, h, l, r, ph, B, out }) {
      const tw = .37, X = w - tw, W = [-2, -1, 0, 1, 2].map(z => [z * 1.04, .57, .46]), top = 1.6;
      slabOf(k, [[-2.5, .8], [-2.1, .35], [2.1, .35], [2.52, .75], [2.45, 1.05], [1.55, 1.18], [1.45, top], [-2.5, top]], w - tw * 2 + .06, P.main, ENAMEL); k.box(1.5, .4, .14, P.dark, ENAMEL, 0, 1.42, 1.5); for (const e of [-1, 1]) k.box(.46, .14, .06, '#ffd890', LAMP, e * .4, 1.43, 1.58); k.box(1.8, .14, .14, CU, COPPER, 0, .95, 2.5);
      for (const e of [-1, 1]) {
        for (const [z, y, q] of W) wheel(k, e * X, y, z, q * .86, tw * 1.7, FE, P.main); k.box(tw * 2 + .1, .08, 5.1, P.dark, ENAMEL, e * X, 1.16, 0).box(tw * 2 + .1, .08, .5, P.dark, ENAMEL, e * X, 1.02, 2.66, .7).studs(9, q => [e * (w + .03), 1.16, -2.4 + 4.8 * q], BRASS); lamp(k, e * X, 1.34, 2.3, .19);
        k.box(.62, .5, 1.5, WOOD, MATT, e * X, 1.45, -1.55).box(.66, .07, .1, FE, IRON, e * X, 1.6, -1.1).box(.66, .07, .1, FE, IRON, e * X, 1.6, -2); for (let i = 0; i < 9; i++) k.add(new T.IcosahedronGeometry(.16 + (i % 3) * .03, 0), '#1b1a1d', [.2, .45, 0], e * X + ((i * 7) % 5 - 2) * .1, 1.74 + (i % 2) * .06, -2.15 + i * .15, i, i * 2); stack(k, out, e * .55, 1.55, -2.2, .16, 1.05, FE);
      }
      k.tube(.03, .03, 1.5, 6, WOOD, MATT, X, 1.32, .7, HP).box(.26, .04, .36, FE, IRON, X, 1.32, 1.55); grate(k, 1.08, -2.53, 1.2, .62, 4); k.ring(1.24, .07, CU, COPPER, 0, top + .03, 0, HP);
      lathe(t, r, ph, [[.86, 0], [1, .14], [1, .56], [.84, .84], [.55, .98], [.5, 1]], P.main, ENAMEL); t.ring(r, .06, CU, COPPER, 0, ph * .5, 0, HP).add(new T.SphereGeometry(.62, 18, 6, 0, TAU, 0, HP), CU, COPPER, 0, ph * .97, 0, 0, 0, 0, [1, .5, 1]).ball(.17, BRASS, COPPER, 0, ph + .36, 0).studs(16, (q, i) => [Math.cos(i / 16 * TAU) * r * 1.01, ph * .3, Math.sin(i / 16 * TAU) * r * 1.01], BRASS); arch(t, r * .84, ph * .7, -.15, -.32, CREAM);
      barrel(g, 0, r * .8, B, .24, .16); g.ring(.23, .04, CU, COPPER, 0, 0, r + .7).ring(.2, .04, CU, COPPER, 0, 0, r + 1.7); mouth(g, 0, r + B - .12, .17); g.ball(.38, P.dark, ENAMEL, 0, 0, r * .84); return [W, tw];
    },
    // A low, long gun carriage. The crew stand behind an open shield, and the spout is longer than the hull.
    longspout({ k, t, g, P, w, l, r, ph, B, out }) {
      const tw = .3, X = w - tw, W = [-2.5, -1.5, -.5, .5, 1.5, 2.45].map((z, i) => [z, i === 5 ? .56 : .4, .3]);
      slabOf(k, [[-2.95, .7], [-2.6, .34], [2.2, .34], [2.98, .62], [.9, 1.2], [-2.95, 1.2]], w - tw * 2 + .1, P.main, ENAMEL); slabOf(k, [[-2.7, .74], [2.55, .76], [2.2, .92], [-2.7, .96]], .06, P.dark, ENAMEL, -w + .02); slabOf(k, [[-2.7, .74], [2.55, .76], [2.2, .92], [-2.7, .96]], .06, P.dark, ENAMEL, w - .02);
      for (const e of [-1, 1]) {
        for (const [z, y, q] of W) wheel(k, e * X, y, z, q * .9, tw * 1.7, FE, CLOTH); k.box(tw * 2, .06, 5.2, P.dark, ENAMEL, e * X, .95, -.1); lamp(k, e * .6, .94, 2.05, .14);
        // Side pipes instead of chimneys, and two digging legs folded at the back.
        k.tube(.12, .12, 2.6, 12, CU, COPPER, e * (X + .02), 1.14, -1, HP).tube(.19, .13, .3, 12, BRASS, COPPER, e * (X + .02), 1.14, -2.4, -HP); for (let i = 0; i < 4; i++) k.ring(.14, .03, FE, IRON, e * (X + .02), 1.14, -.1 - i * .55); out.push([e * X, 1.3, -2.6]);
        k.box(.16, 1.5, .16, FE, IRON, e * .75, 1.4, -2.85, -.35).box(.62, .5, .08, FE, IRON, e * .75, 2.05, -3.12, -.35).tube(.12, .12, 1.3, 10, CLOTH, MATT, e * X, 1.12, 1.25, HP);
      }
      grate(k, .92, -2.98, .9, .34, 2); k.box(1.4, .28, .7, WOOD, MATT, 0, 1.32, -2.3).ring(1.1, .06, BRASS, COPPER, 0, 1.22, 0, HP);
      for (const e of [-1, 1]) t.box(.09, 1.05, 1.9, P.main, ENAMEL, e * .92, .56, -.1, 0, e * .22, e * -.12).box(.11, .08, 1.9, CREAM, ENAMEL, e * .86, 1.1, -.1, 0, e * .22); for (const e of [-1, 1]) t.box(.86, 1.2, .1, P.main, ENAMEL, e * .55, .6, .86, -.35, e * .35); t.box(.5, .4, .1, P.main, ENAMEL, 0, 1.12, .72, -.35);
      lathe(t, .5, .95, [[.9, 0], [1, .1], [.8, .7], [.55, .86], [.6, 1], [0, 1.1]], CU, COPPER, .02, 0, -.55).ball(.1, BRASS, COPPER, 0, 1.12, -.55).tube(.07, .07, 1, 10, BRASS, COPPER, -.55, 1.32, .1, HP).tube(.11, .09, .16, 12, BRASS, COPPER, -.55, 1.32, .64, HP).tube(.03, .03, .4, 6, FE, IRON, -.55, 1.12, 0);
      barrel(g, 0, r * .5, B + .55, .19, .12); g.tube(.24, .27, 1.5, 14, P.main, ENAMEL, 0, 0, r + .55, HP).tube(.08, .08, 2.4, 10, BRASS, COPPER, 0, .28, r + .9, HP).ball(.12, BRASS, COPPER, 0, .28, r + 2.1); for (const q of [1.5, 2.1, 3.4]) g.ring(.2, .04, CU, COPPER, 0, 0, r + q); for (const q of [.34, .1, -.14]) g.tube(.25, .25, .1, 14, BRASS, COPPER, 0, 0, r + B - q, HP); g.tube(.1, .1, .02, 12, '#0c0a09', MATT, 0, 0, r + B + .2, HP).box(.8, .3, .3, FE, IRON, 0, 0, r * .3); return [W, tw];
    },
    // A rolling lump of black iron: treads round its whole side, a plough, bolted plates and an open, boiling pot.
    cauldron({ k, t, g, P, w, l, r, ph, B, out }) {
      const tw = .46, X = w - tw, W = [[-2.35, .55, .46], [-1.2, .5, .42], [0, .5, .42], [1.2, .5, .42], [2.35, 1.12, .46], [-2.45, 1.05, .4]], bw = w - tw * 2 + .06;
      slabOf(k, [[-2.85, .9], [-2.4, .4], [2.3, .4], [2.75, .95], [2.3, 1.8], [-2.85, 1.8]], bw, SOOT, IRON); k.box(bw * 1.7, .9, .12, P.main, ENAMEL, 0, 1.28, 2.66, -.52).box(bw * 1.8, .1, 1, P.main, ENAMEL, 0, 1.82, 1.85).box(bw * 1.8, .1, .8, P.main, ENAMEL, 0, 1.82, -2.1);
      for (const e of [-1, 1]) {
        for (const [z, y, q] of W) wheel(k, e * X, y, z, q * .84, tw * 1.6, FE, SOOT); for (let i = 0; i < 4; i++) k.box(.12, .82, 1.12, i % 2 ? P.dark : P.main, ENAMEL, e * (w + .03), 1.02, -1.74 + i * 1.16).studs(4, (q, j) => [e * (w + .11), j < 2 ? 1.33 : .71, -1.74 + i * 1.16 + (j % 2 ? .42 : -.42)], BRASS, .06);
        k.box(.22, .22, 1, FE, IRON, e * .8, .55, 2.75, .2); lamp(k, e * .72, 1.98, 2.1, .2); k.tube(.05, .05, 1, 6, FE, IRON, e * bw * .8, 1.98, -1.8, HP);
      }
      slabOf(k, [[2.95, .18], [3.12, .2], [3.22, .55], [3.08, 1], [2.98, .98], [3.08, .55]], w * .98, FE, IRON); for (let i = -3; i <= 3; i++) k.box(.3, .1, .34, i % 2 ? P.trim : SOOT, ENAMEL, i * .52, .98, 3.05); stack(k, out, 0, 1.8, -2.4, .34, .8, SOOT); grate(k, 1.2, -2.9, 1.5, .8, 5);
      lathe(t, r, ph, [[.6, 0], [.9, .12], [1.02, .36], [.98, .6], [.84, .8]], SOOT, IRON); lathe(t, r, ph, [[.84, .8], [.8, .86], [.92, .94], [.92, 1], [.78, 1], [.76, .88]], P.main, ENAMEL); t.tube(r * .77, r * .77, .02, 26, '#ff8a2a', FIRE, 0, ph * .92, 0); for (let i = 0; i < 9; i++) t.ball(.1 + (i % 3) * .06, '#ffb04a', FIRE, Math.cos(i * 2.4) * (.25 + i * .09), ph * .93, Math.sin(i * 2.4) * (.25 + i * .09));
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .52; t.box(.62, .56, .1, P.main, ENAMEL, Math.sin(a) * r * 1.0, ph * .46, Math.cos(a) * r * 1.0, 0, a); } for (const e of [-1, 1]) t.add(new T.TorusGeometry(.32, .07, 8, 18), BRASS, COPPER, e * (r + .1), ph * .52, 0, 0, HP).ball(.14, FE, IRON, e * r, ph * .76, 0);
      barrel(g, 0, r * .7, B * .62, .5, .42, SOOT); g.tube(.36, .36, B * .5, 16, FE, IRON, 0, 0, r + B * .62, HP).ring(.46, .08, BRASS, COPPER, 0, 0, r + B * .4).ring(.52, .08, BRASS, COPPER, 0, 0, r + .15); mouth(g, 0, r + B - .15, .37, 1.35); g.box(1.3, .9, .3, SOOT, IRON, 0, 0, r * .86); return [W, tw];
    },
    // Two shining copper boilers side by side, each with a spout. Arrow nose, tall back wheels and swept pipes.
    twinpour({ k, t, g, P, w, l, r, ph, B, out }) {
      const tw = .36, X = w - tw, W = [[-1.7, .46, .36], [-.6, .46, .36], [.5, .46, .36], [1.6, .46, .36], [2.35, .72, .32], [-2.3, 1.08, .42]], bw = w - tw * 2 + .1;
      const top = new T.Shape(); [[-bw, -2.6], [bw, -2.6], [bw, 1.3], [0, 2.75], [-bw, 1.3]].forEach((p, i) => i ? top.lineTo(...p) : top.moveTo(...p)); k.add(new T.ExtrudeGeometry(top, { depth: 1.1, bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 2 }), P.main, ENAMEL, 0, 1.5, 0, HP);
      for (const e of [-1, 1]) {
        for (const [z, y, q] of W) wheel(k, e * X, y, z, q * .86, tw * 1.7, FE, CU); k.box(tw * 2 + .08, .07, 3.6, P.dark, ENAMEL, e * X, 1.18, .5, .1).box(tw * 2 + .08, .07, 1.3, P.dark, ENAMEL, e * X, 1.6, -2.2); for (let i = 0; i < 3; i++) k.box(.2, .03, .95, P.trim, ENAMEL, e * .34, 1.6, 1.75 - i * .42, 0, -e * .82);
        for (let i = 0; i < 2; i++) { const z = -1.5 - i * .6; k.tube(.12, .12, 1.15, 12, CU, COPPER, e * (1.05 + .2), 1.95, z - .22, -.5, 0, -e * .3).tube(.19, .13, .18, 12, BRASS, COPPER, e * 1.42, 2.46, z - .5, -.5, 0, -e * .3); out.push([e * 1.45, 2.65, z - .55]); } lamp(k, e * .62, 1.2, 2.02, .16);
      }
      grate(k, 1.05, -2.72, 1.3, .6, 3); k.ring(1.3, .06, BRASS, COPPER, 0, 1.6, 0, HP); t.tube(1.05, 1.25, .22, 28, P.dark, ENAMEL, 0, .1, 0).box(.5, .8, 1.9, P.main, ENAMEL, 0, .6, -.05);
      for (const e of [-1, 1]) { t.tube(.56, .56, 1.9, 24, CU, COPPER, e * .72, .62, -.1, HP).add(new T.SphereGeometry(.56, 20, 8, 0, TAU, 0, HP), CU, COPPER, e * .72, .62, .85, HP, 0, 0, [1, .55, 1]).add(new T.SphereGeometry(.56, 20, 8, 0, TAU, 0, HP), CU, COPPER, e * .72, .62, -1.05, -HP, 0, 0, [1, .55, 1]); for (const z of [-.75, -.1, .55]) t.tube(.6, .6, .2, 24, P.main, ENAMEL, e * .72, .62, z, HP); t.tube(.2, .22, .2, 12, BRASS, COPPER, e * .72, 1.24, -.4).ball(.13, BRASS, COPPER, e * .72, 1.4, -.4).tube(.2, .2, .08, 16, '#fffbe8', [0, .4, .5], e * .72, .62, -1.38, HP); }
      t.add(new T.TorusGeometry(.42, .06, 7, 16, Math.PI), BRASS, COPPER, 0, 1.2, .2);
      for (const e of [-1, 1]) { barrel(g, e * .72, r * .7, B, .2, .13); mouth(g, e * .72, r + B - .12 - r * .1, .15, 1.8); g.ring(.21, .04, CU, COPPER, e * .72, 0, r + .7); } g.box(1.44, .1, .14, BRASS, COPPER, 0, 0, r + 1.5).box(1.5, .3, .24, P.dark, ENAMEL, 0, 0, r * .75); return [W, tw];
    },
    // A palace on treads: stepped hull, four chimneys, a tiered golden urn with taps, and a teapot for a crown.
    samovar({ k, t, g, P, w, l, r, ph, B, out }) {
      const tw = .7, X = w - tw, W = [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6].map(z => [z, .82, .7]), bw = w - tw * 2 + .1, G = '#e8b548';
      slabOf(k, [[-4.2, 1], [-3.7, .4], [3.5, .4], [4.3, 1.1], [3.1, 1.9], [-4.2, 1.9]], bw, P.main, ENAMEL); k.box(w * 1.7, .34, 6, P.dark, ENAMEL, 0, 1.95, -.3).box(w * 1.45, .32, 5.2, P.main, ENAMEL, 0, 2.28, -.3).box(w * 1.72, .08, 6.05, G, COPPER, 0, 2.14, -.3).box(w * 1.47, .08, 5.25, G, COPPER, 0, 2.45, -.3);
      for (const e of [-1, 1]) {
        for (const [z, y, q] of W) wheel(k, e * X, y, z, q * .82, tw * 1.7, FE, P.main); k.box(tw * 2 + .14, .1, 8.6, P.dark, ENAMEL, e * X, 1.66, 0); for (let i = 0; i < 8; i++) k.add(new T.CylinderGeometry(.5, .5, .1, 16, 1, false, 0, Math.PI), i % 2 ? P.trim : P.main, ENAMEL, e * (w + .05), 1.62, -3.6 + i * 1.03, Math.PI, 0, HP).box(.14, .1, 1.03, G, COPPER, e * (w + .05), 1.66, -3.6 + i * 1.03);
        for (const z of [-2.9, 2.1]) stack(k, out, e * 1.95, 2.3, z, .24, 1.5, z < 0 ? FE : P.dark, z < 0 ? IRON : ENAMEL); lamp(k, e * 1.1, 1.75, 3.4, .32); k.tube(.04, .04, 2.6, 6, G, COPPER, e * 2.3, 3.2, -4.1).box(.04, 1.1, .8, P.trim, MATT, e * 2.3, 3.8, -4.5);
      }
      for (let i = -2; i <= 2; i++) k.add(new T.ConeGeometry(.26, 1, 4), G, COPPER, i * .62, .95, 4.45, HP + .2); grate(k, 1.2, -4.25, 2.2, .9, 5);
      lathe(t, r, ph, [[.78, 0], [.82, .06], [.6, .12], [.86, .24], [1, .42], [.94, .62], [.66, .76]], P.main, ENAMEL); lathe(t, r, ph, [[.66, .76], [.8, .79], [.8, .83], [.5, .86], [.46, .96], [.56, .99], [0, 1]], G, COPPER); for (const [q, y] of [[.83, .05], [1.01, .42], [.8, .7]]) t.ring(r * q, .09, G, COPPER, 0, ph * y, 0, HP);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; t.add(new T.ConeGeometry(.13, .5, 6), G, COPPER, Math.cos(a) * r * .74, ph * .9, Math.sin(a) * r * .74).ball(.13, P.trim, ENAMEL, Math.cos(a) * r * .985, ph * .52, Math.sin(a) * r * .985); } for (const a of [.9, 2.24, 3.9, 5.5]) t.tube(.1, .13, .7, 10, G, COPPER, Math.sin(a) * r * 1.1, ph * .3, Math.cos(a) * r * 1.1, HP, 0, -a).ball(.17, P.trim, ENAMEL, Math.sin(a) * r * 1.2, ph * .37, Math.cos(a) * r * 1.2); for (const e of [-1, 1]) t.add(new T.TorusGeometry(.6, .1, 8, 20), G, COPPER, e * r * 1.08, ph * .5, 0);
      lathe(t, .75, .85, [[.6, 0], [1, .35], [.9, .7], [.5, 1], [0, 1.1]], P.trim, ENAMEL, ph).ring(.74, .05, G, COPPER, 0, ph + .32, 0, HP).ball(.15, G, COPPER, 0, ph + 1, 0).tube(.07, .15, .8, 10, P.trim, ENAMEL, 0, ph + .55, .9, .8).add(new T.TorusGeometry(.32, .07, 7, 16), P.trim, ENAMEL, 0, ph + .42, -.85, 0, HP);
      for (const e of [-1, 0, 1]) { barrel(g, e * .78, r * .8, B, .34, .22, e ? FE : G, e ? IRON : COPPER); mouth(g, e * .78, r + B - .12, .25, 1.7); g.ring(.34, .06, G, COPPER, e * .78, 0, r + 1).ring(.3, .06, G, COPPER, e * .78, 0, r + 2.4); } g.box(2.5, .8, .5, P.dark, ENAMEL, 0, 0, r * .84); return [W, tw];
    },
  };
  const parts = (u, team, mine) => {
    const key = u.id + team + (mine ? 'm' : ''); if (cache[key]) return cache[key];
    const [w, h, l] = u.size, [r, ph] = u.pot, P = TEAM[team], k = new Kit(), t = new Kit(), g = new Kit(), out = [], [W, tw] = BUILD[u.id]({ k, t, g, P, w, h, l, r, ph, B: u.barrel, out });
    if (mine) t.tube(.018, .018, 1.7, 5, BRASS, COPPER, -r * .5, ph + .8, -r * .6).box(.02, .34, .62, P.trim, MATT, -r * .5, ph + 1.45, -r * .6 - .33);
    return cache[key] = { hull: k.done(), pot: t.done(), gun: g.done(), track: track(W, tw), x: w - tw, stacks: out };
  };
  const crawler = (u, team, mine) => {
    const p = parts(u, team, mine), G = new T.Group(), mesh = g => { const m = new T.Mesh(g, solid); m.castShadow = m.receiveShadow = true; return m; }, hull = mesh(p.hull), pot = mesh(p.pot), gun = mesh(p.gun), tex = [], tr = [-1, 1].map(e => { const t = link.clone(); t.needsUpdate = true; tex.push(t); const m = new T.Mesh(p.track, new T.MeshStandardMaterial({ map: t, metalness: .55, roughness: .6 })); m.position.x = e * p.x; m.castShadow = true; return m; });
    pot.position.y = .3 + u.size[1]; gun.position.y = u.pot[1] * .5 - .05; pot.add(gun); G.add(hull, pot, ...tr);
    return { G, stacks: p.stacks, hull, pot, gun, tr, tex, burn() { hull.material = pot.material = gun.material = burnt; tr.forEach(t => t.material.color.setHex(0x555050)); }, drop() { tex.forEach(t => t.dispose()); tr.forEach(t => t.material.dispose()); } };
  };

  const rough = (r, d, amt, seed) => { const g = new T.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + amt * (Math.sin(x * 3.1 / r + seed) * Math.cos(z * 2.7 / r + seed * 2) + .5 * Math.sin(y * 5.3 / r + seed * 3 + x * 4 / r)); p.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals(); return g; };
  const tree = (kind, L) => {
    const k = new Kit(), bark = '#5f4632';
    if (kind === 'pine') { k.tube(.14, .24, 2.2, 7, bark, MATT, 0, 1, 0); for (let i = 0; i < 5; i++) { const r = 1.75 - i * .32; k.add(new T.ConeGeometry(r, 1.7, 9), i % 2 ? '#2f5747' : '#28503f', MATT, 0, 2 + i * .95, 0, 0, i).add(new T.ConeGeometry(r * .82, 1.1, 9), '#eef4fa', MATT, 0, 2.42 + i * .95, 0, 0, i + .2); } }
    else if (kind === 'round') { k.tube(.15, .28, 2.8, 7, bark, MATT, 0, 1.3, 0, .06); [[0, 3.9, 0, 1.5], [.9, 3.3, .3, 1.05], [-.8, 3.4, .5, 1.1], [.1, 3.3, -.9, 1.1], [-.2, 4.8, .2, 1]].forEach(([x, y, z, r], i) => k.add(rough(r, 2, .09, i), ['#5d8f35', '#4c7d30', '#6b9f3c', '#477430', '#7cae45'][i], MATT, x, y, z)); }
    else { k.tube(.16, .26, 3, 7, '#77665a', MATT, 0, 1.4, 0, 0, 0, .1); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.tube(.04, .1, 1.7, 5, '#77665a', MATT, Math.cos(a) * .6, 2.6 + (i % 3) * .35, Math.sin(a) * .6, Math.sin(a) * .8, 0, -Math.cos(a) * .8); if (L) k.add(rough(.55, 1, .15, i), L, MATT, Math.cos(a) * 1.25, 3.2 + (i % 3) * .35, Math.sin(a) * 1.25); } }
    return k.done();
  };
  const bush = c => { const k = new Kit(); for (let i = 0; i < 7; i++) { const a = i * .9, r = i ? .55 : 0; k.add(rough(.46 - (i % 3) * .05, 2, .16, i * 1.7), c[i % c.length], MATT, Math.cos(a) * r, .28 + (i % 2) * .08, Math.sin(a) * r, 0, i, 0, [1, .95, 1]); } return k.done(); };
  const rock = (c, s, cap) => { const k = new Kit(); k.add(rough(1, 3, .13, s), c, [0, .85, 0]); if (cap) k.add(rough(.9, 2, .13, s), cap, MATT, 0, .24, 0, 0, 0, 0, [1, .92, 1]); return k.done(); };
  const hall = (o, z) => {
    const k = new Kit(), { w, d, h } = o, W = w * 2, D = d * 2, big = h > 6.5, wall = z.walls[o.n % z.walls.length], roof = z.roof, y = -1.5, f = h + 1.5;
    if (w === d && h > 9) { k.tube(w * .8, w, f, 20, wall, MATT, 0, y + f / 2, 0); for (let i = 1; i < 4; i++) k.ring(w * (1 - .05 * i) + .03, .09, '#6a625c', IRON, 0, h * i / 4, 0, Math.PI / 2); return k.tube(w * .9, w * .8, .5, 20, roof, IRON, 0, h, 0).done(); }
    k.box(W, f - (big ? 0 : 1), D, wall, MATT, 0, y + (f - (big ? 0 : 1)) / 2, 0).box(W + .16, .5, D + .16, '#6f655c', MATT, 0, .1, 0);
    if (big) { const n = Math.max(2, Math.round(D / 3)); for (let i = 0; i < n; i++) { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(D / n, 0); s.lineTo(0, 1.5); const g = new T.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }); g.translate(0, 0, -W / 2); k.add(g, i % 2 ? roof : z.roof2, IRON, 0, h, D / 2 - i * D / n, 0, Math.PI / 2, 0); k.box(W * .9, .7, .06, z.glass, z.lit, 0, h + .75, D / 2 - i * D / n + .02); } }
    else { const s = new T.Shape(); s.moveTo(-w - .4, 0); s.lineTo(w + .4, 0); s.lineTo(0, Math.min(2.6, w * .75)); const g = new T.ExtrudeGeometry(s, { depth: D + .7, bevelEnabled: false }); g.translate(0, 0, -d - .35); k.add(g, roof, [.1, .7, 0], 0, h - 1, 0); k.box(.7, 1.8, .7, wall, MATT, w * .5, h + .4, d * .4); }
    const row = (n, len, side, F) => { for (let i = 0; i < n; i++) { const q = -len / 2 + len * (i + .5) / n, hy = big ? h * .55 : h * .42, wh = big ? h * .4 : 1.1; F(q, hy, wh, side); } };
    for (const e of [-1, 1]) { row(Math.max(2, Math.round(D / 2.6)), D, e, (q, y1, wh) => k.box(.1, wh + .24, 1.24, z.frame, MATT, e * w, y1, q).box(.14, wh, 1, z.glass, z.lit, e * w, y1, q).box(.18, .08, 1.1, z.frame, MATT, e * w, y1, q)); row(Math.max(2, Math.round(W / 2.6)), W, e, (q, y1, wh) => k.box(1.24, wh + .24, .1, z.frame, MATT, q, y1, e * d).box(1, wh, .14, z.glass, z.lit, q, y1, e * d).box(1.1, .08, .18, z.frame, MATT, q, y1, e * d)); }
    return k.done();
  };
  const pump = () => {
    const k = new Kit(), iron = '#56585e', cop = '#c8703c', br = '#d9a04a'; k.tube(2.6, 2.9, 1.6, 24, '#8b857c', MATT, 0, .1, 0).tube(1.7, 2.1, 5.4, 24, '#e9ebe6', ENAMEL, 0, 3.4, 0);
    for (const y of [1.2, 3.3, 5.6]) k.ring(y === 1.2 ? 2.08 : y === 3.3 ? 1.9 : 1.76, .12, cop, COPPER, 0, y, 0, Math.PI / 2); k.add(new T.SphereGeometry(1.75, 24, 10, 0, 6.3, 0, Math.PI / 2), cop, COPPER, 0, 6.1, 0, 0, 0, 0, [1, .8, 1]).tube(.28, .34, 1.6, 12, br, COPPER, 0, 8, 0).tube(.5, .3, .4, 12, br, COPPER, 0, 8.9, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78, x = Math.cos(a), z = Math.sin(a); k.tube(.24, .24, 5, 12, iron, IRON, x * 2.25, 2.8, z * 2.25).ball(.32, iron, IRON, x * 2.25, 5.3, z * 2.25).ring(.42, .07, '#d8392b', ENAMEL, x * 2.6, 2, z * 2.6, 0, -a + Math.PI / 2).tube(.62, .62, .14, 22, br, COPPER, Math.cos(a + .78) * 1.92, 4.4, Math.sin(a + .78) * 1.92, Math.PI / 2, 0, a + .78 - Math.PI / 2).tube(.5, .5, .16, 22, '#fffbe8', [0, .4, .6], Math.cos(a + .78) * 1.94, 4.4, Math.sin(a + .78) * 1.94, Math.PI / 2, 0, a + .78 - Math.PI / 2); }
    return k.done();
  };
  return { Kit, solid, finish, crawler, tree, bush, rock, hall, pump, TEAM, C, ENAMEL, COPPER, IRON, MATT, LAMP, FIRE };
})();
