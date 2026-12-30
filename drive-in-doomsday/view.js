// Drive-In Doomsday: draws the film set, moves everyone about and runs the camera and the old projector look, with three.js.
const View = {};
{
  const T = THREE, { C } = M, S = Sim, { clamp, wrap } = S, { sin, cos, PI, abs, min, max, hypot, atan2 } = Math, TAU = PI * 2, rnd = Math.random;
  const coarse = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, canvas = document.getElementById('view'), clock = { value: 0 };
  let R, cam, scene, sun, post, W = 1, H = 1, ratio = 1, key = -1, hero, boss, bossId = '', time = 0, shake = 0, flash = 0, stop = 0, bulbs, frames = 0, slow = 0, B = null, homeA = 0, kick = 0;
  const eye = { p: new T.Vector3(), l: new T.Vector3(), a: 0, set: false }, V = new T.Vector3(), O = new T.Object3D(), pools = {}, bitsM = {}, rings = [], zones = [], beams = [], falls = new Map(), labels = [];

  // --- the print: ink lines round every shape, halftone dots in the shadows, colours a little out of line, and a worn film
  const VS = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const makePost = () => {
    const half = R.capabilities.isWebGL2 && R.getContext().getExtension('EXT_color_buffer_float'), t = new T.WebGLRenderTarget(4, 4, { type: half ? T.HalfFloatType : T.UnsignedByteType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); t.depthTexture = new T.DepthTexture(4, 4); t.depthTexture.type = T.UnsignedIntType;
    const m = new T.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { a: { value: t.texture }, d: { value: t.depthTexture }, px: { value: new T.Vector2() }, t: clock, cell: { value: 5 }, near: { value: .1 }, far: { value: 400 }, worn: { value: calm ? 0 : 1 }, flash: { value: 0 }, burn: { value: 0 }, fade: { value: 0 }, asp: { value: 1 }, line: { value: 1 } },
      fragmentShader: `varying vec2 u; uniform sampler2D a, d; uniform vec2 px; uniform float t, cell, near, far, worn, flash, burn, fade, asp, line;
      float h(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      float z(vec2 q) { float v = texture2D(d, q).x * 2. - 1.; return 2. * near * far / (far + near - v * (far - near)); }
      vec3 enc(vec3 x) { x = max(x, 0.); return mix(x * 12.92, 1.055 * pow(x, vec3(.41666)) - .055, step(.0031308, x)); }
      void main() {
        float f = floor(t * 14.); vec2 q = u + worn * (vec2(h(vec2(f, 1.)), h(vec2(f, 2.))) - .5) * px * 1.6;
        vec2 o = px * vec2(1.3, .5) * cell * .24; vec3 mid = texture2D(a, q).rgb, c = vec3(texture2D(a, q + o).r, mid.g, texture2D(a, q - o).b); c = enc(c);
        float w = 1.05 * line, c0 = z(q), zx = z(q + vec2(px.x * w, 0.)) + z(q - vec2(px.x * w, 0.)) - 2. * c0, zy = z(q + vec2(0., px.y * w)) + z(q - vec2(0., px.y * w)) - 2. * c0;
        float e = smoothstep(.018, .06, max(zx, zy) / min(c0, 60.)) * smoothstep(300., 70., c0);
        float l = dot(c, vec3(.3, .59, .11)); vec2 g = mat2(.7071, .7071, -.7071, .7071) * (u / px) / cell; vec2 b = fract(g) - .5; float dot0 = length(b) * 1.35;
        float shade = smoothstep(.62, .12, l) * .82; c = mix(c, c * vec3(.55, .56, .78), smoothstep(dot0 - .1, dot0 + .1, shade) * .55);
        float hi = smoothstep(.72, 1., l) * .5; c = mix(c, vec3(1., .97, .86), smoothstep(dot0 - .1, dot0 + .1, hi) * .4);
        c = mix(c, vec3(.085, .075, .15), e * .92);
        c = (c - .5) * 1.07 + .5; c = c * vec3(1.02, .985, .9) + vec3(.03, .02, .045) * (1. - c);
        float n = h(u / px * .5 + f * 3.7); c += (n - .5) * .055;
        vec2 s = u - .5; s.x *= min(asp, 1.6) / 1.6; c *= 1. - smoothstep(.3, .82, length(s)) * .5;
        if (worn > .5) { c *= .985 + .015 * sin(t * 31.) ; float x = h(vec2(floor(t * 3.), 9.)); c += smoothstep(px.x * 1.4, 0., abs(u.x - x - sin(u.y * 3. + f) * .002)) * step(.55, h(vec2(f, 5.))) * .16; vec2 k = vec2(h(vec2(f, 7.)), h(vec2(f, 8.))); float r = length((u - k) * vec2(asp, 1.)); c = mix(c, vec3(.08, .07, .12), smoothstep(.006, .003, r) * step(.6, h(vec2(f, 6.))) * .8); }
        vec2 bp = (u - vec2(.93, .5)) * vec2(asp, 1.); float br = length(bp); c = mix(c, vec3(1., .72, .25), smoothstep(.034, .03, br) * burn); c = mix(c, vec3(.1, .05, .05), smoothstep(.02, .016, br) * burn);
        c = mix(c, vec3(1., .96, .82), flash); c *= 1. - fade; gl_FragColor = vec4(c, 1.);
      }` });
    const stage = new T.Scene(), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new T.Mesh(new T.PlaneGeometry(2, 2), m); sheet.frustumCulled = false; stage.add(sheet);
    return { u: m.uniforms, size() { const v = R.getDrawingBufferSize(new T.Vector2()); t.setSize(v.x, v.y); m.uniforms.px.value.set(1 / v.x, 1 / v.y); m.uniforms.cell.value = max(3.4, v.y / 210); m.uniforms.line.value = clamp(v.y / 800, .9, 2); m.uniforms.asp.value = v.x / v.y; }, draw(s) { R.setRenderTarget(t); R.render(s, cam); R.setRenderTarget(null); R.render(stage, flat); } };
  };
  View.init = () => { R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; cam = new T.PerspectiveCamera(56, 1, .1, 400); ratio = min(devicePixelRatio || 1, coarse ? 1.6 : 2); if (innerWidth * innerHeight * ratio * ratio > 3.4e6) ratio = Math.sqrt(3.4e6 / innerWidth / innerHeight); post = makePost(); View.size(); addEventListener('resize', View.size); };
  View.size = () => { W = max(1, innerWidth); H = max(1, innerHeight); R.setPixelRatio(ratio); R.setSize(W, H, false); post.size(); cam.aspect = W / H; cam.fov = W < H ? 74 : 56; cam.updateProjectionMatrix(); };
  View.watch = dt => { frames++; slow += dt; if (frames < 80) return; const a = slow / frames; frames = slow = 0; if (a > .024 && a < .6 && ratio > .62) { ratio = max(.6, ratio * .82); View.size(); } };

  // --- the set
  const sky = z => new T.Mesh(new T.SphereGeometry(300, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { t: clock, top: { value: C(z.top) }, low: { value: C(z.low) }, moon: { value: z.moon ? 1 : 0 }, sunset: { value: z.sunset ? 1 : 0 }, cloud: { value: z.cloud ? 1 : 0 }, stars: { value: z.stars || z.moon ? 1 : 0 } }, vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform float t, moon, sunset, cloud, stars; uniform vec3 top, low;
    float h(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    void main() { vec3 v = normalize(d); float y = v.y, a = atan(v.x, v.z), s = clamp(y * 1.7, 0., 1.); s = mix(s, floor(s * 7. + .5) / 7., .75); vec3 c = mix(low, top, pow(s, .7));
      float dm = distance(v, normalize(vec3(.35, .42, 1.))); if (moon > .5) { c = mix(c, vec3(1., .93, .7), smoothstep(.17, .165, dm)); c = mix(c, vec3(.86, .74, .5), smoothstep(.035, .03, distance(v, normalize(vec3(.4, .47, 1.))))); c = mix(c, vec3(.86, .74, .5), smoothstep(.022, .018, distance(v, normalize(vec3(.27, .4, 1.))))); }
      if (sunset > .5) { float r = distance(v, normalize(vec3(-.2, .16, 1.))); c = mix(c, vec3(1., .78, .3), step(.5, fract(atan(v.y - .13, v.x + .2) * 5.)) * smoothstep(1.3, .2, r) * .3 * step(0., v.z)); c = mix(c, vec3(1., .3, .16), smoothstep(.3, .295, r) * step(.32, fract((v.y + .3) * 16.) + step(.17, v.y))); }
      if (cloud > .5) { for (int i = 0; i < 7; i++) { float k = float(i), ca = mod(k * .97 + t * .006, 6.2831) - 3.1415, cy = .2 + mod(k * .37, 1.) * .3; vec2 p = vec2(atan(sin(a - ca), cos(a - ca)), y - cy); float m = min(min(length(p * vec2(1., 2.4)) - .13, length((p - vec2(.13, -.012)) * vec2(1., 2.4)) - .09), length((p + vec2(.14, .015)) * vec2(1., 2.4)) - .08); c = mix(c, mix(vec3(1., .96, .86), low, .12), smoothstep(.004, 0., m)); } }
      if (stars > .5 && y > .06) { vec2 g = vec2(a * 5., y * 9.), id = floor(g), f = fract(g) - .5; float r = h(id); if (r > .55) { f += (vec2(h(id + 3.), h(id + 7.)) - .5) * .5; float sz = .1 + r * .13; f = abs(f); float st = min(f.x * 7. + f.y, f.y * 7. + f.x); float tw = .7 + .3 * sin(t * 2. + r * 40.); c = mix(c, vec3(1., .95, .75), smoothstep(sz, sz * .8, st) * tw * step(.19, dm + 1. - moon)); } }
      gl_FragColor = vec4(c, 1.); }` }));
  View.set = i => {
    if (key === i) return; key = i; const id = S.FILMS[i].id, z = M.SETS[id];
    if (scene) scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !Object.values(M).includes(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    scene = new T.Scene(); scene.fog = new T.Fog(C(z.fog), 42, 170); for (const k in pools) delete pools[k]; rings.length = zones.length = beams.length = labels.length = 0; falls.clear(); bossId = '';
    scene.add(sky(z), new T.HemisphereLight(C(z.sun), C(z.amb), .62)); sun = new T.DirectionalLight(C(z.sun), .95); sun.castShadow = true; sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 5, far: 80 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.position.set(-13, 34, -14); scene.add(sun, sun.target);
    const map = z.floor(), floor = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshToonMaterial({ map, gradientMap: M.PAINT.gradientMap })); if (map.repeat.x > 1) map.repeat.multiplyScalar(2.6); floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);
    z.build(scene); scene.traverse(o => { if (o.isMesh && o.position.length() > 60) o.castShadow = false; });
    // the edge of the stage: a ring of chasing bulbs
    const rim = new T.Mesh(new T.TorusGeometry(S.R + .55, .2, 8, 96), new T.MeshToonMaterial({ color: C('#a3261c'), gradientMap: M.PAINT.gradientMap })); rim.rotation.x = PI / 2; rim.position.y = .16; scene.add(rim);
    bulbs = new T.InstancedMesh(new T.SphereGeometry(.17, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), 72); const on = C(z.bulbs), off = on.clone().multiplyScalar(.28); bulbs.userData = { on, off, k: -1 }; for (let n = 0; n < 72; n++) { const a = n * TAU / 72; O.position.set(sin(a) * (S.R + .55), .42, cos(a) * (S.R + .55)); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); bulbs.setMatrixAt(n, O.matrix); bulbs.setColorAt(n, on); } scene.add(bulbs);
    hero = M.hero(); scene.add(hero);
    dust.make(); show.make(); eye.set = false;
  };
  const cast = id => { if (bossId === id) return; if (boss) scene.remove(boss); boss = M.BOSS[id](); bossId = id; scene.add(boss); };

  // --- pools of small things
  const pool = k => pools[k] || (pools[k] = { all: [], n: 0 });
  const take = k => { const p = pool(k); if (p.n >= p.all.length) { if (!bitsM[k]) { const q = new M.Kit(); M.BITS[k](q); bitsM[k] = q.done(); } const m = bitsM[k].clone(); m.traverse(o => { if (o.isMesh) o.geometry = o.geometry.clone(); }); scene.add(m); p.all.push(m); } const m = p.all[p.n++]; m.visible = true; m.scale.setScalar(1); return m; };
  const tidy = () => { for (const k in pools) { const p = pools[k]; for (let i = p.n; i < p.all.length; i++) p.all[i].visible = false; p.n = 0; } };
  const wall = new T.CylinderGeometry(1, 1, 1, 96, 1, true), disc = new T.CircleGeometry(1, 48); disc.rotateX(-PI / 2); wall.translate(0, .5, 0);
  const fx = (fs, u, add) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { t: clock, ...u }, vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; uniform float t;\n' + fs });
  const list = (L, make, n) => { while (L.length < n) { const m = make(); scene.add(m); L.push(m); } L.forEach((m, i) => { m.visible = i < n; }); };
  const ringM = () => { const g = new T.Group(), u = { gaps: { value: new T.Vector3(9, 9, 9) }, gw: { value: 0 }, snd: { value: 0 }, R: { value: 1 }, c: { value: C('#ffffff') } }; g.u = u;
    const cut = 'float A = atan(p.x, p.z); for (int i = 0; i < 3; i++) { float q = i == 0 ? gaps.x : i == 1 ? gaps.y : gaps.z; if (q < 8.5 && abs(atan(sin(A - q), cos(A - q))) < gw) discard; }', head = 'uniform vec3 gaps, c; uniform float gw, snd, R;\n';
    const a = new T.Mesh(wall, fx(head + `void main() { ${cut} float y = p.y; vec3 k = c; float al = .92; if (snd > .5) { float s = sin(A * R * 5. + t * 20.) * .06; al = .16 + .75 * step(.8, fract(y * 6. + s)) ; } else k = mix(c, vec3(1., .97, .85), step(.72, y + sin(A * 40.) * .1)); gl_FragColor = vec4(k, al); }`, u)), b = new T.Mesh(new T.RingGeometry(.94, 1.02, 96).rotateX(-PI / 2), fx(head + `void main() { ${cut} gl_FragColor = vec4(mix(c, vec3(1.), .4), .9); }`, u)); b.position.y = .04; g.add(a, b); g.w = a; return g; };
  const zoneM = () => { const u = { k: { value: 0 }, c: { value: C('#e0402f') }, on: { value: 0 }, soft: { value: 0 } }, m = new T.Mesh(disc, fx('uniform float k, on, soft; uniform vec3 c; void main() { float r = length(p.xz), a = atan(p.x, p.z), e = step(.9, r) * step(.35, fract(a * 2.546 + t * .8)); float f = step(r, k) * (soft > .5 ? .26 : .42); vec3 q = c; float al = max(e, f); if (on > .5) { al = .85; q = mix(c, vec3(1., .95, .7), step(.5, fract(r * 3. - t * 5.))); } gl_FragColor = vec4(q, al); }', u)); m.u = u; m.renderOrder = 1; return m; };
  const beamM = () => { const g = new T.Group(), u = { on: { value: 0 }, c: { value: C('#ff6a1f') }, lane: { value: 0 }, k: { value: 0 } }, strip = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, .5), fx('uniform float on, lane, k; uniform vec3 c; void main() { float a = lane > .5 ? .25 + .4 * step(.5, fract(p.z * 9. - t * 2. + abs(p.x) * .9)) : .75 * step(.4, fract(p.z * 26. + t * 2.)); if (lane < .5 && on > .5) a = .3; if (lane > .5 && p.z > k) a *= .5; gl_FragColor = vec4(c, a); }', u)), rod = new T.Mesh(new T.CylinderGeometry(.2, .2, 1, 10).rotateX(PI / 2).translate(0, 0, .5), new T.MeshBasicMaterial({ color: C('#ff7a2a') })), core = new T.Mesh(new T.CylinderGeometry(.09, .09, 1, 8).rotateX(PI / 2).translate(0, .17, .5), new T.MeshBasicMaterial({ color: C('#fff4c0') })); strip.position.y = .05; rod.position.y = core.position.y = .42; g.add(strip, rod, core); g.u = u; g.rod = rod; g.core = core; g.strip = strip; return g; };

  // --- puffs, crumbs and sparks
  const dust = (() => { const N = 420, P = []; let m, at = 0; return {
    make() { m = new T.InstancedMesh(new T.IcosahedronGeometry(.16, 0), new T.MeshToonMaterial({ color: 0xffffff, gradientMap: M.PAINT.gradientMap }), N); m.frustumCulled = false; m.count = N; for (let i = 0; i < N; i++) { P[i] = { life: 0 }; m.setColorAt(i, C('#ffffff')); } scene.add(m); },
    add(x, y, z, col, v = 5, s = 1, up = 3, g = 14, life = .6) { const i = at++ % N, a = rnd() * TAU, q = rnd() * v; P[i] = { x, y, z, vx: sin(a) * q, vz: cos(a) * q, vy: up * (.4 + rnd()), g, life, max: life, s: s * (.6 + rnd() * .8), a: rnd() * 6 }; m.setColorAt(i, typeof col === 'string' ? C(col) : col); m.instanceColor.needsUpdate = true; },
    move(dt) { P.forEach((p, i) => { if (p.life > 0) { p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .08) { p.y = .08; p.vy *= -.35; p.vx *= .8; p.vz *= .8; } p.a += dt * 6; } O.position.set(p.x || 0, p.y || -5, p.z || 0); O.rotation.set(p.a || 0, p.a || 0, 0); O.scale.setScalar(p.life > 0 ? p.s * min(1, p.life / p.max * 2.2) : .0001); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; },
  }; })(), spray = (n, ...a) => { for (let i = 0; i < n; i++) dust.add(...a); };
  // --- the showstopper: a projector beam that fills the screen
  const show = (() => { let m; return { make() { m = new T.Mesh(new T.CylinderGeometry(1, .12, 1, 28, 1, true).rotateX(PI / 2).translate(0, 0, .5), fx('void main() { float s = step(.5, fract(atan(p.x, p.y) * 3.183 + t * 1.5)); float f = step(.86, fract(p.z * 7. - t * 6.)); gl_FragColor = vec4(mix(vec3(1., .82, .3), vec3(1., .97, .8), s), .42 + s * .18 + f * .3); }', {})); m.visible = false; scene.add(m); }, move(B, a) { const p = B && B.p; m.visible = !!p && p.show > 0 && !B.over; if (!m.visible) return; const b = B.b, y = p.y + 1; m.position.set(p.x + sin(a) * .8, y, p.z + cos(a) * .8); m.lookAt(b.x, b.y + b.h * .45, b.z); const d = hypot(b.x - p.x, b.y + b.h * .45 - y, b.z - p.z), w = b.r * 1.15 * min(1, (2.2 - p.show) * 6, p.show * 6) * (1 + sin(time * 40) * .04); m.scale.set(w, w, d); } }; })();
  // --- big printed noises
  const label = (t, x, y, z, col = '#ffc93a', s = 1) => { if (coarse && labels.length > 5) return; const map = M.paper(512, 256, (g, w, h) => { g.translate(w / 2, h / 2); g.rotate(-.12); g.lineJoin = 'round'; g.font = '400 120px Knewave, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 30; g.strokeStyle = '#1b1a2b'; g.strokeText(t, 0, 0); g.fillStyle = col; g.fillText(t, 0, 0); }), m = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false })); m.position.set(x, y, z); m.userData = { t: 0, s }; scene.add(m); labels.push(m); };

  View.event = e => {
    const b = B.b, z = M.SETS[bossId]; switch (e.e) {
      case 'fire': kick = 1; break;
      case 'hit': if (rnd() < .5) spray(e.n > 5 ? 9 : 2, e.x, e.y, e.z, e.n > 5 ? '#ffd21f' : '#fff6dc', 5, e.n > 5 ? 1.4 : .8, 4); break;
      case 'chip': case 'tink': spray(1, e.x, e.y, e.z, '#ffffff', 3, .7, 3); break;
      case 'burst': spray(16, e.x, e.y, e.z, '#ffb02a', 7, 1.3, 6); shake = max(shake, .12); break;
      case 'swat': spray(14, e.x, e.y, e.z, '#ffd21f', 8, 1.1, 5); label('THWACK!', e.x, e.y + 1.2, e.z, '#ffd21f', 2.6); stop = .07; shake = max(shake, .2); break;
      case 'slam': spray(26, e.x, .2, e.z, '#fff1d0', 11, 1.6, 4); shake = max(shake, .5); label('BOOM!', b.x, b.y + b.h * .75, b.z, '#ff6a4a', 3.8); break;
      case 'boom': if (e.k !== 'tractor' && e.k !== 'land') { spray(e.k === 'bolt' ? 7 : 12, e.x, .2, e.z, { toast: '#e0a050', bomb: '#ff7a2a', bolt: '#fff3a0' }[e.k] || '#fff', 7, 1.2, 7); shake = max(shake, .16); } break;
      case 'splat': spray(8, e.x, .2, e.z, { grape: '#9a5cc4', ballot: '#fff1d0' }[e.k] || '#fff', 5, 1, 5); break;
      case 'ouch': spray(14, e.x, e.y, e.z, '#e0402f', 7, 1, 5); flash = .3; stop = .1; shake = max(shake, .45); label('OOF!', e.x, e.y + 1.3, e.z, '#ff6a4a', 2.4); break;
      case 'dash': spray(8, e.x, e.y + .3, e.z, '#fff1d0', 3, 1.2, 2, 3, .4); break;
      case 'landed': spray(5, e.x, .1, e.z, '#fff1d0', 3, .8, 1.5, 4, .35); break;
      case 'reel': case 'win': flash = calm ? .25 : .7; stop = .16; shake = .8; spray(70, b.x, b.y + b.h * .6, b.z, z.bulbs, 13, 1.8, 11, 14, 1.3); spray(40, b.x, b.y + b.h * .6, b.z, '#e0402f', 13, 1.6, 9, 14, 1.2); label(e.e === 'win' ? 'KAPUT!' : 'CRACK!', b.x, b.y + b.h + 1.4, b.z, '#ffd21f', 6); break;
      case 'show': flash = .35; shake = .4; break;
    }
  };

  // --- moving the usher
  let run = 0, face = 0, fell = 0;
  const actHero = (p, dt, o = {}) => {
    const sp = hypot(p.vx, p.vz), h = hero, a = o.view ?? p.face, f = o.idle ? 0 : clamp(sp / 8.4, 0, 1); run += dt * (6 + sp * 1.5); face = wrap(face + wrap((o.idle ? o.face : p.fires || p.show > 0 || p.swat > 0 || sp < 1 ? a : atan2(p.vx, p.vz)) - face) * min(1, dt * 16)); h.position.set(p.x, p.y, p.z); h.rotation.set(0, face, 0);
    const back = cos(wrap(atan2(p.vx, p.vz) - face)) < -.2 ? -1 : 1; h.legs.forEach((l, i) => { const q = sin(run * back + i * PI); l.rotation.x = p.ground === false ? (i ? .5 : -.9) : q * .95 * f; l.f.rotation.x = p.ground === false ? 1 : max(0, -cos(run * back + i * PI)) * 1.3 * f; });
    kick = max(0, kick - dt * 14); const aim = p.fires || p.show > 0; h.body.position.y = .52 + abs(sin(run)) * .07 * f + (o.idle ? sin(time * 3) * .015 : 0); h.body.rotation.x = f * .16 * back + (p.dash > 0 ? .5 : 0); h.body.rotation.z = p.dash > 0 ? .15 : 0; h.gun.position.z = .1 - kick * .07; const T = aim && B ? S.target(B) : null, up = T ? atan2(T.y - p.y - .9, hypot(T.x - p.x, T.z - p.z)) : 0; h.gun.rotation.x = -clamp(up, -.3, .9) - h.body.rotation.x; h.head.rotation.x = -clamp(up, -.3, .7) * .5; h.head.rotation.z = o.idle ? sin(time * 1.4) * .06 : 0;
    h.L.rotation.set(-1.0 + sin(run) * .15 * f, 0, -.35); h.L.f.rotation.set(-.75, 0, -.5); const sw = p.swat > 0 ? 1 - p.swat / .3 : -1; h.tray.visible = sw >= 0; if (sw >= 0) { h.Rr.rotation.set(-1.7, 1.7 - sw * 3.4, 0); h.Rr.f.rotation.set(-.1, 0, 0); h.rotation.y += .9 - sw * 1.8; } else { h.Rr.rotation.set(-1.05, 0, .4); h.Rr.f.rotation.set(-.8, 0, .5); }
    h.visible = !(p.inv > 0 && p.hurt <= 0 && p.show <= 0 && sin(time * 45) > .35) || p.dash > 0; h.scale.set(1.12, 1.12, 1.12);
    if (o.lost) { fell = min(1, fell + dt * 3); h.rotation.x = -fell * 1.5; h.position.y = .25 * fell; } else fell = 0; if (o.won) { h.position.y = abs(sin(time * 6)) * .7; h.L.rotation.set(-2.9, 0, -.3); h.Rr.rotation.set(-2.9, 0, .3); }
  };

  const common = dt => {
    time += dt; clock.value = time; const k = Math.floor(time * 5) % 3; if (bulbs.userData.k !== k) { bulbs.userData.k = k; for (let i = 0; i < 72; i++) bulbs.setColorAt(i, i % 3 === k ? bulbs.userData.on : bulbs.userData.off); bulbs.instanceColor.needsUpdate = true; }
    flash = max(0, flash - dt * 2.2); post.u.flash.value = flash; post.u.fade.value = max(0, post.u.fade.value - dt * 2.5);
    for (let i = labels.length - 1; i >= 0; i--) { const m = labels[i], d = m.userData; d.t += dt; const s = d.s * (d.t < .1 ? .5 + d.t * 7 : 1.2 - min(.2, (d.t - .1) * 2)); m.scale.set(s, s / 2, 1); m.position.y += dt * .7; m.material.opacity = clamp((.75 - d.t) * 5, 0, 1); if (d.t > .75) { scene.remove(m); m.material.map.dispose(); m.material.dispose(); labels.splice(i, 1); } }
  };
  View.start = b => { B = b; View.set(b.film); cast(S.FILMS[b.film].id); eye.set = false; post.u.fade.value = 1; flash = 0; falls.clear(); };
  // Hit stop: the game holds still for a moment on a big hit. game.js asks for this.
  View.held = dt => { if (stop <= 0) return false; stop -= dt; return true; };

  View.frame = (dt, mix, intro) => {
    common(dt); const p = B.p, b = B.b, F = S.FILMS[B.film];
    boss.position.set(b.x, b.y, b.z); boss.rotation.y = b.face; boss.act(b, time, dt); const hot = b.hit > 0 && !B.over; boss.scale.setScalar(hot ? 1.025 : 1); boss.traverse(o => { if (o.isMesh && o.material.gradientMap && o.material.vertexColors) { if (hot && !o.userData.lit) { o.userData.lit = o.material; o.material = lit(o.material); } else if (!hot && o.userData.lit) { o.material = o.userData.lit; o.userData.lit = null; } } });
    actHero(p, dt, { won: B.won, lost: B.over && !B.won, view: p.show > 0 ? p.face : p.face }); show.move(B, p.face);
    for (const o of B.shots) { const m = take(o.hot ? 'hot' : o.kind), s = o.r / .42; m.position.set(o.x, o.y, o.z); m.rotation.set(time * 4 + o.id, atan2(o.vx, o.vz), 0); if (o.kind === 'seed' && !o.hot) m.rotation.x = 0; m.scale.setScalar(s * (o.hot ? 1.05 : 1.12)); if (o.hot) { m.rotation.set(0, 0, 0); m.quaternion.copy(cam.quaternion); const q = take('star'); q.position.set(o.x, o.y, o.z); q.quaternion.copy(cam.quaternion); q.rotateZ(time * 3 + o.id); q.scale.setScalar(1 + sin(time * 12 + o.id) * .15); } }
    for (const o of B.pops) { const m = take(['pop', 'soda', 'jaw'][o.k]); m.position.set(o.x, o.y, o.z); m.rotation.set(time * 14 + o.id, o.id, time * 9); m.scale.setScalar(o.k === 0 ? 1.25 : o.k === 1 ? 1.2 : 1); }
    for (const o of B.mobs) { const m = take(o.kind), grow = min(1, (B.t - o.born) * 3); m.position.set(o.x, o.y + (o.kind === 'roll' ? abs(sin(B.t * 8 + o.id)) * .15 : o.kind === 'drone' ? sin(time * 3 + o.id) * .2 : 0), o.z); m.rotation.set(o.kind === 'drone' ? .15 : 0, o.face || 0, o.kind === 'roll' ? sin(B.t * 8 + o.id) * .2 : 0); m.scale.setScalar(grow * (o.hit > 0 ? 1.18 : 1)); }
    list(rings, ringM, B.rings.length); B.rings.forEach((o, i) => { const m = rings[i], g = o.gaps || []; m.position.set(o.x, 0, o.z); m.scale.set(o.r, 1, o.r); m.w.scale.y = o.gaps ? 3 : .7; m.u.gaps.value.set(g[0] === undefined ? 9 : wrap(g[0]), g[1] === undefined ? 9 : wrap(g[1]), g[2] === undefined ? 9 : wrap(g[2])); m.u.gw.value = o.gw || 0; m.u.snd.value = o.gaps ? 1 : 0; m.u.R.value = min(12, Math.round(o.r)); m.u.c.value.copy(o.gaps ? RINGC[1] : RINGC[0]); });
    list(zones, zoneM, B.zones.length); const seen = new Set(); B.zones.forEach((o, i) => { const m = zones[i], u = m.u; m.position.set(o.x, .05 + i * .003, o.z); m.scale.setScalar(o.r); u.k.value = clamp(o.t / o.warn, 0, 1); u.on.value = o.lit && !o.soft ? 1 : 0; u.soft.value = o.soft ? 1 : 0; u.c.value.copy(o.kind === 'tractor' ? RINGC[2] : RINGC[0]); seen.add(o.id);
      const left = o.warn - o.t; if (o.kind === 'toast' || o.kind === 'bomb') { if (left < .5) { const q = take(o.kind); q.position.set(o.x, max(o.kind === 'toast' ? .35 : .6, left * 34), o.z); q.rotation.set(o.kind === 'toast' ? PI / 2 - max(0, left) * 5 : 0, o.id, 0); } } else if (o.kind === 'bolt' && o.lit && hypot(o.x - cam.position.x, o.z - cam.position.z) > 6.5) { const q = take('bolt'); q.position.set(o.x, 0, o.z); q.rotation.set(0, B.view + o.id, 0); q.scale.set(1, 1, 1); } else if (o.kind === 'tractor') { const q = tract(); q.position.set(o.x, 0, o.z); const top = b.y + .3; q.scale.set(o.r, top, o.r); q.material.uniforms.k.value = o.lit ? 1 : .3; q.visible = true; tractOn = true; } });
    if (!tractOn && tractor) tractor.visible = false; tractOn = false;
    list(beams, beamM, B.beams.length); B.beams.forEach((o, i) => { const m = beams[i], lane = o.kind === 'lane', on = o.lit && !lane; m.position.set(o.x === undefined ? b.x : o.x, 0, o.z === undefined ? b.z : o.z); m.rotation.y = o.a; m.strip.scale.set(o.w * 2, 1, lane ? 34 : 24); m.rod.visible = m.core.visible = on; m.rod.scale.set(1 + sin(time * 40) * .1, 1 + sin(time * 40) * .1, 20); m.core.scale.z = 20; m.u.lane.value = lane ? 1 : 0; m.u.on.value = on ? 1 : 0; m.u.k.value = o.t / o.warn; m.u.c.value.copy(o.kind === 'ray' ? RINGC[2] : RINGC[0]); m.rod.material.color.copy(o.kind === 'ray' ? RINGC[2] : RINGC[3]); });
    tidy(); dust.move(dt); post.u.burn.value = !B.over && b.reel < 2 && b.hp < b.max * .15 && sin(time * 9) > -.5 ? 1 : 0;

    // the camera stands behind the usher and keeps the monster in view
    const tall = W < H, a = B.view, d = tall ? 9.2 : 7.4, far = hypot(b.x - p.x, b.z - p.z), high = (tall ? 5.6 : 4.1) + p.y * .35; let px = p.x - sin(a) * d, pz = p.z - cos(a) * d, py = high, k = clamp(far * .42, 2.4, 6.5), lx = p.x + sin(a) * k, lz = p.z + cos(a) * k, ly = 1.5 + p.y * .3 + min(2.2, b.y * .3);
    if (intro > 0) { const u = clamp(intro / 1.3, 0, 1), e = u * u * (3 - 2 * u), q = b.face + .45; px += (b.x + sin(q) * 11 - px) * e; pz += (b.z + cos(q) * 11 - pz) * e; py += (3.2 + b.y * .5 - py) * e; lx += (b.x - lx) * e; lz += (b.z - lz) * e; ly += (b.y + b.h * .5 - ly) * e; }
    if (B.over) { const T = B.won ? b : p, q = a + PI + time * .25, r = B.won ? 11 : 5.5; px = T.x + sin(q) * r; pz = T.z + cos(q) * r; py = B.won ? 4.5 : 2.6; lx = T.x; lz = T.z; ly = B.won ? 2 : .8; }
    const s = eye.set ? min(1, dt * (B.over ? 2.5 : 13)) : 1; eye.set = true; eye.p.lerp(V.set(px, py, pz), s); eye.l.lerp(V.set(lx, ly, lz), s); shake = max(0, shake - dt * 1.7); const j = calm ? 0 : shake * shake * .9; cam.position.set(eye.p.x + (rnd() - .5) * j, eye.p.y + (rnd() - .5) * j, eye.p.z + (rnd() - .5) * j); cam.lookAt(eye.l); post.draw(scene);
  };
  const RINGC = [C('#e8325f'), C('#7a3fd0'), C('#2fd07a'), C('#ff7a2a')]; let tractor = null, tractOn = false;
  const tract = () => { if (!tractor || tractor.parent !== scene) { tractor = new T.Mesh(new T.CylinderGeometry(.3, 1, 1, 32, 1, true).translate(0, .5, 0), fx('uniform float k; void main() { float s = step(.55, fract(p.y * 5. + t * 2.)); gl_FragColor = vec4(mix(vec3(.18, .85, .45), vec3(.8, 1., .8), s), (.25 + s * .3) * k); }', { k: { value: 1 } })); scene.add(tractor); } return tractor; };
  const lits = new Map(), lit = m => { if (!lits.has(m)) { const q = m.clone(); q.emissive = C('#5a3a24'); lits.set(m, q); } return lits.get(m); };

  // --- the front page: tonight's monster on its own set, with the usher in front
  const idleP = { x: 0, y: 0, z: 0, vx: 0, vz: 0, ground: true, inv: 0, dash: 0, swat: 0, show: 0, hurt: 0, fires: false, face: 0 };
  View.menu = (dt, film, box) => {
    B = null; View.set(film); const F = S.FILMS[film]; cast(F.id); common(dt); show.move(null); for (const L of [rings, zones, beams]) L.forEach(m => { m.visible = false; }); if (tractor) tractor.visible = false; tidy(); dust.move(dt);
    const f = { reel: 0, pose: ['idle', 'idle', 'spit', 'idle', 'roar'][Math.floor(time / 1.6) % 5], pt: time % 1.6, y: 0, mv: null }; if (F.fly) f.y = 2.6; boss.position.set(0, f.y, 0); boss.rotation.y = .28 + sin(time * .5) * .12; boss.scale.setScalar(1); boss.act(f, time, dt);
    Object.assign(idleP, { x: 2.6, z: 5.2 }); actHero(idleP, dt, { idle: true, face: -.25 }); const tall = W < H; homeA = sin(time * .22) * .1; const d = tall ? 17 : 12.2; cam.position.set(sin(homeA) * d, 2.5, cos(homeA) * d); cam.lookAt(0, tall ? 2.9 : 2.9, 0); cam.setViewOffset(W, H, box[0] * W, box[1] * H, W, H); post.u.burn.value = 0; post.draw(scene); eye.set = false;
  };
  View.play = () => { cam.clearViewOffset(); };
  // For the arcade picture and tests.
  View.pose = f => { f(cam, scene, hero, boss, post); post.draw(scene); }; View.state = () => ({ ratio, calls: R.info.render.calls, tris: R.info.render.triangles });
}
