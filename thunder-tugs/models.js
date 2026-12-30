// Thunder Tugs: every boat, built from simple shapes. No picture files.
const M = {};
{
  const T = THREE, C = M.C = c => new T.Color(c).convertSRGBToLinear(), TAU = Math.PI * 2;
  // Painted tin that has seen some play: chips down to bare metal, rust runs, dents, grime and a dirty waterline.
  const NOISE = 'float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }\n';
  const tin = (o, keel, chips) => {
    const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, ...o }); m.userData = { wear: { value: 0 }, keel: { value: keel }, chips: { value: chips } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, m.userData); s.vertexShader = 'varying vec3 vO, vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position; vU = normal;');
      s.fragmentShader = 'varying vec3 vO, vU; uniform float wear, keel, chips;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float side = 1. - smoothstep(.45, .8, abs(vU.y)), big = n3(vO * .55 + 3.), edge = keel * (smoothstep(1.5, .3, vO.y) * .09);
        float c = n3(vO * 2.3) * .5 + n3(vO * 6.1 + 9.) * .33 + n3(vO * 15.) * .17 + (big - .5) * .3 + edge + wear * .13, rim = smoothstep(.735, .75, c) * chips, bare = smoothstep(.765, .78, c) * chips;
        float run = smoothstep(.56, .82, n3(vec3(vO.x * 2.6, vO.y * .22, vO.z * 2.6)) + wear * .1) * side, dirt = smoothstep(.35, .85, big + wear * .3), speck = smoothstep(.74, .8, n3(vO * 24.));
        diffuseColor.rgb *= mix(1., .7, dirt) * mix(1., .8, speck * .7); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .42 + vec3(.055, .02, .006), run * .62);
        float seam = keel * side * step(.8, vO.y) * smoothstep(.022, .008, abs(fract(vO.z / 3.4) - .5)); diffuseColor.rgb *= 1. - seam * .55;
        float scum = keel * smoothstep(1.25 + big, .15, vO.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .055, .03), scum * .6);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .045, .02), rim); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .31, .32), bare); diffuseColor.rgb *= 1. - wear * .3;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + dirt * .22 + run * .3 + scum * .4 + rim * .4 - bare * .35, .12, 1.);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, .85, bare);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (vec3(n3(vO * 1.3), n3(vO * 1.3 + 21.), n3(vO * 1.3 + 47.)) - .5) * .16);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float turn = pow(1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.), 3.); totalEmissiveRadiance += diffuseColor.rgb * turn * .3;');
    }; return m;
  };
  const GLOSS = { roughness: .26, metalness: .08, envMapIntensity: 1 };
  M.PAINT = tin(GLOSS, 0, 1); M.hullPaint = () => tin(GLOSS, 1, 1);
  M.METAL = tin({ roughness: .3, metalness: .78, envMapIntensity: 1.2 }, 0, 0);
  M.GLOW = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  M.SOOT = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, color: 0x4a4542, side: T.DoubleSide });
  // Islands are painted plaster, rubbed and dusty, with the paint gone in places.
  M.LAND = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, flatShading: true });
  M.LAND.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;'); s.fragmentShader = 'varying vec3 vO;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float g = n3(vO * .16) * .6 + n3(vO * .7) * .4, f = n3(vO * 3.2); diffuseColor.rgb *= mix(1.08, .66, smoothstep(.3, .8, g)) * mix(.86, 1.08, f); float w = smoothstep(.7, .74, n3(vO * .42 + 5.) * .7 + f * .3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .44, .35), w * .75);'); };
  const PAL = M.PAL = {
    us: { hull: '#14707c', top: '#f6e6c4', trim: '#f2ad12', stack: '#f2ad12', band: '#16606b', boot: '#c9402f', deck: '#c58d55', gun: '#eaa410' },
    them: { hull: '#4b3260', top: '#bfaabf', trim: '#d63a6c', stack: '#d63a6c', band: '#2a1c35', boot: '#1f1826', deck: '#75606e', gun: '#d63d70' },
    cargo: { hull: '#3f8fd0', top: '#ffffff', trim: '#ffffff', stack: '#ffffff', band: '#3f8fd0', boot: '#c9402f', deck: '#c58d55', gun: '#ffffff' },
  };
  const IRON = '#39424a', BRASS = '#e0a040', DARK = '#1c2328', LIT = [1.5, 1, .46], CREW = ['#ffd21f', '#f0632f', '#ffd21f', '#3fa7d6'];

  // A kit gathers shapes and gives back one mesh for each kind of surface.
  const X = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
  const Kit = M.Kit = class {
    constructor() { this.b = {}; }
    add(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, to = 'PAINT') {
      const k = this.b[to] || (this.b[to] = { p: [], n: [], c: [] }), G = g.index ? g.toNonIndexed() : g.clone(), sc = Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s); X.compose(new T.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), sc); G.applyMatrix4(X);
      const p = G.attributes.position.array, n = G.attributes.normal.array, c = Array.isArray(col) ? { r: col[0], g: col[1], b: col[2] } : C(col); for (let i = 0; i < p.length; i++) { k.p.push(p[i]); k.n.push(n[i]); } for (let i = 0; i < p.length / 3; i++) k.c.push(c.r, c.g, c.b); G.dispose(); return this;
    }
    box(w, h, d, col, x, y, z, o = {}) { return this.add(round(w, h, d, o.r === undefined ? .16 : o.r), col, x, y, z, o.rx, o.ry, o.rz, 1, o.to); }
    cyl(a, b, h, col, x, y, z, o = {}) { return this.add(new T.CylinderGeometry(a, b, h, o.n || 20), col, x, y, z, o.rx, o.ry, o.rz, o.s || 1, o.to); }
    ball(r, col, x, y, z, o = {}) { return this.add(new T.SphereGeometry(r, 18, 12), col, x, y, z, 0, 0, 0, o.s || 1, o.to); }
    ring(r, w, col, x, y, z, o = {}) { return this.add(new T.TorusGeometry(r, w, 8, 22), col, x, y, z, o.rx, o.ry, o.rz, 1, o.to); }
    rail(pts, col, w = .06, to = 'PAINT') { for (let i = 1; i < pts.length; i++) { const a = new T.Vector3(...pts[i - 1]), b = new T.Vector3(...pts[i]), d = b.clone().sub(a), g = new T.CylinderGeometry(w, w, d.length(), 6); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()))); a.add(b).multiplyScalar(.5); this.add(g, col, a.x, a.y, a.z, 0, 0, 0, 1, to); } return this; }
    done(shadow = true) { const g = new T.Group(); for (const k in this.b) { const o = this.b[k], G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); G.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); const m = new T.Mesh(G, M[k]); m.castShadow = shadow && k !== 'GLOW'; m.receiveShadow = k !== 'GLOW'; m.userData.own = 1; g.add(m); } return g; }
  };
  // A box with soft edges.
  const round = (w, h, d, r) => {
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); if (r < .03) return new T.BoxGeometry(w, h, d); const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b);
    const g = new T.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -d / 2 + r); return g;
  };

  // Hulls: cross-sections from stern to bow, painted in bands, with a deck set down inside the rim.
  const shape = o => {
    const { L, W, H, draft = 2, bow = .55, pow = 2.1, stern = .72, sheer = 1.4, rake = 2.2 } = o;
    const half = t => { let b = 1; if (t < .16) b = stern + (1 - stern) * Math.sqrt(1 - ((.16 - t) / .16) ** 2); if (t > bow) b = 1 - ((t - bow) / (1 - bow)) ** pow; return Math.max(0, b) * W / 2; };
    const top = t => H + sheer * (2 * t - 1) ** 2 * (t > .5 ? 1 : .4);
    const at = (t, y) => { const h = top(t), v = (y + draft) / (h + draft), u = Math.max(0, (t - bow) / (1 - bow)); return [half(t) * (.42 + .58 * Math.pow(Math.max(0, v), .55)), y, -L / 2 + L * t + rake * (v - .75) * u * u]; };
    return { half, top, at, L, W, H, draft };
  };
  const hull = (k, S, P, stripe) => {
    const n = 34, strip = (lo, hi, col, side, inn = 1) => { const p = [], ix = []; for (let i = 0; i <= n; i++) { const t = i / n; for (const y of [lo(t), hi(t)]) { const a = S.at(t, y); p.push(a[0] * side * inn, a[1], a[2]); } if (i < n) { const a = i * 2; side > 0 ? ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); k.add(g, col); };
    for (const s of [1, -1]) { strip(() => -S.draft, () => .35, P.boot, s); strip(() => .35, () => .6, P.top, s); strip(() => .6, t => S.top(t) - .55, P.hull, s); strip(t => S.top(t) - .55, t => S.top(t) - .3, stripe || P.hull, s); strip(t => S.top(t) - .3, t => S.top(t), P.trim, s); }
    // Rivets under the rail, like a pressed tin toy.
    const rv = new T.SphereGeometry(.13, 6, 4), m = Math.round(S.L * 1.25); for (let i = 1; i < m; i++) { const t = i / m * .97, a = S.at(t, S.top(t) - .8); for (const s of [1, -1]) k.add(rv, P.trim, a[0] * s, a[1], a[2]); }
    // Transom and deck.
    const fan = (pts, col, ny) => { const p = []; for (let i = 1; i < pts.length - 1; i++) p.push(...pts[0], ...pts[i], ...pts[i + 1]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); if (ny) { const m = g.attributes.normal; for (let i = 0; i < m.count; i++) m.setXYZ(i, 0, 1, 0); } k.add(g, col); };
    const st = []; for (const y of [-S.draft, .35, S.top(0)]) st.push(S.at(0, y)); fan([...st, ...st.slice().reverse().map(a => [-a[0], a[1], a[2]])], P.hull);
    const d = []; for (let i = 0; i <= n; i++) { const t = i / n, a = S.at(t, S.top(t) - .5); d.push([a[0] * .985, a[1], a[2]]); } for (let i = 0; i < n; i++) { const a = d[i], b = d[i + 1]; fan([[a[0], a[1], a[2]], [b[0], b[1], b[2]], [-b[0], b[1], b[2]], [-a[0], a[1], a[2]]], P.deck, true); }
  };
  const tyres = (k, S, list, y = .5, r = .62) => { for (const t of list) for (const s of [1, -1]) { const a = S.at(t, S.top(t) - y - .35), b = S.at(t + .02, S.top(t) - y - .35); k.ring(r, .24, DARK, (a[0] + .12) * s, a[1], a[2], { ry: Math.PI / 2 - Math.atan2((b[0] - a[0]) * s, b[2] - a[2]) * -1 }); } };
  const windows = (k, w, d, y, z, n, m = 2, o = {}) => { // lit panes round a cabin
    const h = o.h || .75; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w * .86 / n); for (const s of [1, -1]) { k.box(w * .62 / n + .12, h + .14, .08, DARK, x, y, z + s * (d / 2 + .01), { r: 0 }); k.box(w * .62 / n, h, .22, LIT, x, y, z + s * (d / 2 + .02), { r: 0, to: 'GLOW' }); } }
    for (let i = 0; i < m; i++) { const q = z + (i - (m - 1) / 2) * (d * .86 / m); for (const s of [1, -1]) { k.box(.08, h + .14, d * .55 / m + .12, DARK, s * (w / 2 + .01), y, q, { r: 0 }); k.box(.22, h, d * .55 / m, LIT, s * (w / 2 + .02), y, q, { r: 0, to: 'GLOW' }); } }
  };
  const cabin = (k, P, w, h, d, y, z, n, m, o = {}) => { k.box(w, h, d, o.col || P.top, 0, y + h / 2, z, { r: .22 }); k.box(w + .5, .24, d + .5, o.roof || P.trim, 0, y + h + .08, z, { r: .1 }); windows(k, w, d, y + h * .58, z, n, m, o); };
  const stack = (k, P, r, h, x, y, z, o = {}) => { const t = o.tilt || -.08; k.cyl(r, r * 1.08, h, P.stack, x, y + h / 2, z, { rx: t }); k.cyl(r * 1.05, r * 1.07, h * .2, P.band, x, y + h * .66, z + Math.sin(t) * h * .16, { rx: t }); k.cyl(r * 1.16, r * 1.1, h * .14, DARK, x, y + h * .97, z + Math.sin(t) * h * .47, { rx: t }); return [x, y + h * 1.05, z + Math.sin(t) * h * .5]; };
  const crew = (k, x, y, z, i, ry = 0) => { const c = CREW[i % 4]; k.cyl(.2, .36, .8, c, x, y + .42, z, { n: 10 }); k.ball(.25, '#e8b48a', x, y + 1, z); k.cyl(.12, .4, .12, c, x, y + 1.14, z, { n: 12, rx: .12, ry }); k.ball(.22, c, x, y + 1.16, z, { s: [1, .8, 1] }); };
  const buoy = (k, x, y, z, o) => { k.ring(.42, .13, '#ff5a3c', x, y, z, o); k.ring(.42, .135, '#ffffff', x, y, z, { ...o, }); };
  const mast = (k, h, y, z, P) => { k.cyl(.07, .13, h, '#e9dfc8', 0, y + h / 2, z, { n: 8 }); k.box(2, .1, .1, '#e9dfc8', 0, y + h * .74, z, { r: 0 }); k.ball(.16, [3, .5, .3], 0, y + h + .12, z, { to: 'GLOW' }); };
  const vent = (k, P, x, y, z, s = 1) => { k.cyl(.2 * s, .24 * s, 1 * s, P.top, x, y + .5 * s, z, { n: 12 }); k.ball(.4 * s, P.top, x, y + 1.1 * s, z); k.cyl(.36 * s, .3 * s, .3 * s, P.boot, x, y + 1.12 * s, z + .28 * s, { rx: Math.PI / 2, n: 14 }); };
  const crates = (k, x, y, z) => { k.box(1.1, .9, 1.1, '#a9713f', x, y + .45, z, { r: .06 }); k.box(1.16, .14, 1.16, '#7d4f2a', x, y + .45, z, { r: 0 }); k.cyl(.45, .45, 1, '#8d5a32', x + 1.15, y + .5, z + .1, { n: 14 }); k.cyl(.47, .47, .12, IRON, x + 1.15, y + .72, z + .1, { n: 14, to: 'METAL' }); };

  const BUILD = {
    mabel(k, P, o) {
      const S = shape({ L: 18, W: 7, H: 2.9, bow: .5, pow: 2.5, stern: .8, sheer: 1.7 }); hull(k, S, P); tyres(k, S, [.14, .28, .42, .56, .7]);
      k.ring(1.1, .5, DARK, 0, 2.6, 9.5, { rx: -.35 }); cabin(k, P, 4, 2.3, 6, 2.4, -.6, 3, 4); cabin(k, P, 3, 2, 2.8, 4.85, 1, 3, 2, { h: .95 }); o.smoke = [stack(k, P, .85, 3.4, 0, 4.8, -2)]; mast(k, 3, 6.9, .6, P);
      vent(k, P, 1.5, 4.8, -.8, .8); vent(k, P, -1.5, 4.8, -.8, .8); buoy(k, 2.06, 3.7, -2.6, { ry: Math.PI / 2 }); buoy(k, -2.06, 3.7, -2.6, { ry: Math.PI / 2 }); crew(k, 2.6, 2.4, 1.4, 0); crew(k, -2.5, 2.4, -2, 1); crates(k, -.6, 2.4, -4.4 + .4);
    },
    skip(k, P, o) {
      const S = shape({ L: 16, W: 4.8, H: 2.1, bow: .35, pow: 1.9, stern: .7, sheer: 1.1, rake: 3 }); hull(k, S, P, P.top); tyres(k, S, [.25, .45], .35, .42);
      cabin(k, P, 2.7, 1.7, 4.2, 1.7, -.4, 3, 3); k.box(2.3, .9, 1.6, P.trim, 0, 3.9, .6, { r: .2 }); k.box(2, .6, .22, LIT, 0, 3.95, 1.42, { r: 0, to: 'GLOW' }); o.smoke = [stack(k, P, .42, 1.9, 0, 3.5, -1.7, { tilt: -.3 })]; mast(k, 2.8, 4.2, .1, P);
      for (const s of [1, -1]) { k.cyl(.34, .34, 3.4, IRON, 1.75 * s, 2, -2.6, { rx: Math.PI / 2, n: 14, to: 'METAL' }); k.cyl(.38, .38, .3, P.trim, 1.75 * s, 2, -.95, { rx: Math.PI / 2, n: 14 }); } crew(k, 1.75, 1.7, 1.6, 2); vent(k, P, -1.6, 1.7, 1.7, .7);
    },
    lady(k, P, o) {
      const S = shape({ L: 24, W: 6.6, H: 2.7, bow: .5, pow: 2, stern: .72, sheer: 1.4 }); hull(k, S, P, P.top); tyres(k, S, [.2, .35, .5, .65], .4, .5); cabin(k, P, 4.2, 2.1, 7, 2.2, -1.2, 4, 5);
      // Her lamp tower.
      for (const [y, a, b, c] of [[4.5, 1.5, 1.32, P.trim], [6, 1.32, 1.16, P.top], [7.5, 1.16, 1, P.trim]]) k.cyl(b, a, 1.5, c, 0, y + .75, .6); k.cyl(1.7, 1.5, .25, IRON, 0, 9.1, .6, { to: 'METAL' }); k.ring(1.6, .06, BRASS, 0, 9.8, .6, { rx: Math.PI / 2, to: 'METAL' }); for (let i = 0; i < 8; i++) k.cyl(.04, .04, .7, BRASS, Math.cos(i * TAU / 8) * 1.6, 9.5, .6 + Math.sin(i * TAU / 8) * 1.6, { n: 6, to: 'METAL' });
      k.cyl(.82, .82, 1.4, [3.4, 2.4, 1.1], 0, 9.95, .6, { to: 'GLOW' }); k.cyl(.1, 1.25, .9, P.boot, 0, 11.1, .6); k.ball(.2, BRASS, 0, 11.65, .6, { to: 'METAL' }); o.lamp = [0, 9.95, .6]; o.smoke = [stack(k, P, .6, 2.4, 0, 4.4, -3.6)];
      vent(k, P, 1.5, 2.2, 3.6); vent(k, P, -1.5, 2.2, 3.6); crew(k, 2.6, 2.2, 1, 0); crew(k, -2.6, 2.2, -3, 2); buoy(k, 2.2, 3.3, 1.6, { ry: Math.PI / 2 }); buoy(k, -2.2, 3.3, 1.6, { ry: Math.PI / 2 });
    },
    grizzle(k, P, o) {
      const S = shape({ L: 27, W: 9.4, H: 3.5, bow: .55, pow: 2.8, stern: .85, sheer: 1.9, rake: 3.4 }); hull(k, S, P); tyres(k, S, [.12, .24, .36, .48, .6], .7, .7);
      // Steel teeth on the bow.
      for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const t = .74 + i * .052, a = S.at(t, 1.5), b = S.at(t + .03, 1.5); k.box(.3, 2.5, 1.1, '#aab6be', (a[0] + .06) * s, 1.5, a[2], { ry: Math.atan2((b[0] - a[0]) * s, b[2] - a[2]), r: .08, to: 'METAL' }); } k.box(.8, 4.2, .9, '#c3ced5', 0, 1.6, 13.6, { rx: .3, r: .2, to: 'METAL' });
      cabin(k, P, 6.2, 2.3, 9, 3, -.8, 5, 6); cabin(k, P, 5, 2, 4, 5.5, .9, 5, 3, { h: 1 }); k.box(7.6, .5, 1.6, P.top, 0, 7.5, 1.4, { r: .15 }); o.smoke = [stack(k, P, .8, 3.2, 1.5, 5.3, -3), stack(k, P, .8, 3.2, -1.5, 5.3, -3)]; mast(k, 3.2, 7.8, .3, P);
      crew(k, 3.7, 3, 2, 1); crew(k, -3.7, 3, -1, 0); crew(k, 3.8, 3, -4, 3); vent(k, P, 2.6, 3, 4.6, 1.2); vent(k, P, -2.6, 3, 4.6, 1.2); for (const s of [1, -1]) k.box(1.1, .8, 3, '#ff6a3a', 3.7 * s, 5.1, -2.8, { r: .35 });
    },
    duchess(k, P, o) {
      const S = shape({ L: 31, W: 8.2, H: 2.6, bow: .55, pow: 2, stern: .66, sheer: 1.3 }); hull(k, S, P, P.top); cabin(k, P, 5.6, 1.9, 13, 2.1, -.4, 4, 8); k.box(6.8, .2, 17.5, P.deck, 0, 4.15, -.3, { r: .05 }); cabin(k, P, 4.4, 1.8, 7.4, 4.25, -.2, 4, 5); cabin(k, P, 2.8, 1.5, 2.4, 6.2, 1.6, 3, 2, { h: .8 });
      o.smoke = [stack(k, P, .55, 4.4, 1.2, 6, -1.2, { tilt: 0 }), stack(k, P, .55, 4.4, -1.2, 6, -1.2, { tilt: 0 })]; mast(k, 2.6, 7.7, 1.6, P);
      for (const s of [1, -1]) { k.add(new T.CylinderGeometry(3.3, 3.3, 1.9, 28, 1, false, -Math.PI / 2, Math.PI), P.trim, s * 5, 1.7, -.4, 0, 0, Math.PI / 2, [1, 1, 1]); k.box(1.9, .5, 6.8, P.hull, s * 5, 1.6, -.4, { r: .1 }); k.ring(2.3, .2, P.top, s * 5.98, 2.1, -.4, { ry: Math.PI / 2 }); k.ball(.5, P.boot, s * 5.98, 2.4, -.4, { s: [.3, 1, 1] }); }
      for (const s of [1, -1]) { const r = []; for (let i = 0; i <= 8; i++) { const z = -8.6 + i * 2.1; r.push([s * 3.25, 4.95, z]); k.cyl(.05, .05, .75, '#fff', s * 3.25, 4.6, z, { n: 6 }); } k.rail(r, '#ffffff', .06); } crew(k, 2.9, 4.25, 4.9, 0); crew(k, -2.9, 4.25, -4.4, 1); crew(k, 2.9, 4.25, -6, 3);
      o.wheels = [[4.9, .7, -.4], [-4.9, .7, -.4]];
    },
    pickle(k, P, o) {
      const p = [[0, -10], [.7, -9.6], [1.5, -8], [2.2, -5], [2.4, -1], [2.4, 3], [2.1, 6.6], [1.5, 8.9], [.7, 10], [0, 10.2]].map(a => new T.Vector2(...a)), g = new T.LatheGeometry(p, 22); g.rotateX(Math.PI / 2); k.add(g, P.hull, 0, 0, 0, 0, 0, 0, [1, .92, 1]);
      k.box(2.1, .5, 14, P.deck, 0, 2.05, .2, { r: .15 }); for (const z of [-7.2, 7.4]) k.ring(z < 0 ? 1.78 : 1.98, .16, P.trim, 0, 0, z); for (let i = 0; i < 9; i++) for (const s of [1, -1]) k.ball(.14, P.trim, 2.36 * s, .75, -4.6 + i * 1.3);
      for (const s of [1, -1]) for (const z of [-2.6, .2, 3]) { k.ring(.44, .12, BRASS, 2.28 * s, 1.1, z, { ry: Math.PI / 2, to: 'METAL' }); k.cyl(.38, .38, .14, LIT, 2.26 * s, 1.1, z, { rz: Math.PI / 2, to: 'GLOW' }); }
      k.box(1.9, 2.3, 4, P.top, 0, 3.1, -.6, { r: .7 }); k.box(2.2, .28, 4.3, P.trim, 0, 4.25, -.6, { r: .1 }); k.box(4.8, .2, 1.1, P.trim, 0, 3.2, .2, { r: .08 }); k.box(1.1, .5, .2, LIT, 0, 3.6, 1.42, { r: 0, to: 'GLOW' });
      k.cyl(.15, .19, 3.1, BRASS, 0, 5.8, -.2, { n: 10, to: 'METAL' }); k.cyl(.24, .24, .75, BRASS, 0, 7.3, 0, { rx: Math.PI / 2, n: 12, to: 'METAL' }); k.cyl(.17, .17, .1, [2.4, 1.7, .8], 0, 7.3, .4, { rx: Math.PI / 2, n: 12, to: 'GLOW' }); k.cyl(.06, .06, 1.9, IRON, .5, 5.2, -1.6, { n: 6 }); crew(k, -.3, 4.3, -1.6, 0);
      for (const s of [1, -1]) { k.box(2.6, .2, 1.5, P.trim, 1.9 * s, .1, -8.2, { r: .08 }); k.box(.2, 1.9, 1.5, P.trim, 0, .9 * s, -8.5, { r: .08 }); k.cyl(.32, .32, .5, DARK, .75 * s, .1, 9.4, { rx: Math.PI / 2, n: 12 }); }
    },
    pancake(k, P, o) {
      const S = shape({ L: 37, W: 9.6, H: 3.4, bow: .6, pow: 2.3, stern: .82, sheer: 1 }); hull(k, S, P, P.top); tyres(k, S, [.14, .28, .42, .56, .7], .5, .6); k.box(7.4, 2.5, 21, P.top, 0, 4.2, -.4, { r: .2 }); windows(k, 7.4, 21, 4.3, -.4, 4, 8);
      // The flight deck, with its painted runway.
      k.box(12, .6, 23.5, P.deck, 0, 5.8, -.2, { r: .12 }); k.box(12.3, .3, 23.8, P.trim, 0, 5.55, -.2, { r: .1 }); for (let i = 0; i < 6; i++) k.box(.42, .06, 2.2, P.top, 1, 6.12, -9.6 + i * 3.8, { r: 0 }); for (const x of [-1.8, 3.8]) k.box(.2, .06, 22, P.trim, x, 6.12, -.2, { r: 0 }); for (const s of [1, -1]) for (let i = 0; i < 5; i++) k.box(.3, 2, .3, IRON, 5.3 * s, 4.6, -9 + i * 4.4, { r: 0, to: 'METAL' });
      k.box(2.2, 3, 5, P.top, -4.4, 7.6, 1, { r: .2 }); k.box(2.7, .25, 5.4, P.trim, -4.4, 9.2, 1, { r: .1 }); for (let i = 0; i < 3; i++) k.box(2.4, .8, .9, LIT, -4.4, 8.2, -.6 + i * 1.6, { r: 0, to: 'GLOW' }); o.smoke = [stack(k, P, .6, 2.4, -4.4, 9, -.4)]; k.cyl(.07, .12, 3.2, '#e9dfc8', -4.4, 10.8, 2.4, { n: 8 }); k.box(1.8, .5, .12, IRON, -4.4, 12, 2.4, { r: 0 });
      for (const [x, z, r] of [[-2.9, -8.6, .5], [-3.4, -4.8, .5]]) parked(k, P, x, 6.85, z, r); crew(k, 4.9, 6.1, 5, 1); crew(k, 4.9, 6.1, -7, 0); crew(k, -4.6, 6.1, 6.4, 3);
    },
    milk(k, P, o) {
      const S = shape({ L: 24, W: 7.6, H: 2.5, bow: .6, pow: 2.4, stern: .85, sheer: 1.2 }); hull(k, S, P, P.top); tyres(k, S, [.2, .4, .6], .4, .5); cabin(k, P, 5, 3.4, 4, 2, -7.6, 4, 2); o.smoke = [stack(k, P, .7, 2.4, 0, 5.2, -8.4)];
      for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const z = -2.8 + i * 4, x = s * 1.55; k.cyl(1.25, 1.35, 2.2, '#e9eef0', x, 3.1, z, { to: 'METAL' }); k.cyl(.75, 1.25, .8, '#e9eef0', x, 4.6, z, { to: 'METAL' }); k.cyl(.95, .95, .35, '#3f8fd0', x, 5.15, z); k.ring(1.3, .09, '#3f8fd0', x, 2.7, z, { rx: Math.PI / 2 }); } crew(k, 2.6, 2, 7.6, 0); mast(k, 2.4, 5.4, -6.6, P);
    },
    whelk(k, P, o) {
      const S = shape({ L: 38, W: 12, H: 4, bow: .55, pow: 2.6, stern: .8, sheer: 2 }); hull(k, S, P); k.box(9, 2.4, 14, P.top, 0, 4.7, 1, { r: .3 }); windows(k, 9, 14, 4.9, 1, 6, 7);
      // A riveted iron shell, coiled like a whelk.
      for (let i = 0; i < 7; i++) { const r = 4.3 - i * .56; k.ring(r, .95 - i * .09, i % 2 ? P.trim : '#6f5a80', 0, 6.4 + i * .92, 1.4 - i * .42, { rx: Math.PI / 2 + .22 }); k.cyl(r, r + .3, 1, '#4e3d5d', 0, 6.4 + i * .92, 1.4 - i * .42, { rx: .22 }); } k.cyl(.05, .8, 1.8, BRASS, 0, 13.2, -1.7, { rx: -.22, to: 'METAL' });
      for (const x of [-1.6, 1.6]) k.ball(.95, [2.6, .5, .9], x, 6.6, 6.2, { to: 'GLOW' }); o.smoke = [stack(k, P, .8, 4, 3.6, 5.6, -3.4), stack(k, P, .8, 4, -3.6, 5.6, -3.4)]; barnacles(k, S, 34, 3);
    },
    king(k, P, o) {
      const S = shape({ L: 48, W: 14.5, H: 4.6, bow: .55, pow: 2.6, stern: .82, sheer: 2.4, rake: 3.6 }); hull(k, S, P, P.trim); k.box(11, 2.8, 20, P.top, 0, 5.4, 0, { r: .3 }); windows(k, 11, 20, 5.6, 0, 7, 9); k.box(8.4, 2.6, 11, '#8c7a99', 0, 8.1, .4, { r: .3 }); windows(k, 8.4, 11, 8.3, .4, 6, 5); cabin(k, P, 6, 2.4, 4.6, 9.5, 2.6, 5, 3, { h: 1.2 });
      // His crown.
      k.cyl(2.5, 2.2, .9, BRASS, 0, 12.8, 2.4, { to: 'METAL' }); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; k.cyl(.02, .5, 1.7, BRASS, Math.sin(a) * 2.2, 13.9, 2.4 + Math.cos(a) * 2.2, { n: 8, to: 'METAL' }); k.ball(.28, [2.8, .5, 1], Math.sin(a) * 2.3, 14.8, 2.4 + Math.cos(a) * 2.3, { to: 'GLOW' }); }
      o.smoke = [-3, 0, 3].map((x, i) => stack(k, P, .95, 5.4, x, 8.4, -5 - (i === 1 ? 1.4 : 0))); barnacles(k, S, 60, 8); for (const s of [1, -1]) { k.cyl(1.2, 1.2, 1, IRON, s * 6, 5.6, 9.8, { to: 'METAL' }); k.box(1.2, 1, 4, '#ff6a3a', s * 5.2, 7.4, -4, { r: .4 }); }
    },
  };
  const parked = (k, P, x, y, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry), a = (px, py, pz) => [x + px * c + pz * s, y + py, z - px * s + pz * c]; k.box(.75, .8, 3, P.trim, ...a(0, 0, 0), { ry, r: .3 }); k.box(4.2, .14, .9, P.top, ...a(0, .1, .5), { ry, r: .05 }); k.box(1.5, .1, .5, P.top, ...a(0, .1, -1.3), { ry, r: 0 }); k.box(.1, .7, .5, P.hull, ...a(0, .5, -1.3), { ry, r: 0 }); k.ball(.3, BRASS, ...a(0, 0, 1.55), { to: 'METAL' }); };
  const barnacles = (k, S, n, seed) => { const r = Sim.rng(seed); for (let i = 0; i < n; i++) { const t = .05 + r() * .85, s = r() < .5 ? 1 : -1, a = S.at(t, .3 + r() * (S.top(t) - .9)), h = .5 + r() * .7; k.cyl(h * .35, h * .8, h * .7, i % 3 ? '#d9cfc0' : '#b9a7a0', a[0] * s, a[1], a[2], { rz: -s * Math.PI / 2, n: 8 }); k.cyl(h * .26, h * .26, h * .1, DARK, (a[0] + h * .36) * s, a[1], a[2], { rz: Math.PI / 2, n: 8 }); } };

  const gun = (P, n, big) => { const k = new Kit(), s = big, w = .55 + n * .42; k.cyl(w * 1.25, w * 1.35, .5, IRON, 0, .1, 0, { to: 'METAL' }); k.cyl(w * .98, w * 1.18, 1.15, P.gun, 0, .85, 0, { n: 24 }); k.ball(w * .98, P.gun, 0, 1.4, 0, { s: [1, .42, 1] }); k.cyl(w * 1.2, w * 1.2, .2, P.top, 0, .5, 0, { n: 24 }); k.cyl(.26, .3, .22, BRASS, 0, 1.4 + w * .42, -.1, { to: 'METAL' });
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .8; k.cyl(.24, .32, 2.9 * s, IRON, x, 1, w * .7 + 1.3 * s, { rx: Math.PI / 2 - .05 + Math.PI, n: 14, to: 'METAL' }); k.cyl(.3, .3, .3, BRASS, x, 1.02, w * .7 + 1.1 * s, { rx: Math.PI / 2, n: 14, to: 'METAL' }); k.cyl(.36, .27, .5, BRASS, x, 1.09, w * .7 + 2.7 * s, { rx: Math.PI / 2, n: 14, to: 'METAL' }); k.cyl(.2, .2, .06, '#050505', x, 1.1, w * .7 + 2.93 * s, { rx: Math.PI / 2, n: 12 }); } return k.done(); };
  const wheel = P => { const k = new Kit(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; k.box(1.5, .16, .9, P.boot, 0, Math.cos(a) * 2.5, Math.sin(a) * 2.5, { rx: -a + Math.PI / 2, r: 0 }); k.box(.14, 2.6, .14, IRON, 0, Math.cos(a) * 1.3, Math.sin(a) * 1.3, { rx: a, r: 0 }); } k.cyl(.4, .4, 1.8, BRASS, 0, 0, 0, { rz: Math.PI / 2, to: 'METAL' }); return k.done(); };
  // The wind-up key on every stern.
  const key = r => { const k = new Kit(); k.cyl(.2 * r, .2 * r, 1.3 * r, BRASS, 0, 0, -.65 * r, { rx: Math.PI / 2, n: 12, to: 'METAL' }); k.cyl(.36 * r, .36 * r, .22 * r, IRON, 0, 0, -.1 * r, { rx: Math.PI / 2, n: 16, to: 'METAL' }); for (const s of [1, -1]) k.ring(.62 * r, .2 * r, BRASS, .78 * r * s, 0, -1.35 * r, { to: 'METAL' }); k.cyl(.24 * r, .24 * r, .8 * r, BRASS, 0, 0, -1.35 * r, { rz: Math.PI / 2, n: 10, to: 'METAL' }); return k.done(); };
  const flag = team => { const g = new T.PlaneGeometry(2, 1.2, 8, 1), c = document.createElement('canvas'); c.width = 128; c.height = 76; const x = c.getContext('2d'); x.fillStyle = team ? '#e0487a' : '#ffc21f'; x.fillRect(0, 0, 128, 76); x.fillStyle = team ? '#2a1c35' : '#16606b'; if (team) { x.beginPath(); x.moveTo(64, 12); x.lineTo(92, 64); x.lineTo(36, 64); x.fill(); } else { x.beginPath(); x.arc(64, 34, 17, Math.PI, 0); x.lineTo(87, 56); x.lineTo(41, 56); x.fill(); x.beginPath(); x.arc(64, 60, 6, 0, 7); x.fill(); } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .9 })); g.translate(-1, 0, 0); m.userData.own = m.userData.mat = 1; return m; };

  M.boat = (id, team) => {
    const t = Sim.TYPES[id], P = team ? PAL.them : t.cargo ? PAL.cargo : PAL.us, o = {}, k = new Kit(); BUILD[id](k, P, o); const root = new T.Group(), body = k.done(), paint = M.hullPaint(); body.children.forEach(m => { if (m.material === M.PAINT) m.material = paint; }); root.add(body); const wind = key(t.size[1] * .17); wind.position.set(0, t.size[2] * .72, -t.size[0] / 2); root.add(wind);
    const guns = t.guns.map(g => { const m = gun(P, g[3], t.boss ? 1.35 : id === 'lady' ? 1.55 : 1); m.position.set(0, g[1] - .45, g[0]); if (g[1] > t.size[2] + 1 && !t.boss) { const b = new Kit(); b.cyl(1.5, 1.6, g[1] - t.size[2] + .4, P.top, 0, -(g[1] - t.size[2]) / 2, 0); m.add(b.done()); } root.add(m); return m; });
    const wheels = (o.wheels || []).map(p => { const m = wheel(P); m.position.set(...p); root.add(m); return m; }), f = flag(team); f.position.set(0, t.size[2] + 3.4, -t.size[0] / 2 + .7); f.rotation.y = Math.PI / 2; const pole = new Kit(); pole.cyl(.06, .08, 4.4, '#e9dfc8', 0, t.size[2] + 1.9, -t.size[0] / 2 + .7, { n: 6 }); const mastG = pole.done(); root.add(f, mastG);
    return { root, guns, wheels, wind, wear(v) { paint.userData.wear.value = v; }, flag: f, pole: mastG, smoke: o.smoke || [], lamp: o.lamp, drop() { paint.dispose(); root.traverse(m => { if (m.userData.own) { m.geometry.dispose(); if (m.userData.mat) { m.material.map.dispose(); m.material.dispose(); } } }); }, char() { root.traverse(m => { if (m.isMesh && m.material !== M.GLOW && !m.userData.mat) m.material = M.SOOT; else if (m.material === M.GLOW) m.visible = false; }); } };
  };

  // Things ashore and afloat.
  M.lighthouse = () => { const k = new Kit(); for (let i = 0; i < 5; i++) k.cyl(1.9 - i * .2, 2.1 - i * .2, 2.4, i % 2 ? '#e2503c' : '#fff6e6', 0, 1.2 + i * 2.4, 0); k.cyl(1.9, 1.6, .4, IRON, 0, 12.2, 0); k.cyl(.95, .95, 1.6, [4, 2.8, 1.2], 0, 13.2, 0, { to: 'GLOW' }); k.cyl(.1, 1.5, 1.2, '#e2503c', 0, 14.6, 0); k.box(1, 1.8, .4, '#5b3a22', 0, .9, 2, { r: .1 }); return k.done(); };
  M.cottage = (c, roof) => { const k = new Kit(); k.box(4.4, 2.6, 3.6, c, 0, 1.3, 0, { r: .1 }); const g = new T.CylinderGeometry(2.6, 2.6, 5, 3, 1, false, Math.PI / 2); k.add(g, roof, 0, 3.45, 0, 0, 0, Math.PI / 2, [.72, 1, 1]); k.box(.7, 1.6, .7, '#8a5a48', 1.3, 4, -.5, { r: 0 }); windows(k, 4.4, 3.6, 1.5, 0, 3, 1, { h: .8 }); return k.done(); };
  M.bell = () => { const k = new Kit(); k.cyl(2.1, 2.5, 1.5, '#ffffff', 0, .4, 0); k.cyl(2.2, 2.2, .3, '#e2503c', 0, 1.2, 0); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .78; k.rail([[Math.cos(a) * 1.7, 1.2, Math.sin(a) * 1.7], [Math.cos(a) * .7, 5.6, Math.sin(a) * .7]], '#e2503c', .14); } k.cyl(.3, .95, 1.5, BRASS, 0, 3.9, 0, { to: 'METAL' }); k.ring(.95, .12, BRASS, 0, 3.15, 0, { rx: Math.PI / 2, to: 'METAL' }); k.cyl(.9, .9, .25, '#e2503c', 0, 5.7, 0); return k.done(); };
  // A wind-up tin biplane.
  M.plane = team => { const P = team ? PAL.them : PAL.us, k = new Kit(); k.cyl(.55, .3, 3.4, P.trim, 0, 0, -.3, { rx: Math.PI / 2, n: 14 }); k.cyl(.6, .56, .7, P.hull, 0, 0, 1.6, { rx: Math.PI / 2, n: 14 }); for (const y of [-.25, 1.05]) k.box(6, .15, 1.15, P.top, 0, y, .7, { r: .06 }); for (const x of [-2.2, -.7, .7, 2.2]) k.cyl(.05, .05, 1.3, IRON, x, .4, .8, { n: 6 }); for (const s of [1, -1]) { k.box(1, .17, 1.18, P.hull, 2 * s, 1.06, .7, { r: .05 }); k.cyl(.3, .3, .2, DARK, .7 * s, -.95, .9, { rz: Math.PI / 2, n: 12 }); k.cyl(.05, .05, .8, IRON, .55 * s, -.6, .9, { n: 6 }); } k.box(2.2, .12, .75, P.top, 0, .1, -1.75, { r: .05 }); k.box(.12, 1, .75, P.hull, 0, .5, -1.8, { r: .05 }); k.ball(.27, '#e8b48a', 0, .68, -.35); k.ball(.25, '#7a4a2a', 0, .78, -.38); const root = new T.Group(), p = new Kit(), w = key(.42); root.add(k.done()); p.box(2.5, .26, .1, '#8a5a34', 0, 0, 0, { r: .04 }); p.ball(.22, BRASS, 0, 0, .1, { to: 'METAL' }); const prop = p.done(); prop.position.z = 2.05; w.rotation.x = Math.PI / 2; w.position.set(0, .45, -1); root.add(prop, w); return { root, prop, key: w }; };
  M.bomb = () => { const k = new Kit(); k.ball(.5, '#2c2f33', 0, 0, 0, { s: [1, 1, 1.5] }); k.box(.9, .08, .5, '#d63a2c', 0, 0, -.8, { r: 0 }); k.box(.08, .9, .5, '#d63a2c', 0, 0, -.8, { r: 0 }); return k.done(); };
  M.barrel = () => { const k = new Kit(); k.cyl(.6, .6, 1.5, '#8d5a32', 0, 0, 0, { rz: Math.PI / 2, n: 14 }); for (const x of [-.45, .45]) k.cyl(.64, .64, .16, IRON, x, 0, 0, { rz: Math.PI / 2, n: 14, to: 'METAL' }); return k.done(); };
  M.fish = () => { const k = new Kit(); k.cyl(.4, .4, 3, '#c9402f', 0, 0, 0, { rx: Math.PI / 2, n: 14 }); k.ball(.4, BRASS, 0, 0, 1.5, { to: 'METAL' }); return k.done(false); };
  M.dock = () => { const k = new Kit(); k.box(44, 1, 6.5, '#a9713f', 0, 1.5, 0, { r: .05 }); for (let i = 0; i < 12; i++) { k.cyl(.45, .5, 7, '#6d4526', -21 + i * 3.8, -1, 3, { n: 10 }); k.cyl(.45, .5, 7, '#6d4526', -21 + i * 3.8, -1, -3, { n: 10 }); } for (let i = 0; i < 22; i++) k.box(.12, .06, 6.5, '#7d4f2a', -21 + i * 2, 2.02, 0, { r: 0 }); return k; };
}
