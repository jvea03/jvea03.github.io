// Holdout Highway: draws the road and the base with three.js.
const View = {};
{
  const T = THREE, { Crowd, merge, solid } = M, V = new T.Vector3(), col = c => new T.Color(c).convertSRGBToLinear();
  let R, cam, W = 1, H = 1, ratio = 1, D = 16, shake = 0, slow = 0, frames = 0;
  const canvas = document.getElementById('view');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  View.init = () => {
    R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.outputEncoding = T.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    cam = new T.PerspectiveCamera(46, 1, .5, 160); ratio = Math.min(devicePixelRatio || 1, 2); View.size(); addEventListener('resize', View.size);
  };
  View.size = () => { W = innerWidth; H = innerHeight; R.setPixelRatio(ratio); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); fit(); if (base) { layout(); } if (road) fog(); };
  // Drop the resolution a step if this device cannot keep up.
  View.watch = dt => { frames++; slow += dt; if (frames < 70) return; const a = slow / frames; frames = slow = 0; if (a > .024 && a < .2 && ratio > .8) { ratio = Math.max(.75, ratio * .8); View.size(); } };

  const lights = (s, z, span) => {
    s.add(new T.HemisphereLight(z.night ? 0xb4b8ff : 0xffffff, z.night ? 0x5a4a88 : col(z.ground).lerp(new T.Color(0x9a8a70), .5), z.night ? .95 : .72));
    const l = new T.DirectionalLight(col(z.sun), z.night ? .55 : .85); l.position.set(-9, 20, 9); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; l.shadow.normalBias = .03;
    Object.assign(l.shadow.camera, { left: -span, right: span, top: span, bottom: -span * .7, near: 1, far: 70 }); s.add(l, l.target); return l;
  };
  const sky = z => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, z.sky); f.addColorStop(.42, z.low); g.fillStyle = f; g.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
  const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(4242);
  const clear = s => { if (!s) return; if (s.background) s.background.dispose(); s.traverse(o => { if (o.shadow && o.shadow.map) o.shadow.map.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.isMesh) { if (!o.geometry.keep) o.geometry.dispose(); if (o.material !== solid && !o.material.keep) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } } }); };

  // ---------- the road ----------
  let road = null, sim = null;
  const LOOP = 96;
  const fog = () => { road.s.fog.near = D + 24; road.s.fog.far = D + 66; };
  const text = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.minFilter = T.LinearFilter; t.generateMipmaps = false; return { c, g: c.getContext('2d'), t }; };
  const write = (x, s, size, fill, line) => { const { c, g, t } = x; g.font = `400 ${size}px "Saira Stencil One",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const k = Math.min(1, (c.width - 24) / g.measureText(s).width); g.save(); g.translate(c.width / 2, c.height / 2 + size * .05); g.scale(k, k); g.lineJoin = 'round'; g.lineWidth = size * .16; g.strokeStyle = line; g.strokeText(s, 0, 0); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); t.needsUpdate = true; };

  View.stage = (run, zone) => {
    if (road) clear(road.s); sim = run; const z = M.zones[zone], s = new T.Scene(), r = road = { s, z, props: [], gates: new Map(), crates: new Map(), zones: new Map(), men: [], heroes: [], bits: [], flung: [], booms: [], bolts: [], run: 0, boss: null };
    s.background = sky(z); s.fog = new T.Fog(col(z.low), 30, 70); fog(); lights(s, z, 17);
    const g = new T.Mesh(new T.PlaneGeometry(150, 170), new T.MeshLambertMaterial({ color: col(z.ground) })); g.rotation.x = -Math.PI / 2; g.position.set(0, z.water ? -4 : -.06, -50); g.receiveShadow = !z.water; s.add(g);
    // the road surface: worn patches, cracks and lane lines, painted once and scrolled
    const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = z.road; x.fillRect(0, 0, 512, 1024);
    for (let k = 0; k < 900; k++) { x.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; x.fillRect(rnd() * 512, rnd() * 1024, 3 + rnd() * 5, 3 + rnd() * 5); }
    for (let k = 0; k < 7; k++) { x.fillStyle = 'rgba(0,0,0,.07)'; const w = 50 + rnd() * 90; x.fillRect(rnd() * 420, rnd() * 900, w, 40 + rnd() * 70); x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 3; x.beginPath(); let a = rnd() * 512, b = rnd() * 900; x.moveTo(a, b); for (let j = 0; j < 6; j++) x.lineTo(a += rnd() * 40 - 20, b += rnd() * 26); x.stroke(); }
    x.fillStyle = z.line; x.globalAlpha = .85; for (const y of [60, 572]) x.fillRect(249, y, 14, 260); x.fillRect(16, 0, 9, 1024); x.fillRect(487, 0, 9, 1024); x.globalAlpha = 1;
    const t = new T.CanvasTexture(c); t.wrapT = T.RepeatWrapping; t.repeat.set(1, 120 / 16); t.encoding = T.sRGBEncoding; t.anisotropy = 4; r.tex = t;
    const m = new T.Mesh(new T.PlaneGeometry(9.6, 120), new T.MeshLambertMaterial({ map: t })); m.rotation.x = -Math.PI / 2; m.position.z = -44; m.receiveShadow = true; s.add(m);
    for (const e of [-1, 1]) { const k = new T.Mesh(new T.BoxGeometry(.5, z.water ? 1.4 : .3, 120), new T.MeshLambertMaterial({ color: col(z.edge) })); k.position.set(e * 5, z.water ? -.55 : .05, -44); k.receiveShadow = true; s.add(k); }
    for (const [parts, n, out, spread, even] of z.props) {
      const p = new Crowd(merge(parts), n, true); s.add(p.m);
      r.props.push({ p, at: [...Array(n)].map((_, k) => { const side = k % 2 ? 1 : -1; return { side, x: side * (out + rnd() * spread), z: even ? Math.floor(k / 2) / Math.ceil(n / 2) * LOOP + (out > 9 ? rnd() * 4 + n * 2.3 : 0) : rnd() * LOOP, ry: even ? side > 0 ? 0 : Math.PI : rnd() * 6, s: even ? 1 : .8 + rnd() * .45, flat: even && out > 9 }; }) });
    }
    const add = (k, geo, n, sh) => { r[k] = new Crowd(geo, n, sh); s.add(r[k].m); };
    r.guns = HH.GUNS.map((_, k) => { const q = new Crowd(M.soldier(k), 110); s.add(q.m); return q; });
    r.foes = { walker: [0, 1, 2].map(v => new Crowd(M.walker(v), 130)), runner: [new Crowd(M.runner(), 90)], brute: [new Crowd(M.brute(), 24)], spitter: [new Crowd(M.spitter(), 24)], bloater: [new Crowd(M.bloater(), 60)] }; for (const k in r.foes) for (const q of r.foes[k]) s.add(q.m);
    r.team = run.team.map(h => { const q = new Crowd(M.hero(h.id), 1); s.add(q.m); return q; });
    add('goat', M.goat(), 12); add('bomb', M.bomb(), 12); add('crate', M.crate(), 8); add('man', M.soldier(0), 12); r.loot = HH.GUNS.map((_, k) => { const q = new Crowd(M.gun(k), 4); s.add(q.m); return q; });
    add('coin', merge([[M.shapes.cyl(.5, .5, .14, 16), '#f3c53a', [0, 0, 0], [1.57, 0, 0]], [M.shapes.cyl(.34, .34, .18, 16), '#d99a2b', [0, 0, 0], [1.57, 0, 0]]]), 4);
    const spark = (n, geo, o) => { const q = new T.InstancedMesh(geo, new T.MeshBasicMaterial(o), n); q.frustumCulled = false; if (geo.tint) q.setColorAt(0, new T.Color()); q.count = 0; s.add(q); return q; };
    r.shot = spark(420, new T.SphereGeometry(.09, 6, 4), { color: 0xffe45c }); r.rocket = spark(80, new T.SphereGeometry(.17, 7, 5), { color: 0xff8a3a });
    const dot = new T.SphereGeometry(.14, 6, 4); dot.tint = 1; r.bit = spark(420, dot, { color: 0xffffff }); r.glob = spark(12, new T.SphereGeometry(.4, 9, 7), { color: col('#d8f04a') });
    r.dome = new T.Mesh(new T.SphereGeometry(1, 20, 12, 0, 6.3, 0, 1.57), new T.MeshBasicMaterial({ color: col('#7fd0ff'), transparent: true, opacity: .28, depthWrite: false })); r.dome.visible = false; s.add(r.dome);
    look(0, 0, true);
  };
  let cx = 0;
  // The road camera: as close as it can be while the whole road fits across the screen beside the squad.
  const aimCam = (x, q = 0) => { cam.position.set(x + (Math.random() - .5) * q, D * .66 + (Math.random() - .5) * q, D * .62); cam.lookAt(x, 0, -D * .42 - 1); };
  const fit = () => { for (D = 14; D < 40; D += .5) { aimCam(0); cam.updateMatrixWorld(); V.set(5, 0, 1.2).project(cam); if (V.x < 1) break; } };
  const look = (x, dt, now) => {
    cx = now ? x : cx + (x - cx) * Math.min(1, dt * 5); const q = shake * (calm ? 0 : 1); shake = Math.max(0, shake - dt * 2.4); aimCam(cx * .22, q);
  };
  const puff = (x, y, z, n, c, sp = 4, up = 4) => { for (let k = 0; k < n && road.bits.length < 420; k++) { const a = Math.random() * 6.28, v = sp * (.3 + Math.random() * .7); road.bits.push({ x, y, z, vx: Math.cos(a) * v, vy: up * (.4 + Math.random()), vz: Math.sin(a) * v, t: .35 + Math.random() * .4, all: .75, s: .7 + Math.random(), c: road[c] || (road[c] = col(c)) }); } };
  const GOO = { walker: '#9bd15e', runner: '#c2e265', brute: '#7fb560', spitter: '#e4f07a', bloater: '#cbe86a' };
  const boom = (x, z, r, c = 0xffb347) => { if (road.booms.length > 14) return; const m = new T.Mesh(ballGeo, new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })); m.position.set(x, .6, z); road.s.add(m); road.booms.push({ m, r, t: .32 }); };
  const ballGeo = new T.SphereGeometry(1, 14, 10); ballGeo.keep = 1;

  View.event = e => {
    const r = road, z = -(e.d || 0);
    if (e.k === 'pop' || e.k === 'bite') { const s = e.kind === 'brute' ? 1.9 : 1; puff(e.x, .8 * s, z, s > 1 ? 16 : 5, GOO[e.kind]); if (r.flung.length < 60) r.flung.push({ f: e.f, x: e.x, y: 0, z, vx: (Math.random() - .5) * 5, vy: 4 + Math.random() * 3, vz: -4 - Math.random() * 5, t: .55 }); if (s > 1) shake = Math.max(shake, .3); }
    if (e.k === 'tick' && Math.random() < .35) puff(e.x, 1, z, 1, '#ffe9a0', 3, 3);
    if (e.k === 'boom') { boom(e.x, z, e.r, e.goo ? 0xb8e04a : 0xffa53a); if (e.big) { shake = Math.max(shake, .5); puff(e.x, .5, z, 14, '#ffcf6a', 7, 7); } }
    if (e.k === 'fall') { for (let k = 0; k < Math.min(8, e.c); k++) { const m = r.men.pop(); if (m) r.flung.push({ me: 1, x: m.x, y: 0, z: m.z, vx: (Math.random() - .5) * 7, vy: 5 + Math.random() * 3, vz: 3 + Math.random() * 4, t: .7 }); } shake = Math.max(shake, Math.min(.5, e.c / 20)); }
    if (e.k === 'crack') { puff(e.x, 1, z, 26, '#c98a4c', 6, 6); shake = Math.max(shake, .25); } if (e.k === 'crash') { puff(e.x, 1, z, 26, '#8a5529', 6, 6); shake = .5; }
    if (e.k === 'gate') puff(sim.x, .8, 0, 22, e.by >= 0 ? '#7fd0ff' : '#ff7a6a', 5, 5);
    if (e.k === 'land') { if (e.w) { for (let k = 0; k < 5; k++) puff(e.x + (Math.random() - .5) * e.w, .3, -k * 4 + 3, 5, '#ffd9a0', 4, 5); } else boom(e.x, -e.d, e.r, e.glob ? 0xd8f04a : 0xffc27a); shake = Math.max(shake, .4); }
    if (e.k === 'bossDown') { puff(e.x, 2, z, 90, '#ffd24a', 10, 11); puff(e.x, 2, z, 60, '#9bd15e', 8, 9); boom(e.x, z, 5); shake = 1; }
    if (e.k === 'bolt') for (const p of e.to) { const pts = []; let x = p.x + (Math.random() - .5) * 4; for (let y = 14; y >= 0; y -= 2) { pts.push(new T.Vector3(y ? x + (Math.random() - .5) * 1.4 : p.x, y, -p.d)); x += (p.x - x) * .25; } const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', 0), 14, .09, 4), m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xc9f3ff })); r.s.add(m); r.bolts.push({ m, t: .28 }); puff(p.x, .6, -p.d, 5, '#c9f3ff', 5, 5); }
    if (e.k === 'gain') puff(sim.x, .8, 0, 20, '#ffe27a', 5, 6);
  };

  const panel = q => q.op === 'x' ? '×' + q.v : q.op === '/' ? '÷' + q.v : (q.v >= 0 ? '+' : '−') + Math.abs(q.v), good = q => q.op === 'x' || q.op === '+' && q.v >= 0;
  const gatePost = merge([[M.shapes.box(.24, 2.9, .3), '#f1e4c6', [0, 1.45, 0]], [M.shapes.ball(.22, 8), '#ff7a2f', [0, 2.95, 0]]]); gatePost.keep = 1;
  const plane = new T.PlaneGeometry(1, 1); plane.keep = 1; const disc = new T.CircleGeometry(1, 28); disc.keep = 1;
  const newGate = g => {
    const o = { g: new T.Group(), side: {} };
    for (const [k, x] of [['l', -2.27], ['r', 2.27]]) { const t = text(256, 160), m = new T.Mesh(plane, new T.MeshBasicMaterial({ map: t.t, transparent: true, depthWrite: false })); m.scale.set(4.25, 2.6, 1); m.position.set(x, 1.45, 0); o.g.add(m); o.side[k] = { t, m, was: '' }; }
    for (const x of [-4.5, 0, 4.5]) { const p = new T.Mesh(gatePost, solid); p.position.x = x; p.castShadow = true; o.g.add(p); } road.s.add(o.g); return o;
  };
  const drop = (map, k) => { const o = map.get(k); road.s.remove(o.g); clear(o.g); map.delete(k); };
  const tmp = new T.Object3D();
  const swarm = (m, list, f) => { let i = 0; const max = m.instanceMatrix.count; for (const e of list) { if (i >= max) break; f(e); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); if (m.instanceColor) m.setColorAt(i, e.c); i++; } m.count = i; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };

  View.road = (dt, moving) => {
    const r = road, S = sim, time = S.t, step = S.state === 'run' && !S.halt; r.run += dt * (step ? 11 : S.state === 'run' ? 0 : 0); r.tex.offset.y = S.dist / 16 % 1;
    for (const { p, at } of r.props) { p.start(); for (const o of at) { const z = 14 - ((o.z + LOOP * 40 - S.dist) % LOOP); p.put(o.x, 0, z, o.s, o.flat ? o.side > 0 ? -1.1 : 1.1 : o.ry); } p.end(); }

    // the squad: everyone jogs to their own spot
    const shown = Math.min(S.n, HH.SHOWN); while (r.men.length > shown) r.men.pop(); while (r.men.length < shown) { const s = HH.SLOTS[r.men.length]; r.men.push({ x: S.x + s[0] * 1.4, z: -s[1] + .5, s: 0, ph: Math.random() * 6 }); }
    for (const q of r.guns) q.start(); const G = r.guns[S.tier], won = S.state === 'won', turn = (S.tx - S.x) * -.12;
    r.men.forEach((m, k) => { const s = HH.SLOTS[k], e = Math.min(1, dt * 14); m.x += (S.x + s[0] - m.x) * e; m.z += (-s[1] - m.z) * e; m.s = Math.min(1, m.s + dt * 5); const hop = won ? Math.abs(Math.sin(time * 7 + m.ph)) * .5 : 0; G.put(m.x, hop, m.z, m.s * (1 + Math.sin(m.s * 3.14) * .5) * .92, won ? Math.PI + Math.sin(time * 3 + m.ph) * .4 : turn, r.run + m.ph, 0); });
    r.team.forEach((q, k) => { q.start(); const side = k ? 1 : -1, x = Math.max(-4.6, Math.min(4.6, S.x + side * (S.R + .5))); const h = r.heroes[k] || (r.heroes[k] = { x }); h.x += (x - h.x) * Math.min(1, dt * 12); if (S.state !== 'lost') q.put(h.x, won ? Math.abs(Math.sin(time * 6 + k)) * .6 : 0, -.3, 1.4, won ? Math.PI : turn, r.run * .8 + k); q.end(); });

    for (const k in r.foes) for (const q of r.foes[k]) q.start();
    const cold = S.frozen > 0;
    for (const f of S.foes) { const q = r.foes[f.kind], s = f.kind === 'brute' ? 1.9 : f.kind === 'bloater' ? 1.25 : 1; q[f.id % q.length].put(f.x, 0, -f.d, s, Math.PI + Math.sin(f.ph * .5) * .15, f.ph, f.hurt > .04 ? .55 : cold ? .35 : 0, 0, 1, Math.sin(f.ph) * .07); }
    for (const c of r.flung) { c.t -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.vy -= 18 * dt; const s = Math.min(1, c.t * 4); if (c.me) G.put(c.x, Math.max(0, c.y), c.z, s, c.t * 8, 0, 0, c.t * 9); else { const q = r.foes[c.f.kind]; q[c.f.id % q.length].put(c.x, Math.max(.1, c.y), c.z, s * (c.f.kind === 'brute' ? 1.9 : 1), Math.PI, 0, .25, c.t * 10); } }
    r.flung = r.flung.filter(c => c.t > 0); for (const k in r.foes) for (const q of r.foes[k]) q.end(); for (const q of r.guns) q.end();

    const B = S.boss; if (B && r.bossOf !== B) { if (r.boss) { r.s.remove(r.boss.m); r.boss.m.dispose(); r.boss.g.dispose(); } r.boss = new Crowd(M.boss(B.big ? B.z : 6), 1); r.s.add(r.boss.m); r.bossOf = B; }
    if (r.boss) { r.boss.start(); if (B && !B.dead) { const s = B.big ? 3.7 : 2.5, p = B.pt, jump = B.pose === 'slam' && p < .7 ? Math.sin(Math.min(1, (.7 - p) / .7) * 3.14) * 3 : 0, lean = B.pose === 'charge' || B.pose === 'half' ? -.25 : B.pose === 'spit' || B.pose === 'call' ? .25 : 0; r.boss.put(B.x, jump, -B.d, s, Math.PI + (B.pose === 'half' ? Math.sin(p * 14) * .5 : 0), cold ? 0 : time * (B.pose === 'charge' ? 16 : 5), B.hurt > .05 ? .22 : cold ? .4 : 0, lean, 1 + (jump ? 0 : Math.sin(time * 4) * .025)); } r.boss.end(); }

    for (const g of S.gates) {
      const o = r.gates.get(g) || (r.gates.set(g, newGate(g)), r.gates.get(g)); o.g.position.z = -g.d;
      for (const k of ['l', 'r']) { const q = g[k], s = o.side[k], t = panel(q); if (t !== s.was) { s.was = t; const x = s.t.g, ok = good(q); x.clearRect(0, 0, 256, 160); x.fillStyle = ok ? 'rgba(38,132,226,.78)' : 'rgba(222,58,50,.8)'; x.fillRect(0, 0, 256, 160); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(0, 0, 256, 12); write(s.t, t, 104, '#fff', ok ? '#0f4f96' : '#8c1b18'); } const b = 1 + (q.bump || 0) * .6; s.m.scale.set(4.25 * b, 2.6 * b, 1); s.m.material.opacity = g.used ? g.used === k ? 0 : .35 : 1; }
    }
    for (const g of r.gates.keys()) if (!S.gates.includes(g)) drop(r.gates, g);
    r.crate.start(); r.man.start(); r.coin.start(); for (const q of r.loot) q.start();
    for (const c of S.crates) {
      let o = r.crates.get(c); if (!o) { const t = text(256, 128), m = new T.Mesh(plane, new T.MeshBasicMaterial({ map: t.t, transparent: true })); m.scale.set(2.6, 1.3, 1); m.position.set(0, .9, .74); o = { g: new T.Group(), t, was: '' }; o.g.add(m); r.s.add(o.g); r.crates.set(c, o); }
      const v = String(Math.max(1, Math.ceil(c.hp))); if (v !== o.was) { o.was = v; o.t.g.clearRect(0, 0, 256, 128); write(o.t, v, 84, '#fff', '#5b3214'); } o.g.position.set(c.x, 0, -c.d); const j = c.hurt > .04 ? (Math.random() - .5) * .08 : 0;
      r.crate.put(c.x + j, 0, -c.d, 1, 0, 0, c.hurt > .06 ? .2 : 0); const y = 2.5 + Math.sin(time * 3) * .12;
      if (c.what === 'gun') r.loot[Math.min(5, S.tier + 1)].put(c.x, y, -c.d, 1.35, time * 1.6); else if (c.what === 'men') for (const x of [-.75, 0, .75]) r.man.put(c.x + x, 1.75, -c.d, 1, Math.PI, 0); else r.coin.put(c.x, y, -c.d, 1.2, time * 2);
    }
    r.crate.end(); r.man.end(); r.coin.end(); for (const q of r.loot) q.end(); for (const c of r.crates.keys()) if (!S.crates.includes(c)) drop(r.crates, c);

    for (const z of S.zones) {
      let o = r.zones.get(z); if (!o) { o = { g: new T.Group() }; const mk = a => { const m = new T.Mesh(z.w ? plane : disc, new T.MeshBasicMaterial({ color: col('#ff3b2e'), transparent: true, opacity: a, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(z.x, .05, z.w ? -10 : -z.d); o.g.add(m); return m; }; o.a = mk(.32); o.b = mk(.5); r.s.add(o.g); r.zones.set(z, o); }
      const f = Math.min(1, 1 - z.t / z.all); if (z.w) { o.a.scale.set(z.w, 28, 1); o.b.scale.set(z.w * f, 28, 1); } else { o.a.scale.setScalar(z.r); o.b.scale.setScalar(z.r * f); }
    }
    for (const z of r.zones.keys()) if (!S.zones.includes(z)) drop(r.zones, z);
    swarm(r.glob, S.zones.filter(z => z.glob), z => { const f = 1 - z.t / z.all, a = z.from; tmp.position.set(a.x + (z.x - a.x) * f, 1.5 + Math.sin(f * 3.14) * 5 - f * 1.2, -(a.d + (z.d - a.d) * f)); tmp.scale.setScalar(1); });

    tmp.rotation.set(0, 0, 0); const rocket = HH.GUNS[S.tier].boom;
    swarm(r.shot, rocket ? [] : S.shots, s => { tmp.position.set(s.x, .72, -s.d); tmp.scale.set(1, 1, 4.5); }); swarm(r.rocket, rocket ? S.shots : [], s => { tmp.position.set(s.x, .8, -s.d); tmp.scale.set(1, 1, 2.4); });
    r.goat.start(); for (const g of S.goats) r.goat.put(g.x, Math.abs(Math.sin(g.d * .9)) * .4, -g.d, 1.25, 0, g.d * 2); r.goat.end();
    r.bomb.start(); for (const b of S.bombs) if (b.t < .8) r.bomb.put(b.x, b.t * 20, -b.d, 1.2, 0, 0, 0, Math.PI); r.bomb.end();
    for (const b of r.bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt + (step ? S.speed * dt : 0); b.vy -= 16 * dt; if (b.y < .08) { b.y = .08; b.vy *= -.3; } } r.bits = r.bits.filter(b => b.t > 0); swarm(r.bit, r.bits, b => { tmp.position.set(b.x, b.y, b.z); tmp.scale.setScalar(b.s * Math.min(1, b.t * 4)); });
    for (const b of r.booms) { b.t -= dt; const f = 1 - b.t / .32; b.m.scale.setScalar(b.r * (.3 + f * .8)); b.m.material.opacity = (1 - f) * .75; if (b.t <= 0) { r.s.remove(b.m); b.m.material.dispose(); } } r.booms = r.booms.filter(b => b.t > 0);
    for (const b of r.bolts) if ((b.t -= dt) <= 0) { r.s.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); } r.bolts = r.bolts.filter(b => b.t > 0);
    r.dome.visible = S.shield > 0; if (S.shield > 0) { r.dome.position.set(S.x, 0, 0); r.dome.scale.setScalar(S.R + 1.1 + Math.sin(time * 8) * .05); r.dome.material.opacity = S.shield < 1 ? .28 * Math.abs(Math.sin(S.shield * 12)) : .28; }
    look(S.x, dt); R.render(r.s, cam);
  };
  View.spot = (x, y, z) => { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; };
  // Where on the road a mouse points, and how many road units one screen width covers.
  View.aim = px => { const [a] = View.spot(0, 0, 0), [b] = View.spot(1, 0, 0); return (px - a) / (b - a); };
  View.span = () => { const [a] = View.spot(0, 0, 0), [b] = View.spot(1, 0, 0); return 1 / (b - a); };

  // ---------- the base ----------
  let base = null; const IDS = Object.keys(HH.BUILDINGS);
  View.base = levels => {
    if (!base) {
      const z = { ground: '#8fbf5e', sun: '#fff0cf', sky: '#9fdcf5', low: '#dff3f0' }, s = new T.Scene(); base = { s, b: {}, at: {}, t: 0 }; s.background = sky(z); s.fog = new T.Fog(col('#cfeee6'), 60, 120); base.l = lights(s, z, 16);
      const g = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshLambertMaterial({ color: col(z.ground) })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; s.add(g);
      base.yard = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({ color: col('#dcc48d') })); base.yard.rotation.x = -Math.PI / 2; base.yard.position.y = .02; base.yard.receiveShadow = true; s.add(base.yard);
      base.road = new T.Mesh(new T.PlaneGeometry(4, 80), new T.MeshLambertMaterial({ color: col('#77808a') })); base.road.rotation.x = -Math.PI / 2; base.road.position.y = .03; base.road.receiveShadow = true; s.add(base.road);
      base.wall = new Crowd(merge([[M.shapes.box(2.05, 1.3, .4, .1), '#b9793f', [0, .65, 0]], [M.shapes.box(2.1, .2, .5, .2), '#8a5529', [0, 1.3, 0]], ...[-.7, 0, .7].map(x => [M.shapes.cyl(0, .16, .5, 6), '#8a5529', [x, 1.6, 0]])]), 90); s.add(base.wall.m);
      base.tree = new Crowd(merge(M.tent.tree('#5f9f45')), 70); base.pine = new Crowd(merge(M.tent.tree('#7fb04a')), 70); s.add(base.tree.m, base.pine.m); base.men = new Crowd(M.soldier(2), 14); s.add(base.men.m); base.hero = {}; layout();
    }
    for (const id of IDS) { const o = base.b[id], l = levels[id]; if (o && o.l === l) continue; const n = o || (base.b[id] = { pop: 0 }); if (n.m) { base.s.remove(n.m); n.m.geometry.dispose(); n.pop = .5; } n.l = l; n.m = new T.Mesh(M.building(id, l), solid); n.m.castShadow = n.m.receiveShadow = true; base.s.add(n.m); }
    layout();
  };
  const layout = () => {
    const up = W / H < .95, cols = up ? 2 : 3, rows = 6 / cols, gx = up ? 6.6 : 7.2, gz = up ? 6.4 : 6.6; base.up = up;
    IDS.forEach((id, k) => { const o = base.b[id]; base.at[id] = [(k % cols - (cols - 1) / 2) * gx, (Math.floor(k / cols) - (rows - 1) / 2) * gz]; if (o) o.m.position.set(base.at[id][0], 0, base.at[id][1]); });
    const hw = cols * gx / 2 + 1, hz = rows * gz / 2 + .9; base.hw = hw; base.hz = hz; base.yard.scale.set(hw * 2, hz * 2, 1); base.road.position.z = -hz - 39;
    base.wall.start(); const nx = Math.round(hw), nz = Math.round(hz); for (let k = 0; k < nx; k++) { const x = -hw + (k + .5) * hw * 2 / nx; if (Math.abs(x) > 2) base.wall.put(x, 0, -hz, hw / nx); base.wall.put(x, 0, hz, hw / nx); } for (let k = 0; k < nz; k++) { const z = -hz + (k + .5) * hz * 2 / nz; base.wall.put(-hw, 0, z, hz / nz, Math.PI / 2); base.wall.put(hw, 0, z, hz / nz, Math.PI / 2); } base.wall.end();
    let q = 9; const f = () => (q = q * 16807 % 2147483647) / 2147483647; for (const t of [base.tree, base.pine]) { t.start(); for (let k = 0; k < 400 && t.i < 70; k++) { const x = (f() - .5) * 74, z = (f() - .5) * 74; if ((Math.abs(x) > hw + 2 || Math.abs(z) > hz + 2) && Math.abs(x) > 3.6 && z < hz + 6) t.put(x, 0, z, 1 + f() * .7, f() * 6); } t.end(); }
    const S = base.l.shadow.camera, m = Math.max(hw, hz) + 3; Object.assign(S, { left: -m, right: m, top: m, bottom: -m }); S.updateProjectionMatrix();
  };
  View.camp = (dt, padTop, padBottom, padRight = 0) => {
    const b = base; b.t += dt; const free = Math.max(.35, 1 - (padTop + padBottom) / H), t = Math.tan(cam.fov * Math.PI / 360), d = Math.max((b.hw + .3) / (t * cam.aspect * (1 - padRight / W)) + b.hz * .55, (b.hz + 1.6) * .92 / (t * free) + 2), a = .92, off = (padBottom - padTop) / H * t * d, ox = padRight / W * t * cam.aspect * d;
    cam.position.set(ox, Math.sin(a) * d, Math.cos(a) * d + off); cam.lookAt(ox, 0, off);
    for (const id of IDS) { const o = b.b[id]; if (o.pop > 0) { o.pop = Math.max(0, o.pop - dt); const k = 1 + Math.sin((.5 - o.pop) * 12) * o.pop * .5; o.m.scale.set(k, 2 - k, k); } else o.m.scale.set(1, 1, 1); }
    b.men.start(); for (let k = 0; k < 12; k++) { const p = b.t * .045 + k / 12 + (k % 3) * .012, u = (p % 1) * 4, s = Math.floor(u), f = u - s, x = b.hw - .75, z = b.hz - .75, q = [[-x + f * 2 * x, -z, -Math.PI / 2], [x, -z + f * 2 * z, Math.PI], [x - f * 2 * x, z, Math.PI / 2], [-x, z - f * 2 * z, 0]][s]; b.men.put(q[0], 0, q[1], 1, q[2], b.t * 8 + k); } b.men.end(); R.render(b.s, cam);
  };
  View.at = id => View.spot(base.at[id][0], .3, base.at[id][1] + 1.9);

  // ---------- portraits ----------
  View.face = geo => {
    const s = new T.Scene(), c = new T.PerspectiveCamera(26, 1, .1, 20), n = 224, t = new T.WebGLRenderTarget(n, n); t.texture.encoding = T.sRGBEncoding; const q = new Crowd(geo, 1); q.start(); q.put(0, 0, 0, 1, Math.PI + .38); q.end(); s.add(q.m, new T.HemisphereLight(0xffffff, 0x8a7a66, .8)); const l = new T.DirectionalLight(0xfff0d8, .9); l.position.set(-3, 5, 4); s.add(l);
    c.position.set(0, 1.12, 2.9); c.lookAt(0, .93, 0); R.setRenderTarget(t); R.setClearColor(0, 0); R.clear(); R.render(s, c); const px = new Uint8Array(n * n * 4); R.readRenderTargetPixels(t, 0, 0, n, n, px); R.setRenderTarget(null); t.dispose(); q.g.dispose();
    const o = document.createElement('canvas'); o.width = o.height = n; const x = o.getContext('2d'), d = x.createImageData(n, n); for (let y = 0; y < n; y++) d.data.set(px.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4); x.putImageData(d, 0, 0); return o.toDataURL();
  };
}
