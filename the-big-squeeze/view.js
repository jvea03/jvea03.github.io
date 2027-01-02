// Draws The Big Squeeze in 3D from what sim.js says. Positions come in sim steps; U of them make one unit here.
const VIEW = (() => {
  const T = THREE, U = 40, INK = '#2b1b3d', calm = matchMedia('(prefers-reduced-motion:reduce)');
  let gl, scene, cam, sun, sky, over, g, W = 1, H = 1, dpr = 1, time = 0, shake = 0, mode = '', world, yardWorld, hold = 0, sideX = 0, sideY = 0;
  let low = 0, lag = 0, lagT = 0, was = 0;   // on a slow machine, first draw fewer pixels, then leave out the ink lines
  const eye = { yaw: 0, zoom: 1, x: 12, z: 10, auto: true }, ray = new T.Raycaster(), flat = new T.Plane(new T.Vector3(0, 1, 0), 0), v3 = new T.Vector3(), v2 = new T.Vector2();
  const col = MODEL.tint, folkCfg = {};

  // ---------- setting up ----------
  function init(canvas, overlay) {
    gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.outputEncoding = T.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; over = overlay; g = over.getContext('2d');
    scene = new T.Scene(); scene.fog = new T.Fog(0xffffff, 38, 80); cam = new T.PerspectiveCamera(38, 1, .5, 140); sky = new T.HemisphereLight(0xffffff, 0x88aa66, .62); sun = new T.DirectionalLight(0xfff1d0, .78); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 70 }); scene.add(sky, sun, sun.target);
    yardWorld = makeYard(); drops = pool(420, new T.SphereGeometry(1, 8, 6)); shots = pool(640, new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial()); glow = pool(420, new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false }));
    flames = pool(200, new T.ConeGeometry(1, 1, 7), new T.MeshBasicMaterial());
    const blob = new T.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, r = .8 + Math.sin(a * 5) * .13 + Math.sin(a * 3 + 1) * .1; blob[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } splats = pool(90, new T.ShapeGeometry(blob).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ transparent: true, opacity: .8, depthWrite: false })); splats.receiveShadow = true;
    lamp = new T.PointLight(0xffc860, 0, 9, 1.6); scene.add(lamp); size();
  }
  function size() { W = innerWidth; H = innerHeight; dpr = Math.min(low > 0 ? 1 : matchMedia('(pointer:coarse)').matches ? 1.6 : 2, devicePixelRatio || 1); gl.setPixelRatio(dpr); gl.setSize(W, H, false); over.width = W * dpr; over.height = H * dpr; }
  function paint(w, h, f, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); document.fonts?.load('40px Limelight').then(() => { f(c.getContext('2d')); t.needsUpdate = true; }, () => {}); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; }
  function ground(w, d, x, z, y, m) { const p = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); p.position.set(x, y, z); p.receiveShadow = true; return p; }
  const plain = c => new T.MeshLambertMaterial({ color: col(c) });
  function pool(n, geo, mat = new T.MeshLambertMaterial({ emissive: 0x333333 })) { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.setColorAt(0, col('#ffffff')); m.count = 0; scene.add(m); return m; }
  const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), S3 = new T.Vector3(), colors = {}, tone = c => colors[c] ||= col(c); let drops, shots, glow, splats, flames, lamp;
  const stamp = (p, x, y, z, a, b, r, c) => { if (p.count >= p.instanceMatrix.count) return; Q4.setFromAxisAngle(v3.set(0, 1, 0), r); M4.compose(v3.set(x, y, z), Q4, S3.set(a, a, b)); p.setMatrixAt(p.count, M4); p.setColorAt(p.count, tone(c)); p.count++; };

  // ---------- the yard ----------
  function makeYard() {
    const w = new T.Group(), { LOTS } = SIM;
    const lot = paint(512, 512, c => { c.fillStyle = '#d3bd98'; c.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { c.fillStyle = ['#d8c3a0', '#cdb58e', '#d4be9a', '#c8b089'][(x * 3 + y * 5 + (y >> 1)) % 4]; c.fillRect(x * 128 + (y % 2) * 64 + 2, y * 64 + 2, 124, 60); if (y % 2 && x === 3) c.fillRect(-62, y * 64 + 2, 124, 60); } c.strokeStyle = '#a58d69'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(70, 90); c.lineTo(100, 130); c.lineTo(92, 170); c.moveTo(330, 300); c.lineTo(372, 322); c.lineTo(384, 366); c.stroke(); c.fillStyle = 'rgba(120,95,70,.16)'; c.beginPath(); c.ellipse(400, 130, 46, 30, .4, 0, 7); c.ellipse(150, 400, 34, 22, 0, 0, 7); c.fill(); }, 8, 4);
    const walk = paint(128, 128, c => { c.fillStyle = '#cfd0d8'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#c3c4ce'; c.fillRect(0, 0, 128, 62); c.fillStyle = '#9fa0ae'; c.fillRect(0, 0, 4, 128); c.fillRect(0, 62, 128, 4); }, 42, 1);
    w.add(ground(120, 60, 15, -12, -.02, new T.MeshLambertMaterial({ map: lot })), ground(120, 3.8, 15, 18.7, .02, new T.MeshLambertMaterial({ map: walk })), ground(120, 4.6, 15, -.1, .0, new T.MeshLambertMaterial({ map: walk })), ground(120, 40, 15, 40.7, 0, plain('#4f4b60')));
    const curb = new T.Mesh(new T.BoxGeometry(120, .16, .3), plain('#a3a4b2')); curb.position.set(15, .05, 20.75); curb.receiveShadow = true; w.add(curb); for (let i = 0; i < 24; i++) w.add(ground(1.8, .18, -20 + i * 3.2, 24.9, .02, plain('#ffc21f'))); for (let i = 0; i < 8; i++) w.add(ground(3.4, .55, 34.6, 21.8 + i * 1.1, .021, plain('#f2f0ea')));
    w.add(MODEL.skyline(), MODEL.street(), MODEL.tufts()); w.cars = [0, 1, 2].map(k => { const c = MODEL.drive(k); w.add(c); return c; });
    [[-4.1, 'Bakery'], [8.5, "Sal's Pizza"], [21.1, 'Corner Deli'], [33.7, 'Hotel']].forEach(([x, name]) => { const s = new T.Mesh(new T.PlaneGeometry(5.4, .66), new T.MeshBasicMaterial({ map: paint(820, 100, c => { c.clearRect(0, 0, 820, 100); c.font = '84px Limelight, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe9a8'; c.fillText(name, 410, 56); }), transparent: true })); s.position.set(x, 3.36, -2.5); w.add(s); });
    w.sky = paint(16, 256, c => { const r = c.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, '#58aee6'); r.addColorStop(.55, '#bfe3f3'); r.addColorStop(1, '#ffe6b8'); c.fillStyle = r; c.fillRect(0, 0, 16, 256); });
    w.clouds = [[-6, 24, -30], [14, 30, -34], [34, 26, -30]].map((p, i) => { const c = MODEL.cloud(); c.position.set(...p); c.scale.setScalar(1.6 + i * .2); w.add(c); return c; });
    w.pads = LOTS.map(L => { const p = new T.Group(), base = ground(3.5, 2.1, 0, 0, .025, new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .3 })); p.add(base, MODEL.plus()); p.base = base; p.position.set(L.x / U, 0, L.y / U + (L.front ? .3 : 0)); w.add(p); return p; });
    w.lots = LOTS.map(() => null); w.ring = new T.Mesh(new T.RingGeometry(2.15, 2.35, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 })); w.ring.scale.z = .8; w.add(w.ring);
    w.arrow = new T.Mesh(new T.ConeGeometry(.42, .85, 4).rotateX(Math.PI), new T.MeshLambertMaterial({ color: col('#ff3d57'), emissive: col('#a01030') })); w.arrow.castShadow = true; w.add(w.arrow); return w;
  }
  const THEME = [['#c9895a', '#b97747', '#8a5636', '#5a3420', '#8fd14f'], ['#e9c98f', '#d9b575', '#2b8ba3', '#1f6478', '#ee3d4f'], ['#d8cfe9', '#c5b9dc', '#6d57a8', '#4a3a7c', '#f27ba0'], ['#8a84a3', '#7a7494', '#45356b', '#241a3f', '#ffb03a']];
  function makeRoom(q) {
    const w = new T.Group(), b = Math.floor(q.r / 3), th = THEME[b], R = SIM.HIDEOUTS[q.r]; w.th = th;
    const pool = paint(128, 128, c => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,214,130,.75)'); r.addColorStop(.6, 'rgba(255,200,110,.28)'); r.addColorStop(1, 'rgba(255,190,100,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }), warm = o => new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, ...o });
    [[16.25, 11.25, 19, .2], [10.4, 4, 7, .45], [22.1, 4, 7, .45]].forEach(([x, z, s, o]) => { const p = ground(s, s * .8, x, z, .032, warm({ map: pool, opacity: o })); p.receiveShadow = false; w.add(p); });
    [10.4, 22.1].forEach(x => { const c = new T.Mesh(new T.CylinderGeometry(.45, 1.9, 2.6, 24, 1, true), warm({ color: 0xffca70, opacity: .13, side: T.DoubleSide })); c.position.set(x, 1.35, 3.1); w.add(c); });
    w.add(ground(32, 21, 16.25, 11, 0, new T.MeshLambertMaterial({ map: paint(512, 256, c => { c.fillStyle = th[0]; c.fillRect(0, 0, 512, 256); c.fillStyle = th[1]; for (let y = 0; y < 4; y++) { c.fillRect(0, y * 64, 512, 5); c.fillRect((y * 190 + 60) % 512, y * 64, 5, 64); c.fillRect((y * 190 + 316) % 512, y * 64, 5, 64); } c.globalAlpha = .35; for (let i = 0; i < 46; i++) c.fillRect((i * 97) % 512, (i * 53) % 256, 30 + i * 29 % 70, 2); }, 5, 4) })), ground(120, 90, 16, 11, -.1, plain(th[3])), MODEL.room(b, th));
    const rug = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), plain(th[4])); rug.position.set(16.25, .015, 11.25); rug.scale.set(5.2, 1, 3.4); rug.receiveShadow = true; const mid = rug.clone(); mid.material = plain(th[2]); mid.scale.set(4.6, 1, 2.9); mid.position.y = .025; w.add(rug, mid);
    const sign = new T.Mesh(new T.PlaneGeometry(9, 1.7), new T.MeshBasicMaterial({ map: paint(900, 170, c => { c.fillStyle = INK; c.fillRect(0, 0, 900, 170); c.strokeStyle = th[4]; c.lineWidth = 12; c.strokeRect(12, 12, 876, 146); c.font = '92px Limelight, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffdc2b'; c.fillText(R.name, 450, 90, 820); }) })); sign.position.set(16.25, 2.5, 2.33); w.add(sign);
    q.boxes.forEach(b => { const c = MODEL.crate(b.w / U, b.h / U); c.position.set((b.x + b.w / 2) / U, 0, (b.y + b.h / 2) / U); w.add(c); });
    w.marks = Array.from({ length: 16 }, () => { const m = new T.Group(), a = new T.Mesh(new T.CircleGeometry(1, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xd92b45, transparent: true, opacity: .3, depthWrite: false })), r = new T.Mesh(new T.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xd92b45 })), b = MODEL.gun('bottle'); a.position.y = .04; r.position.y = .05; b.scale.setScalar(1.7); m.add(a, r, b); m.parts = [a, r, b]; m.visible = false; w.add(m); return m; });
    w.jugs = Array.from({ length: 6 }, () => { const j = MODEL.item('juice'); j.scale.setScalar(1.3); j.visible = false; w.add(j); return j; }); return w;
  }

  // ---------- people ----------
  const actors = new Map(); let seen = new Set();
  function actor(e, id, kind) {
    let a = actors.get(e); if (!a) { const c = kind === 'folk' ? folkCfg[id] ||= ART.folkOf(id) : kind === 'goon' ? ART.goonOf(id) : ART.WHO[id]; a = MODEL.person(kind + id, c); a.userData.seed = Math.random() * 6; a.userData.px = e.x; a.userData.pz = e.y; world.add(a); actors.set(e, a); } seen.add(e); return a;
  }
  const turn = (a, b, k) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return a + d * k; };
  const DOWN = new T.Vector3(0, -1, 0), aim = new T.Vector3(), qa = new T.Quaternion(), ea = new T.Euler(), ease = (k, dt) => 1 - Math.exp(-dt * k), kick = (t, a = 1.7) => { t = Math.min(1, t) - 1; return 1 + (a + 1) * t * t * t + a * t * t; };
  // Arms either reach for a point, stretching a little like a cartoon, or swing by an angle.
  function reach(arm, x, y, z, k) { aim.set(x, y, z).sub(arm.position); const d = aim.length() || 1; arm.quaternion.slerp(qa.setFromUnitVectors(DOWN, aim.divideScalar(d)), k); arm.scale.y += (Math.max(.8, Math.min(1.45, d / .5)) - arm.scale.y) * k; }
  function swing(arm, x, z, k) { arm.quaternion.slerp(qa.setFromEuler(ea.set(x, 0, z)), k); arm.scale.y += (1 - arm.scale.y) * k; }
  const paintAll = (a, m) => a.traverse(o => { if (o.isMesh && (o.material === MODEL.skin || o.material === MODEL.white)) o.material = m; });
  // Moves a model to where the rules say, and animates it from how it moves and what it does. `face` overrides the way it walks.
  function pose(a, e, dt, { size = 1, face = null, gun = '', load = 0, kind = '', work = false, cheer = false } = {}) {
    const u = a.userData, still = calm.matches, x = e.x / U, z = e.y / U, dx = e.x - u.px, dz = e.y - u.pz, d = Math.hypot(dx, dz), v = d / Math.max(dt, .001), k = ease(20, dt); u.px = e.x; u.pz = e.y; u.speed = (u.speed || 0) + (Math.min(v, 400) - (u.speed || 0)) * Math.min(1, dt * 12);
    const go = Math.min(1, u.speed / 90), way = face != null ? face : d > .3 ? Math.atan2(dx, dz) : u.r; u.r = turn(u.r, way, Math.min(1, dt * 14)); const fwd = d > .01 ? (dx * Math.sin(u.r) + dz * Math.cos(u.r)) / d : 0, sideways = d > .01 ? (dx * Math.cos(u.r) - dz * Math.sin(u.r)) / d : 0;
    u.lean = (u.lean || 0) + (go * fwd * .17 - (u.lean || 0)) * ease(10, dt); u.tip = (u.tip || 0) + (go * sideways * -.13 - (u.tip || 0)) * ease(10, dt); u.step = (u.step || 0) + dt * (6 + u.speed * .045) * (fwd < -.3 ? -1 : 1); u.kick = Math.max(0, (u.kick || 0) - dt * 9); u.flashT = Math.max(0, (u.flashT || 0) - dt); u.joy = Math.max(0, (u.joy || 0) - dt); u.act = Math.max(0, (u.act || 0) - dt * 2.6);
    const sw = still ? 0 : Math.sin(u.step) * go, breath = still ? 0 : Math.sin(time * 2.4 + u.seed), bob = still ? 0 : Math.abs(Math.cos(u.step)) * go * .13 + breath * .012, down = e.hp <= 0, hop = still ? 0 : cheer ? Math.abs(Math.sin(time * 7 + u.seed)) * .5 : u.joy ? Math.abs(Math.sin(u.joy * 9)) * .4 : 0;
    u.fall = (u.fall || 0) + ((down ? 1 : 0) - (u.fall || 0)) * ease(9, dt); a.position.set(x, u.fall * .35 * size + hop, z); a.rotation.set(u.fall * -1.5 + (still ? 0 : u.lean - u.kick * .07), u.r, still ? 0 : u.tip, 'YXZ');
    const hit = !still && e.hit > 0, born = still ? 1 : u.born = Math.min(1, (u.born ?? 1) + dt * 3.2), grow = born < 1 ? Math.max(.05, kick(born)) : 1; if (born < 1) a.position.y += Math.sin(born * Math.PI) * .7; a.scale.set(size * grow * (hit ? 1.08 : 1), size * grow * (hit ? .9 : 1 + breath * .006 + (hop ? .04 : 0)), size * grow * (hit ? 1.08 : 1)); if (hit !== !!u.lit) { u.lit = hit; paintAll(a, hit ? MODEL.white : MODEL.skin); }
    u.legs.forEach((l, i) => { const s = i ? -1 : 1, c = still ? 0 : Math.max(0, Math.cos(u.step) * s); l.rotation.set(sw * s, 0, 0); l.position.y = .36 + c * go * .13; });
    u.head.position.y = bob; u.head.rotation.set(-.1 - (hit ? .3 : 0) - u.lean * .5, still || go > .2 || gun ? 0 : Math.sin(time * .7 + u.seed * 3) * .25, sw * .05 - u.tip * .5); u.body.position.y = bob * .8; u.body.rotation.y = sw * .16; if (u.hat) u.hat.position.y = still ? 0 : Math.max(0, -Math.sin(u.step * 2)) * go * .07 + hop * .25 + u.kick * .03;
    u.ko.visible = down; u.lids.visible = !down && !still && (time + u.seed * 3) % 3.7 < .11;
    if (u.gun !== gun) { if (u.gunMesh) a.remove(u.gunMesh); u.gunMesh = gun ? MODEL.gun(gun) : null; if (gun) { u.gunMesh.scale.setScalar(1.12); u.muzzle = MODEL.flash(); u.muzzle.position.set(...MODEL.HOLD[gun].m); u.gunMesh.add(u.muzzle); a.add(u.gunMesh); } u.gun = gun; }
    if (load && u.kind !== kind) { u.hold.forEach(m => a.remove(m)); u.hold = Array.from({ length: 6 }, (_, i) => { const m = MODEL.item(kind); m.position.set((i % 2 - .5) * .3, .9 + Math.floor(i / 2) * (kind === 'cup' ? .34 : .26), .62); m.scale.setScalar(1.15); a.add(m); return m; }); u.kind = kind; } u.hold.forEach((m, i) => { m.visible = i < load; m.rotation.z = still ? 0 : Math.sin(u.step + i) * go * .06; });
    const [R, L] = u.arms, b = bob * .8; R.position.y = L.position.y = .96 + b;
    if (cheer) { swing(R, 2.9 + Math.sin(time * 9) * .3, -.3, k); swing(L, 2.9 - Math.sin(time * 9) * .3, .3, k); if (u.gunMesh) u.gunMesh.position.set(-.55, 1.5 + b, .1); }
    else if (gun) {
      const H = MODEL.HOLD[gun], g3 = u.gunMesh, q = still ? 0 : u.kick, t = u.act, [hx, hy, hz] = H.at; g3.visible = true; g3.position.set(hx, hy + b + sw * .02, hz - q * .16); g3.rotation.set(-q * .35, 0, 0);
      if (gun === 'bat') { const s = Math.sin(Math.min(1, (1 - t) * 1.6) * Math.PI); if (t > 0) { g3.position.set(-.3 + s * .3, 1, .5 + s * .15); g3.rotation.set(-1.3 + s * 1.4, 1.1 - (1 - t) * 2.6, 0); a.rotation.y += (.5 - (1 - t)) * -.9 * (still ? 0 : 1); } else g3.rotation.set(-1.15 + sw * .1, -.35, 0); }
      if (gun === 'bottle') { if (t > 0) { g3.visible = t > .75; swing(R, -.4 - Math.sin(t * Math.PI) * 1.6, 0, ease(34, dt)); } else g3.rotation.set(breath * .1, 0, .2); }
      if (!(gun === 'bottle' && t > 0)) reach(R, g3.position.x, g3.position.y - .06, g3.position.z, k); if (H.l) { aim.set(...H.l).applyEuler(g3.rotation).multiplyScalar(1.12).add(g3.position); reach(L, aim.x, aim.y, aim.z, k); } else swing(L, sw * .9, .12, k);
      u.muzzle.visible = u.flashT > 0; if (u.flashT > 0) { u.muzzle.rotation.z = Math.random() * 6; u.muzzle.scale.setScalar((gun === 'pistol' ? .8 : 1.15) * (.7 + Math.random() * .5)); }
    } else if (load) { reach(R, -.24, .88 + b, .56, k); reach(L, .24, .88 + b, .56, k); }
    else if (work) { const w = still ? 0 : Math.sin(time * 13) * .22; reach(R, -.24, 1.12 + w, .52, k); reach(L, .24, 1.12 - w, .52, k); } else if (u.joy) { swing(R, 2.8, -.3, k); swing(L, 2.8, .3, k); } else { swing(R, -sw * 1.05, -.1 - breath * .02, k); swing(L, sw * 1.05, .1 + breath * .02, k); }
    if (go > .75 && !still && Math.sign(sw) !== u.foot) { u.foot = Math.sign(sw); if (Math.random() < .5) puff(e.x, e.y, .08, 1, '#efe6d8', .3); }
  }
  // A weapon went off: kick it back, light the room for a moment, throw out a casing.
  function fire(e, ang) { const a = actors.get(e); if (!a) return; const u = a.userData; if (u.kick === 1) return; u.kick = 1; u.flashT = .055; const g3 = MODEL.HOLD[u.gun]; if (!g3 || calm.matches) return; const c = Math.cos(ang), s = Math.sin(ang), far = 40 + g3.m[2] * 40; lamp.position.set((e.x + c * far) / U, 1.4, (e.y + s * far) / U); lamp.intensity = 2.2; if (Math.random() < .5) puff(e.x + c * far, e.y + s * far, 1, 1, '#ffffff', .6); if (u.gun !== 'pistol' && bits.length < 330) bits.push({ x: e.x / U, y: 1.1, z: e.y / U, vx: s * -2.5 + Math.random(), vy: 3.6, vz: c * 2.5 + Math.random(), r: .055, a: .8, c: '#f0bd3c' }); }
  // Knocked out: they fly backwards, the hat comes off, and they fade into a puddle.
  const falls = [];
  function knock(e, from) {
    const a = actors.get(e); if (!a) return; actors.delete(e); if (falls.length > 24) world.remove(falls.shift().a); const dx = e.x - from.x, dz = e.y - from.y, d = Math.hypot(dx, dz) || 1, u = a.userData, big = a.scale.x > 1.6; if (u.lit) paintAll(a, MODEL.skin); u.ko.visible = true; u.lids.visible = false; if (u.muzzle) u.muzzle.visible = false;
    if (calm.matches) { world.remove(a); return; } a.rotation.set(0, Math.atan2(-dx, -dz), 0, 'YXZ'); const v = big ? 3 : 5 + Math.random() * 2; falls.push({ a, t: 0, vx: dx / d * v, vz: dz / d * v, vy: big ? 5 : 5.5, end: big ? 9 : 1.5, s: a.scale.x, lie: .36 * a.scale.x, body: true });
    if (u.hat) { const h = u.hat; h.getWorldPosition(v3); u.head.remove(h); h.position.copy(v3); h.scale.setScalar(a.scale.x); h.rotation.set(0, a.rotation.y, 0); world.add(h); falls.push({ a: h, t: 0, vx: dx / d * v * .4 + Math.random() * 2 - 1, vz: dz / d * v * .4 + Math.random() * 2 - 1, vy: 9, end: big ? 9 : 2, s: a.scale.x, lie: -1.8 * a.scale.x, spin: 7 + Math.random() * 5 }); }
    splat(e.x + dx / d * 45, e.y + dz / d * 45, big ? 2 : .95, '#ffd91f');
  }
  function tumble(dt) {
    for (const f of falls) { f.t += dt; f.vy -= 20 * dt; const p = f.a.position; p.x = Math.max(1.6, Math.min(30.9, p.x + f.vx * dt)); p.z = Math.max(2.8, Math.min(20, p.z + f.vz * dt)); p.y += f.vy * dt; if (f.body) f.a.rotation.x = -1.52 * Math.min(1, f.t * 3.2); if (f.spin && p.y > f.lie) f.a.rotation.y += f.spin * dt;
      if (p.y < f.lie) { p.y = f.lie; if (f.vy < -4 && !f.hit) { f.hit = 1; puff(p.x * U, p.z * U, .1, 4, '#efe6d8', .8); } f.vy *= -.32; f.vx *= .4; f.vz *= .4; } if (f.t > f.end) f.a.scale.setScalar(Math.max(.01, f.s * (1 - (f.t - f.end) * 3))); }
    for (let i = falls.length; i--;) if (falls[i].t > falls[i].end + .33) { world.remove(falls[i].a); falls.splice(i, 1); }
  }
  const puddles = [], splat = (x, y, r, c) => { puddles.push({ x: x / U, z: y / U, r, c, t: 0, turn: Math.random() * 6 }); if (puddles.length > 80) puddles.shift(); };
  const puff = (x, y, h, n, c, v = 1) => { if (calm.matches) return; for (let i = 0; i < n && bits.length < 330; i++) { const a = Math.random() * 6.3; bits.push({ x: x / U, y: h, z: y / U, vx: Math.cos(a) * v, vy: .7 + Math.random() * .6, vz: Math.sin(a) * v, r: (.1 + Math.random() * .08) * v ** .5, a: .55, c, air: 1 }); } };
  function sweep() { for (const [e, a] of actors) if (!seen.has(e)) { a.parent?.remove(a); actors.delete(e); } seen = new Set(); }
  function enter(name, w) { if (world) scene.remove(world); for (const a of actors.values()) a.parent?.remove(a); actors.clear(); falls.forEach(f => world.remove(f.a)); falls.length = puddles.length = bits.length = flying.length = 0; if (mode === 'raid') world.traverse(o => { if (o.isMesh && !o.material.shared) { o.material.map?.dispose(); o.material.dispose(); o.geometry.dispose(); } }); world = w; mode = name; scene.add(w); fx.length = 0; hold = 1; dolly = name === 'raid' ? 1 : 0; }

  // ---------- camera, and getting between screen and ground ----------
  const now = { far: 20, pitch: .6, yaw: 0, sx: 0, sy: 0 }; let dolly = 0;
  function aimCam(x, z, box, dt, wide, pitch, yaw = eye.yaw) {
    const asp = Math.max(.35, (W - Math.max(0, sideX)) / Math.max(200, H - Math.max(0, sideY))), snap = hold, k = snap ? 1 : 1 - Math.exp(-dt * 7), k2 = snap ? 1 : 1 - Math.exp(-dt * 3.5); hold = 0; const tx = Math.max(box[0], Math.min(box[1], x)), tz = Math.max(box[2], Math.min(box[3], z)); eye.x += (tx - eye.x) * k; eye.z += (tz - eye.z) * k; dolly = calm.matches ? 0 : Math.max(0, dolly - dt * .9);
    now.far += (wide * Math.max(1, 1.1 / asp) ** .72 / eye.zoom - now.far) * k2; now.pitch += (pitch - now.pitch) * k2; now.yaw += (yaw - now.yaw) * (snap ? 1 : 1 - Math.exp(-dt * (yaw === eye.yaw ? 16 : 4))); now.sx += (sideX - now.sx) * k2; now.sy += (sideY - now.sy) * k2; const far = now.far * (1 - dolly * dolly * .38);
    const s = shake > 0 && !calm.matches ? shake * .8 : 0, c = Math.cos(now.pitch) * far; cam.position.set(eye.x + Math.sin(now.yaw) * c + (Math.random() - .5) * s, Math.sin(now.pitch) * far, eye.z + Math.cos(now.yaw) * c + (Math.random() - .5) * s); cam.lookAt(eye.x, 1, eye.z); cam.aspect = W / H; cam.fov = 38; cam.setViewOffset(W, H, now.sx / 2, now.sy / 2, W, H);
    sun.position.set(eye.x - 11, 24, eye.z + 9); sun.target.position.set(eye.x, 0, eye.z - 1); scene.fog.near = far + 22; scene.fog.far = far + 62; cam.updateMatrixWorld();
  }
  function onGround(sx, sy, h = 0) { ray.setFromCamera(v2.set(sx / W * 2 - 1, 1 - sy / H * 2), cam); flat.constant = -h; const p = ray.ray.intersectPlane(flat, new T.Vector3()); return p ? { x: p.x * U, y: p.z * U } : null; }
  const spin = (x, y) => { const c = Math.cos(eye.yaw), s = Math.sin(eye.yaw); return { x: x * c + y * s, y: y * c - x * s }; };   // screen directions to yard directions
  function at(x, y, h) { v3.set(x / U, h, y / U).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1]; }

  // ---------- words and meters, drawn flat on top ----------
  function word(t, x, y, px, c = '#fff', edge = INK) { g.font = `900 ${px}px Nunito, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (edge) { g.lineWidth = px * .3; g.lineJoin = 'round'; g.strokeStyle = edge; g.strokeText(t, x, y); } g.fillStyle = c; g.fillText(t, x, y); }
  function slab(x, y, w, h, r, fill, line) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 2.5; g.stroke(); } }
  const meter = (x, y, w, p, c) => { slab(x - w / 2, y, w, 10, 5, '#fff', INK); if (p > .02) slab(x - w / 2 + 2, y + 2, (w - 4) * Math.min(1, p), 6, 3, c); };
  const say3 = (t, x, y, h, px, c) => { const [a, b, ok] = at(x, y, h); if (ok) word(t, a, b, px, c); }, bar3 = (x, y, h, w, p, c) => { const [a, b, ok] = at(x, y, h); if (ok) meter(a, b, w, p, c); };
  const fx = [], bits = [];
  const pop = (x, y, h, t, c) => { if (fx.length < 60) fx.push({ x, y, h, t, c, a: .95 }); };
  function num(u, x, y, n) { const f = fx.find(f => f.u === u && f.a > .35); if (f) { f.n += n; f.a = .8; f.big = 1; f.x = x; f.y = y; f.t = String(Math.round(f.n)); } else if (fx.length < 60) fx.push({ u, n, x: x + Math.random() * 20 - 10, y, h: 2.2, t: String(Math.round(n)), c: '#ffffff', a: .8, big: 1 }); }
  function spray(x, y, h, n, c, v = 1) { if (calm.matches) n = 1; for (let i = 0; i < n && bits.length < 240; i++) { const a = Math.random() * 6.3, s = (1 + Math.random() * 3.5) * v; bits.push({ x: x / U, y: h, z: y / U, vx: Math.cos(a) * s, vy: 2 + Math.random() * 4, vz: Math.sin(a) * s, r: .05 + Math.random() * .1, a: .6, c }); } }
  function effects(dt) {
    for (const b of bits) { b.a -= dt; if (b.air) { b.r += dt * .22; b.vx *= 1 - dt * 3; b.vz *= 1 - dt * 3; } else b.vy -= 14 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < .04) { b.y = .04; b.vx = b.vz = 0; } stamp(drops, b.x, b.y, b.z, b.r * Math.min(1, b.a * 4), b.r * Math.min(1, b.a * 4), 0, b.c); } for (let i = bits.length; i--;) if (bits[i].a <= 0) bits.splice(i, 1);
    for (const f of fx) { f.a -= dt; f.h += dt * 1.2; g.globalAlpha = Math.max(0, Math.min(1, f.a * 2.5)); f.big = Math.max(0, (f.big || 0) - dt * 6); say3(f.t, f.x, f.y, f.h, f.u ? 17 + f.big * 9 : 21, f.c); } g.globalAlpha = 1; for (let i = fx.length; i--;) if (fx[i].a <= 0) fx.splice(i, 1);
  }
  function pace() {   // real frame times decide how much to draw
    const now = performance.now(), d = now - was; was = now; if (!eye.auto || d > 250 || low > 1) return; lag += d; if (++lagT < 90) return; if (lag / lagT > 27) { low++; if (low > 1) MODEL.ink.visible = false; size(); } lag = lagT = 0;
  }
  function begin(dt) { pace(); lamp.intensity = Math.max(0, lamp.intensity - dt * 26); time += dt; shake = Math.max(0, shake - dt); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); drops.count = shots.count = glow.count = splats.count = flames.count = 0; }
  function end(dt) { sweep(); tumble(dt); puddles.forEach((p, i) => { p.t += dt; const r = p.r * (calm.matches ? 1 : Math.min(1, .3 + p.t * 4)) * Math.max(0, Math.min(1, (14 - p.t) / 3)); if (r > 0) stamp(splats, p.x, .04 + i * .0005, p.z, r, r, p.turn, p.c); }); ripple(dt); for (const p of [drops, shots, glow, splats, flames]) { p.instanceMatrix.needsUpdate = true; if (p.instanceColor) p.instanceColor.needsUpdate = true; } gl.render(scene, cam); }
  const light = (bg, a, b, c, s) => { scene.background = tone(bg); scene.fog.color.copy(tone(bg)); sky.color.copy(tone(a)); sky.groundColor.copy(tone(b)); sky.intensity = c; sun.intensity = s; };

  // ---------- each frame ----------
  function yard(S, dt, { side = 0, low = 0, tips = false, title = false } = {}) {
    if (mode !== 'yard') { enter('yard', yardWorld); light('#cfe6ee', '#fff8ec', '#c9a987', .58, .62); scene.background = yardWorld.sky; } sideX = side; sideY = low; begin(dt); const { LOTS } = SIM, me = S.me, w = world; if (title) { sideX = W > 760 ? -W * .4 : 0; sideY = W > 760 ? -H * .04 : -H * .34; aimCam(me.x / U, me.y / U + .3, [0, 31, 0, 20], dt, W > 760 ? 8 : 6.6, .17, calm.matches ? 0 : Math.sin(time * .3) * .16); } else aimCam(me.x / U, me.y / U + .3, [8.5, 22.5, 6.6, 17.2], dt, 23.5, .66); w.clouds.forEach((c, i) => { c.position.x = ((c.position.x + dt * .25 + 30) % 75) - 30; }); w.cars.forEach((c, i) => { const back = i === 1, s = (time * (8 + i * 1.5) + i * 48) % 130; c.visible = !calm.matches; c.position.set(back ? 75 - s : s - 45, Math.abs(Math.sin(time * 11 + i)) * .035, back ? 23.1 : 27); c.rotation.y = back ? Math.PI : 0; if (back && Math.abs(c.position.x - 26) < 9) c.position.z = 24.9; }); if (!calm.matches && Math.random() < dt * 5) { const [x, z] = Math.random() < .5 ? [3.5, 23.9] : [18, 26.3]; bits.push({ x, y: .1, z, vx: .4, vy: 1.5, vz: 0, r: .22, a: 1.6, c: '#ffffff', air: 1 }); }
    LOTS.forEach((L, i) => {
      const b = S.lots[i], pad = w.pads[i]; let m = w.lots[i]; pad.visible = !b; pad.base.material.opacity = me.lot === i ? .7 : .3;
      if (m && m.userData.t !== b?.t) { w.remove(m); m = w.lots[i] = null; } if (!b) return;
      if (!m) { m = w.lots[i] = MODEL.built(b.t); m.position.set(L.x / U, 0, L.y / U); m.userData.pop = calm.matches ? 1 : 0; w.add(m); }
      m.visible = !(title && L.front); const u = m.userData, big = 1 + (b.l - 1) * .012; if (u.level && u.level !== b.l && !calm.matches) u.pop = .55; u.level = b.l; u.pop = Math.min(1, u.pop + dt * 2.6); const k = big * (1 - Math.cos(u.pop * 9) * Math.exp(-u.pop * 5) * (u.pop < 1 ? 1 : 0)); u.jolt = Math.max(0, (u.jolt || 0) - dt * 2.4); const wob = calm.matches ? 0 : Math.sin(u.jolt * 26) * u.jolt; m.scale.set(k * (1 + wob * .05), k * (1 - wob * .06), k * (1 + wob * .05)); if (b.t === 'tree' && !calm.matches) m.rotation.set(Math.sin(time * 1.1 + i * 2) * .012, 0, Math.sin(time * 1.5 + i) * .02 + wob * .05); if (b.t === 'press' && b.on && !calm.matches) m.rotation.z = Math.sin(time * 34) * .008;
      const behind = !L.front && me.y < L.y - 10 && me.y > L.y - 150 && Math.abs(me.x - L.x) < 75; u.main.material = behind ? MODEL.ghost : MODEL.skin; u.main.line.visible = !behind; u.bits.forEach((o, n) => { o.visible = n < Math.floor(b.a) && !behind; }); u.out.forEach((o, n) => { o.visible = n < b.b; });
      if (u.screw) { u.screw.position.y = b.on ? 1.55 - b.p * .35 : u.screw.position.y + (1.55 - u.screw.position.y) * .1; if (b.on && !calm.matches) u.screw.rotation.y += dt * 9; }
      if (u.spin && !calm.matches) u.spin.rotation.y += dt * 1.6;
      const [sx, sy, ok] = at(L.x + 58, L.y + (L.front ? 40 : 34), .35); if (ok) { slab(sx - 14, sy - 12, 28, 24, 8, INK); word(b.l, sx, sy + 1, 15, '#ffdc2b', null); }
      if (b.p > 0 && b.t !== 'tree') bar3(L.x, L.y, b.t === 'stand' ? 4.5 : 3.6, 74, b.p, b.t === 'press' ? '#ffb21f' : '#6fd36f'); if (me.lot === i) { const sp = SIM.SPEC[b.t](b.l), n = b.t === 'press' ? `${Math.floor(b.a)} in, ${b.b} out` : b.t === 'stand' ? `${Math.floor(b.a)} of ${sp.cap} cups` : b.t === 'shack' ? `+${Math.round(sp.plus * 100)}% price` : b.t === 'ad' ? `${Math.round(sp.plus * 100)}% faster customers` : ''; if (n) say3(n, L.x, L.y, b.t === 'stand' ? 5 : 4.1, 16); }
    });
    w.ring.visible = me.lot >= 0; if (me.lot >= 0) w.ring.position.set(LOTS[me.lot].x / U, .05, LOTS[me.lot].y / U + .3);
    const toLot = (e, i) => LOTS[i]?.front ? 0 : Math.atan2(LOTS[i].x - e.x, LOTS[i].y - e.y);
    S.crew.forEach((c, i) => { if (!c.l || c.x == null) return; pose(actor(c, SIM.CREW[i].id, 'who'), c, dt, { load: c.n, kind: c.k, work: c.busy && !c.n, face: c.mv || c.to < 0 ? null : toLot(c, c.to) }); });
    S.folk.forEach(f => { const a = actor(f, f.look, 'folk'); if (f.cup && !a.userData.fed) { a.userData.fed = 1; a.userData.joy = .7; } pose(a, f, dt, { size: .92, load: f.cup ? 1 : 0, kind: 'cup', face: f.mv ? null : Math.PI }); });
    pose(actor(me, 'don', 'who'), me, dt, { size: 1.1, load: me.n, kind: me.k, work: me.busy && !me.n, face: title ? now.yaw : me.mv || !me.busy ? null : toLot(me, me.lot) });
    if (me.n > 6) say3('x' + me.n, me.x + 30, me.y, 1.9, 16); if (me.k && me.n >= SIM.mine(S).cap) say3('Full', me.x, me.y, 3, 17, '#ffdc2b');
    w.arrow.visible = tips; if (tips) { const t = SIM.guide(S), L = LOTS[t.i], h = (S.lots[t.i].t === 'stand' ? 5 : 4.5) + (calm.matches ? 0 : Math.sin(time * 5) * .2); w.arrow.position.set(L.x / U, h, L.y / U); w.arrow.rotation.y = time * 2; const [x, y] = at(L.x, L.y, h), m = 46, top = W < 700 ? 160 : 86, fit = [Math.max(m, Math.min(W - side - m, x)), Math.max(top, Math.min(H - low - 130, y))]; if (Math.hypot(fit[0] - x, fit[1] - y) > 8) { g.save(); g.translate(...fit); g.rotate(Math.atan2(y - fit[1], x - fit[0])); g.beginPath(); g.moveTo(20, 0); g.lineTo(-12, -17); g.lineTo(-12, 17); g.closePath(); g.fillStyle = '#ff3d57'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.restore(); } }
    effects(dt); end(dt);
  }
  const SIZE = { rush: .88, goon: 1, toss: 1, tank: 1.38, boss: 1.95 };
  function raid(q, dt, mouse) {
    if (mode !== 'raid' || world.q !== q) { const w = makeRoom(q); w.q = q; enter('raid', w); const b = Math.floor(q.r / 3); light(w.th[3], b === 3 ? '#cfc4ff' : '#fff6e6', w.th[1], .56, b === 3 ? .55 : .6); } sideX = sideY = 0; begin(dt); const me = q.me, w = world, R = SIM.HIDEOUTS[q.r];
    aimCam(me.x / U + (mouse ? Math.max(-2.2, Math.min(2.2, (mouse.x - W / 2) / W * 5)) : 0), me.y / U - 1.2 + (mouse ? (mouse.y - H / 2) / H * 3 : 0), [7, 25.5, 6, 17.5], dt, 21.5, .72);
    const angle = a => Math.PI / 2 - a, blink = u => u.inv > 0 && !(u.dash > 0) && time * 14 % 2 < 1;
    const ours = (u, id, gun, size) => {
      const a = actor(u, id, 'who'), rolling = u.dash > 0 && !calm.matches, p = 6.2832 * (1 - u.dash / .2), d = a.userData; d.slug = Math.max(0, (d.slug || 0) - dt * 2.5); d.toss = Math.max(0, (d.toss || 0) - dt * 3.2); pose(a, u, dt, { size, gun: u.hp > 0 && !rolling ? d.slug ? 'bat' : gun : '', cheer: q.over === 'won' && u.hp > 0, face: u.hp <= 0 ? a.userData.r : u.dash > 0 ? Math.atan2(u.dx, u.dy) : angle(u.ang) }); a.visible = !blink(u);
      if (d.slug && d.gunMesh && !calm.matches) { a.rotation.y += (1 - d.slug) * 12.566; d.gunMesh.position.set(-.1, .98, .62); d.gunMesh.rotation.set(0, 0, 0); reach(d.arms[0], -.12, .95, .6, 1); reach(d.arms[1], -.06, .95, .5, 1); } if (d.toss && !d.slug) swing(d.arms[1], -.3 - Math.sin(d.toss * Math.PI) * 2.2, .1, .8);
      if (rolling) { const r = a.userData.r = Math.atan2(u.dx, u.dy), h = .75 * size; a.scale.multiplyScalar(.86); a.rotation.set(p, r, 0, 'YXZ'); a.position.y = h * (1 - Math.cos(p)) + .05; a.position.x -= Math.sin(r) * Math.sin(p) * h; a.position.z -= Math.cos(r) * Math.sin(p) * h; if (Math.random() < .6) puff(u.x, u.y, .1, 1, '#efe6d8', .8); }
      if (u.hp <= 0 && u !== me) { if (u.up > 0) bar3(u.x, u.y, 1.7, 60, u.up, '#8fd8ee'); else say3('Stand here to help', u.x, u.y, 1.7, 15); } else if (u.hp < u.max) bar3(u.x, u.y, 2.85, 48, u.hp / u.max, '#3bb54a');
    };
    ours(me, 'don', me.gun, 1.1); q.crew.forEach(c => ours(c, SIM.CREW[c.i].id, c.gun, .98));
    for (const f of q.foes) {
      const boss = f.k === 'boss', a = actor(f, R.id, boss ? 'who' : 'goon'), u = a.userData, z = SIZE[f.k]; u.born ??= 0; if (f.cool > (u.cool ?? 9) + .3) u.act = 1; u.cool = f.cool;
      pose(a, f, dt, { size: z * (f.prep > 0 && !calm.matches ? 1 + Math.sin(time * 40) * .03 : 1), gun: { goon: 'pistol', tank: 'pump', boss: 'gold', rush: 'bat', toss: 'bottle' }[f.k], face: angle(f.ang) }); if (f.prep > 0 && !calm.matches) a.rotation.x -= .22;
      if (!boss && f.hp < f.max) bar3(f.x, f.y, 2.6 * z, f.k === 'tank' ? 66 : 44, f.hp / f.max, '#d92b45'); if (f.prep > 0) say3('!', f.x, f.y, 5, 44, '#ffdc2b');
    }
    specials(q, dt);
    for (const b of q.shots) { const c = b.foe ? '#ff4f9a' : '#ffdc2b', r = b.blast ? .25 : b.foe ? .17 : .1, s = Math.hypot(b.vx, b.vy) || 1, t = Math.atan2(b.vx, b.vy), x = b.x / U, z = b.y / U, tail = b.foe ? .3 : .55; stamp(glow, x, .98, z, r * 1.9, r * 2.4, t, c); stamp(shots, x - b.vx / s * tail * .5, .98, z - b.vy / s * tail * .5, r * .6, tail, t, c); stamp(shots, x, .98, z, r, r * 1.5, t, b.foe ? '#ffc2dd' : '#fffbd0'); if (b.blast && Math.random() < .5) puff(b.x, b.y, 1, 1, '#ffffff', .5); }
    w.marks.forEach((m, i) => { const l = q.lobs[i]; m.visible = !!l; if (!l) return; const p = 1 - l.t / l.T, r = l.r / U; m.position.set(l.x / U, 0, l.y / U); m.parts[0].scale.set(r, 1, r); m.parts[1].scale.set(r * p, 1, r * p); m.parts[2].position.set((l.sx - l.x) / U * (1 - p), 1 + Math.sin(p * Math.PI) * 4.5 - p * .9, (l.sy - l.y) / U * (1 - p)); m.parts[2].rotation.x = p * 9; });
    w.jugs.forEach((m, i) => { const j = q.juice[i]; m.visible = !!j && (j.t > 3 || time * 6 % 2 < 1); if (j) { m.position.set(j.x / U, .35 + Math.sin(time * 4) * .12, j.y / U); m.rotation.y = time * 2; } });
    effects(dt);
    if (mouse) { for (const [c, l] of [[INK, 6], ['#fff', 2.5]]) { g.lineWidth = l; g.strokeStyle = c; g.beginPath(); g.arc(mouse.x, mouse.y, 13, 0, 7); for (const a of [0, 1.571, 3.142, 4.712]) { g.moveTo(mouse.x + Math.cos(a) * 17, mouse.y + Math.sin(a) * 17); g.lineTo(mouse.x + Math.cos(a) * 23, mouse.y + Math.sin(a) * 23); } g.moveTo(mouse.x - 2, mouse.y); g.lineTo(mouse.x + 2, mouse.y); g.stroke(); } } end(dt);
  }
  const rings = []; function shock(x, y, r, c) { if (calm.matches) return; const m = new T.Mesh(ringGeo ||= new T.RingGeometry(.82, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: tone(c), transparent: true, depthWrite: false })); m.position.set(x / U, .12, y / U); scene.add(m); rings.push({ m, t: 0, r: r / U * 1.1 }); } let ringGeo;
  function ripple(dt) { for (const r of rings) { r.t += dt * 2.8; const k = 1 - (1 - Math.min(1, r.t)) ** 3; r.m.scale.setScalar(Math.max(.01, r.r * k)); r.m.material.opacity = 1 - Math.min(1, r.t); } for (let i = rings.length; i--;) if (rings[i].t >= 1) { scene.remove(rings[i].m); rings[i].m.material.dispose(); rings.splice(i, 1); } }
  function special(e, v) { const a = actors.get(e); if (!a) return; if (v.k === 'bat') { a.userData.slug = 1; shock(v.x, v.y, v.r, '#ffffff'); puff(v.x, v.y, .2, 10, '#efe6d8', 3); } else a.userData.toss = 1; }
  const flying = []; function specials(q, dt) {
    for (const b of q.throws) { if (!flying.some(f => f.b === b)) { const m = MODEL.gun(b.k); m.scale.setScalar(1.25); world.add(m); flying.push({ b, m }); } }
    for (let i = flying.length; i--;) { const { b, m } = flying[i], p = 1 - b.t / b.T; if (!q.throws.includes(b)) { m.parent?.remove(m); flying.splice(i, 1); continue; } m.position.set((b.sx + (b.x - b.sx) * p) / U, 1.2 + Math.sin(p * Math.PI) * 2.6 - p, (b.sy + (b.y - b.sy) * p) / U); m.rotation.set(p * 11, 0, p * 5); if (Math.random() < .7) puff(b.sx + (b.x - b.sx) * p, b.sy + (b.y - b.sy) * p, m.position.y, 1, '#ffffff', .4); }
    for (const b of q.fires) { const k = Math.min(1, b.t * 2, (4 - b.t) * 5 + .2), r = b.r / U; stamp(glow, b.x / U, .3, b.y / U, r * .9 * k, r * .9 * k, 0, '#ff7a1f'); lamp.position.set(b.x / U, 1.5, b.y / U); lamp.intensity = Math.max(lamp.intensity, 1.4 + Math.sin(time * 22) * .3); for (let i = 0; i < 22; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 22) * r * .92, h = calm.matches ? 1 : .6 + .5 * Math.abs(Math.sin(time * 9 + i * 1.9)); flame(b.x / U + Math.cos(a) * d, b.y / U + Math.sin(a) * d, (.34 + (i % 3) * .1) * k, h * k * (1.7 - d / r * .6), ['#ff5a1f', '#ff9a2e', '#ffe05a'][i % 3]); } }
  }
  const flame = (x, z, a, h, c) => { if (flames.count >= flames.instanceMatrix.count) return; Q4.set(0, 0, 0, 1); M4.compose(v3.set(x, h / 2, z), Q4, S3.set(a, h, a)); flames.setMatrixAt(flames.count, M4); flames.setColorAt(flames.count++, tone(c)); };
  const boom = (x, y, r, c = '#ffd91f') => { spray(x, y, .5, 30, c, r / 45); puff(x, y, .4, 9, '#ffffff', r / 38); splat(x, y, r / U * .8, c); shock(x, y, r, '#fff3b0'); lamp.position.set(x / U, 1.6, y / U); lamp.intensity = 3; };
  const jolt = (x, y) => { SIM.LOTS.forEach((L, i) => { if (L.x === x && L.y === y && yardWorld.lots[i]) yardWorld.lots[i].userData.jolt = .5; }); };
  return { init, size, yard, raid, onGround, spin, pop, num, spray, special, shock, boom, puff, splat, fire, knock, jolt, eye, kick: s => { shake = Math.max(shake, s); }, info: () => gl.info.render };
})();
