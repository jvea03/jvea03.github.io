// Grudgewood: everything you see. Trees with faces, the trail, trap models, the hiker, weather and camera. Rules are in sim.js.
window.View = (T, gl) => {
const { sin, cos, PI, min, max, abs, floor, hypot, atan2, random } = Math, TAU = PI * 2, { SEC, KIND, beat, FALL } = window.Grudge;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, k) => a + (b - a) * k, col = c => new T.Color(c).convertSRGBToLinear();
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
const noise = (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

// The world curves away in the distance, and winds left and right as you walk.
T.ShaderChunk.project_vertex = T.ShaderChunk.project_vertex.replace('gl_Position =', 'float far_ = max(0., -mvPosition.z - 16.); mvPosition.y -= far_ * far_ * .0042; mvPosition.x += far_ * far_ * .0022 * sin(cameraPosition.z * .021);\n gl_Position =');

// ---------- models: painted shapes merged into one mesh ----------
const M4 = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
function paint(geo, color, m, lump = 0, top = null) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone(); const p = g.attributes.position; if (lump) for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (hash(Math.round(x * 50) + Math.round(y * 50) * 3.1, Math.round(z * 50)) - .5) * lump; p.setXYZ(i, x * k, y * k, z * k); }
  if (m) g.applyMatrix4(m); g.computeVertexNormals(); const c = col(color), t = top && col(top), n = g.attributes.normal, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const q = t && n.getY(i) > .35 ? t : c, v = .9 + hash(floor(i / 3), 3) * .18; a[i * 3] = q.r * v; a[i * 3 + 1] = q.g * v; a[i * 3 + 2] = q.b * v; }
  g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
}
function merge(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count; const out = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, 3)); } return out;
}
const cyl = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n), ico = d => new T.IcosahedronGeometry(1, d), box = (x, y, z) => new T.BoxGeometry(x, y, z), cone = (r, h, n = 7) => new T.ConeGeometry(r, h, n), ball = (n = 12) => new T.SphereGeometry(1, n, floor(n * .7));
const flat = new T.MeshLambertMaterial({ vertexColors: true }), soft = new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x333333 });
const mesh = (g, m = flat, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
const plain = (c, o = {}) => new T.MeshLambertMaterial({ color: col(c), ...o }), glow = c => new T.MeshBasicMaterial({ color: col(c) });

// Each act has its own look: sky, light, ground, trees.
const LOOK = [
  { sky: '#4fa9e8', low: '#d8f0dc', fog: '#bfe3cf', sun: '#fff0c8', sunI: 1.15, amb: '#b9dcff', gnd: '#6f8a4a', ambI: .72, grass: ['#6fb544', '#8bc94f'], path: '#d3a56a', side: '#8a5a35', trunk: '#8a5636', leaf: ['#4da33b', '#62b845', '#3d8f3e'], wet: '#3fa6c9', bits: '#f7d9e6' },
  { sky: '#5aa79a', low: '#dfe8b8', fog: '#a9cfae', sun: '#ffeeb0', sunI: .95, amb: '#a7dccb', gnd: '#4c6b4c', ambI: .78, grass: ['#4e8f58', '#6aa65b'], path: '#8d7a55', side: '#5b4a37', trunk: '#6a5347', leaf: ['#2f7d5c', '#3f9468', '#56a567'], wet: '#4a7f5b', bits: '#eaf7a0' },
  { sky: '#5b8fd0', low: '#ffe1b5', fog: '#f3cda0', sun: '#ffdba0', sunI: 1.2, amb: '#cdd3ff', gnd: '#96683f', ambI: .66, grass: ['#c69a3f', '#b8812f'], path: '#a86f45', side: '#8d5136', trunk: '#d9cdbb', leaf: ['#e2632c', '#f0932f', '#d23f2f', '#f2b93b'], wet: '#e8b98a', bits: '#f0932f' },
  { sky: '#6fa8dc', low: '#f3f7ff', fog: '#d9e8f5', sun: '#fff6e6', sunI: 1.05, amb: '#c5dcff', gnd: '#9fb4d0', ambI: .8, grass: ['#f2f7fc', '#dce9f5'], path: '#c3d3e4', side: '#7e8fa8', trunk: '#6d4c3d', leaf: ['#2f6b62', '#3a7d6c', '#27594f'], wet: '#2f6f9c', bits: '#ffffff' },
  // dusk
  { sky: '#2b2350', low: '#f08a6a', fog: '#6d4a78', sun: '#ffb08a', sunI: .95, amb: '#9a8be0', gnd: '#4a2f4f', ambI: .82, grass: ['#5b4a78', '#6d5689'], path: '#8f6f86', side: '#3f2f4d', trunk: '#3f3040', leaf: ['#8a3f7a', '#6b3a86', '#b0476c'], wet: '#4a3260', bits: '#ffd27a' },
  // moonlit orchard with glowing fruit
  { sky: '#0d1a44', low: '#3f78a8', fog: '#28507f', sun: '#bcd4ff', sunI: .85, amb: '#7fa4ec', gnd: '#24406a', ambI: .95, grass: ['#2c6e74', '#3a8580'], path: '#7f8fb0', side: '#34456b', trunk: '#4d4668', leaf: ['#1f6d78', '#2b8583', '#24608a'], wet: '#1f4f8c', bits: '#ffe27a' },
  // above the clouds, all blossom
  { sky: '#4b9bea', low: '#ffe3ea', fog: '#fbdde6', sun: '#fff0d8', sunI: 1.05, amb: '#d5e2ff', gnd: '#c9a2b8', ambI: .78, grass: ['#8fcf9a', '#a9dba3'], path: '#f1e2cf', side: '#c08f9f', trunk: '#8d6070', leaf: ['#f58fb4', '#fbb3cb', '#ee6f9c', '#ffd3df'], wet: '#ffffff', bits: '#ffb3cd' },
];
const LEN = 12; // how tall a tree stands
function treeParts(act, v) {
  const k = LOOK[act], r = rng(act * 31 + v * 7 + 5), leaf = () => k.leaf[floor(r() * k.leaf.length)], wood = [paint(cyl(.3, .62, 10.6), k.trunk, M4(0, 5.3, 0)), paint(cone(.95, 1.5, 7), k.trunk, M4(0, .5, 0))], top = [], c0 = leaf();
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + r(); wood.push(paint(cone(.24, 1.5, 5), k.trunk, M4(cos(a) * .75, .18, sin(a) * .75, 1, 1, 1, sin(a) * 1.25, 0, -cos(a) * 1.25))); }
  if (act === 2) for (let i = 0; i < 7; i++) { const a = r() * TAU, y = 1.4 + i * 1.1, q = .64 - y * .031; wood.push(paint(box(.34, .13, .1), '#5d5048', M4(cos(a) * q, y, -sin(a) * q, 1, 1, 1, 0, a + PI / 2, 0))); }
  if (act === 3) { const n = 5; for (let i = 0; i < n; i++) top.push(paint(cone(2.5 - i * .42, 2.7, 9), c0, M4(0, 5 + i * 1.65, 0, 1, 1, 1, 0, i + v, 0), .14), paint(cone(1.75 - i * .3, 1.75, 9), '#f4f9ff', M4(0, 5.56 + i * 1.65, 0, 1.04, 1, 1.04, 0, i + v, 0), .14)); }
  else if (act === 4) { for (let i = 0; i < 6; i++) { const a = i * 1.9 + v, y = 4.6 + i * 1.1; wood.push(paint(cone(.17, 3, 5), k.trunk, M4(cos(a) * 1.25, y + .6, sin(a) * 1.25, 1, 1, 1, sin(a) * 1, 0, -cos(a) * 1))); if (i % 2 === v % 2 || i > 3) top.push(paint(ico(1), leaf(), M4(cos(a) * 2.2, y + 1.5, sin(a) * 2.2, 1.15, .75, 1.15), .3)); } top.push(paint(ico(1), c0, M4(0, 11.2, 0, 1.6, 1.1, 1.6), .3)); }
  else if (act === 1) { for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + v, q = 1.75; top.push(paint(cone(.62, 3.6 + r() * 1.4, 6), leaf(), M4(cos(a) * q, 7.1 - r() * .5, sin(a) * q, 1, 1, 1, PI, 0, 0), .18)); } top.push(paint(ico(1), c0, M4(0, 9.6, 0, 2.6, 1.9, 2.6), .22), paint(ico(1), leaf(), M4(.4, 11, .3, 1.5, 1.1, 1.5), .22)); }
  else { top.push(paint(ico(1), c0, M4(0, 8.4, 0, 2.5, 2, 2.5), .24)); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + v; top.push(paint(ico(1), leaf(), M4(cos(a) * 1.55, 7.6 + r() * 1.9, sin(a) * 1.55, 1.45, 1.25, 1.45), .26)); } top.push(paint(ico(1), leaf(), M4(.2, 10.5, 0, 1.6, 1.5, 1.6), .26)); if (act === 5) for (let i = 0; i < 9; i++) { const a = i * 2.4 + v, q = paint(ico(1), '#ffd050', M4(cos(a) * (2.2 + r() * .6), 6.6 + r() * 2.6, sin(a) * (2.2 + r() * .6), .27)), c = q.attributes.color.array; for (let j = 0; j < c.length; j++) c[j] *= 3; top.push(q); } /* painted brighter than light, so they glow */ }
  return { wood: merge(wood), top: merge(top) };
}
const TREES = LOOK.map((_, a) => [0, 1, 2].map(v => treeParts(a, v)));

// Faces. Every trap tree has one; it only shows when the tree has plans.
const white = plain('#fffdf2', { emissive: col('#55524a') }), dark = plain('#1d1216'), brow = plain('#2a1a14'), red = plain('#7a1f22');
const G = { eye: ball(14), pup: ball(8), brow: box(.62, .15, .16), mouth: new T.CylinderGeometry(.4, .4, .12, 14, 1, false, PI / 2, PI), tooth: cone(.09, .2, 4), nose: cone(.15, .5, 6) };
function face(scale = 1) {
  const g = new T.Group(); g.brows = []; const add = (geo, m, x, y, z, sx = 1, sy = sx, sz = sx, rz = 0, rx = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  for (const s of [-1, 1]) { const e = add(G.eye, white, s * .31, .35, .5, .29, .33, .2); const p = new T.Mesh(G.pup, dark); p.position.set(-s * .12, -.1, .85); p.scale.set(.42, .42, .35); e.add(p); g.brows.push(add(G.brow, brow, s * .34, .74, .62, 1, 1, 1, s * .45)); }
  add(G.nose, brow, 0, .08, .66, 1, .7, 1, 0, 1.4); g.mouth = add(G.mouth, dark, 0, -.42, .52, 1.05, 1, .9, 0, PI / 2); for (let i = -1; i < 2; i++) add(G.tooth, white, i * .22, -.5, .62, 1, 1, 1, PI);
  g.scale.setScalar(scale); g.size = scale; g.open = 0; g.seed = random() * 9; return g;
}
function mood(f, awake, t, dt) { // eyes shut until it strikes, with the odd peek
  const peek = (t * .33 + f.seed) % 1 > .93, want = awake ? 1 : peek ? .55 : 0; f.open = mix(f.open, want, 1 - Math.exp(-dt * (awake ? 26 : 12))); f.visible = f.open > .04; f.scale.set(f.size * (.6 + f.open * .4), f.size * max(.04, f.open), f.size);
}
function evil(act, v = 0) { const g = new T.Group(), p = TREES[act][v % 3]; g.wood = mesh(p.wood); g.top = mesh(p.top, leafy); g.face = face(1.15); g.face.position.set(0, 2.7, .18); g.add(g.wood, g.top, g.face); return g; }
const time = { value: 0 }, leafy = new T.MeshLambertMaterial({ vertexColors: true });
leafy.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float ph_ = uT * 1.6 + position.y * .5;\n#ifdef USE_INSTANCING\n ph_ += instanceMatrix[3].x + instanceMatrix[3].z;\n#endif\n transformed.x += sin(ph_) * .09; transformed.z += cos(ph_ * .8) * .07;'); };

// ---------- the scene ----------
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .3, 170); scene.fog = new T.Fog(0xffffff, 26, 84);
const hemi = new T.HemisphereLight(0xffffff, 0xffffff, .8), sun = new T.DirectionalLight(0xffffff, 1.1); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 24, bottom: -17, near: 1, far: 70 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .04; scene.add(hemi, sun, sun.target);
const sky = new T.Mesh(new T.SphereGeometry(150, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: col('#fff') }, b: { value: col('#fff') }, s: { value: col('#fff') }, t: time }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 a, b, s; uniform float t; float h(vec2 p){ p = fract(p * vec2(123.3, 345.4)); p += dot(p, p + 34.3); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1.)), f.x), f.y); }
  void main(){ vec3 q = normalize(d); vec3 c = mix(b, a, smoothstep(-.02, .42, q.y)); float g = max(dot(q, normalize(vec3(-.35, .3, -.9))), 0.); c += s * (pow(g, 500.) * 3. + pow(g, 12.) * .22); if (q.y > 0.) { vec2 p = q.xz / (q.y + .2) * 1.3 + t * .01; float k = n(p) * .55 + n(p * 2.1) * .3 + n(p * 4.3) * .15; c = mix(c, mix(b, vec3(1.), .55), smoothstep(.52, .62, k) * smoothstep(.03, .2, q.y) * .75); } gl_FragColor = vec4(c, 1.);
  #include <encodings_fragment>
  }` })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
const waterMat = new T.MeshPhongMaterial({ transparent: true, opacity: .9, shininess: 90, specular: 0x888888 });
waterMat.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'varying vec3 vW_;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vW_ = (modelMatrix * vec4(position, 1.)).xyz;');
  s.fragmentShader = 'varying vec3 vW_; uniform float uT;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n vec2 q_ = vW_.xz; float r_ = sin(q_.x * 1.3 + uT + sin(q_.y * 1.1 - uT * .7) * 1.6) + sin(q_.y * 1.7 - uT * 1.2 + sin(q_.x * .9) * 1.4); diffuseColor.rgb += smoothstep(1.35, 1.6, r_) * .22; diffuseColor.rgb *= .9 + r_ * .05;'); };
const water = new T.Mesh(new T.PlaneGeometry(150, 190, 30, 60).rotateX(-PI / 2), waterMat); water.position.y = -1.35; scene.add(water);

// ---------- ground ----------
const grain = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = 195 + random() * 60 | 0; g.strokeStyle = `rgba(${v},${v},${v},.55)`; g.lineWidth = 1.5; const x = random() * 256, y = random() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + random() * 5 - 2.5, y - 4 - random() * 8); g.stroke(); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; })();
const earth = new T.MeshLambertMaterial({ vertexColors: true, map: grain }), iceMat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 140, specular: 0xaaccee });
function slab(x0, x1, f0, f1, act, o = {}) { // a block of ground with a painted top and earthy sides
  const k = LOOK[act], g1 = col(k.grass[0]), g2 = col(k.grass[1]), pa = col(k.path), sd = col(k.side), ic = col('#a9dcf5'), ic2 = col('#d5f1ff'), P = [], C = [], U = [], c = new T.Color();
  const wide = o.bank, nx = max(1, Math.ceil((x1 - x0) / (wide ? 3 : .75))), nf = max(1, Math.ceil((f1 - f0) / (wide ? 2 : .75))), lift = x => wide ? 0 : 0, hgt = (x, f) => abs(x) > 6.9 ? noise(x * .3, f * .3) * .9 * clamp((abs(x) - 6.9) / 4) + lift(x) : 0;
  const tint = (x, f) => { if (o.ice) return c.copy(ic).lerp(ic2, noise(x * .8, f * .8)); const e = abs(x + sin(f * .13) * 1) + (noise(x * 1.3, f * 1.3) - .5) * 1.5, d = clamp((e - 2.1) / .5); c.copy(g1).lerp(g2, noise(x * .5 + 9, f * .5)); if (!wide) c.lerp(pa, 1 - d); return c.multiplyScalar(.88 + noise(x * 2, f * 2) * .22); };
  const v = (x, y, f, q) => { P.push(x, y, -f); C.push(q.r, q.g, q.b); U.push(x * .22, f * .22); };
  const quad = (a, b, d, e) => { for (const q of [a, b, d, a, d, e]) v(...q); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nf; j++) { const xa = mix(x0, x1, i / nx), xb = mix(x0, x1, (i + 1) / nx), fa = mix(f0, f1, j / nf), fb = mix(f0, f1, (j + 1) / nf), q = [[xa, fa], [xb, fa], [xb, fb], [xa, fb]].map(([x, f]) => [x, hgt(x, f), f, tint(x, f).clone()]); quad(...q); }
  const deep = o.deep || 3, lip = o.ice ? ic : g1, low = sd.clone().multiplyScalar(.55), dk = o.ice ? col('#6fb0d6') : sd, wall = (xa, fa, xb, fb) => { const s = max(1, Math.ceil(hypot(xb - xa, fb - fa) / (wide ? 6 : 1.2))); for (let i = 0; i < s; i++) { const p = [mix(xa, xb, i / s), mix(fa, fb, i / s)], q = [mix(xa, xb, (i + 1) / s), mix(fa, fb, (i + 1) / s)], h1 = -.18 - hash(p[0], p[1]) * .22, h2 = -.18 - hash(q[0], q[1]) * .22, a = hgt(...p), b = hgt(...q); quad([p[0], h1, p[1], lip], [q[0], h2, q[1], lip], [q[0], b, q[1], lip], [p[0], a, p[1], lip]); quad([p[0], -deep, p[1], low], [q[0], -deep, q[1], low], [q[0], h2, q[1], dk], [p[0], h1, p[1], dk]); } };
  wall(x0, f0, x1, f0); wall(x1, f0, x1, f1); wall(x0, f1, x0, f0); wall(x1, f1, x0, f1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return mesh(g, o.ice ? iceMat : earth);
}

// ---------- props ----------
const put = (o, x, y, f) => { o.position.set(x, y, -f); return o; };
function signpost(text) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 256; const g = c.getContext('2d'), board = () => { g.fillStyle = '#c98f55'; g.fillRect(0, 0, 384, 256); g.strokeStyle = 'rgba(90,50,20,.28)'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(0, 20 + i * 38); g.bezierCurveTo(120, 8 + i * 38, 250, 34 + i * 38, 384, 18 + i * 38); g.stroke(); } g.strokeStyle = '#7a4a24'; g.lineWidth = 14; g.strokeRect(7, 7, 370, 242); };
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; const write = () => { board(); const L = text.split('\n'); let s = 66; do { g.font = `${s}px "Londrina Solid",sans-serif`; s -= 3; } while (max(...L.map(l => g.measureText(l).width)) > 335); s = min(s, 200 / L.length); g.fillStyle = '#3a1f10'; g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((l, i) => g.fillText(l, 192, 130 + (i - (L.length - 1) / 2) * (s + 6))); t.needsUpdate = true; };
  write(); if (document.fonts && document.fonts.load) document.fonts.load('60px "Londrina Solid"', text).then(write, () => 0); // again once the lettering has arrived
  const o = new T.Group(), b = mesh(box(2.3, 1.5, .14), plain('#8a5a30')); b.position.y = 1.75; const f = new T.Mesh(new T.PlaneGeometry(2.24, 1.46), new T.MeshLambertMaterial({ map: t })); f.position.set(0, 1.75, .08); const l = mesh(merge([paint(box(.2, 1.9, .2), '#7a4a24', M4(0, .7, -.12))])); o.add(b, f, l); o.rotation.set(-.08, 0, (hash(text.length, 4) - .5) * .12); return o;
}
const flagGeo = merge([paint(cyl(.06, .08, 3.2, 6), '#f3e6c8', M4(0, 1.6, 0)), paint(ball(8), '#ffc93c', M4(0, 3.25, 0, .15)), paint(ico(0), '#8f8b86', M4(-.25, .1, .1, .35, .25, .35)), paint(ico(0), '#a5a19b', M4(.25, .1, -.05, .33, .3, .3)), paint(ico(0), '#7d7a76', M4(.02, .1, .3, .28, .22, .28))]);
const clothGeo = new T.PlaneGeometry(1.4, .85, 8, 1).translate(.7, 0, 0), clothOn = new T.MeshLambertMaterial({ color: col('#ff5a3c'), side: T.DoubleSide }), clothOff = new T.MeshLambertMaterial({ color: col('#f5efe0'), side: T.DoubleSide });
function flag() { const o = new T.Group(); o.cloth = mesh(clothGeo.clone(), clothOff); o.cloth.position.y = 2.72; o.add(mesh(flagGeo), o.cloth); o.wave = t => { const p = o.cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, sin(t * 6 - p.getX(i) * 4) * .16 * p.getX(i)); p.needsUpdate = true; }; return o; }
const appleGeo = merge([paint(ico(2), '#e0342c', M4(0, 0, 0, 1, .92, 1)), paint(cyl(.07, .07, .5, 5), '#5d3a1f', M4(0, 1.05, 0, 1, 1, 1, 0, 0, .2)), paint(ico(0), '#5cb54a', M4(.35, 1.1, 0, .35, .08, .2))]);
const acornGeo = merge([paint(ico(2), '#b9783a', M4(0, -.1, 0, .85, 1.05, .85)), paint(cone(.3, .5, 7), '#8f5a2a', M4(0, -1.2, 0, 1, 1, 1, PI)), paint(ball(12), '#6b4426', M4(0, .38, 0, 1, .55, 1), .12), paint(cyl(.09, .12, .5, 5), '#6b4426', M4(0, 1.05, 0))]);
const keys = []; for (let i = 0; i < 9; i++) keys.push(paint(box(.19, .08, .5), '#fff8e8', M4(-.9 + i * .225, .1, .95))); const pianoGeo = merge([paint(box(2.4, 1.9, .9), '#2a2030', M4(0, .5, .2)), paint(box(2.5, .16, 1), '#443450', M4(0, 1.5, .2)), paint(box(2.3, .25, .6), '#2a2030', M4(0, -.05, .95)), paint(box(.2, .8, .2), '#2a2030', M4(-1, -.4, 1)), paint(box(.2, .8, .2), '#2a2030', M4(1, -.4, 1)), ...keys]);
const nutGeo = acornGeo, gold = new T.MeshPhongMaterial({ color: col('#ffc02e'), emissive: col('#a86400'), shininess: 90, specular: 0xffe9a0 });
const coneGeo = merge([paint(ico(1), '#8a5a35', M4(0, 0, 0, .42, .42, .58), .3), ...Array.from({ length: 9 }, (_, i) => paint(cone(.13, .3, 4), '#a8723f', M4(cos(i * 2.4) * .36, sin(i * 2.4) * .36, (i / 9 - .5) * .8, 1, 1, 1, 1.4, 0, 0)))]);
const armGeo = c => merge([paint(cyl(.17, .3, 1, 7).rotateZ(PI / 2), c)]), handGeo = c => merge([paint(ico(1), c, M4(0, 0, 0, .52, .5, .5), .2), ...[-.5, 0, .5].map(a => paint(cone(.14, .85, 5), c, M4(.5, a * .8, .1, 1, 1, 1, 0, 0, -PI / 2 + a * .5))), paint(cone(.13, .65, 5), c, M4(.05, .45, .3, 1, 1, 1, .5, 0, -.3))]);
const rootGeo = c => merge(Array.from({ length: 5 }, (_, i) => { const a = i * 1.26, q = i ? .52 : 0; return paint(cone(.27, i ? 1.9 : 2.5, 6), c, M4(cos(a) * q, i ? .85 : 1.1, sin(a) * q, 1, 1, 1, sin(a) * .35, 0, -cos(a) * .35), .12, i ? null : null); }));
const disc = new T.CircleGeometry(1, 22).rotateX(-PI / 2), shade = o => new T.MeshBasicMaterial({ color: 0x120c10, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const crackGeo = (() => { const p = []; for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + hash(i, 2), b = a + .1, r = .7 + hash(i, 5) * .5; p.push(0, 0, 0, cos(b) * r * .5, 0, -sin(b) * r * .5, cos(a - .1) * r * .5, 0, -sin(a - .1) * r * .5, cos(b) * r * .5, 0, -sin(b) * r * .5, cos(a) * r, 0, -sin(a) * r, cos(a - .1) * r * .5, 0, -sin(a - .1) * r * .5); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return g; })(), crackMat = shade(.4); crackMat.side = T.DoubleSide;
const shroom = c => merge([paint(cyl(.32, .45, .5, 9), '#f3e6cf', M4(0, .2, 0)), paint(new T.SphereGeometry(1, 14, 6, 0, TAU, 0, PI / 2), c, M4(0, .38, 0, 1.05, .6, 1.05)), ...[[0, 1, 0], [.6, .75, .3], [-.5, .78, .45], [.1, .78, -.62], [.15, .7, .7]].map(q => paint(ball(7), '#fffaf0', M4(q[0] * 1.02, .38 + q[1] * .56, q[2] * 1.02, .17, .08, .17)))]);
const padGeo = (() => { const g = cyl(1, .92, .3, 20); return merge([paint(new T.CylinderGeometry(1, .9, .3, 22, 1, false, .22, TAU - .44), '#4fae4a', M4(0, -.15, 0), 0, '#7ccf5a')]); })(), slabGeo = merge([paint(cyl(1, .8, .9, 9), '#a2714b', M4(0, -.45, 0), .1, '#d8a85e')]), floeGeo = merge([paint(cyl(1, .85, .6, 8), '#8cc7e8', M4(0, -.3, 0), .08, '#f1faff')]);

const cloudGeo = merge([paint(ico(2), '#ffffff', M4(0, -.28, 0, .8, .28, .8)), ...Array.from({ length: 8 }, (_, i) => paint(ico(1), i % 2 ? '#ffffff' : '#f3ecff', M4(cos(i * TAU / 8) * .68, -.3, sin(i * TAU / 8) * .68, .34, .28, .34)))]);
const ringPuff = new T.TorusGeometry(.8, .045, 5, 22).rotateX(PI / 2), puffMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false });
const SKIN = { // hiker
  body: merge([paint(ball(14), '#fff', M4(0, .82, 0, .34, .4, .27))]), pack: merge([paint(box(.5, .56, .26), '#7b4f2c', M4(0, .9, .33)), paint(cyl(.11, .11, .62, 9).rotateZ(PI / 2), '#e8c36a', M4(0, 1.26, .33)), paint(box(.32, .2, .08), '#94643a', M4(0, .78, .49))]),
  head: merge([paint(ball(16), '#f2bf93', M4(0, 1.42, 0, .29, .29, .28)), paint(ball(7), '#2a1a16', M4(-.1, 1.45, -.265, .035, .05, .03)), paint(ball(7), '#2a1a16', M4(.1, 1.45, -.265, .035, .05, .03)), paint(ball(7), '#e8a87c', M4(0, 1.39, -.29, .05))]),
  leg: merge([paint(cyl(.1, .09, .4, 7), '#3f5a7a', M4(0, -.2, 0)), paint(box(.19, .15, .31), '#5c3820', M4(0, -.42, -.05))]), arm: merge([paint(cyl(.08, .07, .36, 7), '#fff', M4(0, -.18, 0)), paint(ball(8), '#f2bf93', M4(0, -.4, 0, .09))]),
};
const HATS = [
  { n: 'Trail cap', g: () => [paint(ball(12), '#e8503a', M4(0, 1.56, 0, .31, .2, .3)), paint(box(.42, .05, .3), '#c23c2a', M4(0, 1.55, -.32))] },
  { n: 'Bobble hat', g: () => [paint(ball(12), '#3f86c9', M4(0, 1.55, 0, .32, .27, .31)), paint(cyl(.33, .33, .12, 12), '#f3efe2', M4(0, 1.53, 0)), paint(ico(1), '#f3efe2', M4(0, 1.88, 0, .12), .3)] },
  { n: 'Traffic cone', g: () => [paint(box(.62, .06, .62), '#ff7a1f', M4(0, 1.64, 0)), paint(cone(.24, .7, 12), '#ff7a1f', M4(0, 2, 0)), paint(cyl(.13, .17, .14, 12), '#fff', M4(0, 1.95, 0))] },
  { n: 'Mushroom', g: () => [paint(new T.SphereGeometry(1, 14, 6, 0, TAU, 0, PI / 2), '#b9439a', M4(0, 1.56, 0, .52, .36, .52)), ...[[0, .36, 0], [.3, .24, .2], [-.3, .24, -.1], [.05, .24, -.36]].map(q => paint(ball(7), '#fff', M4(q[0], 1.56 + q[1], q[2], .09, .05, .09)))] },
  { n: 'Crown', g: () => [paint(cyl(.31, .28, .2, 12), '#ffc93c', M4(0, 1.7, 0)), ...Array.from({ length: 6 }, (_, i) => paint(cone(.09, .22, 4), '#ffc93c', M4(cos(i * TAU / 6) * .27, 1.88, sin(i * TAU / 6) * .27)))] },
  { n: 'Tiny tree', g: () => [paint(cyl(.06, .09, .3, 6), '#7a4a24', M4(0, 1.82, 0)), paint(cone(.36, .5, 8), '#3f9a45', M4(0, 2.1, 0)), paint(cone(.26, .42, 8), '#55b552', M4(0, 2.4, 0))] },
  { n: 'Lantern', g: () => [paint(cyl(.06, .3, .16, 8), '#3a3350', M4(0, 1.72, 0)), paint(cyl(.2, .2, .34, 8), '#ffe27a', M4(0, 1.94, 0)), paint(cone(.28, .2, 8), '#3a3350', M4(0, 2.2, 0)), paint(new T.TorusGeometry(.1, .025, 5, 10), '#3a3350', M4(0, 2.36, 0))] },
  { n: 'Bird nest', g: () => [paint(new T.TorusGeometry(.27, .1, 6, 12).rotateX(PI / 2), '#9a6a3c', M4(0, 1.66, 0), .15), paint(cyl(.26, .2, .1, 9), '#7a4f2a', M4(0, 1.6, 0)), paint(ball(8), '#bfe6f0', M4(-.1, 1.74, .03, .09, .12, .09)), paint(ball(8), '#bfe6f0', M4(.1, 1.74, -.03, .09, .12, .09)), paint(ball(9), '#ffd23f', M4(0, 1.86, .1, .12)), paint(cone(.05, .12, 5), '#ff7a1f', M4(0, 1.86, -.04, 1, 1, 1, -PI / 2))] },
], SHIRTS = ['#ffb52e', '#3fae8c', '#e0567f', '#6c7be0', '#f3efe2'];
const me = new T.Group(), rig = new T.Group(), shirt = new T.MeshLambertMaterial({ vertexColors: true, color: col(SHIRTS[0]) }); me.add(rig);
const bodyM = mesh(SKIN.body, shirt), headM = mesh(SKIN.head), packM = mesh(SKIN.pack), hatM = mesh(merge(HATS[0].g())), limb = (g, x, y, m = flat) => { const o = mesh(g, m); o.position.set(x, y, 0); rig.add(o); return o; };
rig.add(bodyM, headM, packM, hatM); const legs = [limb(SKIN.leg, -.14, .5), limb(SKIN.leg, .14, .5)], arms = [limb(SKIN.arm, -.36, 1.08, shirt), limb(SKIN.arm, .36, 1.08, shirt)]; scene.add(me);
const blob = new T.Mesh(disc, shade(.38)); scene.add(blob);
const dress = (hat, s) => { hatM.geometry.dispose(); hatM.geometry = merge(HATS[hat].g()); shirt.color.copy(col(SHIRTS[s])); };

// ---------- bits flying about ----------
const NB = 260, bitM = new T.InstancedMesh(new T.TetrahedronGeometry(.16), new T.MeshLambertMaterial(), NB), bits = Array.from({ length: NB }, () => ({ l: 0 })); let bn = 0; bitM.frustumCulled = false; scene.add(bitM); const O = new T.Object3D(), C = new T.Color(); for (let i = 0; i < NB; i++) { O.scale.setScalar(0); O.updateMatrix(); bitM.setMatrixAt(i, O.matrix); bitM.setColorAt(i, C.set(1, 1, 1)); }
function burst(x, y, f, n, c, sp = 4, up = 4, size = 1, wide = .5) { const cs = [].concat(c).map(col); for (let i = 0; i < n; i++) { const b = bits[bn], a = random() * TAU, v = random() * sp; Object.assign(b, { x: x + (random() - .5) * wide * 2, y, z: -f + (random() - .5) * wide, vx: cos(a) * v, vy: random() * up, vz: sin(a) * v, l: .7 + random() * .7, s: size * (.6 + random() * .9), r: random() * 6 }); bitM.setColorAt(bn, cs[i % cs.length]); bn = (bn + 1) % NB; } bitM.instanceColor.needsUpdate = true; }
const NA = 130, airP = new Float32Array(NA * 3), airS = Array.from({ length: NA }, () => [random() * 34, random() * 13, random() * 44, random() * 9]), airG = new T.BufferGeometry(); airG.setAttribute('position', new T.BufferAttribute(airP, 3)); const airMat = new T.PointsMaterial({ size: .17, transparent: true, opacity: .85, depthWrite: false }), air = new T.Points(airG, airMat); air.frustumCulled = false; scene.add(air);

// ---------- one group of models per section, made the first time it is near ----------
const made = [];
function section(i) {
  if (made[i]) return made[i]; const S = SEC[i], a = S.act, k = LOOK[a], g = new T.Group(), r = rng(i * 97 + 11), upd = [], flags = []; g.upd = upd; made[i] = g; scene.add(g);
  const spots = [], deep = S.wet ? 3 : 16, bank = (f0, f1, s, from) => { const m = slab(s < 0 ? -46 : from, s < 0 ? -from : 46, f0, f1, a, { bank: 1, deep }); m.castShadow = false; g.add(m); };
  for (const q of S.ground) {
    if (q.kind === 'rock') { continue; } g.add(slab(q.x0, q.x1, q.f0, q.f1, a, { ice: q.kind === 'ice', deep }));
    for (const s of [-1, 1]) { const e = s < 0 ? -q.x0 : q.x1; if (e >= 6) { bank(q.f0, q.f1, s, 6); spots.push([s, q.f0, q.f1, 7.4, 0]); } else if (abs(s < 0 ? q.x0 : q.x1) < 6 && !S.ground.some(o => o !== q && o.f0 === q.f0 && (s < 0 ? o.x0 < q.x0 : o.x1 > q.x1)) && !S.traps.some(t => t.k === 'pit' && t.c.f0 === q.f0)) { if (S.wet) { bank(q.f0, q.f1, s, 9.5); spots.push([s, q.f0, q.f1, 10.6, 0]); } else spots.push([s, q.f0, q.f1, 10, -9.5]); } }
  }
  if (!i) { g.add(slab(-6, 6, -30, 0, a, { deep })); for (const s of [-1, 1]) { bank(-30, 0, s, 6); spots.push([s, -30, 0, 7.4, 0]); } spots.push([-1, -30, -14, 0, 0], [1, -30, -14, 1, 0]); }
  for (const t of S.traps) if (t.k === 'pit') for (const s of [-1, 1]) if ((s < 0 ? -t.c.x0 : t.c.x1) >= 6) { bank(t.c.f0, t.c.f1, s, 6); spots.push([s, t.c.f0, t.c.f1, 7.4, 0]); }
  // forest on both sides, leaving room for the trees that have plans
  const taken = S.traps.filter(t => t.c.x && abs(t.c.x) > 6).map(t => [Math.sign(t.c.x), t.c.f]), put3 = [[], [], [], [], [], []]; /* three shapes near the trail, the same three further out, where no shadow would show */
  for (const [s, f0, f1, x0, y] of spots) for (let f = f0 + .8; f < f1 - .4; f += 1.15) for (let n = 0; n < 2; n++) { const x = x0 + (n ? 4 + r() * 20 : r() * 2.4), ff = min(f1 - .5, f + r()); if (r() < (n ? .2 : .35) || (x < 11 && taken.some(q => q[0] === s && abs(q[1] - ff) < 2.3))) continue; put3[floor(r() * 3) + (x > 13 ? 3 : 0)].push([s * x, y, ff, .72 + r() * .5, r() * 6]); }
  put3.forEach((list, v) => { if (!list.length) return; for (const [geo, m] of [[TREES[a][v % 3].wood, flat], [TREES[a][v % 3].top, leafy]]) { const im = new T.InstancedMesh(geo, m, list.length); list.forEach(([x, y, f, s, q], n) => { O.position.set(x, y, -f); O.rotation.set(0, q, 0); O.scale.setScalar(s); O.updateMatrix(); im.setMatrixAt(n, O.matrix); }); im.castShadow = v < 3; im.receiveShadow = true; im.frustumCulled = false; g.add(im); } });
  // tufts, flowers and stones along the edges
  const small = [], tuft = (x, f) => { const h = .25 + r() * .3; for (let n = 0; n < 3; n++) small.push(paint(cone(.07, h, 3), k.grass[n % 2], M4(x + (r() - .5) * .3, h / 2, -f + (r() - .5) * .3, 1, 1, 1, (r() - .5) * .7, r() * 3, (r() - .5) * .7))); };
  for (const [s, f0, f1, x0, y] of spots) { if (y || x0 > 8) continue; for (let n = (f1 - f0) * 2.4; n > 0; n--) { const x = s * (3.4 + r() * 4.5), f = f0 + .4 + r() * (f1 - f0 - .8), q = r(); if (q < .7) tuft(x, f); else if (q < .85 && abs(x) > 5) small.push(paint(ico(0), a === 3 ? '#dfe8f0' : '#9a958c', M4(x, .08, -f, .2 + r() * .3, .16 + r() * .2, .25, 0, r() * 3), .3)); else if (a !== 3) { const c = ['#fff3f7', '#d8f58a', '#ffcf5a', '#fff', '#ff9ad0', '#ffe27a', '#ffffff'][a]; small.push(paint(cyl(.02, .02, .3, 3), '#4c8a3a', M4(x, .15, -f)), paint(ico(0), c, M4(x, .33, -f, .1, .07, .1))); } } }
  if (small.length) { const m = mesh(merge(small), flat, false); g.add(m); }

  const base = flag(); put(base, 1.5, 0, S.f0 + 2); g.add(base); g.flag = base; flags.push(base);
  for (const p of S.props) {
    if (p.k === 'sign') g.add(put(signpost(p.text), p.x, 0, p.f));
    if (p.k === 'flag') { const o = flag(); o.cloth.material = clothOff; put(o, p.x + 1.5, 0, p.f); flags.push(o); g.add(o); }
    if (p.k === 'rocks') { const l = []; for (let n = 0; n < 7; n++) l.push(paint(ico(1), ['#8f8b86', '#a39e96', '#7d7a78'][n % 3], M4((r() - .5) * .6, .5 + (n % 3) * .75, (n / 6 - .5) * 2.4, .75, .85, .7, r(), r(), r()), .3, a === 3 ? '#fff' : null)); g.add(put(mesh(merge(l)), p.x, 0, p.f)); }
    if (p.k === 'basket') { const l = [paint(cyl(.75, .55, .6, 12), '#c48d4e', M4(0, .3, 0)), paint(new T.TorusGeometry(.62, .06, 5, 14, PI), '#9c6a35', M4(0, .5, 0))]; const o = new T.Group(); o.add(mesh(merge(l))); for (let n = 0; n < 5; n++) { const q = mesh(appleGeo); q.scale.setScalar(.27); q.position.set(cos(n * 1.3) * .33, .68, sin(n * 1.3) * .33); o.add(q); } g.add(put(o, p.x, 0, p.f)); }
    if (p.k === 'axe') { g.add(put(mesh(merge([paint(cyl(.7, .85, .7, 11), '#a8794c', M4(0, .35, 0), 0, '#ecc88c'), paint(cyl(.07, .07, 1.7, 6), '#d9a05b', M4(.45, 1.35, 0, 1, 1, 1, 0, 0, -.6)), paint(box(.62, .5, .12), '#dbe4ea', M4(.02, .85, 0, 1, 1, 1, 0, 0, -.6)), paint(box(.18, .5, .14), '#e0342c', M4(.16, .94, 0, 1, 1, 1, 0, 0, -.6))])), p.x, 0, p.f)); }
  }
  if (S.acorn) { const o = new T.Group(), m = new T.Mesh(nutGeo, gold); m.scale.setScalar(.38); m.castShadow = true; o.add(m); put(o, S.acorn.x, S.acorn.y, S.acorn.f); g.add(o); g.nut = o; }
  upd.push((w, t) => { for (const f of flags) f.wave(t); });
  for (const t of S.traps) trap(g, t, a, r, i);
  if (i === SEC.length - 1) for (let n = -12; n < 13; n++) { const o = mesh(TREES[a][abs(n) % 3].wood), q = mesh(TREES[a][abs(n) % 3].top, leafy); for (const m of [o, q]) { put(m, n * 2.6, 0, S.f1 + 3 + abs(n % 3)); g.add(m); } if (n === 0) g.add(slabBack(S.f1, a)); }
  return g;
}
const slabBack = (f, a) => slab(-46, 46, f, f + 26, a, { bank: 1, deep: 16 });

const woodOf = {}, wood = a => woodOf[a] || (woodOf[a] = { arm: armGeo(LOOK[a].trunk), hand: handGeo(LOOK[a].trunk), root: rootGeo(['#7a4a2c', '#5f4a3a', '#8a4a30', '#6d5040', '#5a3a58', '#4d4668', '#8d6070'][a]) });
function trap(g, src, a, r, sec) {
  const c = src.c, id = src.id, k = LOOK[a], W = wood(a), add = o => { g.add(o); return o; }, look = (o, x) => { o.face.rotation.y = -clamp(x / 7, -1, 1) * .85; const y = o.face.rotation.y; o.face.position.x = sin(y) * .2; }, on = fn => g.upd.push((w, t, dt) => fn(w.traps[id], w, t, dt));
  if (src.k === 'fall') {
    const o = add(evil(a, id)); put(o, c.x, 0, c.f); look(o, c.x); let down = false, shake = 0;
    on((t, w, tm, dt) => { const q = KIND.fall.ang(t), hit = q > 1.57, u = t.s.t - (c.delay || 0) - FALL; o.rotation.set(-q * c.df, 0, -q * c.dx); if (hit && !down) { down = true; burst(c.x + c.dx * 8, .8, c.f + c.df * 8, 34, k.leaf, 6, 6, 1.5, c.dx ? 4 : 1.2); } if (!hit) down = false; o.top.visible = !hit; if (hit && u < .3) o.rotation.z += sin(u * 40) * .03 * (1 - u / .3) * c.dx; o.position.y = hit ? .32 : 0; mood(o.face, t.s.on, tm, dt); });
  }
  if (src.k === 'swat') {
    const s = Math.sign(c.x), o = add(evil(a, id)); put(o, c.x + s * .9, 0, c.f); look(o, c.x); const y = c.low ? .38 : 1.25, arm = add(mesh(W.arm)), hand = add(mesh(W.hand)); hand.scale.set(c.low ? .8 : 1.25, c.low ? .8 : 1.25, c.low ? .8 : 1.25); if (s > 0) hand.rotation.y = PI;
    on((t, w, tm, dt) => { const q = KIND.swat.out(t), len = max(.25, c.len * q), x0 = c.x + s * .6; arm.visible = hand.visible = q > .01; arm.scale.set(len + .6, c.low ? 1.1 : 1.5, c.low ? 1.1 : 1.5); put(arm, x0 - s * (len + .6) / 2, y, c.f); put(hand, c.x - s * len, y, c.f); o.rotation.z = s * q * .1; mood(o.face, t.s.on && (!c.per || q > 0), tm, dt); });
  }
  if (src.k === 'drop') {
    const s = c.r * (c.what === 'piano' ? .85 : .8), o = add(mesh(c.what === 'apple' ? appleGeo : c.what === 'piano' ? pianoGeo : acornGeo)), sh = add(new T.Mesh(disc, shade(.45))); let was = 0;
    on((t, w) => { const u = beat(c, t.s.t), y = KIND.drop.y(t), live = t.s.on && u > 0 && u < 2.2; o.visible = live; sh.visible = live && u < .55; if (!live) { was = 0; return; } const q = u > 1.7 ? max(0, 1 - (u - 1.7) * 2) : 1, sq = u > .55 && u < .75 ? 1 - sin((u - .55) * 5 * PI) * .3 : 1; o.scale.set(s * q * (2 - sq), s * q * sq, s * q * (2 - sq)); put(o, c.x, y + s * .85 * sq, c.f); o.rotation.set(0, c.what === 'piano' ? .3 : 0, u < .55 ? 0 : .3); put(sh, c.x, .03, c.f); sh.scale.setScalar(c.r * (.4 + clamp(u / .55) * .8)); if (u >= .55 && !was) { was = 1; burst(c.x, .2, c.f, 14, [k.path, k.grass[0]], 5, 4, 1); } });
  }
  if (src.k === 'spike') {
    const rf = c.rf || c.r, n = max(1, Math.round(c.r / .95)), m = max(1, Math.round(rf / .95)), all = new T.Group(), y0 = c.y || 0; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = n > 1 ? mix(-c.r + .5, c.r - .5, i / (n - 1)) : 0, f = m > 1 ? mix(-rf + .5, rf - .5, j / (m - 1)) : 0, o = mesh(W.root); o.position.set(x + (r() - .5) * .2, 0, f + (r() - .5) * .2); o.rotation.y = r() * 6; all.add(o); if (c.r < 5) { const q = new T.Mesh(crackGeo, crackMat); put(q, c.x + x, y0 + .025, c.f - f); q.rotation.y = r() * 6; add(q); } } add(all); let was = 0;
    on(t => { const q = KIND.spike.up(t); all.visible = q > .01; put(all, c.x, y0 - 2.5 * (1 - q), c.f); if (q > .2 && !was) { was = 1; burst(c.x, .2, c.f, 18, [k.path, k.side], 4, 7, 1, c.r); } if (q < .05) was = 0; });
  }
  if (src.k === 'pit') {
    const o = add(slab(c.x0, c.x1, c.f0, c.f1, a, { deep: 1 })), l = []; for (let i = 0; i < 26; i++) l.push(paint(box(.3, .03, .2), k.leaf[i % k.leaf.length], M4(mix(c.x0 + .3, c.x1 - .3, r()), .04, -mix(c.f0 + .3, c.f1 - .3, r()), 1, 1, 1, (r() - .5) * .4, r() * 3, (r() - .5) * .4))); if (a === 2 || a >= 4) o.add(mesh(merge(l), flat, false));
    on(t => { const d = KIND.pit.sink(t); o.position.y = -d; o.rotation.z = d * .02; o.visible = d < 18; });
  }
  if (src.k === 'shoot') {
    const stump = !!c.df, o = add(stump ? new T.Group() : evil(a, id)); if (stump) { o.add(mesh(merge([paint(cyl(.55, .75, 1.6, 10), k.trunk, M4(0, .8, 0), 0, '#e6c08a')]))); o.face = face(.85); o.face.position.set(0, .85, .2); o.add(o.face); put(o, c.x, 0, c.f + .5); } else { put(o, c.x + Math.sign(c.x) * .4, 0, c.f); look(o, c.x); }
    const shots = Array.from({ length: Math.ceil(c.len / c.v / c.per) + 1 }, () => add(mesh(coneGeo)));
    on((t, w, tm, dt) => { for (const s of shots) s.visible = false; let q = 0; KIND.shoot.each(t, (x, f, n) => { const s = shots[n % shots.length]; s.visible = true; put(s, x, .95, f); s.rotation.set(c.df ? 0 : tm * 14, c.df ? 0 : PI / 2, c.df ? tm * 14 : 0); }); const u = t.s.on ? ((t.s.t - (c.delay || 0)) % c.per) / c.per : 0; q = t.s.on && t.s.t > (c.delay || 0) - .3 ? max(0, 1 - min(u, 1 - u) * 6) : 0; o.scale.set(1 + q * .1, 1 - q * .08, 1 + q * .1); mood(o.face, t.s.on, tm, dt); if (o.face.mouth) o.face.mouth.scale.set(.8 + q * .4, 1, .8 + q * 1.1); });
  }
  if (src.k === 'roll') {
    const snow = a === 3, l = [paint(ico(2), snow ? '#f3f9ff' : k.trunk === '#d9cdbb' ? '#9a6a45' : k.trunk, M4(0, 0, 0), .12)]; if (!snow) for (let i = 0; i < 14; i++) { const y = 1 - i / 7, q = Math.sqrt(max(0, 1 - y * y)), h = i * 2.4; l.push(paint(cone(.12, .35, 5), '#6b4426', M4(cos(h) * q, y, sin(h) * q, 1, 1, 1, sin(h), 0, -cos(h)))); } else for (let i = 0; i < 4; i++) l.push(paint(cyl(.04, .06, .8, 5), '#6d4c3d', M4(cos(i * 1.7) * .8, sin(i * 2.4) * .6, sin(i * 1.7) * .8, 1, 1, 1, i, 0, i * 2)));
    const o = add(mesh(merge(l))); o.scale.setScalar(c.r); const f0 = face(c.r * .55); add(f0); let was = false;
    on((t, w, tm, dt) => { const gone = KIND.roll.gone(t), f = KIND.roll.pos(t), live = t.s.on && !gone && t.s.t > (c.delay || 0); if (gone && t.s.on && !was) { was = true; burst(c.x, 1, c.end, 40, snow ? '#fff' : [k.trunk, '#6b4426'], 7, 8, 2, c.r); } if (!t.s.on) was = false; o.visible = live; put(o, c.x, c.r * .97, f); o.rotation.x = -c.dir * (f - c.f) / c.r; f0.visible = live; put(f0, c.x, c.r * 1.05, f - c.r * .82); f0.scale.setScalar(c.r * .55); });
  }
  if (src.k === 'chase') {
    const o = add(evil(a, id)), lg = []; for (let i = 0; i < 4; i++) { const q = mesh(cone(.24, 1.5, 6).rotateX(PI).translate(0, -.6, 0), plain(k.trunk)); q.position.set(i % 2 ? .45 : -.45, 1.15, i < 2 ? .3 : -.3); o.add(q); lg.push(q); } for (const s of [-1, 1]) { const q = mesh(W.arm); q.scale.set(1.9, 1, 1); q.position.set(s * 1.2, 3.4, .2); q.rotation.z = s * .6; o.add(q); const h = mesh(W.hand); h.scale.setScalar(.8); h.position.set(s * 2.1, 4, .2); if (s < 0) h.rotation.y = PI; o.add(h); q.visible = h.visible = false; lg.push(q, h); } o.scale.setScalar(.42); o.face.size = 2.5; // short enough to see over when it is behind you
    on((t, w, tm, dt) => { const s = t.s, live = s.on && s.t > (c.delay || 0), run = live && !s.down, h = run ? abs(sin(tm * 11)) * .35 : 0; put(o, s.x, live ? h + .15 : 0, s.f); if (c.x === 0) o.visible = live; lg.forEach((q, i) => { if (i < 4) { q.visible = live; q.rotation.x = run ? sin(tm * 11 + (i % 2) * PI) * .9 : 0; } else q.visible = live; }); const back = w.p.f < s.f - .4; o.rotation.set(s.down ? -min(1, (s.down / .5) ** 2) * PI / 2 : run ? (back ? .14 : -.14) : 0, run && !back ? PI : 0, run ? sin(tm * 11) * .08 : 0); if (s.down) o.position.y = .35; o.face.rotation.y = 0; mood(o.face, s.on, tm, dt); });
  }
  if (src.k === 'clap') {
    const two = [-1, 1].map(s => { const o = add(evil(a, id + s + 1)); look(o, s * 6); return [s, o]; });
    on((t, w, tm, dt) => { const q = KIND.clap.shut(t); for (const [s, o] of two) { o.visible = w.p.f < c.f + 1.8; /* never between you and the camera */ put(o, s * mix(7.2, .62, q), 0, c.f); o.rotation.z = q > 0 && q < 1 ? s * .16 * sin(q * PI) : 0; o.top.scale.set(mix(1, .5, q), 1, 1); mood(o.face, true, tm, dt); } if (q === 1 && !two.hit) { two.hit = 1; burst(0, 3, c.f, 14, k.leaf, 5, 4, 1.2); } if (q < .5) two.hit = 0; });
  }
  if (src.k === 'swing') {
    const o = add(new T.Group()), vine = mesh(cyl(.07, .07, 8, 5), plain('#5f8a3a')); vine.position.y = -4; const log = mesh(merge([paint(cyl(.8, .8, 2, 12).rotateX(PI / 2), k.trunk, M4(0, -8, 0)), paint(cyl(.66, .66, 2.04, 12).rotateX(PI / 2), '#e6c08a', M4(0, -8, 0)), paint(cone(.13, .6, 5), k.trunk, M4(-.95, -8, .3, 1, 1, 1, 0, 0, 1.4)), paint(cone(.13, .6, 5), k.trunk, M4(.95, -8, -.3, 1, 1, 1, 0, 0, -1.4))])); o.add(vine, log); put(o, c.x || 0, 9.2, c.f); const bar = add(mesh(cyl(.2, .28, 17, 7).rotateZ(PI / 2), plain(k.trunk))); put(bar, 0, 9.3, c.f); const sh = add(new T.Mesh(disc, shade(.35)));
    on(t => { const q = KIND.swing.pos(t); o.rotation.z = q.a; put(sh, q.x, .04, c.f); sh.scale.set(.9, 1, 1); });
  }
  if (src.k === 'plat' || src.k === 'shy') {
    const o = add(new T.Group()), geo = a === 3 ? floeGeo : a < 2 || a === 5 ? padGeo : slabGeo, m = mesh(geo); m.scale.set(c.w * 1.12, 1, c.d * 1.12); o.add(m); let f = null; if (src.k === 'shy') { f = face(.62); f.position.set(0, .12, c.d * .7); f.rotation.x = -.5; o.add(f); }
    if (geo === slabGeo) { const p = mesh(merge([paint(cyl(.45, .75, 14, 8), k.side, M4(0, -7.8, 0), .1)])); o.add(p); }
    on((t, w, tm, dt) => { const q = KIND[src.k].at(t); put(o, q.x, q.y + (S_wet(sec) ? sin(tm * 2 + id) * .03 : 0), q.f); if (f) { mood(f, t.s.on, tm, dt); } o.rotation.z = c.sink ? sin(tm * 9) * min(.05, -t.s.y * .1) : 0; });
  }
  if (src.k === 'blink') {
    const o = add(new T.Group()), m = mesh(a === 6 ? cloudGeo : slabGeo); m.scale.set(c.w * 1.12, 1, c.d * 1.12); o.add(m); put(o, c.x, 0, c.f); const ring = add(new T.Mesh(new T.RingGeometry(.93, 1, 30).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: col('#ffe9a8'), transparent: true, opacity: .75, depthWrite: false }))); put(ring, c.x, .02, c.f); ring.scale.set(c.w * 1.1, 1, c.d * 1.1); let s = 1;
    on((t, w, tm, dt) => { const q = KIND.blink.left(t); s = q ? min(1, s + dt * 9) : max(0, s - dt * 12); o.visible = s > .02; const z = s * (q > 0 && q < 1 ? .72 + q * .28 : 1); o.scale.set(z, 1, z); o.position.x = c.x + (q > 0 && q < 1 ? sin(tm * 60) * .05 : 0); });
  }
  if (src.k === 'lift') {
    const o = add(new T.Group()), puffs = []; for (let i = 0; i < 9; i++) { const m = new T.Mesh(ringPuff, puffMat); o.add(m); puffs.push(m); } const base = mesh(cloudGeo); base.scale.set(c.w * 1.5, 2.2, c.d * 1.5); base.position.y = -4.4; o.add(base); put(o, c.x, 0, c.f);
    on((t, w, tm, dt) => { const live = KIND.lift.blow(t); puffs.forEach((m, i) => { const u = (tm * .75 + i / 9) % 1; m.visible = live; m.position.y = -4 + u * (c.top + 4.6); const z = .75 + sin(u * PI) * .3; m.scale.set(c.w * z, 1, c.d * z); }); base.scale.y = live ? 2.2 + sin(tm * 14) * .15 : 1.7; });
  }
  if (src.k === 'stare') { // a big one beside the trail, with a searchlight on the ground while it looks
    const o = add(evil(a, id)), s = Math.sign(c.x); o.scale.setScalar(1.25); o.face.size = 2.1; put(o, c.x ? s * 7 : 7, 0, c.f); look(o, c.x || 7); o.face.position.set(o.face.position.x * 2.4, 3.6, .3);
    const len = c.f1 - c.f0, zone = add(new T.Mesh(new T.PlaneGeometry(11.4, len).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: col('#ff4a35'), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); put(zone, 0, .035, (c.f0 + c.f1) / 2);
    const lines = [c.f0, c.f1].map(f => { const m = new T.Mesh(new T.PlaneGeometry(11.4, .16).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: col('#fff4dc'), transparent: true, opacity: .8, depthWrite: false })); put(m, 0, .04, f); return add(m); });
    on((t, w, tm, dt) => { const q = KIND.stare.open(t), f = o.face; f.open = q; f.visible = true; f.scale.set(f.size, f.size * max(.05, q), f.size); zone.material.opacity = q > .4 ? .34 * q : q * .3; zone.material.color.copy(q > .4 ? RED : AMBER); });
  }
  if (src.k === 'spring') { const o = add(mesh(shroom(c.bad && !c.shade ? '#e0342c' : c.bad ? '#3f7fd0' : a === 1 && c.f - SEC[sec].f0 > 20 ? '#e0342c' : '#3f7fd0'))); put(o, c.x, c.y || 0, c.f); on((t, w, tm) => { const h = t.s.hit || 0, q = 1 + sin(h * 40) * h * 1.1; o.scale.set(c.r * (2 - q), c.r * q * .8, c.r * (2 - q)); }); }
  if (src.k === 'wind') on((t, w, tm) => { const v = KIND.wind.force(t); if (abs(v) > .5 && w.p.f > c.f0 - 14 && w.p.f < c.f1 + 2) for (let i = 0; i < 2; i++) { const b = bits[bn]; Object.assign(b, { x: -Math.sign(v) * 9, y: .5 + random() * 3.5, z: -mix(c.f0, c.f1, random()), vx: v * 5.5, vy: 1.5, vz: 0, l: 1.1, s: 1, r: random() * 6 }); bitM.setColorAt(bn, C.copy(col(a === 3 ? '#ffffff' : k.leaf[i]))); bitM.instanceColor.needsUpdate = true; bn = (bn + 1) % NB; } });
  if (src.k === 'boss') {
    const o = add(new T.Group()), l = [paint(cyl(2.7, 4.2, 17, 13), '#4a3448', M4(0, 8, 0), .08)]; for (let i = 0; i < 9; i++) { const h = i * TAU / 9; l.push(paint(cone(1, 6, 6), '#4a3448', M4(cos(h) * 4.4, .3, sin(h) * 4.4, 1, 1, 1, sin(h) * 1.25, 0, -cos(h) * 1.25))); } for (let i = 0; i < 7; i++) { const h = i * 1.1; l.push(paint(ico(1), k.leaf[i % 3], M4(cos(h) * 4, 15 + (i % 3), sin(h) * 3, 3.6, 2.6, 3.4), .25)); } 
    const small = !!c.small, stump = [paint(cyl(4.6, 5.6, 2.4, 16), k.trunk, M4(0, 1.2, 0), .04, '#f0cfa8')]; if (small) { for (const q of [4, 2.9, 1.8]) stump.push(paint(new T.TorusGeometry(q, .07, 4, 26).rotateX(PI / 2), '#c99a74', M4(0, 2.4, 0))); stump.push(paint(cyl(.3, .42, 1.9, 8), '#8a5636', M4(0, 3.3, 1.6)), paint(ico(1), '#7ed26b', M4(0, 5, 1.6, .95, .8, .95), .22), paint(ico(1), '#a4e58a', M4(.45, 5.5, 1.6, .5, .45, .5), .2), paint(ico(0), '#7ed26b', M4(-.75, 3.9, 1.7, .4, .1, .22, 0, 0, .5))); }
    o.add(mesh(merge(small ? stump : l))); const f = face(small ? 1.15 : 3.4); f.position.set(0, small ? 3.55 : 5.4, small ? 1.72 : 2.3); f.size = small ? 1.15 : 3.4; o.add(f); put(o, 0, 0, c.f + 3);
    const arms = [-1, 1].map(s => { const q = new T.Group(), m = mesh(W.arm), h = mesh(W.hand); m.scale.set(6, 2.6, 2.6); m.position.x = s * 3; h.scale.setScalar(2.2); h.position.x = s * 6.2; if (s < 0) h.rotation.y = PI; q.add(m, h); q.position.set(s * 2.4, 9, .5); if (small) { q.scale.setScalar(.2); q.position.set(s * .3, 3.6, 1.7); } o.add(q); return q; });
    const post = c.box.map(([x, ff]) => { const q = new T.Group(); q.add(mesh(merge([paint(box(.2, 1.1, .2), '#7a4a24', M4(0, .55, 0)), paint(box(.75, .5, .95), '#e8503a', M4(0, 1.3, 0)), paint(cyl(.375, .375, .95, 12).rotateX(PI / 2), '#e8503a', M4(0, 1.55, 0)), paint(box(.5, .08, .04), '#3a1612', M4(0, 1.5, .49))]))); q.fl = mesh(box(.07, .5, .3), plain('#ffd23f')); q.fl.position.set(.44, 1.75, 0); q.ring = new T.Mesh(new T.RingGeometry(1.05, 1.3, 28).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: col('#ffd23f'), transparent: true, opacity: .9, depthWrite: false })); q.ring.position.y = .05; q.add(q.fl, q.ring); add(put(q, x, 0, ff)); return q; });
    const warn = new T.MeshBasicMaterial({ color: col('#ff3b2f'), transparent: true, opacity: .75, depthWrite: false, side: T.DoubleSide }), pool = Array.from({ length: 34 }, () => { const q = { r: add(new T.Mesh(new T.RingGeometry(.82, 1, 26).rotateX(-PI / 2), warn)), d: add(new T.Mesh(disc, shade(.3))), s: add(mesh(W.root)), n: add(mesh(acornGeo)) }; return q; });
    on((t, w, tm, dt) => { o.visible = w.sec <= t.sec; /* already forgiven: out of the camera's way */
      const s = t.s; mood(f, true, tm, dt); f.position.x = clamp(w.p.x * .08, -.5, .5); const cheer = w.won; f.brows.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * (cheer ? -.35 : .45); q.position.y = cheer ? .86 : .74; }); f.mouth.rotation.y = cheer ? PI : 0; arms.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * (cheer ? .9 + sin(tm * 8) * .25 : -.35 + sin(tm * 2 + i) * .15 + (s.on && s.next < .3 ? .7 : 0)); }); o.rotation.z = sin(tm * 1.3) * .015;
      post.forEach((q, i) => { const got = s.got && s.got[i]; q.ring.visible = !got; q.ring.scale.setScalar(1 + sin(tm * 5) * .08); q.fl.rotation.x = got ? PI / 2 : 0; });
      pool.forEach((q, i) => { const e = s.q && s.q[i]; q.r.visible = q.d.visible = q.s.visible = q.n.visible = false; if (!e) return; put(q.r, e.x, .06, e.f); q.r.scale.setScalar(e.r); if (e.t < (e.k === 'drop' ? .55 : 0)) { q.r.visible = true; q.d.visible = true; put(q.d, e.x, .05, e.f); q.d.scale.setScalar(e.r * clamp(1 + e.t / .9, .1)); } if (e.k === 'spike' && e.t > 0) { const u = e.t < .07 ? e.t / .07 : e.t < .5 ? 1 : max(0, 1 - (e.t - .5) / .3); q.s.visible = true; put(q.s, e.x, -2.5 * (1 - u), e.f); q.s.scale.set(e.r, 1, e.r); } if (e.k === 'drop' && e.t > 0) { q.n.visible = true; const y = max(0, 13 * (1 - (e.t / .55) ** 2)); put(q.n, e.x, y + .7, e.f); q.n.scale.setScalar(.75 * (e.t > .8 ? max(0, 1 - (e.t - .8) * 5) : 1)); } });
    });
  }
}
const RED = col('#ff4a35'), AMBER = col('#ffd23f');
const S_wet = i => SEC[i].wet;

// ---------- each frame ----------
const now = {}, target = {}; for (const [i, k] of LOOK.entries()) { target[i] = { sky: col(k.sky), low: col(k.low), fog: col(k.fog), sun: col(k.sun), amb: col(k.amb), gnd: col(k.gnd), wet: col(k.wet), bits: col(k.bits), sunI: k.sunI, ambI: k.ambI }; } for (const q in target[0]) now[q] = target[0][q].clone ? target[0][q].clone() : target[0][q];
let gy = 0, camX = 0, camF = 0, shake = 0, clock = 0, stride = 0, deadT = 0, spin = [1, 1], first = true, squash = 0;
const v3 = new T.Vector3();
function ambience(act, k) { const g = target[act]; for (const q in g) if (g[q].lerp) now[q].lerp(g[q], k); else now[q] = mix(now[q], g[q], k); scene.fog.color.copy(now.fog); hemi.color.copy(now.amb); hemi.groundColor.copy(now.gnd); hemi.intensity = now.ambI; sun.color.copy(now.sun); sun.intensity = now.sunI; sky.material.uniforms.a.value.copy(now.sky); sky.material.uniforms.b.value.copy(now.low); sky.material.uniforms.s.value.copy(now.sun); waterMat.color.copy(now.wet); airMat.color.copy(now.bits); }
function frame(w, dt, o) { // o: { menu, nuts, reached }
  dt = min(dt, .05); clock += dt; time.value = clock; const p = w.p, act = SEC[w.sec].act; ambience(act, first ? 1 : 1 - Math.exp(-dt * 1.6));
  for (let i = 0; i < SEC.length; i++) { const vis = i >= w.sec - 1 && i <= w.sec + 1; if (vis) { const g = section(i); g.visible = true; for (const f of g.upd) f(w, clock, dt); g.flag.cloth.material = i <= w.sec ? clothOn : clothOff; if (g.nut) { g.nut.visible = w.got !== SEC[i].acorn.id; g.nut.rotation.y = clock * 2; g.nut.position.y = SEC[i].acorn.y + sin(clock * 3) * .1; g.nut.children[0].material = o.nuts[SEC[i].acorn.id] ? ghost : gold; } } else if (made[i]) made[i].visible = false; }
  // hiker
  const sp = hypot(p.vx, p.vf); put(me, p.x, p.dead && p.dead !== 'water' && p.dead !== 'cliff' ? max(p.y, p.y > -.7 ? .12 : p.y) : p.y, p.f);
  if (p.dead) { if (!deadT) spin = [random() * 8 + 5, (random() - .5) * 9]; deadT += dt; const still = p.y <= .05 && abs(p.vy) < 1.2 && p.dead !== 'cliff' && p.dead !== 'water'; if (!still) { rig.rotation.x += spin[0] * dt; rig.rotation.z += spin[1] * dt; } rig.position.y = .1; rig.scale.set(1, 1, 1); if (p.dead === 'spike' || p.dead === 'boss') rig.rotation.y += dt * 9; legs[0].rotation.x = 1; legs[1].rotation.x = -1; arms[0].rotation.set(0, 0, -2.4); arms[1].rotation.set(0, 0, 2.4); me.visible = !(p.dead === 'water' && p.y < -1.2) && !(p.dead === 'fall' && deadT < 0); if (p.dead === 'fall' || p.dead === 'drop' || p.dead === 'roll') rig.scale.set(1.25, .4, 1.25); }
  else {
    if (deadT) { deadT = 0; rig.rotation.set(0, 0, 0); } me.visible = true; let d = -p.face - rig.rotation.y; d = atan2(sin(d), cos(d)); rig.rotation.set(0, rig.rotation.y + d * min(1, dt * 14), 0); stride += sp * dt * 2.3; const a = p.on ? min(1, sp / 4) : 0; squash = mix(squash, p.on ? 0 : clamp(p.vy * .02, -.12, .16), min(1, dt * 14));
    rig.position.y = abs(sin(stride)) * .07 * a; rig.scale.set(1 - squash * .5, 1 + squash, 1 - squash * .5); rig.rotation.x = -.1 * a;
    if (o.wave) { legs[0].rotation.x = legs[1].rotation.x = 0; arms[0].rotation.set(0, 0, -.2); arms[1].rotation.set(0, 0, 2.5 + sin(clock * 9) * .35); }
    else if (p.on) { legs[0].rotation.x = sin(stride) * 1 * a; legs[1].rotation.x = -sin(stride) * 1 * a; arms[0].rotation.set(-sin(stride) * .9 * a, 0, -.15); arms[1].rotation.set(sin(stride) * .9 * a, 0, .15); headM.rotation.z = sin(clock * 1.7) * .03; }
    else { legs[0].rotation.x = .7; legs[1].rotation.x = -.5; arms[0].rotation.set(0, 0, -2.2); arms[1].rotation.set(0, 0, 2.2); }
  }
  let floorY = null; for (const b of w.floor.concat(w.boxes())) if (p.x > b.x0 - .15 && p.x < b.x1 + .15 && p.f > b.f0 - .15 && p.f < b.f1 + .15 && b.y1 <= p.y + .3 && (floorY === null || b.y1 > floorY)) floorY = b.y1; blob.visible = floorY !== null && !p.dead; if (blob.visible) { put(blob, p.x, floorY + .035, p.f); const q = 1 - clamp((p.y - floorY) / 5, 0, .5); blob.scale.setScalar(.42 * q); }
  // bits
  for (let i = 0; i < NB; i++) { const b = bits[i]; if (b.l <= 0) continue; b.l -= dt; b.vy -= 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < .05 && b.y > -.4) { b.y = .05; b.vy = 0; b.vx *= .8; b.vz *= .8; } b.r += dt * 7; O.position.set(b.x, b.y, b.z); O.rotation.set(b.r, b.r * .7, 0); O.scale.setScalar(b.l > 0 ? b.s * min(1, b.l * 3) : 0); O.updateMatrix(); bitM.setMatrixAt(i, O.matrix); } bitM.instanceMatrix.needsUpdate = true;
  // camera: always behind, always looking up the trail
  const portrait = cam.aspect < 1; if (!p.dead) { gy = mix(gy, clamp(p.y, -1, 4) * .55, min(1, dt * 5)); } const tf = p.dead ? camF : p.f; camF = first ? p.f : mix(camF, tf, min(1, dt * 12)); camX = first ? 0 : mix(camX, p.dead ? camX : p.x, min(1, dt * 6)); shake = max(0, shake - dt * 1.6); const sh = o.calm ? 0 : shake * shake * .5, sx = sin(clock * 71) * sh, sy = cos(clock * 83) * sh;
  if (o.menu) { const a = sin(clock * .25) * .15 + (portrait ? 0 : .5), q = portrait ? 5.4 : 4.6; cam.position.set(p.x + sin(PI + a) * q * (portrait ? .4 : 1), portrait ? 2.1 : 1.7, -p.f - q); v3.set(p.x + (portrait ? 0 : 1.7), portrait ? .1 : 1.25, -p.f); cam.up.set(0, 1, 0); cam.lookAt(v3); }
  else { const big = SEC[w.sec].boss ? 1 : 0, h = (portrait ? 6.7 : 5.1) + big * .4, b = (portrait ? 10.4 : 8.4) + big * 2.4; cam.position.set(camX * .6 + sx, h + gy + sy, -camF + b); v3.set(camX * .72 + sx, 1.1 + gy + big * 1.1, -camF - (portrait ? 4.5 : 5)); cam.lookAt(v3); }
  sky.position.copy(cam.position); water.position.set(0, SEC[w.sec].wet ? -1.35 : -7.6, -p.f - 40); // over cliffs the same sheet is a sea of mist
  sun.target.position.set(0, 0, -p.f - 4); sun.position.set(-11, 26, -p.f + (o.menu ? -16 : 9));
  const snow = act === 3, leafs = act === 2 || act === 6; for (let i = 0; i < NA; i++) { const s = airS[i], q = clock * (snow ? 1.6 : leafs ? 1 : .25) + s[3]; airP[i * 3] = p.x - 17 + ((s[0] + sin(q) * 1.2 + (act < 2 || act === 4 || act === 5 ? sin(clock * .3 + s[3]) * 2 : clock * .5)) % 34 + 34) % 34; airP[i * 3 + 1] = ((s[1] - (snow || leafs ? clock * (snow ? 1.7 : 1.1) : -sin(clock * .5 + s[3]))) % 13 + 13) % 13; airP[i * 3 + 2] = -p.f + 6 - ((s[2] - p.f % 44) % 44 + 44) % 44; } airG.attributes.position.needsUpdate = true;
  first = false; gl.render(scene, cam);
}
const ghost = new T.MeshPhongMaterial({ color: col('#ffc02e'), transparent: true, opacity: .35 });
function resize() { const W = innerWidth, H = innerHeight; gl.setSize(W, H, false); cam.aspect = W / H; cam.fov = cam.aspect < .8 ? 58 : cam.aspect < 1.2 ? 54 : 48; cam.updateProjectionMatrix(); }
return { frame, resize, burst, dress, HATS, SHIRTS, LOOK, cam, scene, shake: v => { shake = max(shake, v); }, cut: () => { first = true; deadT = 0; rig.rotation.set(0, 0, 0); }, warm: i => { if (i < SEC.length) section(i); } };
};
