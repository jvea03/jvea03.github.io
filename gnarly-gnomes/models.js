// Gnarly Gnomes: the gnomes, the parks and everything lying about in them, built from simple shapes. No picture files.
const M = {};
{
  const T = THREE, S = Sim, C = M.C = c => new T.Color(c).convertSRGBToLinear(), TAU = Math.PI * 2;
  M.PAINT = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: 0, side: T.DoubleSide, envMapIntensity: .7 });
  M.METAL = new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .85, envMapIntensity: 1.3 });
  M.GLOW = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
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
    ball(r, col, x, y, z, o = {}) { return this.add(new T.SphereGeometry(r, o.q || 18, o.q ? Math.ceil(o.q * .7) : 12), col, x, y, z, 0, 0, 0, o.s || 1, o.to); }
    ring(r, w, col, x, y, z, o = {}) { return this.add(new T.TorusGeometry(r, w, 8, 22), col, x, y, z, o.rx, o.ry, o.rz, 1, o.to); }
    rail(pts, col, w = .06, to = 'PAINT') { for (let i = 1; i < pts.length; i++) { const a = new T.Vector3(...pts[i - 1]), b = new T.Vector3(...pts[i]), d = b.clone().sub(a), g = new T.CylinderGeometry(w, w, d.length(), 6); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()))); a.add(b).multiplyScalar(.5); this.add(g, col, a.x, a.y, a.z, 0, 0, 0, 1, to); } return this; }
    done(shadow = true) { const g = new T.Group(); for (const k in this.b) { const o = this.b[k], G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); G.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); const m = new T.Mesh(G, M[k]); m.castShadow = shadow && k !== 'GLOW'; m.receiveShadow = k !== 'GLOW'; m.userData.own = 1; g.add(m); } return g; }
  };
  // A box with soft edges.
  const round = (w, h, d, r) => {
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); if (r < .03) return new T.BoxGeometry(w, h, d); const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b);
    const g = new T.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -d / 2 + r); return g;
  };

  // --- painted surfaces, drawn once on small canvases. They are pale, and each piece tints its own.
  const sheet = (draw, n = 512) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); draw(x, n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, grey = v => `rgb(${v | 0},${v | 0},${v | 0})`;
  const speck = (x, n, k, a) => { for (let i = 0; i < k; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * a})`; const s = 1 + rnd() * 3; x.fillRect(rnd() * n, rnd() * n, s, s); } };
  const TEX = {
    plain: x => { x.fillStyle = grey(238); x.fillRect(0, 0, 512, 512); speck(x, 512, 2600, .07); },
    wood: x => { for (let i = 0; i < 4; i++) { x.fillStyle = grey(216 + rnd() * 34); x.fillRect(0, i * 128, 512, 128); for (let j = 0; j < 26; j++) { x.strokeStyle = `rgba(60,30,10,${.05 + rnd() * .12})`; x.lineWidth = 1 + rnd() * 2; const y = i * 128 + 6 + rnd() * 116, a = rnd() * 8, f = 1 + (rnd() * 2 | 0); x.beginPath(); for (let k = 0; k <= 512; k += 16) x.lineTo(k, Math.min(i * 128 + 124, Math.max(i * 128 + 4, y + Math.sin(k / 512 * TAU * f) * a))); x.stroke(); } x.fillStyle = 'rgba(30,14,4,.55)'; x.fillRect(0, i * 128, 512, 4); for (const q of [14, 498]) { x.fillStyle = 'rgba(30,14,4,.5)'; x.beginPath(); x.arc(q, i * 128 + 24, 4, 0, 7); x.arc(q, i * 128 + 104, 4, 0, 7); x.fill(); } } },
    pavers: x => { x.fillStyle = grey(150); x.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) for (let j = -1; j < 4; j++) { x.fillStyle = grey(212 + rnd() * 40); x.beginPath(); const a = j * 128 + (i % 2) * 64 + 4, b = i * 128 + 4; x.rect(a, b, 120, 120); x.fill(); if (j === -1 || j === 3) { x.fillRect(j === -1 ? a + 512 : a - 512, b, 120, 120); } } speck(x, 512, 5000, .1); },
    boards: x => { for (let i = 0; i < 8; i++) { x.fillStyle = grey(196 + rnd() * 54); x.fillRect(i * 64, 0, 64, 512); for (let j = 0; j < 12; j++) { x.fillStyle = `rgba(50,26,8,${.04 + rnd() * .1})`; x.fillRect(i * 64 + rnd() * 60, 0, 1 + rnd() * 3, 512); } x.fillStyle = 'rgba(24,12,4,.6)'; x.fillRect(i * 64, 0, 3, 512); x.fillRect(i * 64, rnd() * 500, 64, 3); } },
    tiles: x => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? grey(250) : '#5a93a3'; x.fillRect(i * 256, j * 256, 256, 256); x.strokeStyle = 'rgba(20,30,40,.35)'; x.lineWidth = 6; x.strokeRect(i * 256, j * 256, 256, 256); } speck(x, 512, 1200, .05); },
    turf: x => { x.fillStyle = grey(205); x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { x.strokeStyle = `rgba(${rnd() < .5 ? '0,30,0' : '255,255,210'},${rnd() * .22})`; const a = rnd() * 512, b = rnd() * 512; x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd() * 6 - 3, b - 7); x.stroke(); } },
    brick: x => { x.fillStyle = grey(205); x.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = -1; j < 4; j++) { x.fillStyle = grey(170 + rnd() * 60); const a = j * 128 + (i % 2) * 64 + 4; x.fillRect(a, i * 64 + 4, 120, 56); if (j === -1 || j === 3) x.fillRect(j < 0 ? a + 512 : a - 512, i * 64 + 4, 120, 56); } speck(x, 512, 4000, .12); },
    stripe: x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); x.fillStyle = grey(196); for (let i = 0; i < 4; i++) x.fillRect(i * 128, 0, 64, 512); speck(x, 512, 1500, .05); },
    ice: x => { x.fillStyle = grey(236); x.fillRect(0, 0, 512, 512); for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(255,255,255,${.3 + rnd() * .5})`; x.lineWidth = 1 + rnd() * 2; x.beginPath(); let a = rnd() * 512, b = rnd() * 512; x.moveTo(a, b); for (let k = 0; k < 4; k++) x.lineTo(a += rnd() * 110 - 55, b += rnd() * 110 - 55); x.stroke(); } speck(x, 512, 1500, .08); },
  };
  const stuff = {}, mat = (k, o = {}) => stuff[k] || (stuff[k] = new T.MeshStandardMaterial({ map: sheet(TEX[k]), vertexColors: true, roughness: k === 'ice' || k === 'tiles' ? .22 : k === 'stripe' ? .45 : .82, metalness: k === 'ice' ? .05 : 0, side: T.DoubleSide, envMapIntensity: k === 'ice' ? 1.1 : .55, ...o }));
  // [surface, colour, edge colour, side colour]
  const SKIN = {
    wood: ['wood', '#e0a463', '#f4f1e6', '#a86f3c'], plank: ['wood', '#eab676', '#c8d2d6', '#b67e48'], brick: ['brick', '#d9694c', '#ffe9b8', '#c6573d'], pool: ['stripe', '#4cc3ea', '#ffffff', '#4cc3ea'], clay: ['plain', '#d0703f'],
    tin: ['stripe', '#b9ccd4', '#ffcf3a', '#7e98a4'], bench: ['wood', '#b77f4c', '#ffcf3a', '#8b5a30'], toolbox: ['plain', '#e3452f', '#dfe6ea', '#c23322'], book: ['stripe', '#f3e9cf', '#f0b429', '#2f7f7a'], book2: ['stripe', '#f3e9cf', '#e8e2d0', '#a63d5a'], lid: ['plain', '#e8eef0', '#fff', '#3f9ac2'],
    tray: ['plain', '#aebfce', '#ffffff', '#8295a8'], basin: ['plain', '#ff8a5c', '#ffd9c4', '#ff8a5c'], board: ['wood', '#dfae72', '#fff3dc', '#b8824a'], cereal: ['plain', '#ffc531', '#fff', '#e8542f'], cereal2: ['plain', '#7fd06a', '#fff', '#3d9455'], butter: ['plain', '#ffe27a', '#fff', '#f0c750'], leg: ['wood', '#9d6b42', '#fff', '#8a5a34'],
    turf: ['turf', '#6cc75e', '#fff', '#e9e4d2'], pink: ['stripe', '#ff7fa8', '#ffe45c', '#f05a8c'], teal: ['stripe', '#3cc9b8', '#ffe45c', '#23a597'], pond: ['plain', '#49b4e8', '#fff6d8', '#49b4e8'], castle: ['brick', '#cbb8e6', '#ffe45c', '#b09ad6'],
    ice: ['ice', '#9fd4f5', '#ffffff', '#78b4de'], rink: ['ice', '#7cc4f0', '#fff', '#7cc4f0'], snowwood: ['wood', '#c9a07c', '#ffffff', '#97694a'], gift: ['stripe', '#e8415a', '#ffd84a', '#d22f49'], gift2: ['stripe', '#36a86c', '#ffd84a', '#248a55'], snow: ['plain', '#f4f9ff', '#fff', '#dce9f6'],
  };

  // Builds the ramps and boxes, with surfaces laid out at one scale all over the park.
  class Slab {
    constructor() { this.b = {}; }
    tri(k, col, P, U) { const o = this.b[k] || (this.b[k] = { p: [], u: [], c: [] }), c = C(col); P.forEach((p, i) => { o.p.push(...p); o.u.push(...U[i]); o.c.push(c.r, c.g, c.b); }); }
    quad(k, col, a, b, c, d, ua, ub, uc, ud) { this.tri(k, col, [a, b, c], [ua, ub, uc]); this.tri(k, col, [a, c, d], [ua, uc, ud]); }
    done() { const g = new T.Group(); for (const k in this.b) { const o = this.b[k], G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(o.u, 2)); G.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); G.computeVertexNormals(); const m = new T.Mesh(G, mat(k)); m.castShadow = m.receiveShadow = true; g.add(m); } return g; }
  }
  const K4 = 1 / 4;
  M.park = W => {
    const s = new Slab(), k = new Kit(), out = new T.Group();
    const at = (p, a, y, b) => { const [x, z] = S.world(p, a, b); return [x, y, z]; };
    const wallq = (p, sk, a, b, c, d) => { // an upright side from a to b (floor), up to c (above b) and d (above a)
      const w = Math.hypot(b[0] - a[0], b[2] - a[2]) * K4; s.quad(sk[0], sk[3] || sk[1], a, b, c, d, [0, a[1] * K4], [w, b[1] * K4], [w, c[1] * K4], [0, d[1] * K4]); };
    for (const p of W.pieces) {
      const sk = SKIN[p.skin], a = p.w / 2, b = p.d / 2, uv = (x, z) => [x * K4, z * K4];
      if (p.type === 'box') { const h = p.h, o = [[-a, -b], [a, -b], [a, b], [-a, b]]; s.quad(sk[0], sk[1], ...o.map(q => at(p, q[0], h, q[1])), ...o.map(q => uv(...q))); o.forEach((q, i) => { const r = o[(i + 1) % 4]; wallq(p, sk, at(p, q[0], 0, q[1]), at(p, r[0], 0, r[1]), at(p, r[0], h, r[1]), at(p, q[0], h, q[1])); }); if (p.skin.startsWith('gift')) for (const z of [0]) { k.box(p.w + .05, h * .98, .5, sk[2], p.x, h * .5, p.z, { ry: p.turn, r: 0 }); k.box(.5, h * .98, p.d + .05, sk[2], p.x, h * .5, p.z, { ry: p.turn, r: 0 }); } }
      if (p.type === 'ramp') { s.quad(sk[0], sk[1], at(p, -a, p.lo + .01, -b), at(p, a, p.lo + .01, -b), at(p, a, p.h, b), at(p, -a, p.h, b), uv(-a, -b), uv(a, -b), uv(a, b), uv(-a, b)); wallq(p, sk, at(p, -a, 0, b), at(p, a, 0, b), at(p, a, p.h, b), at(p, -a, p.h, b)); for (const q of [-a, a]) wallq(p, sk, at(p, q, 0, -b), at(p, q, 0, b), at(p, q, p.h, b), at(p, q, p.lo, -b)); }
      if (p.type === 'quarter') {
        const n = 14, L = i => { const t = i / n * 76 * Math.PI / 180; return [p.R * Math.sin(t), p.R * (1 - Math.cos(t)), p.R * t]; };
        for (let i = 0; i < n; i++) { const [z0, y0, u0] = L(i), [z1, y1, u1] = L(i + 1); s.quad(sk[0], sk[1], at(p, -a, y0, z0), at(p, a, y0, z0), at(p, a, y1, z1), at(p, -a, y1, z1), uv(-a, u0), uv(a, u0), uv(a, u1), uv(-a, u1)); for (const q of [-a, a]) wallq(p, sk, at(p, q, 0, z0), at(p, q, 0, z1), at(p, q, y1, z1), at(p, q, y0, z0)); }
        const e = p.run + p.deck; s.quad(sk[0], sk[1], at(p, -a, p.h, p.run), at(p, a, p.h, p.run), at(p, a, p.h, e), at(p, -a, p.h, e), uv(-a, 0), uv(a, 0), uv(a, p.deck), uv(-a, p.deck)); for (const q of [-a, a]) wallq(p, sk, at(p, q, 0, p.run), at(p, q, 0, e), at(p, q, p.h, e), at(p, q, p.h, p.run)); wallq(p, sk, at(p, -a, 0, e), at(p, a, 0, e), at(p, a, p.h, e), at(p, -a, p.h, e));
        // A painted band marks the top of the ramp.
        const [z0, y0] = L(n - 1.3), [z1, y1] = L(n); s.quad('plain', sk[2], at(p, -a, y0 + .012, z0 - .03), at(p, a, y0 + .012, z0 - .03), at(p, a, y1, z1 - .03), at(p, -a, y1, z1 - .03), [0, 0], [9, 0], [9, .3], [0, .3]);
      }
      if (p.type === 'drum') { k.cyl(p.r, p.r * (p.skin === 'clay' ? .8 : 1), p.h, sk[3] || sk[1], p.x, p.h / 2, p.z, { n: 36 }); k.cyl(p.r * .99, p.r * .99, .02, sk[1], p.x, p.h + .005, p.z, { n: 36 }); k.ring(p.r, .1, sk[2] || '#e48a55', p.x, p.h - .06, p.z, { rx: Math.PI / 2 }); }
      if (p.type === 'mound') { const n = 12, m = 40, y = q => p.h * (.5 + .5 * Math.cos(Math.PI * q)) + .015; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const P = (i, j) => { const r = p.r * i / n, t = j / m * TAU; return [p.x + Math.cos(t) * r, y(i / n), p.z + Math.sin(t) * r]; }, U = v => uv(v[0], v[2]), A = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; s.quad(sk[0], sk[1], ...A, ...A.map(U)); } }
    }
    for (const p of W.pools) { // pools are rings that step inward and down
      const sk = SKIN[p.skin], n = 14, ring = (e, y) => { const o = [], m = 10, r = p.k - e; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= m; i++) { const t = (a0 + i / m) * Math.PI / 2; o.push(at(p, sx * (p.w / 2 - p.k) + Math.cos(t) * r, y, sz * (p.d / 2 - p.k) + Math.sin(t) * r)); } o.push(o[0]); return o; };
      const R = Array.from({ length: n + 1 }, (_, i) => { const t = (1 - i / n) * 76 * Math.PI / 180; return ring(p.run - p.R * Math.sin(t), -p.h + p.R * (1 - Math.cos(t))); }), top = R[0], far = [0]; for (let j = 1; j < top.length; j++) far.push(far[j - 1] + Math.hypot(top[j][0] - top[j - 1][0], top[j][2] - top[j - 1][2]));
      for (let i = 0; i < n; i++) for (let j = 0; j < top.length - 1; j++) s.quad(i < 1 ? 'plain' : sk[0], i < 1 ? sk[2] : sk[1], R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1], [far[j] * K4, i * .08], [far[j] * K4, i * .08 + .08], [far[j + 1] * K4, i * .08 + .08], [far[j + 1] * K4, i * .08]);
      const c = [p.x, -p.h, p.z], fl = R[n]; for (let j = 0; j < fl.length - 1; j++) s.tri('plain', sk[1], [c, fl[j], fl[j + 1]], [c, fl[j], fl[j + 1]].map(v => [v[0] * K4, v[2] * K4])); p.floor = -p.h;
    }
    // Rails.
    const tube = (pts, col, w, to) => { k.rail(pts, col, w, to); for (const q of pts) k.ball(w, col, ...q, { to, q: 8 }); };
    const posts = (r, col, w, to, foot) => r.pts.forEach(q => { const h = Math.max(0, S.high(W, q[0], q[2])); if (q[1] - h > .15) { k.rail([[q[0], h, q[2]], [q[0], q[1] - .02, q[2]]], col, w, to); if (foot) k.cyl(.22, .26, .06, col, q[0], h + .03, q[2], { to }); } });
    const cut = (pts, step, f) => { let left = 0, i = 0; for (let j = 1; j < pts.length; j++) { const a = pts[j - 1], b = pts[j], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); for (let u = 0; u < l; u += step) { const v = Math.min(l, u + step), m = t => a.map((q, n) => q + (b[n] - q) * t / l); f(m(u), m(v), i++); } } };
    for (const r of W.rails) {
      if (r.kind === 'lip') { tube(r.pts, r.loop ? '#f4f6f6' : '#dfe8ec', .085, 'METAL'); continue; } if (r.kind === 'edge') { tube(r.pts, '#e4ebee', .055, 'METAL'); continue; }
      const t = r.skin; if (t === 'metal') { tube(r.pts, '#e8eef2', .085, 'METAL'); posts(r, '#9fb0ba', .06, 'METAL', true); }
      else if (t === 'hose') { cut(r.pts, 1.2, (a, b, i) => k.rail([a, b], i % 4 === 0 ? '#d8f25a' : '#2fa84f', .13)); r.pts.forEach(q => k.ball(.13, '#2fa84f', ...q)); posts(r, '#8a5a34', .09); const e = r.pts[0], f = r.pts[1], g = Math.atan2(e[0] - f[0], e[2] - f[2]); k.cyl(.1, .2, .7, '#e8b52e', e[0] + Math.sin(g) * .3, e[1], e[2] + Math.cos(g) * .3, { rx: Math.PI / 2, rz: -g, to: 'METAL' }); }
      else if (t === 'stick') { tube(r.pts, '#c08a4e', .1); posts(r, '#8a5a34', .09); }
      else if (t === 'spoon') { tube(r.pts, '#d99e5c', .11); posts(r, '#b57b43', .08); const a = r.pts[r.pts.length - 1], b = r.pts[r.pts.length - 2], g = Math.atan2(a[0] - b[0], a[2] - b[2]); k.add(new T.SphereGeometry(.7, 18, 12), '#d99e5c', a[0] + Math.sin(g) * .6, a[1] - .06, a[2] + Math.cos(g) * .6, 0, g, 0, [.75, .18, 1.15]); }
      else if (t === 'ruler') { for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), y = Math.atan2(d[0], d[2]), x = -Math.asin(d[1] / l); k.box(.5, .08, l + .15, '#ffcf3a', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .03, (a[2] + b[2]) / 2, { ry: y, rx: x, r: 0 }); for (let u = .3; u < l; u += .5) k.box(.2, .085, .04, '#5a3b12', a[0] + d[0] * u / l + Math.cos(y) * .14, a[1] + d[1] * u / l - .025, a[2] + d[2] * u / l - Math.sin(y) * .14, { ry: y, r: 0 }); } posts(r, '#e8542f', .14); }
      else if (t === 'candy' || t === 'cane') { cut(r.pts, .55, (a, b, i) => k.rail([a, b], i % 2 ? '#ffffff' : t === 'cane' ? '#e23048' : '#ff5f95', .12)); posts(r, '#ffffff', .08, 'PAINT', true); }
      else if (t === 'lights') { tube(r.pts, '#2c4a3c', .07); posts(r, '#6d4a33', .08); let c = 0; const G = [[3.2, .7, .4], [.5, 2.6, .8], [.6, 1.3, 3.2], [3, 2, .4]]; cut(r.pts, .8, (a, b) => { k.ball(.12, G[c++ % 4], b[0], b[1] - .2, b[2], { to: 'GLOW', q: 8 }); }); }
    }
    out.add(s.done(), k.done()); return out;
  };

  // The flat ground, with holes where the pools are.
  M.floor = (W, tex, col, k = 8) => {
    const sh = new T.Shape(); sh.moveTo(-W.X - .5, -W.Z - .5); sh.lineTo(W.X + .5, -W.Z - .5); sh.lineTo(W.X + .5, W.Z + .5); sh.lineTo(-W.X - .5, W.Z + .5);
    for (const p of W.pools) { const h = new T.Path(); p.ring.forEach((q, i) => i ? h.lineTo(q[0], q[2]) : h.moveTo(q[0], q[2])); sh.holes.push(h); }
    const g = new T.ShapeGeometry(sh), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, c = C(col), cs = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getY(i); P.setXYZ(i, x, 0, z); N.setXYZ(i, 0, 1, 0); U.setXY(i, x / k, z / k); cs.push(c.r, c.g, c.b); } g.setAttribute('color', new T.Float32BufferAttribute(cs, 3)); const m = new T.Mesh(g, mat(tex)); m.receiveShadow = true; return m;
  };
  // The ground outside the park, as four strips, so it never fills the pools.
  M.around = (tex, col, W, size = 120, k = 8) => { const g = new T.Group(), X = W.X + .4, Z = W.Z + .4; for (const s of [-1, 1]) { g.add(M.plane(tex, col, size * 2, size - Z, 0, -.02, s * (Z + (size - Z) / 2), -Math.PI / 2, 0, k), M.plane(tex, col, size - X, Z * 2, s * (X + (size - X) / 2), -.02, 0, -Math.PI / 2, 0, k)); } return g; };
  M.plane = (tex, col, w, d, x, y, z, rx = -Math.PI / 2, ry = 0, k = 8) => { const g = new T.PlaneGeometry(w, d), U = g.attributes.uv, c = C(col), cs = []; for (let i = 0; i < U.count; i++) { U.setXY(i, U.getX(i) * w / k, U.getY(i) * d / k); cs.push(c.r, c.g, c.b); } g.setAttribute('color', new T.Float32BufferAttribute(cs, 3)); const m = new T.Mesh(g, mat(tex)); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.receiveShadow = true; return m; };

  // --- things to smash, letters and the mushroom
  M.thing = kind => {
    const k = new Kit(); if (kind === 'pot') { k.cyl(.52, .36, .8, '#d0703f', 0, .4, 0); k.cyl(.6, .58, .2, '#e08350', 0, .84, 0); k.cyl(.5, .5, .04, '#4a3222', 0, .93, 0); k.rail([[0, .9, 0], [.05, 1.6, 0]], '#4f9a3a', .05); for (let i = 0; i < 6; i++) k.ball(.16, '#ff6fa5', Math.cos(i) * .24 + .05, 1.72 + Math.sin(i) * .24, 0, { s: [1, 1, .5] }); k.ball(.15, '#ffd23c', .05, 1.72, .05); for (const q of [-1, 1]) k.ball(.2, '#5fb045', q * .22, 1.1, 0, { s: [1.3, .35, .6] }); }
    if (kind === 'tin') { k.cyl(.55, .55, 1, '#e8eef0', 0, .5, 0); k.cyl(.56, .56, .6, ['#e8542f', '#2f9ac2', '#8a4fc2', '#f0b429'][M.nth = (M.nth | 0) + 1 & 3], 0, .5, 0); for (const y of [.03, .98]) k.ring(.55, .05, '#c4d0d6', 0, y, 0, { rx: Math.PI / 2, to: 'METAL' }); k.ring(.5, .025, '#c4d0d6', 0, 1.05, 0, { to: 'METAL' }); }
    if (kind === 'egg') { k.ball(.46, '#fdeedd', 0, .88, 0, { s: [1, 1.3, 1] }); k.cyl(.46, .3, .4, '#4aa3d8', 0, .55, 0); k.cyl(.12, .4, .35, '#4aa3d8', 0, .18, 0); }
    if (kind === 'ball') { k.cyl(.2, .06, .5, '#ff5f95', 0, .25, 0); k.ball(.42, '#ffffff', 0, .88, 0); for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + .5) / 26, r = Math.sqrt(1 - y * y), a = i * 2.4; k.ball(.05, '#cdd6e0', Math.cos(a) * r * .395, .88 + y * .395, Math.sin(a) * r * .395); } }
    if (kind === 'snowman') { k.ball(.5, '#f6fbff', 0, .42, 0); k.ball(.36, '#f6fbff', 0, 1.05, 0); k.ball(.26, '#f6fbff', 0, 1.5, 0); k.cyl(0, .07, .35, '#ff8a2b', 0, 1.5, .38, { rx: Math.PI / 2 }); for (const q of [-1, 1]) { k.ball(.04, '#1c2328', q * .1, 1.58, .23); k.rail([[q * .3, 1.1, 0], [q * .75, 1.35, .1]], '#6d4a33', .03); } k.ring(.26, .08, '#e23048', 0, 1.29, 0, { rx: Math.PI / 2 }); k.cyl(.3, .3, .04, '#2b3345', 0, 1.7, 0); k.cyl(.18, .2, .3, '#2b3345', 0, 1.86, 0); }
    return k.done();
  };
  M.letter = (ch, i) => { const t = sheet((x, n) => { x.fillStyle = ['#ff5a3c', '#ffc21f', '#3fbf6c', '#3c9cf0', '#c264f0'][i]; x.fillRect(0, 0, n, n); x.strokeStyle = '#fff'; x.lineWidth = 16; x.strokeRect(14, 14, n - 28, n - 28); x.fillStyle = '#fff'; x.font = `${n * .72}px "Rammetto One", "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, n / 2, n * .55); }, 256), m = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .55, roughness: .4 })); m.castShadow = true; const g = new T.Group(); g.add(m); return g; };
  M.mushroom = () => { const k = new Kit(); k.cyl(.16, .24, .5, '#ffe9b0', 0, -.2, 0); k.add(new T.SphereGeometry(.55, 24, 12, 0, TAU, 0, Math.PI / 2), '#ffb917', 0, 0, 0, 0, 0, 0, [1, .85, 1], 'METAL'); k.cyl(.54, .54, .05, '#ffe9b0', 0, 0, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.ball(.1, [2, 1.7, 1], Math.cos(a) * .4, .28, Math.sin(a) * .4, { to: 'GLOW' }); } k.ball(.11, [2, 1.7, 1], 0, .46, 0, { to: 'GLOW' }); return k.done(); };

  // --- a gnome. The body faces +z, with its feet apart along x. view.js moves the joints.
  const LOOKS = {
    bramble: { hat: '#e23b2e', band: '#ffcf3a', coat: '#2f6fd0', belt: '#4a2c1a', legs: '#7a5230', boot: '#3a261a', skin: '#f2b48c', beard: '#fbfbf6', glove: '#e23b2e', deck: '#ffcf3a', under: '#e23b2e', long: 1 },
    nettie: { hat: '#2fa35a', band: '#ff8fb5', coat: '#ffc531', belt: '#a03a5c', legs: '#a03a5c', boot: '#5a2c3c', skin: '#e9a67c', hair: '#e0602a', glove: '#ffffff', deck: '#ff8fb5', under: '#2fa35a' },
    mossop: { hat: '#6b7f3a', band: '#d8a24a', coat: '#8a5a3c', belt: '#2c2420', legs: '#4c5a34', boot: '#2c2420', skin: '#eebd9e', beard: '#c9ccc6', glove: '#d8a24a', deck: '#8fae4a', under: '#5a3a24', long: 1.55, specs: 1 },
    pip: { hat: '#ffce2b', band: '#2b4fb0', coat: '#ff7a2f', belt: '#2b4fb0', legs: '#2b4fb0', boot: '#ffffff', skin: '#a86b45', hair: '#2a1a14', glove: '#2b4fb0', deck: '#37b5e8', under: '#ff7a2f', prop: 1 },
    toad: { hat: '#d8283c', band: '#fff3dc', coat: '#8c55c8', belt: '#ffd84a', legs: '#e8dcf5', boot: '#5c2f8c', skin: '#f6cdb0', hair: '#f4f0ff', glove: '#fff3dc', deck: '#d8283c', under: '#8c55c8', cap: 1 },
  };
  const limb = (r1, r2, col) => { const k = new Kit(); k.cyl(r2, r1, 1, col, 0, .5, 0, { n: 12 }); k.ball(r1, col, 0, 0, 0, { s: [1, .5, 1] }); const g = k.done(); return g; };
  M.board = L => {
    const k = new Kit(), n = 22, at = i => { const z = -.6 + i / n * 1.2, a = Math.abs(z), e = Math.max(0, a - .36); return [z, e * e * 1.7, .18 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, a - .4) / .2, 2.4))) + .002]; }, skin = (dy, col, flip) => { const p = []; for (let i = 0; i < n; i++) { const [z, y, w] = at(i), [Z, Y, w2] = at(i + 1), q = [[-w, y + dy, z], [w, y + dy, z], [w2, Y + dy, Z], [-w2, Y + dy, Z]]; for (const j of flip ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) p.push(...q[j]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); k.add(g, col); };
    skin(.02, L.deck); skin(-.022, L.under, true); const p = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const [z, y, w] = at(i), [Z, Y, W] = at(i + 1), a = [s * w, y + .02, z], b = [s * w, y - .022, z], c = [s * W, Y - .022, Z], d = [s * W, Y + .02, Z]; for (const v of s > 0 ? [a, d, c, a, c, b] : [a, b, c, a, c, d]) p.push(...v); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); k.add(g, '#e9c48d');
    for (const z of [-.38, .38]) { k.box(.24, .05, .07, '#c9d3d9', 0, -.055, z, { r: 0, to: 'METAL' }); for (const s of [-1, 1]) k.cyl(.068, .068, .07, '#fff8e6', s * .145, -.095, z, { rz: Math.PI / 2, n: 14 }); } return k.done(); };
  M.gnome = id => {
    const L = LOOKS[id], g = new T.Group(), body = new T.Group(), hips = new T.Group(), chest = new T.Group(), head = new T.Group(), P = {}; g.add(body); body.add(hips); hips.add(chest); chest.add(head);
    let k = new Kit(); k.ball(.235, L.legs, 0, 0, 0, { s: [1, .72, .9] }); hips.add(k.done());
    k = new Kit(); k.add(new T.CylinderGeometry(.17, .3, .46, 20), L.coat, 0, .2, 0); k.ball(.3, L.coat, 0, .02, 0, { s: [1, .42, 1] }); k.cyl(.268, .285, .075, L.belt, 0, .09, 0); k.box(.12, .1, .04, '#ffd84a', 0, .09, .275, { r: .02, to: 'METAL' }); k.ball(.17, L.coat, 0, .42, 0, { s: [1.15, .6, 1] }); chest.add(k.done());
    head.position.set(0, .56, 0); k = new Kit(); k.ball(.23, L.skin, 0, 0, 0, { s: [1, .95, .95] }); k.ball(.082, L.skin === '#a86b45' ? '#b87850' : '#f59a80', 0, -.02, .235); for (const s of [-1, 1]) { k.ball(.05, L.skin, s * .235, -.02, 0, { s: [.6, 1.25, .8] }); k.ball(.047, '#ffffff', s * .088, .055, .19, { s: [1, 1.2, .5] }); k.ball(.026, '#20160f', s * .084, .055, .214, { s: [1, 1.25, .5] }); k.ball(.045, L.skin === '#a86b45' ? '#c4724e' : '#ff9d8c', s * .15, -.045, .165, { s: [1, .7, .5] }); k.add(new T.BoxGeometry(.09, .022, .03), L.beard || L.hair, s * .088, .13, .215, 0, 0, s * -.22); if (L.specs) k.ring(.068, .011, '#e8b52e', s * .088, .052, .235, { to: 'METAL' }); }
    if (!L.beard) k.add(new T.TorusGeometry(.06, .013, 6, 12, Math.PI), '#7a2f2a', 0, -.095, .205, 0, 0, Math.PI); head.add(k.done());
    const beard = new T.Group(); beard.position.set(0, -.07, .13); k = new Kit(); if (L.beard) { const l = L.long; for (let i = 0; i < 6; i++) { const t = i / 5; k.ball(.19 * (1 - t * .72), L.beard, 0, -.05 - t * .34 * l, .04 + t * .05, { s: [1.05, .9, .6] }); } for (const s of [-1, 1]) { k.ball(.075, L.beard, s * .075, .015, .115, { s: [1.35, .6, .7] }); k.ball(.1, L.beard, s * .17, .02, -.02, { s: [.7, 1.2, .9] }); } } if (L.hair) { for (const s of [-1, 1]) { if (id === 'nettie') { for (let i = 0; i < 4; i++) k.ball(.075 - i * .008, L.hair, s * (.2 + i * .012), -.04 - i * .1, -.06); k.ball(.04, L.band, s * .245, -.42, -.06); } else if (id === 'toad') { k.ball(.12, L.hair, s * .19, -.02, -.12, { s: [.8, 1.3, 1] }); k.ball(.09, L.hair, s * .2, -.16, -.12); } else k.ball(.1, L.hair, s * .19, .07, -.14, { s: [.6, .8, 1.1] }); } k.ball(.21, L.hair, 0, .02, -.2, { s: [1, .95, .7] }); } beard.add(k.done()); head.add(beard); P.beard = beard;
    // A tall hat in four joints, so it can flop about.
    const hat = []; let up = new T.Group(); up.position.set(0, .1, -.01); head.add(up); if (L.cap) { k = new Kit(); k.add(new T.SphereGeometry(.46, 26, 12, 0, TAU, 0, Math.PI / 2), L.hat, 0, .02, 0, 0, 0, 0, [1, .82, 1]); k.cyl(.45, .3, .06, L.band, 0, .01, 0, { n: 26 }); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + .3; k.ball(.075, '#fff', Math.cos(a) * .38, .18, Math.sin(a) * .38, { s: [1, .9, 1] }); } k.ball(.1, '#fff', .05, .39, .06, { s: [1, .4, 1] }); up.add(k.done()); hat.push(up); }
    else { const r = [.262, .2, .135, .07, .012], h = L.prop ? .1 : .175; for (let i = 0; i < 4; i++) { k = new Kit(); k.cyl(r[i + 1], r[i], h + .01, L.hat, 0, h / 2, 0, { n: 20 }); if (!i) k.ring(.255, .04, L.band, 0, .02, 0, { rx: Math.PI / 2 }); if (i) k.ball(r[i], L.hat, 0, 0, 0, { s: [1, .5, 1] }); up.add(k.done()); hat.push(up); if (i < 3) { const n = new T.Group(); n.position.y = h; up.add(n); up = n; } } if (L.prop) { k = new Kit(); k.box(.42, .02, .07, '#e23b2e', 0, 0, 0, { r: 0 }); k.ball(.04, '#2b4fb0', 0, 0, 0); P.prop = k.done(); P.prop.position.y = .13; up.add(P.prop); } }
    // Arms and legs, two bones each.
    const arm = s => { const u = limb(.078, .066, L.coat), l = limb(.066, .06, L.coat), h = new Kit(); h.ball(.085, L.glove, 0, 0, 0); h.ball(.036, L.glove, s * -.03, .02, .07); const H = h.done(); g.add(u, l, H); return { u, l, end: H, a: .22, b: .21 }; }, leg = () => { const u = limb(.1, .088, L.legs), l = limb(.088, .078, L.legs), b = new Kit(); b.ball(.1, L.boot, 0, .045, .02, { s: [.95, .85, 1.1] }); b.ball(.085, L.boot, 0, .02, .13, { s: [1, .7, 1.25] }); b.box(.17, .035, .3, '#e8dcc4', 0, -.035, .06, { r: 0 }); const B = b.done(); g.add(u, l, B); return { u, l, end: B, a: .23, b: .23 }; };
    P.arms = [arm(1), arm(-1)]; P.legs = [leg(), leg()]; P.board = M.board(L); return { g, body, hips, chest, head, hat, ...P, L };
  };
  M.Slab = Slab; M.mat = mat; M.round = round;
}
