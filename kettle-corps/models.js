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
  // One side of the running gear: a loop of links around the wheels.
  const track = (l, h, w) => {
    const pts = [], R = h * .5, flat = l - R; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI * i / 8; pts.push([flat + Math.cos(a) * R * 1.05, R + Math.sin(a) * R]); } for (let i = 1; i < 6; i++) pts.push([flat - 2 * flat * i / 6, 2 * R - Math.sin(Math.PI * i / 6 * 3) ** 2 * .04]); for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + Math.PI * i / 8; pts.push([-flat + Math.cos(a) * R * 1.05, R + Math.sin(a) * R]); } pts.push(pts[0]);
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

  const cache = {};
  const parts = (u, team, mine) => {
    const key = u.id + team + (mine ? 'm' : ''); if (cache[key]) return cache[key];
    const [w, h, l] = u.size, [r, ph] = u.pot, P = TEAM[team], tw = w * .24, th = .3 + h * .62, bw = w - tw * 2 + .1, y0 = .3, top = y0 + h, k = new Kit(), brass = '#d9a04a', copper = '#c8703c', iron = '#4b4a4d';
    // Hull: a side outline pulled across, with a sloped nose.
    const s = new T.Shape(); [[-l * .96, y0 + h * .32], [-l * .78, y0], [l * .72, y0], [l * .98, y0 + h * .42], [l * .5, top], [-l * .9, top]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p));
    const hull = new T.ExtrudeGeometry(s, { depth: bw * 2 - .12, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 2 }); hull.translate(0, 0, -bw + .06); k.add(hull, P.main, ENAMEL, 0, 0, 0, 0, -Math.PI / 2);
    for (const e of [-1, 1]) {
      const X = e * (w - tw); k.box(tw * 2 + .16, .07, l * 1.94, P.dark, ENAMEL, X, th + .16, 0).box(tw * 2 + .16, .07, .5, P.dark, ENAMEL, X, th + .02, l * .99, .6).box(.05, .2, l * 1.7, P.main, ENAMEL, e * (w + .06), th + .06, 0);
      const n = Math.max(4, Math.round(l * 2)); for (let i = 0; i < n; i++) { const z = -l * .72 + 1.44 * l * i / (n - 1), R = th * .37; k.tube(R, R, tw * 1.7, 14, iron, IRON, X, R + .14, z, 0, 0, Math.PI / 2).tube(R * .42, R * .42, tw * 1.95, 8, copper, COPPER, X, R + .14, z, 0, 0, Math.PI / 2); }
      k.studs(9, t => [e * (w + .09), th + .06, -l * .8 + 1.6 * l * t]);
      k.ball(.17, brass, COPPER, e * bw * .7, top - h * .32, l * .82).tube(.12, .12, .1, 12, '#ffe9b0', LAMP, e * bw * .7, top - h * .32, l * .82 + .13, Math.PI / 2);
      // Chimneys and coal at the back.
      k.tube(.13, .17, 1 + h * .3, 12, iron, IRON, e * bw * .72, top + .4, -l * .8).tube(.2, .15, .16, 12, brass, COPPER, e * bw * .72, top + .92 + h * .14, -l * .8).tube(.11, .11, .02, 10, '#151210', MATT, e * bw * .72, top + 1.01 + h * .14, -l * .8);
      k.box(tw * 1.5, .24, l * .42, '#6b4a2f', MATT, X, th + .32, -l * .34).box(tw * 1.5 + .04, .06, .08, brass, COPPER, X, th + .4, -l * .22).tube(.13, .13, l * .5, 10, '#b8a27a', MATT, X, th + .32, l * .3, Math.PI / 2);
    }
    k.box(bw * 1.2, h * .5, .12, '#26201e', IRON, 0, y0 + h * .62, -l * .97); for (let i = 0; i < 4; i++) k.box(bw * 1.02, h * .06, .05, '#ff7a22', FIRE, 0, y0 + h * (.46 + i * .11), -l * .97 - .06);
    k.studs(8, t => [-bw * .85 + bw * 1.7 * t, top - h * .08, l * .56]).box(bw * 1.9, .1, .12, copper, COPPER, 0, y0 + h * .42, l * .99).ring(r * 1.02, .07, copper, COPPER, 0, top + .03, 0, Math.PI / 2);
    if (mine) k.box(bw * .34, .02, l * .5, P.trim, ENAMEL, 0, top + .065, -l * .58);
    // The pot: a kettle turned on a wheel, with a lid, a handle and a whistle.
    const t = new Kit(), shape = { whistler: [[.72, 0], [.98, .22], [1, .5], [.78, .84], [.5, .98], [.46, 1]], stoker: [[.86, 0], [1, .14], [1, .56], [.84, .84], [.55, .98], [.5, 1]], longspout: [[.9, 0], [1, .12], [.96, .62], [.72, .9], [.5, 1], [.46, 1]], cauldron: [[.68, 0], [.94, .16], [1.02, .42], [.96, .72], [.8, .9], [.84, 1]], twinpour: [[.94, 0], [1, .16], [1, .7], [.86, .9], [.6, 1], [.56, 1]], samovar: [[.72, 0], [.6, .1], [.86, .24], [1, .46], [.9, .74], [.62, .9], [.66, 1]] }[u.id];
    t.add(new T.LatheGeometry(shape.map(([a, b]) => new T.Vector2(a * r, b * ph)), 28), P.main, ENAMEL).ring(r * 1.005, .06, copper, COPPER, 0, ph * .46, 0, Math.PI / 2);
    const lid = shape[shape.length - 1][0] * r; t.add(new T.SphereGeometry(lid * 1.04, 18, 6, 0, 6.3, 0, Math.PI / 2), copper, COPPER, 0, ph * .97, 0, 0, 0, 0, [1, .45, 1]).ring(lid * 1.03, .05, brass, COPPER, 0, ph * .98, 0, Math.PI / 2).ball(.14 + r * .04, brass, COPPER, 0, ph + lid * .5, 0);
    t.studs(16, (q, i) => { const a = i / 16 * 6.283; return [Math.cos(a) * r * 1.01, ph * .34, Math.sin(a) * r * 1.01]; }, brass);
    if (u.id !== 'longspout') t.add(new T.TorusGeometry(r * .82, .07, 7, 20, Math.PI), iron, IRON, 0, ph * .72, -r * .16, -.32).add(new T.CylinderGeometry(.11, .11, r * .7, 10), P.trim, ENAMEL, 0, ph * .72 + r * .775, -r * .16 - r * .26, 0, 0, Math.PI / 2);
    else for (const e of [-1, 1]) t.box(.12, ph * .95, r * 1.5, P.dark, ENAMEL, e * r * .82, ph * .5, r * .45, 0, e * .16);
    t.tube(.05, .05, .5, 8, brass, COPPER, r * .5, ph + .1, -r * .4).tube(.09, .06, .14, 8, brass, COPPER, r * .5, ph + .4, -r * .4);
    if (mine) t.tube(.018, .018, 1.7, 5, brass, COPPER, -r * .5, ph + .8, -r * .5).box(.02, .34, .62, P.trim, MATT, -r * .5, ph + 1.45, -r * .5 - .33);
    if (u.boss) t.ring(r * .8, .16, brass, COPPER, 0, ph * .74, 0, Math.PI / 2).studs(8, (q, i) => { const a = i / 8 * 6.283; return [Math.cos(a) * r * .6, ph * 1.02, Math.sin(a) * r * .6]; }, brass, .16);
    // Spouts: tapered, ringed and flared.
    const g = new Kit(), n = u.burst || 1, fat = .1 + u.dmg * .00042 + r * .02;
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * fat * 3.4, L = u.barrel, z = r * .8; g.add(new T.CylinderGeometry(fat, fat * 1.55, L, 14), iron, IRON, x, 0, z + L / 2, Math.PI / 2).tube(fat * 1.7, fat * 1.25, .26, 14, brass, COPPER, x, 0, z + L + .02, Math.PI / 2).tube(fat * .95, fat * .95, .02, 12, '#0c0a09', MATT, x, 0, z + L + .155, Math.PI / 2); for (const q of [.25, .55]) g.ring(fat * (1.5 - q * .5), .035, copper, COPPER, x, 0, z + L * q); }
    g.ball(fat * 1.6 + n * .14, P.dark, ENAMEL, 0, 0, r * .84, 0, 0, 0, [1 + (n - 1) * .7, 1, .9]);
    return cache[key] = { hull: k.done(), pot: t.done(), gun: g.done(), track: track(l * .98, th, tw), x: w - tw, th };
  };
  const crawler = (u, team, mine) => {
    const p = parts(u, team, mine), G = new T.Group(), mesh = g => { const m = new T.Mesh(g, solid); m.castShadow = m.receiveShadow = true; return m; }, hull = mesh(p.hull), pot = mesh(p.pot), gun = mesh(p.gun), tex = [], tr = [-1, 1].map(e => { const t = link.clone(); t.needsUpdate = true; tex.push(t); const m = new T.Mesh(p.track, new T.MeshStandardMaterial({ map: t, metalness: .55, roughness: .6 })); m.position.x = e * p.x; m.castShadow = true; return m; });
    pot.position.y = .3 + u.size[1]; gun.position.y = u.pot[1] * .5 - .05; pot.add(gun); G.add(hull, pot, ...tr);
    return { G, hull, pot, gun, tr, tex, burn() { hull.material = pot.material = gun.material = burnt; tr.forEach(t => t.material.color.setHex(0x555050)); }, drop() { tex.forEach(t => t.dispose()); tr.forEach(t => t.material.dispose()); } };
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
