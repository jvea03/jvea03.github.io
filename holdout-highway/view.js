// Holdout Highway: draws the road and the base with three.js.
const View = {};
{
  const T = THREE, { Crowd, merge, solid } = M, V = new T.Vector3(), col = c => new T.Color(c).convertSRGBToLinear();
  const coarse = matchMedia('(pointer: coarse)').matches, INFO = { felt: 7, sand: 9, board: 8, stars: 9 };
  let R, cam, post = null, rich = true, W = 1, H = 1, ratio = 1, D = 16, shake = 0, slow = 0, frames = 0;
  const canvas = document.getElementById('view');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  View.init = () => {
    R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.outputEncoding = T.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; post = glow();
    cam = new T.PerspectiveCamera(46, 1, .5, 160); ratio = Math.min(devicePixelRatio || 1, coarse ? 1.6 : 1.75); View.size(); addEventListener('resize', View.size);
  };
  View.size = () => { W = innerWidth; H = innerHeight; R.setPixelRatio(ratio); R.setSize(W, H, false); if (post) post.size(); cam.aspect = W / H; cam.updateProjectionMatrix(); fit(); if (base) { layout(); } if (road) fog(); };
  // Glow and colour, as in Windup Showdown: bright spots are blurred at two sizes and added back, then colours get a little more depth.
  const glow = () => {
    if (!R.capabilities.isWebGL2 || !R.getContext().getExtension('EXT_color_buffer_float')) return null;
    const o = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, main = new T.WebGLMultisampleRenderTarget(4, 4, o), B = [4, 4, 4, 4].map(() => new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }));
    const vs = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }', shade = (fs, un) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u; uniform sampler2D a;' + fs, uniforms: { a: { value: null }, ...un }, depthTest: false, depthWrite: false });
    const pick = shade('uniform vec2 d; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(a, u + d * vec2(float(i / 2) - .5, mod(float(i), 2.) - .5) * 2.).rgb, vec3(6.)); c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.3, 2.3, l), 1.); }', { d: { value: new T.Vector2() } });
    const blur = shade('uniform vec2 d; void main() { vec3 c = texture2D(a, u).rgb * .227; c += (texture2D(a, u + d * 1.385).rgb + texture2D(a, u - d * 1.385).rgb) * .316; c += (texture2D(a, u + d * 3.231).rgb + texture2D(a, u - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { d: { value: new T.Vector2() } });
    const last = shade('uniform sampler2D b, c; void main() { vec3 x = texture2D(a, u).rgb + texture2D(b, u).rgb * .4 + texture2D(c, u).rgb * .45; x = mix(x, .6 + .42 * (1. - exp(-(x - .6) / .42)), step(.6, x)); float g = dot(x, vec3(.2126, .7152, .0722)); x = max(mix(vec3(g), x, 1.1), 0.); vec3 s = mix(x * 12.92, 1.055 * pow(x, vec3(.41666)) - .055, step(.0031308, x)); s = mix(s, s * s * (3. - 2. * s), .16); gl_FragColor = vec4(s, 1.); }', { b: { value: null }, c: { value: null } });
    const stage = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new T.Mesh(new T.PlaneGeometry(2, 2), last); sheet.frustumCulled = false; stage.add(sheet);
    const pass = (m, from, to, x, y) => { sheet.material = m; m.uniforms.a.value = from.texture; if (m.uniforms.d) m.uniforms.d.value.set(x, y); R.setRenderTarget(to); R.render(stage, eye); };
    return {
      size() { const v = R.getDrawingBufferSize(new T.Vector2()); main.setSize(v.x, v.y); B.forEach((r, i) => r.setSize(Math.max(1, v.x >> (i < 2 ? 2 : 4)), Math.max(1, v.y >> (i < 2 ? 2 : 4)))); },
      draw(s) {
        R.setRenderTarget(main); R.render(s, cam); R.shadowMap.autoUpdate = false;
        pass(pick, main, B[0], 1 / main.width, 1 / main.height); pass(blur, B[0], B[1], 1 / B[0].width, 0); pass(blur, B[1], B[0], 0, 1 / B[0].height);
        pass(blur, B[0], B[2], 1 / B[2].width, 0); pass(blur, B[2], B[3], 0, 1 / B[2].height);
        last.uniforms.b.value = B[0].texture; last.uniforms.c.value = B[3].texture; pass(last, main, null); R.shadowMap.autoUpdate = true;
      },
    };
  };
  const paint = s => { if (post && rich) post.draw(s); else R.render(s, cam); };
  // A soft playroom with bright windows, for the tin and brass to reflect.
  const rooms = {}, studio = z => {
    const k = z.night ? 'night' : z.sky; if (rooms[k]) return rooms[k];
    const room = new T.Scene(), add = (g, c, n, x, y, d) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col(c).multiplyScalar(n), side: T.DoubleSide })); m.position.set(x, y, d); room.add(m); }, L = z.night ? 2 : 2.1;
    add(new T.BoxGeometry(20, 12, 20), z.low, z.night ? .42 : .4, 0, 4, 0); add(new T.BoxGeometry(19, .2, 19), z.ground, .35, 0, -1.8, 0); add(new T.BoxGeometry(8, .2, 5), '#ffffff', L, 2, 9.5, 2); add(new T.BoxGeometry(.2, 5, 6), '#ffffff', L, -9.5, 4, -2); add(new T.BoxGeometry(5, 3, .2), z.night ? '#ff8fd0' : '#ffffff', L, 5, 4, 9.5);
    const p = new T.PMREMGenerator(R), t = p.fromScene(room, .03).texture; p.dispose(); room.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); return rooms[k] = t;
  };
  // Drop the glow, then the resolution, if this device cannot keep up.
  View.watch = dt => { frames++; slow += dt; if (frames < 70) return; const a = slow / frames; frames = slow = 0; if (a > .024 && a < .2) if (post && rich) rich = false; else if (ratio > .8) { ratio = Math.max(.75, ratio * .8); View.size(); } };

  const lights = (s, z, span) => {
    s.environment = studio(z);
    s.add(new T.HemisphereLight(z.night ? 0xb4b8ff : 0xffffff, z.night ? 0x5a4a88 : col(z.ground).lerp(new T.Color(0x9a8a70), .5), z.night ? .3 : .16));
    const l = new T.DirectionalLight(col(z.sun), z.night ? .55 : .8); l.position.set(-9, 20, 9); l.castShadow = true; l.shadow.mapSize.setScalar(coarse ? 1024 : 2048); l.shadow.radius = 2; l.shadow.bias = -.002; l.shadow.normalBias = .03;
    Object.assign(l.shadow.camera, { left: -span, right: span, top: span, bottom: -span * .7, near: 1, far: 70 }); s.add(l, l.target); return l;
  };
  const sky = z => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, z.sky); f.addColorStop(.42, z.low); g.fillStyle = f; g.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
  const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(4242);
  const clear = s => { if (!s) return; if (s.background) s.background.dispose(); s.traverse(o => { if (o.shadow && o.shadow.map) o.shadow.map.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.isMesh) { if (!o.geometry.keep) o.geometry.dispose(); if (o.material !== solid && !o.material.keep) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } } }); };

  // Play mats: felt with stitches, sandpit, floorboards, a starry rug or bath water, painted once and scrolled.
  const floor = (kind, c, w, h) => {
    const n = 512, e = document.createElement('canvas'); e.width = e.height = n; const x = e.getContext('2d'), size = INFO[kind] || 12; x.fillStyle = c; x.fillRect(0, 0, n, n);
    const dots = (k, a, r) => { for (let i = 0; i < k; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '40,30,30'},${a})`; x.beginPath(); x.arc(rnd() * n, rnd() * n, r * (.4 + rnd()), 0, 7); x.fill(); } };
    if (kind === 'felt' || kind === 'stars') {
      for (let i = 0; i < 2600; i++) { x.strokeStyle = i % 2 ? 'rgba(255,255,255,.2)' : 'rgba(30,40,30,.09)'; x.lineWidth = 1.2; const a = rnd() * n, b = rnd() * n, t = rnd() * 6.3; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(t) * 11, b + Math.sin(t) * 11); x.stroke(); }
      const at = [[90, 110], [330, 70], [220, 290], [430, 340], [90, 430]]; x.fillStyle = '#fff';
      for (const [k, [a, b]] of at.entries()) if (kind === 'stars') { x.fillStyle = k % 2 ? '#ffd23f' : '#ff9ad0'; x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? 10 : 24, t = i * .6283 + k; x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q); } x.fill(); } else { x.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(a + Math.cos(i * 1.257) * 9, b + Math.sin(i * 1.257) * 9, 6.5, 0, 7); x.fill(); } x.fillStyle = '#ffb71c'; x.beginPath(); x.arc(a, b, 5.5, 0, 7); x.fill(); }
    } else if (kind === 'sand') { dots(3200, .1, 2.2); for (let i = 0; i < 9; i++) { x.strokeStyle = 'rgba(120,70,20,.13)'; x.lineWidth = 7; x.beginPath(); for (let a = 0; a <= n; a += 16) x.lineTo(a, i * 57 + 20 + Math.sin(a / n * 6.2832 * 2 + i) * 9); x.stroke(); } }
    else if (kind === 'board') { for (let i = 0; i < 4; i++) { x.fillStyle = `rgba(90,40,10,${[.02, .16, .08, .2][i]})`; x.fillRect(i * 128, 0, 128, n); for (let k = 0; k < 26; k++) { x.fillStyle = 'rgba(80,35,10,.1)'; x.fillRect(i * 128 + rnd() * 124, 0, 1 + rnd() * 2.5, n); } x.fillStyle = 'rgba(60,25,5,.55)'; x.fillRect(i * 128, 0, 4, n); x.fillRect(i * 128, (i * 211) % n, 128, 4); } }
    else if (kind === 'snow') { dots(500, .05, 9); x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { x.beginPath(); x.arc(rnd() * n, rnd() * n, 1 + rnd() * 2.5, 0, 7); x.fill(); } }
    else { for (let i = 0; i < 46; i++) { x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 3 + rnd() * 3; x.beginPath(); const a = 50 + rnd() * 400, b = 40 + rnd() * 430, w = 16 + rnd() * 30; x.moveTo(a - w, b); x.quadraticCurveTo(a, b - 13, a + w, b); x.stroke(); } }
    const t = new T.CanvasTexture(e); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / size, h / size); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: kind === 'water' ? .16 : kind === 'board' ? .5 : .95 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return { m, t, size };
  };

  // ---------- the road ----------
  let road = null, sim = null;
  const LOOP = 96;
  const fog = () => { road.s.fog.near = D + 24; road.s.fog.far = D + 66; };
  const text = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.minFilter = T.LinearFilter; t.generateMipmaps = false; return { c, g: c.getContext('2d'), t }; };
  const write = (x, s, size, fill, line) => { const { c, g, t } = x; g.font = `400 ${size}px "Saira Stencil One",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const k = Math.min(1, (c.width - 24) / g.measureText(s).width); g.save(); g.translate(c.width / 2, c.height / 2 + size * .05); g.scale(k, k); g.lineJoin = 'round'; g.lineWidth = size * .16; g.strokeStyle = line; g.strokeText(s, 0, 0); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); t.needsUpdate = true; };

  View.stage = (run, zone) => {
    if (road) clear(road.s); sim = run; const z = M.zones[zone], s = new T.Scene(), r = road = { s, z, props: [], gates: new Map(), crates: new Map(), zones: new Map(), men: [], heroes: [], bits: [], flung: [], booms: [], bolts: [], run: 0, boss: null };
    s.background = sky(z); s.fog = new T.Fog(col(z.low), 30, 70); fog(); lights(s, z, 17);
    r.floor = floor(z.water ? 'water' : z.mat, z.ground, 150, 170); const g = r.floor.m; g.position.set(0, z.water ? -4 : -.06, -50); g.receiveShadow = !z.water; s.add(g);
    // the road surface: worn patches, cracks and lane lines, painted once and scrolled
    const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = z.road; x.fillRect(0, 0, 512, 1024);
    // painted wooden track in puzzle pieces, like a play set
    for (let k = 0; k < 260; k++) { x.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; x.fillRect(rnd() * 512, rnd() * 1024, 2 + rnd() * 3, 40 + rnd() * 160); }
    for (let k = 0; k < 16; k++) { x.strokeStyle = 'rgba(255,255,255,.1)'; x.lineWidth = 1.5; x.beginPath(); const a = rnd() * 512, b = rnd() * 1000; x.moveTo(a, b); x.lineTo(a + rnd() * 50 - 25, b + rnd() * 40); x.stroke(); }
    for (const y of [16, 528]) for (const [c, o, w] of [['rgba(255,255,255,.2)', 4, 4], ['rgba(0,0,0,.42)', 0, 5]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(0, y + o); for (const n of [128, 384]) { x.lineTo(n - 20, y + o); x.arc(n, y + o + 26, 32, -2.2, -.94, true); x.lineTo(n + 20, y + o); } x.lineTo(512, y + o); x.stroke(); }
    x.fillStyle = z.line; for (const y of [120, 632]) { x.beginPath(); x.arc(256, y + 8, 8, 3.1416, 0); x.arc(256, y + 252, 8, 0, 3.1416); x.fill(); } x.fillRect(16, 0, 11, 1024); x.fillRect(485, 0, 11, 1024);
    const t = new T.CanvasTexture(c); t.wrapT = T.RepeatWrapping; t.repeat.set(1, 120 / 16); t.encoding = T.sRGBEncoding; t.anisotropy = 4; r.tex = t;
    const m = new T.Mesh(new T.PlaneGeometry(9.6, 120), new T.MeshStandardMaterial({ map: t, roughness: .5 })); m.rotation.x = -Math.PI / 2; m.position.z = -44; m.receiveShadow = true; s.add(m);
    for (const e of [-1, 1]) { const k = new T.Mesh(new T.BoxGeometry(.5, z.water ? 1.4 : .36, 120), new T.MeshStandardMaterial({ color: col(z.edge).multiplyScalar(z.night ? 1.7 : 1), roughness: .4 })); k.position.set(e * 5, z.water ? -.55 : .05, -44); k.receiveShadow = true; s.add(k); }
    for (const [parts, n, out, spread, even] of z.props) {
      const p = new Crowd(merge(parts), n, true); s.add(p.m);
      r.props.push({ p, at: [...Array(n)].map((_, k) => { const side = k % 2 ? 1 : -1; return { side, x: side * (out + rnd() * spread), z: even ? Math.floor(k / 2) / Math.ceil(n / 2) * LOOP + (out > 9 ? rnd() * 4 + n * 2.3 : 0) : rnd() * LOOP, ry: even ? side > 0 ? 0 : Math.PI : rnd() * 6, s: even ? 1 : .8 + rnd() * .45, flat: even && out > 9 }; }) });
    }
    const add = (k, geo, n, sh) => { r[k] = new Crowd(geo, n, sh); s.add(r[k].m); };
    r.guns = HH.GUNS.map((_, k) => { const q = new Crowd(M.soldier(k), 110); s.add(q.m); return q; });
    r.foes = { walker: [0, 1, 2].map(v => new Crowd(M.walker(v), 130)), runner: [new Crowd(M.runner(), 90)], brute: [new Crowd(M.brute(), 24)], spitter: [new Crowd(M.spitter(), 24)], bloater: [new Crowd(M.bloater(), 60)] }; for (const k in r.foes) for (const q of r.foes[k]) s.add(q.m);
    r.team = run.team.map(h => { const q = new Crowd(M.hero(h.id), 1); s.add(q.m); return q; });
    add('goat', M.goat(), 12); add('bomb', M.bomb(), 12); add('crate', M.crate(), 8); add('man', M.soldier(0), 12); r.loot = HH.GUNS.map((_, k) => { const q = new Crowd(M.gun(k), 4); s.add(q.m); return q; });
    add('coin', M.coin(), 4);
    const spark = (n, geo, o, K = T.MeshBasicMaterial) => { const q = new T.InstancedMesh(geo, new K(o), n); q.frustumCulled = false; if (geo.tint) q.setColorAt(0, new T.Color()); q.count = 0; s.add(q); return q; };
    r.shot = spark(420, new T.SphereGeometry(.09, 6, 4), { color: col('#ffd23f').multiplyScalar(2.3) }); r.rocket = spark(80, new T.SphereGeometry(.17, 7, 5), { color: col('#ff8a3a').multiplyScalar(2.6) });
    const dot = new T.CylinderGeometry(.15, .15, .07, 6); dot.tint = 1; r.bit = spark(420, dot, { color: 0xffffff }, T.MeshStandardMaterial); r.bit.material.roughness = .3; r.bit.material.metalness = .35; r.glob = spark(12, new T.SphereGeometry(.4, 9, 7), { color: col('#d8f04a') });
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
  const puff = (x, y, z, n, c, sp = 4, up = 4) => { for (let k = 0; k < n && road.bits.length < 420; k++) { const q = GOO[c] ? k % 3 ? GOO[c] : '#ffc648' : c, a = Math.random() * 6.28, v = sp * (.3 + Math.random() * .7); road.bits.push({ x, y, z, vx: Math.cos(a) * v, vy: up * (.4 + Math.random()), vz: Math.sin(a) * v, t: .35 + Math.random() * .4, all: .75, s: .7 + Math.random(), c: road[q] || (road[q] = col(q)) }); } };
  const GOO = { walker: '#9bd15e', runner: '#c2e265', brute: '#7fb560', spitter: '#e4f07a', bloater: '#cbe86a' };
  const boom = (x, z, r, c = 0xffb347) => { if (road.booms.length > 14) return; const m = new T.Mesh(ballGeo, new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })); m.position.set(x, .6, z); road.s.add(m); road.booms.push({ m, r, t: .32 }); };
  const ballGeo = new T.SphereGeometry(1, 14, 10); ballGeo.keep = 1;

  View.event = e => {
    const r = road, z = -(e.d || 0);
    if (e.k === 'pop' || e.k === 'bite') { const s = e.kind === 'brute' ? 1.9 : 1; puff(e.x, .8 * s, z, s > 1 ? 16 : 5, e.kind); if (r.flung.length < 60) r.flung.push({ f: e.f, x: e.x, y: 0, z, vx: (Math.random() - .5) * 5, vy: 4 + Math.random() * 3, vz: -4 - Math.random() * 5, t: .55 }); if (s > 1) shake = Math.max(shake, .3); }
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
  const gatePost = M.post(); gatePost.keep = 1;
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
    const r = road, S = sim, time = S.t, step = S.state === 'run' && !S.halt; r.run += dt * (step ? 11 : S.state === 'run' ? 0 : 0); r.tex.offset.y = S.dist / 16 % 1; r.floor.t.offset.y = S.dist / r.floor.size % 1;
    for (const { p, at } of r.props) { p.start(); for (const o of at) { const z = 14 - ((o.z + LOOP * 40 - S.dist) % LOOP); p.put(o.x, 0, z, o.s, o.flat ? o.side > 0 ? -1.1 : 1.1 : o.ry); } p.end(); }

    // the squad: everyone jogs to their own spot
    const shown = Math.min(S.n, HH.SHOWN); while (r.men.length > shown) r.men.pop(); while (r.men.length < shown) { const s = HH.SLOTS[r.men.length]; r.men.push({ x: S.x + s[0] * 1.4, z: -s[1] + .5, s: 0, ph: Math.random() * 6 }); }
    for (const q of r.guns) q.start(); const G = r.guns[S.tier], won = S.state === 'won', turn = (S.tx - S.x) * -.12;
    r.men.forEach((m, k) => { const s = HH.SLOTS[k], e = Math.min(1, dt * 14); m.x += (S.x + s[0] - m.x) * e; m.z += (-s[1] - m.z) * e; m.s = Math.min(1, m.s + dt * 5); const hop = won ? Math.abs(Math.sin(time * 7 + m.ph)) * .5 : 0; G.put(m.x, hop, m.z, m.s * (1 + Math.sin(m.s * 3.14) * .5) * .92, won ? Math.PI + Math.sin(time * 3 + m.ph) * .4 : turn, r.run + m.ph, 0, 0, 1, won ? 0 : Math.sin(r.run + m.ph) * .07); });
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
      for (const k of ['l', 'r']) { const q = g[k], s = o.side[k], t = panel(q); if (t !== s.was) { s.was = t; const x = s.t.g, ok = good(q); x.clearRect(0, 0, 256, 160); x.fillStyle = ok ? 'rgba(38,132,226,.78)' : 'rgba(222,58,50,.8)'; x.fillRect(0, 0, 256, 160); x.strokeStyle = '#fff1d0'; x.lineWidth = 12; x.strokeRect(6, 6, 244, 148); x.strokeStyle = ok ? '#1c62b4' : '#a82a22'; x.lineWidth = 3; x.strokeRect(14, 14, 228, 132); write(s.t, t, 104, '#fff', ok ? '#0f4f96' : '#8c1b18'); } const b = 1 + (q.bump || 0) * .6; s.m.scale.set(4.25 * b, 2.6 * b, 1); s.m.material.opacity = g.used ? g.used === k ? 0 : .35 : 1; }
    }
    for (const g of r.gates.keys()) if (!S.gates.includes(g)) drop(r.gates, g);
    r.crate.start(); r.man.start(); r.coin.start(); for (const q of r.loot) q.start();
    for (const c of S.crates) {
      let o = r.crates.get(c); if (!o) { const t = text(256, 128), m = new T.Mesh(plane, new T.MeshBasicMaterial({ map: t.t, transparent: true })); m.scale.set(2.6, 1.3, 1); m.position.set(0, .9, .74); o = { g: new T.Group(), t, was: '' }; o.g.add(m); r.s.add(o.g); r.crates.set(c, o); }
      const v = String(Math.max(1, Math.ceil(c.hp))); if (v !== o.was) { o.was = v; o.t.g.clearRect(0, 0, 256, 128); write(o.t, v, 84, '#fff', '#2b1d2e'); } o.g.position.set(c.x, 0, -c.d); const j = c.hurt > .04 ? (Math.random() - .5) * .08 : 0;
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
    for (const b of r.bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt + (step ? S.speed * dt : 0); b.vy -= 16 * dt; if (b.y < .08) { b.y = .08; b.vy *= -.3; } } r.bits = r.bits.filter(b => b.t > 0); swarm(r.bit, r.bits, b => { tmp.position.set(b.x, b.y, b.z); tmp.rotation.set(b.t * 9 + b.s, 0, b.t * 13); tmp.scale.setScalar(b.s * Math.min(1, b.t * 4)); }); tmp.rotation.set(0, 0, 0);
    for (const b of r.booms) { b.t -= dt; const f = 1 - b.t / .32; b.m.scale.setScalar(b.r * (.3 + f * .8)); b.m.material.opacity = (1 - f) * .75; if (b.t <= 0) { r.s.remove(b.m); b.m.material.dispose(); } } r.booms = r.booms.filter(b => b.t > 0);
    for (const b of r.bolts) if ((b.t -= dt) <= 0) { r.s.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); } r.bolts = r.bolts.filter(b => b.t > 0);
    r.dome.visible = S.shield > 0; if (S.shield > 0) { r.dome.position.set(S.x, 0, 0); r.dome.scale.setScalar(S.R + 1.1 + Math.sin(time * 8) * .05); r.dome.material.opacity = S.shield < 1 ? .28 * Math.abs(Math.sin(S.shield * 12)) : .28; }
    look(S.x, dt); paint(r.s);
  };
  View.spot = (x, y, z) => { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; };
  // Where on the road a mouse points, and how many road units one screen width covers.
  View.aim = px => { const [a] = View.spot(0, 0, 0), [b] = View.spot(1, 0, 0); return (px - a) / (b - a); };
  View.span = () => { const [a] = View.spot(0, 0, 0), [b] = View.spot(1, 0, 0); return 1 / (b - a); };

  // ---------- the base ----------
  let base = null; const IDS = Object.keys(HH.BUILDINGS);
  View.base = levels => {
    if (!base) {
      const z = { ground: '#5fae45', sun: '#fff0cf', sky: '#9fdcf5', low: '#dff3f0' }, s = new T.Scene(); base = { s, b: {}, at: {}, t: 0 }; s.background = sky(z); s.fog = new T.Fog(col('#cfeee6'), 60, 120); base.l = lights(s, z, 16);
      s.add(floor('felt', z.ground, 260, 260).m);
      base.deck = floor('board', '#f0b566', 1, 1); base.yard = base.deck.m; base.yard.position.y = .02; s.add(base.yard);
      base.road = new T.Mesh(new T.PlaneGeometry(4, 80), new T.MeshStandardMaterial({ color: col('#59616f'), roughness: .5 })); base.road.rotation.x = -Math.PI / 2; base.road.position.y = .03; base.road.receiveShadow = true; s.add(base.road);
      base.wall = new Crowd(M.fence(), 90); s.add(base.wall.m);
      base.tree = new Crowd(merge(M.tent.tree('#2f9e4f')), 70); base.pine = new Crowd(merge(M.tent.lolly('#ff8a2f')), 70); s.add(base.tree.m, base.pine.m); base.men = new Crowd(M.soldier(2), 14); s.add(base.men.m); base.hero = {}; layout();
    }
    for (const id of IDS) { const o = base.b[id], l = levels[id]; if (o && o.l === l) continue; const n = o || (base.b[id] = { pop: 0 }); if (n.m) { base.s.remove(n.m); n.m.geometry.dispose(); n.pop = .5; } n.l = l; n.m = new T.Mesh(M.building(id, l), solid); n.m.castShadow = n.m.receiveShadow = true; base.s.add(n.m); }
    layout();
  };
  const layout = () => {
    const up = W / H < .95, cols = up ? 2 : 3, rows = 6 / cols, gx = up ? 6.6 : 7.2, gz = up ? 6.4 : 6.6; base.up = up;
    IDS.forEach((id, k) => { const o = base.b[id]; base.at[id] = [(k % cols - (cols - 1) / 2) * gx, (Math.floor(k / cols) - (rows - 1) / 2) * gz]; if (o) o.m.position.set(base.at[id][0], 0, base.at[id][1]); });
    const hw = cols * gx / 2 + 1, hz = rows * gz / 2 + .9; base.hw = hw; base.hz = hz; base.yard.scale.set(hw * 2, hz * 2, 1); base.deck.t.repeat.set(hw / 4, hz / 4); base.road.position.z = -hz - 39;
    base.wall.start(); const nx = Math.round(hw), nz = Math.round(hz); for (let k = 0; k < nx; k++) { const x = -hw + (k + .5) * hw * 2 / nx; if (Math.abs(x) > 2) base.wall.put(x, 0, -hz, hw / nx); base.wall.put(x, 0, hz, hw / nx); } for (let k = 0; k < nz; k++) { const z = -hz + (k + .5) * hz * 2 / nz; base.wall.put(-hw, 0, z, hz / nz, Math.PI / 2); base.wall.put(hw, 0, z, hz / nz, Math.PI / 2); } base.wall.end();
    let q = 9; const f = () => (q = q * 16807 % 2147483647) / 2147483647; for (const t of [base.tree, base.pine]) { t.start(); for (let k = 0; k < 400 && t.i < 70; k++) { const x = (f() - .5) * 74, z = (f() - .5) * 74; if ((Math.abs(x) > hw + 2 || Math.abs(z) > hz + 2) && Math.abs(x) > 3.6 && z < hz + 6) t.put(x, 0, z, 1 + f() * .7, f() * 6); } t.end(); }
    const S = base.l.shadow.camera, m = Math.max(hw, hz) + 3; Object.assign(S, { left: -m, right: m, top: m, bottom: -m }); S.updateProjectionMatrix();
  };
  View.camp = (dt, padTop, padBottom, padRight = 0) => {
    const b = base; b.t += dt; const free = Math.max(.35, 1 - (padTop + padBottom) / H), t = Math.tan(cam.fov * Math.PI / 360), d = Math.max((b.hw + .3) / (t * cam.aspect * (1 - padRight / W)) + b.hz * .55, (b.hz + 1.6) * .92 / (t * free) + 2), a = .92, off = (padBottom - padTop) / H * t * d, ox = padRight / W * t * cam.aspect * d;
    cam.position.set(ox, Math.sin(a) * d, Math.cos(a) * d + off); cam.lookAt(ox, 0, off);
    for (const id of IDS) { const o = b.b[id]; if (o.pop > 0) { o.pop = Math.max(0, o.pop - dt); const k = 1 + Math.sin((.5 - o.pop) * 12) * o.pop * .5; o.m.scale.set(k, 2 - k, k); } else o.m.scale.set(1, 1, 1); }
    b.men.start(); for (let k = 0; k < 12; k++) { const p = b.t * .045 + k / 12 + (k % 3) * .012, u = (p % 1) * 4, s = Math.floor(u), f = u - s, x = b.hw - .75, z = b.hz - .75, q = [[-x + f * 2 * x, -z, -Math.PI / 2], [x, -z + f * 2 * z, Math.PI], [x - f * 2 * x, z, Math.PI / 2], [-x, z - f * 2 * z, 0]][s]; b.men.put(q[0], 0, q[1], 1, q[2], b.t * 8 + k); } b.men.end(); paint(b.s);
  };
  View.at = id => View.spot(base.at[id][0], .3, base.at[id][1] + 1.9);

  // ---------- portraits ----------
  View.face = geo => {
    const s = new T.Scene(), c = new T.PerspectiveCamera(26, 1, .1, 20), n = 224, t = new T.WebGLRenderTarget(n, n); t.texture.encoding = T.sRGBEncoding; const q = new Crowd(geo, 1); q.start(); q.put(0, 0, 0, 1, Math.PI + .38); q.end(); s.environment = studio({ sky: 'face', low: '#dff3f0', ground: '#c9a070' }); s.add(q.m, new T.HemisphereLight(0xffffff, 0x8a7a66, .25)); const l = new T.DirectionalLight(0xfff0d8, .75); l.position.set(-3, 5, 4); s.add(l);
    c.position.set(0, 1.12, 2.9); c.lookAt(0, .93, 0); R.setRenderTarget(t); R.setClearColor(0, 0); R.clear(); R.render(s, c); const px = new Uint8Array(n * n * 4); R.readRenderTargetPixels(t, 0, 0, n, n, px); R.setRenderTarget(null); t.dispose(); q.g.dispose();
    const o = document.createElement('canvas'); o.width = o.height = n; const x = o.getContext('2d'), d = x.createImageData(n, n); for (let y = 0; y < n; y++) d.data.set(px.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4); x.putImageData(d, 0, 0); return o.toDataURL();
  };
}
