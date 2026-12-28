// Windup Showdown: rules, movement, blasters, rivals, sound and controls. Models are in toys.js.
(() => {
const $ = id => document.getElementById(id), T = window.THREE;
if (!T) { $('broken').hidden = false; return; }
let gl; try { gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true }); } catch { $('broken').hidden = false; return; }
gl.outputEncoding = T.sRGBEncoding; gl.toneMapping = T.LinearToneMapping; gl.toneMappingExposure = .92; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
const K = window.Toys(T), { sin, cos, PI, min, max, abs, hypot, floor, random, sign } = Math, TAU = PI * 2;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => max(a, min(b, x)), any = a => a[floor(random() * a.length)];
const turn = a => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; };

// ---------- blasters and gadgets ----------
const W = {
  cork: { s: 0, n: 'Cork Popper', d: 'Steady stream of corks. Good at any range.', dmg: 13, rate: .115, mag: 24, rl: 1.4, spr: .009, auto: 1, zoom: 55, like: 11 },
  marble: { s: 0, n: 'Marble Scatter', d: 'Nine marbles at once. Huge up close, weak far away.', dmg: 9, pel: 9, rate: .75, mag: 5, rl: 1.7, spr: .06, fall: [6, 20], zoom: 62, like: 5 },
  band: { s: 0, n: 'Band Snapper', d: 'One big snap. Aim first, then hit the head or key for a knockout.', dmg: 70, rate: 1, mag: 4, rl: 1.8, spr: .05, zoom: 22, scope: 1, like: 17 },
  glitter: { s: 0, n: 'Glitter Mortar', d: 'Lobs glitter that bursts. Can bounce you up, too.', dmg: 62, rate: .85, mag: 3, rl: 1.8, spr: .004, shot: { v: 25, g: 9, r: 3.3 }, zoom: 60, like: 10 },
  pea: { s: 1, n: 'Pea Pistol', d: 'Accurate and quick. Hold or tap.', dmg: 21, rate: .18, mag: 10, rl: 1, spr: .004, zoom: 55, like: 12 },
  button: { s: 1, n: 'Button Spinner', d: 'Sprays buttons fast. Best close in.', dmg: 8, rate: .068, mag: 24, rl: 1.3, spr: .035, auto: 1, zoom: 60, like: 7 },
  ruler: { s: 2, n: 'Wooden Ruler', d: 'Fast swats with long reach.', dmg: 38, rate: .4, reach: 2.8, like: 2 },
  hammer: { s: 2, n: 'Squeaky Hammer', d: 'Slow, but it hits hard and sends toys flying.', dmg: 72, rate: .95, reach: 3, knock: 10, like: 2 },
  jack: { s: 3, n: 'Jack Bomb', d: 'Bounces, then pops. Ready again in 11 seconds.', cd: 11 },
  tape: { s: 3, n: 'Sticky Tape', d: 'Patches up 50 health. Ready again in 14 seconds.', cd: 14 },
  // from other eras
  catapult: { s: 0, era: 'Middle Ages', n: 'Pocket Catapult', d: 'Hurls a boulder in a high arc. Big burst, slow to load. Great over cover.', dmg: 80, rate: 1.15, mag: 2, rl: 1.9, spr: .004, shot: { v: 19, g: 15, r: 3.7, look: 'rock' }, zoom: 60, like: 11 },
  disco: { s: 0, era: '1970s', n: 'Disco Flinger', d: 'Flings records that bounce off walls. Bank a shot round a corner.', dmg: 36, rate: .4, mag: 8, rl: 1.6, spr: .006, shot: { v: 32, g: 1.5, hit: 1, skip: 3, life: 2.4, look: 'disc' }, zoom: 58, like: 10 },
  zapper: { s: 0, era: 'Space Age', n: 'Star Zapper', d: 'Three quick zaps with every pull. Keep all three on target.', dmg: 14, burst: 3, rate: .44, mag: 21, rl: 1.5, spr: .008, zoom: 48, like: 14 },
  sling: { s: 1, era: 'Stone Age', n: 'Pebble Sling', d: 'Hard-hitting pebbles that drop as they fly. Aim a little high.', dmg: 33, rate: .42, mag: 6, rl: 1.1, spr: .004, shot: { v: 38, g: 10, hit: 1, life: 3, look: 'pebble' }, zoom: 58, like: 11 },
  pirate: { s: 1, era: 'Age of Sail', n: 'Pirate Popper', d: 'Two mighty pops, then a reload. Make them count.', dmg: 46, rate: .5, mag: 2, rl: 1.15, spr: .012, zoom: 56, like: 9 },
  bubble: { s: 1, era: 'Far Future', n: 'Bubble Ray', d: 'A stream of drifting bubbles that are hard to dodge up close.', dmg: 12, rate: .1, mag: 20, rl: 1.3, spr: .03, auto: 1, shot: { v: 19, g: -1.2, hit: 1, life: 1.3, wide: .28, look: 'bubble' }, zoom: 62, like: 7 },
  club: { s: 2, era: 'Stone Age', n: 'Caveman Club', d: 'A heavy thump that shoves rivals back.', dmg: 56, rate: .68, reach: 2.7, knock: 7, like: 2 },
  sword: { s: 2, era: 'Middle Ages', n: 'Cardboard Sword', d: 'The longest reach of any melee toy.', dmg: 46, rate: .54, reach: 3.5, like: 2.6 },
  sand: { s: 3, era: 'Ancient Egypt', n: 'Hourglass', d: 'Slows rivals near you for 3 seconds. Ready again in 13 seconds.', cd: 13 },
  pogo: { s: 3, n: 'Pogo Spring', d: 'Springs you up and forward. Ready again in 6 seconds.', cd: 6 },
};
const SLOT = ['Main', 'Side', 'Melee', 'Gadget'];
const SIZE = [{ n: '1 v 1', d: 'Just you' }, { n: '2 v 2', d: 'One teammate' }, { n: '3 v 3', d: 'Two teammates' }];
const LEVEL = [{ n: 'Easy', star: 2, react: .75, err: .13, turn: 3.2, hurt: .5, fire: .5 }, { n: 'Normal', star: 3, react: .42, err: .07, turn: 5.5, hurt: .75, fire: .75 }, { n: 'Hard', star: 5, react: .22, err: .035, turn: 9, hurt: 1, fire: .95 }];
const TOY_NAME = { Bolt: 'Bolt', Teacup: 'Teacup', Tick: 'Sir Tick', Whirly: 'Whirly' }, WIN = 4, ROUND = 90, R = .4, H = 1.72, EYE = 1.42, STEP = .56, G = 23;

// ---------- save: the arcade reads `w` ----------
const KEY = 'windup-showdown-1';
let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
save = { w: {}, kit: ['cork', 'pea', 'ruler', 'jack'], toy: 'Bolt', arena: 0, size: 0, level: 0, skin: 'Classic', finish: 'Original', sens: 1, vol: .7, mus: .35, auto: true, ...save };
for (let i = 0; i < 4; i++) if (!W[save.kit[i]] || W[save.kit[i]].s !== i) save.kit[i] = ['cork', 'pea', 'ruler', 'jack'][i];
const earned = () => { let n = 0; for (let a = 0; a < K.ARENAS.length; a++) LEVEL.forEach((l, j) => { if (save.w[a + '-' + j]) n += l.star; }); return min(30, n); };
for (const [k, L, d] of [['skin', K.PAINT, 'Classic'], ['finish', K.FINISH, 'Original']]) if (!L[save[k]] || L[save[k]].need > earned()) save[k] = d;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

// ---------- sound: all made here, nothing loaded ----------
let ac, out, dest = null, music, hiss, beat = 0, beatAt = 0;
function wake() {
  if (!ac) try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); music = ac.createGain(); out.connect(ac.destination); music.connect(ac.destination);
    hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; volume();
  } catch { return; }
  if (ac.state !== 'running') ac.resume();
}
const volume = () => { if (ac) { out.gain.value = save.vol * .5; music.gain.value = save.mus * .22; } };
function tone(a, b, len, type = 'sine', v = .4, wait = 0, to = dest || out) { if (!ac) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(max(20, b), t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len); }
function puff(f, len, v = .4, wait = 0, to = dest || out) { if (!ac) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(q); q.connect(g); g.connect(to); s.start(t, random() * .5); s.stop(t + len); }
const near = p => p ? clamp(1.15 - camera.position.distanceTo(p) / 32, .08, 1) : 1;
const SND = {
  cork: v => { tone(520, 190, .07, 'triangle', .5 * v); puff(1800, .05, .4 * v); }, marble: v => { puff(700, .2, .9 * v); tone(210, 70, .16, 'triangle', .7 * v); for (let i = 0; i < 4; i++) tone(1500 + random() * 900, 1200, .04, 'sine', .12 * v, .05 + i * .03); },
  band: v => { tone(880, 110, .22, 'sawtooth', .32 * v); puff(2600, .08, .6 * v); }, glitter: v => { tone(170, 420, .16, 'triangle', .6 * v); puff(500, .15, .5 * v); }, pea: v => tone(900, 380, .07, 'square', .2 * v), button: v => tone(1300, 760, .035, 'square', .15 * v),
  ruler: v => puff(1400, .13, .45 * v), hammer: v => { puff(600, .18, .5 * v); tone(700, 1400, .1, 'sine', .25 * v, .12); }, boom: v => { puff(260, .5, 1 * v); tone(130, 38, .4, 'triangle', .9 * v); for (let i = 0; i < 6; i++) tone(1400 + random() * 1600, 900, .1, 'sine', .08 * v, .05 + i * .04); },
  catapult: v => { puff(500, .12, .6 * v); tone(140, 300, .18, 'triangle', .6 * v); tone(90, 60, .12, 'square', .2 * v, .04); }, disco: v => { tone(420, 1250, .13, 'sawtooth', .16 * v); tone(840, 1680, .1, 'sine', .22 * v, .03); }, zapper: v => tone(1900, 420, .09, 'sawtooth', .2 * v), sling: v => { tone(240, 520, .08, 'sine', .4 * v); puff(1700, .06, .5 * v); },
  pirate: v => { puff(480, .2, .9 * v); tone(260, 60, .16, 'triangle', .8 * v); }, bubble: v => tone(480 + random() * 260, 980, .06, 'sine', .28 * v), sword: v => { puff(2400, .12, .4 * v); tone(900, 1300, .06, 'triangle', .12 * v); }, club: v => { puff(380, .18, .6 * v); tone(120, 70, .14, 'triangle', .4 * v, .06); }, sand: v => { for (let i = 0; i < 6; i++) tone(900 - i * 90, 860 - i * 90, .07, 'triangle', .24 * v, i * .07); puff(3200, .5, .3 * v); },
  hit: () => tone(1250, 1500, .05, 'square', .16), crit: () => { tone(1500, 2100, .08, 'square', .2); tone(2300, 2600, .1, 'sine', .2, .05); }, ouch: () => { puff(350, .12, .6); tone(200, 120, .1, 'square', .2); }, ko: v => { for (let i = 0; i < 9; i++) tone(700 - i * 60, 500 - i * 45, .05, 'square', .2 * v, i * .06); tone(140, 60, .3, 'triangle', .5 * v, .5); },
  jump: v => tone(260, 420, .09, 'sine', .22 * v), boing: v => { tone(160, 620, .28, 'sine', .55 * v); tone(240, 700, .24, 'triangle', .25 * v, .03); }, skid: v => puff(900, .25, .4 * v), load: v => { for (let i = 0; i < 4; i++) puff(3000, .03, .35 * v, i * .09); }, ready: v => tone(620, 930, .08, 'triangle', .3 * v), empty: () => puff(2500, .03, .3), tape: v => puff(2100, .5, .5 * v), step: v => { puff(1500, .035, .16 * v); tone(330, 210, .03, 'triangle', .09 * v); }, land: v => { puff(420, .08, .35 * v); tone(150, 90, .08, 'triangle', .25 * v); }, down: () => [784, 1175, 1568].forEach((f, i) => tone(f, f, .12, 'triangle', .3, i * .05)), tick: () => tone(1100, 1000, .04, 'square', .2), start: () => { tone(520, 520, .1, 'triangle', .4); tone(780, 780, .22, 'triangle', .45, .1); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .2, 'triangle', .4, i * .11)), lose: () => [440, 370, 294].forEach((f, i) => tone(f, f * .97, .25, 'triangle', .35, i * .15)),
};
function play(n, p) {
  if (!ac || !SND[n]) return;
  if (p && ac.createStereoPanner) { const q = p.clone().sub(camera.position).setY(0), s = ac.createStereoPanner(); s.pan.value = q.lengthSq() < .5 ? 0 : clamp(q.normalize().dot(V(1).applyQuaternion(camera.quaternion)) * .85, -1, 1); s.connect(out); dest = s; }
  SND[n](near(p)); dest = null;
}
// A small clockwork tune made up as it goes: ticks, a bass note and plinks from one scale.
function tune() {
  if (!ac || !save.mus || document.hidden) return; if (beatAt < ac.currentTime - .5) beatAt = ac.currentTime + .05;
  while (beatAt < ac.currentTime + .15) { const w = beatAt - ac.currentTime, b = beat % 32, root = [131, 131, 175, 147][b >> 3]; puff(b % 2 ? 3400 : 2200, .03, b % 4 ? .35 : .7, w, music); if (b % 4 === 0) tone(root, root, .2, 'triangle', .8, w, music); if (b % 8 === 6) tone(root * 1.5, root * 1.5, .12, 'triangle', .6, w, music); if ([0, 3, 5, 10, 13, 19, 22, 27].includes(b) || random() < .08) { const f = root * 4 * any([1, 1.125, 1.25, 1.5, 1.667]); tone(f, f, .14, 'sine', .4, w, music); } beat++; beatAt += .16; }
}

// ---------- scene ----------
const scene = new T.Scene(), camera = new T.PerspectiveCamera(76, 1, .04, 420); scene.add(camera);
const sky = new T.HemisphereLight(0xffffff, 0xc79a6b, .42), sun = new T.DirectionalLight(0xffffff, .95); scene.add(sky, sun, sun.target);
const rooms = {};
function studio(i, L) { // a soft studio for reflections, coloured to suit the arena: room, bright window panels, floor
  if (rooms[i]) return rooms[i];
  const room = new T.Scene(), add = (g, c, x, y, z) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(c === '#ffffff' ? L.panel : .55), side: T.DoubleSide })); m.position.set(x, y, z); room.add(m); return m; };
  add(new T.BoxGeometry(20, 12, 20), L.room, 0, 4, 0); add(new T.BoxGeometry(19, .2, 19), L.base, 0, -1.8, 0); add(new T.BoxGeometry(8, .2, 5), '#ffffff', 2, 9.5, 2); add(new T.BoxGeometry(.2, 5, 6), '#ffffff', -9.5, 4, -2); add(new T.BoxGeometry(5, 3, .2), '#ffffff', 5, 4, 9.5);
  const p = new T.PMREMGenerator(gl); const t = p.fromScene(room, .03).texture; p.dispose(); return rooms[i] = t;
}
const spot1 = new T.PointLight(0xffd28a, 0, 7, 2); scene.add(spot1); let glint = 0;   // lights the scene for a moment when a blaster fires
sun.position.set(13, 28, 15); sun.castShadow = true; sun.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 1024 : 4096); sun.shadow.radius = 2.5; Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 21, bottom: -21, near: 1, far: 70 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
const touch = matchMedia('(pointer: coarse)').matches; let ratio = min(devicePixelRatio, touch ? 1.4 : 1.75);
function fit() { gl.setPixelRatio(ratio); gl.setSize(innerWidth, innerHeight, false); if (post) post.size(); camera.aspect = innerWidth / innerHeight; aside(); }
function aside() { const wide = state === 'menu' && innerWidth > 700 && innerWidth > innerHeight; if (wide) camera.setViewOffset(innerWidth, innerHeight, -min(590, innerWidth) / 2, 0, innerWidth, innerHeight); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }
let state = 'menu', A, solids = [], arenaAt = -1, map, cols, rows;
// Glow and colour: the scene is drawn off screen, bright spots are blurred at two sizes and added back.
let rich = true;
const post = (() => {
  if (!gl.capabilities.isWebGL2 || !gl.getContext().getExtension('EXT_color_buffer_float')) return null;
  const o = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, main = new T.WebGLMultisampleRenderTarget(4, 4, o), flat = { ...o, depthBuffer: false }, R = [4, 4, 4, 4].map(() => new T.WebGLRenderTarget(4, 4, flat));
  const vs = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }', shade = (fs, un) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u; uniform sampler2D a;' + fs, uniforms: { a: { value: null }, ...un }, depthTest: false, depthWrite: false, toneMapped: false });
  const pick = shade('uniform vec2 d; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(a, u + d * vec2(float(i / 2) - .5, mod(float(i), 2.) - .5) * 2.).rgb, vec3(6.)); c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.35, 2.3, l), 1.); }', { d: { value: new T.Vector2() } });
  const blur = shade('uniform vec2 d; void main() { vec3 c = texture2D(a, u).rgb * .227; c += (texture2D(a, u + d * 1.385).rgb + texture2D(a, u - d * 1.385).rgb) * .316; c += (texture2D(a, u + d * 3.231).rgb + texture2D(a, u - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { d: { value: new T.Vector2() } });
  const last = shade('uniform sampler2D b, c; void main() { vec3 x = texture2D(a, u).rgb + texture2D(b, u).rgb * .4 + texture2D(c, u).rgb * .45; x = mix(x, .6 + .42 * (1. - exp(-(x - .6) / .42)), step(.6, x)); float g = dot(x, vec3(.2126, .7152, .0722)); x = max(mix(vec3(g), x, 1.1), 0.); vec3 s = mix(x * 12.92, 1.055 * pow(x, vec3(.41666)) - .055, step(.0031308, x)); s = mix(s, s * s * (3. - 2. * s), .16); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(s + (n - .5) / 255., 1.); }', { b: { value: null }, c: { value: null } });
  const stage = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new T.Mesh(new T.PlaneGeometry(2, 2), last); sheet.frustumCulled = false; stage.add(sheet);
  const pass = (m, from, to, x, y) => { sheet.material = m; m.uniforms.a.value = from.texture; if (m.uniforms.d) m.uniforms.d.value.set(x, y); gl.setRenderTarget(to); gl.render(stage, eye); };
  return {
    size() { const v = gl.getDrawingBufferSize(new T.Vector2()); main.setSize(v.x, v.y); R.forEach((r, i) => r.setSize(max(1, v.x >> (i < 2 ? 2 : 4)), max(1, v.y >> (i < 2 ? 2 : 4)))); },
    draw() {
      gl.setRenderTarget(main); gl.render(scene, camera); const s = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false;
      pass(pick, main, R[0], 1 / main.width, 1 / main.height); pass(blur, R[0], R[1], 1 / R[0].width, 0); pass(blur, R[1], R[0], 0, 1 / R[0].height);
      pass(blur, R[0], R[2], 1 / R[2].width, 0); pass(blur, R[2], R[3], 0, 1 / R[2].height); pass(blur, R[3], R[2], 2 / R[2].width, 0); pass(blur, R[2], R[3], 0, 2 / R[2].height);
      last.uniforms.b.value = R[0].texture; last.uniforms.c.value = R[3].texture; pass(last, main, null); gl.shadowMap.autoUpdate = s;
    },
  };
})();
const paint = () => { if (post && rich) post.draw(); else gl.render(scene, camera); };
function build(i) {
  if (arenaAt === i) return; if (A) { scene.remove(A.group); A.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  arenaAt = i; A = K.arena(i); motes(A); solids = A.solids; scene.add(A.group); scene.fog = new T.Fog(K.col(A.fog), 45, 240); sun.color = K.col(A.sun); chart();
  const L = A.light, c = sun.shadow.camera, r = hypot(A.hx, A.hz) + 1; scene.environment = studio(i, L); sun.intensity = L.sun; sky.intensity = L.sky; sky.color = K.col(L.top); sky.groundColor = K.col(L.low); Object.assign(c, { left: -r, right: r, top: r * .92, bottom: -r * .92 }); c.updateProjectionMatrix();
}

const speckle = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), q = x.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, "#fff"); q.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = q; x.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
function motes(A) { const n = 130, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (random() * 2 - 1) * A.hx; p[i * 3 + 1] = .4 + random() * 7; p[i * 3 + 2] = (random() * 2 - 1) * A.hz; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); A.motes = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, map: speckle, size: .07, transparent: true, opacity: .6, depthWrite: false })); A.group.add(A.motes); }

// ---------- solids ----------
function hits(x, y, z, r = R, h = H) { let t = null; for (const b of solids) if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + h > b.y0 && y < b.y1 && (!t || b.y1 > t.y1)) t = b; return t; }
function move(a, dt) {
  const p = a.p, v = a.v;
  for (const k of ['x', 'z']) {
    const old = p[k]; p[k] += v[k] * dt; const b = hits(p.x, p.y + .001, p.z);
    if (b) { const up = b.y1 - p.y; if (a.ground && up <= STEP && !hits(p.x, b.y1 + .001, p.z)) { p.y = b.y1; a.lift -= up; } else { p[k] = old; v[k] = 0; } }
  }
  const was = a.ground; a.ground = false; p.y += v.y * dt; const b = hits(p.x, p.y, p.z);
  if (b && v.y > 0) { p.y = b.y0 - H; v.y = 0; }
  else if (b || p.y <= 0) { p.y = b ? b.y1 : 0; if (b && b.bounce) { v.y = 13.5; play('boing', p); } else { if (!was && v.y < -5) { a.lift -= min(.3, -v.y * .018); play('land', p); if (v.y < -8) dust(p, 5); } v.y = 0; a.ground = true; } }
}
function box(o, d, x0, y0, z0, x1, y1, z1) {
  let a = 0, b = 1e9, n = 0; const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z], L = [x0, y0, z0], U = [x1, y1, z1];
  for (let i = 0; i < 3; i++) { if (abs(D[i]) < 1e-9) { if (O[i] < L[i] || O[i] > U[i]) return null; continue; } let s = (L[i] - O[i]) / D[i], e = (U[i] - O[i]) / D[i]; if (s > e) [s, e] = [e, s]; if (s > a) { a = s; n = i; } if (e < b) b = e; if (a > b) return null; }
  return { t: a, n };
}
function orb(o, d, x, y, z, r) { const X = o.x - x, Y = o.y - y, Z = o.z - z, b = X * d.x + Y * d.y + Z * d.z, c = X * X + Y * Y + Z * Z - r * r, q = b * b - c; if (q < 0) return -1; const t = -b - Math.sqrt(q); return t; }
function wall(o, d, far) { let t = far, n = null; for (const b of solids) { const h = box(o, d, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1); if (h && h.t < t && h.t > 0) { t = h.t; n = [h.n, b]; } } if (d.y < 0 && -o.y / d.y < t) { t = -o.y / d.y; n = [1, null]; } return { t, n }; }
function ray(o, d, far, from) {
  const w = wall(o, d, far); let best = { t: w.t, wall: w.n };
  for (const a of all) {
    if (a.hp <= 0 || a.team === from.team) continue; const { x, y, z } = a.p;
    const h = orb(o, d, x, y + 1.32, z, .4); if (h > 0 && h < best.t) best = { t: h, a, part: 'head' };
    const k = orb(o, d, x + sin(a.yaw) * .52, y + .82, z + cos(a.yaw) * .52, .3); if (k > 0 && k < best.t) best = { t: k, a, part: 'key' };
    const b = box(o, d, x - .4, y, z - .4, x + .4, y + 1.05, z + .4); if (b && b.t < best.t) best = { t: b.t, a, part: 'body' };
  }
  return best;
}
const eye = a => V(a.p.x, a.p.y + EYE, a.p.z), aim = (y, p) => V(-sin(y) * cos(p), sin(p), -cos(y) * cos(p));
function sees(a, b) { const o = eye(a), d = eye(b).sub(o); d.y -= .3; const l = d.length(); return wall(o, d.divideScalar(l), l).t >= l - .01; }

// ---------- finding the way: a grid of floor heights ----------
function chart() {
  cols = floor(A.hx * 2); rows = floor(A.hz * 2); map = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [x, z] = spot(j * cols + i); let h = 0; for (const b of solids) if (x + .42 > b.x0 && x - .42 < b.x1 && z + .42 > b.z0 && z - .42 < b.z1) h = max(h, b.bounce || b.edge ? 99 : b.y1); map[j * cols + i] = h; }
}
const spot = c => [c % cols - cols / 2 + .5, floor(c / cols) - rows / 2 + .5], cell = p => clamp(floor(p.z + rows / 2), 0, rows - 1) * cols + clamp(floor(p.x + cols / 2), 0, cols - 1);
const climb = (a, b) => map[b] - map[a] < 1.25;
function route(from, to) {
  const back = new Int32Array(cols * rows).fill(-1), q = [to]; back[to] = to;   // searched backwards, so the trail reads forwards
  for (let h = 0; h < q.length; h++) {
    const c = q[h]; if (c === from) break; const x = c % cols, y = floor(c / cols);
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + i, Y = y + j, n = Y * cols + X; if (X < 0 || Y < 0 || X >= cols || Y >= rows || back[n] >= 0 || map[n] > 20 || !climb(n, c)) continue; if (i && j && (map[y * cols + X] !== map[c] || map[Y * cols + x] !== map[c])) continue; back[n] = c; q.push(n); }
  }
  if (back[from] < 0) return []; const path = []; for (let c = from; c !== to && path.length < 80;) path.push(c = back[c]); return path;
}

// ---------- toys in play ----------
let all = [], me, wins = [0, 0], clock = 0, wait = 0, shots = [], bits = [], fades = [], spare = null, view, lead = 0;
const hand = (k, f) => { const b = K.blaster(k, f); b.scale.setScalar(1.15); return b; };
function make(team, i, kit, name, mine) {
  const paint = mine ? save.skin : team ? any(Object.keys(K.PAINT)) : 'Classic', f = mine ? save.finish : random() < .5 ? 'Original' : any(Object.keys(K.FINISH)), m = K.toy(name, team, paint); scene.add(m.g);
  const a = { team, i, m, name: TOY_NAME[name], p: V(), v: V(), yaw: 0, pitch: 0, bot: true, kit, lift: 0, walk: random() * 9, o: V(), r: V(), foot: 0, want: { x: 0, z: 0, fire: false, zoom: false, jump: false } };
  a.arms = kit.slice(0, 3).map(k => { const b = hand(k, f); m.hand.add(b); return b; }); return a;
}
function place(a) {
  const n = floor(all.length / 2), s = a.team ? 1 : -1;
  Object.assign(a, { hp: 100, slot: 0, cool: 0, load: 0, gad: 0, mend: 0, dash: 0, dashT: 0, ground: true, lift: 0, bloom: 0, kick: 0, swing: 0, flash: 0, zoomed: false, ammo: a.kit.slice(0, 3).map(k => W[k].mag || 0), path: [], tk: random() * .3, seen: 0, stuck: 0, foe: null, tap: 0, que: 0, queT: 0, slow: 0, air: 0, jumpT: 0, rec: 0, burst: 0, calm: .7 + random() * .5, goT: 0, err: [0, 0], errT: 0, spun: 0 });
  a.p.set(s * (A.hx - 1.3), 0, s * (a.i - (n - 1) / 2) * 3.2); a.o.copy(a.p); a.r.copy(a.p); a.v.set(0, 0, 0); a.yaw = s > 0 ? PI / 2 : -PI / 2; a.pitch = 0; a.m.g.visible = true;
}
const gun = a => W[a.kit[a.slot]];
function swap(a, s) { if (s === a.slot || a.hp <= 0) return; a.slot = s; a.load = 0; a.que = 0; a.cool = max(a.cool, .16); a.kick = -.6; a.zoomed = false; if (a === me) slots(); }
function reload(a) { const w = gun(a); if (!w.mag || a.load || a.ammo[a.slot] === w.mag) return; a.load = w.rl; play('load', a.p); }
function fire(a, follow) {
  const w = gun(a), k = a.kit[a.slot]; if (a.cool > 0 || a.load || a.hp <= 0) return;
  if (w.mag && !a.ammo[a.slot]) { if (a === me) play('empty'); a.cool = .25; reload(a); return; }
  if (w.burst && !a.que && !follow) { a.que = w.burst - 1; a.queT = .065; }
  a.cool = w.rate; a.kick = 1; play(k, a === me ? null : a.p); const o = eye(a), d0 = aim(a.yaw, a.pitch);
  if (w.reach) {
    a.swing = 1; let got = null, t = w.reach;
    for (const b of all) if (b.team !== a.team && b.hp > 0) { const q = b.p.clone().sub(a.p), l = q.length(); if (l > 1.4 && l < 4.6 && q.normalize().dot(aim(a.yaw, 0)) > .8) { a.v.addScaledVector(q, 6); t = max(t, 3.2); break; } }
    for (const b of all) if (b.team !== a.team && b.hp > 0) { const q = b.p.clone().sub(a.p); q.y += 0; const l = q.length(); if (l < t && q.normalize().dot(aim(a.yaw, clamp(a.pitch, -.5, .5))) > .72 && sees(a, b)) { got = b; t = l; } }
    if (got) { const behind = aim(a.yaw, 0).dot(aim(got.yaw, 0)) > .5; harm(got, w.dmg * (behind ? 2 : 1), a, behind ? 'key' : 'body', k); if (w.knock) { got.v.addScaledVector(aim(a.yaw, 0), w.knock); got.v.y = 5; got.ground = false; } }
    return;
  }
  a.ammo[a.slot]--; const spr = (w.spr * (a.zoomed ? w.scope ? .02 : .5 : 1) + a.bloom * .012) * (hypot(a.v.x, a.v.z) > 3 && !a.zoomed ? 1.35 : 1); a.bloom = min(1.5, a.bloom + (w.auto ? .16 : .5));
  if (a === me) { const r = w.auto ? .006 : w.scope ? .035 : .022; me.pitch = clamp(me.pitch + r, -1.5, 1.5); me.rec += r; shake = max(shake, w.auto ? .12 : .4); if (navigator.vibrate && touch) navigator.vibrate(8); }
  const from = muzzle(a), total = new Map(); flash(a, from, k);
  for (let i = 0; i < (w.pel || 1); i++) {
    const r = Math.sqrt(random()) * spr, q = random() * TAU, d = aim(a.yaw + cos(q) * r, clamp(a.pitch + sin(q) * r, -1.55, 1.55));
    if (w.shot) { throwIt(a, from, d, k); continue; }
    const h = ray(o, d, 90, a), end = o.clone().addScaledVector(d, h.t); trail(from, end, k);
    if (h.a) { const f = w.fall ? 1 - .75 * clamp((h.t - w.fall[0]) / (w.fall[1] - w.fall[0])) : 1, e = total.get(h.a) || { n: 0, part: 'body' }; e.n += w.dmg * f * (h.part === 'key' ? 2 : h.part === 'head' ? 1.5 : 1); if (h.part === 'key' || h.part === 'head' && e.part === 'body') e.part = h.part; total.set(h.a, e); }
    else if (h.t < 89) { if (i < 3) ring(end, h.wall, .22); spark(end, 3, ['#fff1d0', TINT[k]]); }
  }
  for (const [b, e] of total) harm(b, e.n, a, e.part, k);
}
const muzzle = a => a === me && !view.third ? camera.localToWorld(V(a.zoomed ? 0 : .16, -.1, -.6)) : a.m.hand.getWorldPosition(V()).add(aim(a.yaw, a.pitch).multiplyScalar(.6));
function throwIt(a, from, d, k) {
  const s = W[k].shot, o = eye(a).addScaledVector(d, .5), m = new T.Group();
  if (s && s.look) LOOK[s.look](m); else if (s) K.mesh(K.ball(.16, 12), '#ff8fb0', 0, 0, 0, m); else { K.mesh(K.round(.3, .3, .3, .05), '#e4442f', 0, 0, 0, m); K.mesh(K.round(.32, .07, .32, .02), '#f5b526', 0, 0, 0, m); }
  m.position.copy(o); scene.add(m); shots.push({ m, p: o, v: d.clone().multiplyScalar(s ? s.v : 15).add(V(a.v.x * .4, s ? 0 : 3, a.v.z * .4)), a, k, g: s ? s.g : 18, fuse: s ? s.life || 4 : 1.25, pop: !!s && !s.hit, r: s ? s.r : 4, hit: s && s.hit, skip: s && s.skip || 0, wide: s && s.wide || 0 });
}
const LOOK = {
  rock: m => K.mesh(K.ball(.24, 8), '#b8b0a4', 0, 0, 0, m), pebble: m => K.mesh(K.ball(.085, 8), '#a7a29a', 0, 0, 0, m),
  disc: m => { K.mesh(K.cyl(.21, .21, .035, 24), '#2b1d2e', 0, 0, 0, m); K.mesh(K.cyl(.08, .08, .04, 18), '#f5b526', 0, 0, 0, m); },
  bubble: m => { const b = K.mesh(K.ball(.13, 14), glass, 0, 0, 0, m); b.scale.setScalar(.7 + random() * .6); b.castShadow = false; },
}, glass = new T.MeshStandardMaterial({ color: K.col('#c9f6ff'), roughness: .05, metalness: .1, transparent: true, opacity: .6 });
// A flying thing that hurts whoever it touches instead of bursting.
function touchDown(s, h, d) {
  if (h.a) { harm(h.a, W[s.k].dmg * (h.part === 'key' ? 2 : h.part === 'head' ? 1.5 : 1), s.a, h.part, s.k); spark(s.p, 5, [TINT[s.k], '#fff1d0']); return true; }
  if (!h.wall) return false;
  if (s.skip-- > 0) { s.v['xyz'[h.wall[0]]] *= -1; ring(s.p, h.wall, .25); play('tick', s.p); return false; }
  ring(s.p, h.wall, .2); spark(s.p, 4, [TINT[s.k], '#fff1d0']); return true;
}
function boom(s) {
  dust(s.p, 10); shake = max(shake, 1.6 * near(s.p)); glint = 1; spot1.position.copy(s.p); spot1.position.y += .5;
  play('boom', s.p); spark(s.p, 34, ['#ff8fb0', '#f5b526', '#35c4c0', '#6c4bd1', '#fff1d0'], 9);
  const m = new T.Mesh(K.ball(1, 18), new T.MeshBasicMaterial({ color: K.col('#ffe28a'), transparent: true, opacity: .75, depthWrite: false })); m.position.copy(s.p); scene.add(m); fades.push({ m, t: .22, all: .22, grow: s.r });
  for (const b of all) {
    if (b.hp <= 0 || b.team === s.a.team && b !== s.a) continue; const c = b.p.clone(); c.y += .8; const d = c.sub(s.p), l = d.length(); if (l > s.r + .4) continue;
    const u = d.clone().divideScalar(l || 1); if (wall(s.p.clone().addScaledVector(u, .02), u, l).t < l - .3) continue;
    const f = 1 - .65 * clamp((l - .8) / s.r); b.v.addScaledVector(u, 7 * f); b.v.y = max(b.v.y, 0) + 7.5 * f; b.ground = false; harm(b, (W[s.k].dmg || 72) * f * (b === s.a ? .35 : 1), s.a, 'body', s.k);
  }
}
function gadget(a) {
  if (a.gad > 0 || a.hp <= 0 || state !== 'play') return; const k = a.kit[3]; if (k === 'tape' && a.hp >= 100) return; a.gad = W[k].cd;
  if (k === 'jack') { throwIt(a, muzzle(a), aim(a.yaw, a.pitch), k); play('ruler', a.p); }
  if (k === 'tape') { a.mend = 50; play('tape', a.p); }
  if (k === 'sand') { play('sand', a.p); const c = a.p.clone(); c.y += .1; ring(c, [1], 9); spark(V(c.x, c.y + 1, c.z), 26, ['#f5d38a', '#fff1d0'], 9); for (const b of all) if (b.team !== a.team && b.hp > 0 && b.p.distanceTo(a.p) < 9) { b.slow = 3; if (a === me) b.bar = 3; } }
  if (k === 'pogo') { a.v.addScaledVector(aim(a.yaw, 0), 8); a.v.y = 12.5; a.ground = false; play('boing', a.p); }
}
function harm(b, n, by, part, k) {
  if (state !== 'play' || b.hp <= 0) return; if (by.bot && by.team) n *= LEVEL[save.level].hurt; n = max(1, Math.round(n)); b.hp -= n; b.flash = 1;
  if (by === me && b !== me) { number(b, n, part !== 'body'); b.bar = 2.2; if (b.hp <= 0) play('down'); play(part === 'body' ? 'hit' : 'crit'); mark = 1; markX = b.hp <= 0; }
  if (b === me) { shake = max(shake, .5); play('ouch'); hurt = min(1, hurt + n / 60); if (by !== me) { from = turn(Math.atan2(-(by.p.x - me.p.x), -(by.p.z - me.p.z)) - me.yaw); fromT = 1; } }
  if (b.bot && by !== b) { if (!b.see) { b.foe = by; b.spun = .6; } if (random() < [0, .25, .5][b.team ? save.level : 1] && b.dash <= 0) { const d = aim(b.yaw + (random() < .5 ? 1.57 : -1.57), 0); b.want.x = d.x; b.want.z = d.z; skid(b); } }
  if (b.hp <= 0) { b.hp = 0; b.m.g.visible = false; play('ko', b.p); burst(b); feed(by, b, k, part); if (b === me) { view.third = true; view.a = null; me.zoomed = false; } }
}

// ---------- bits, trails and bursts ----------
const cube = new T.BoxGeometry(1, 1, 1), gear = new T.TorusGeometry(.5, .2, 6, 9), stick = new T.CylinderGeometry(1, 1, 1, 6); stick.rotateX(PI / 2);
const puffball = new T.SphereGeometry(1, 8, 6), haze = new T.MeshStandardMaterial({ color: K.col('#f3e3c8'), roughness: 1, transparent: true, opacity: .6 }), hoop = new T.RingGeometry(.72, 1, 24), star = new T.BufferGeometry();
{ const p = []; for (let i = 0; i < 12; i++) { const a = i * PI / 6, b = a + PI / 6, r = i % 2 ? .4 : 1, s = i % 2 ? 1 : .4; p.push(0, 0, 0, cos(a) * r, sin(a) * r, 0, cos(b) * s, sin(b) * s, 0); } star.setAttribute('position', new T.Float32BufferAttribute(p, 3)); star.computeVertexNormals(); }
const glow = {}; const flat = c => glow[c] || (glow[c] = new T.MeshBasicMaterial({ color: K.col(c) }));
function bit(p, v, s, c, g, life) { if (bits.length > 220) { const o = bits.shift(); scene.remove(o.m); } const m = new T.Mesh(g, c); m.position.copy(p); m.scale.setScalar(s); m.rotation.set(random() * 6, random() * 6, 0); scene.add(m); bits.push({ m, v, s, t: life, w: random() * 12 - 6 }); }
function spark(p, n, cs, sp = 3) { for (let i = 0; i < n; i++) bit(p, V(random() - .5, random() * .8, random() - .5).multiplyScalar(sp * (.6 + random())), .05 + random() * .06, flat(any(cs)), cube, .35 + random() * .4); }
function dust(p, n) { for (let i = 0; i < n; i++) { const q = random() * TAU; bit(V(p.x + cos(q) * .2, p.y + .1, p.z + sin(q) * .2), V(cos(q) * 2, .8 + random(), sin(q) * 2), .09 + random() * .1, haze, puffball, .3 + random() * .25); } }
function fade(m, t, grow = 0) { scene.add(m); fades.push({ m, t, all: t, grow }); }
function ring(p, w, r) { const m = new T.Mesh(hoop, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: T.DoubleSide })); m.position.copy(p); if (w && w[0] === 1) m.rotation.x = PI / 2; else if (w && w[0] === 0) m.rotation.y = PI / 2; m.scale.setScalar(.01); fade(m, .2, r); }
function flash(a, p, k) { if (W[k].reach) return; const m = new T.Mesh(star, new T.MeshBasicMaterial({ color: K.col('#ffe9a8'), transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); m.position.copy(p); m.quaternion.copy(camera.quaternion); m.rotateZ(random() * 6); m.scale.setScalar((a === me ? .1 : .32) * (W[k].auto ? 1 : 1.5)); fade(m, .055); if (a === me || glint < .3) { glint = W[k].auto ? .5 : .9; spot1.position.copy(p); } }
function burst(b) { const p = b.p.clone(); p.y += .8; const c = b.team ? '#e4442f' : '#159a9c'; for (let i = 0; i < 16; i++) bit(p, V(random() * 8 - 4, 3 + random() * 6, random() * 8 - 4), .16 + random() * .2, i % 2 ? K.brass() : K.mat(c), i % 3 ? gear : cube, 1.6 + random()); spark(p, 26, ['#f5b526', '#fff1d0', c], 6); }
const TINT = { cork: '#e8bd84', marble: '#9fe6ff', band: '#ff7a5e', pea: '#a5ec7c', button: '#ffd34d', zapper: '#7dfff0', pirate: '#ffc27a', disco: '#ff8fd0', sling: '#cfc8bc', bubble: '#bdf3ff' };
function trail(a, b, k) { const d = b.clone().sub(a), l = d.length(); if (l < .5) return; const m = new T.Mesh(stick, new T.MeshBasicMaterial({ color: K.col(TINT[k]), transparent: true, opacity: .85, depthWrite: false })); m.scale.set(k === 'band' ? .035 : .018, k === 'band' ? .035 : .018, l); m.position.copy(a).addScaledVector(d, .5); m.lookAt(b); scene.add(m); fades.push({ m, t: k === 'band' ? .22 : .08, all: k === 'band' ? .22 : .08 }); }
function clean() { for (const l of [shots, bits, fades]) { for (const o of l) scene.remove(o.m); l.length = 0; } }

// ---------- rivals and teammates ----------
// Nearest cell a toy can walk on, for toys standing on or right beside something bouncy.
function foothold(c) {
  if (map[c] <= 20) return c; const x = c % cols, y = floor(c / cols); let best = c, d = 1e9;
  for (let j = max(0, y - 5); j <= min(rows - 1, y + 5); j++) for (let i = max(0, x - 5); i <= min(cols - 1, x + 5); i++) { const l = hypot(i - x, j - y); if (map[j * cols + i] <= 20 && l < d) { d = l; best = j * cols + i; } }
  return best;
}
function think(a, dt) {
  const L = a.team ? LEVEL[save.level] : LEVEL[1], w = a.want; w.fire = w.jump = false; if (state !== 'play') { w.x = w.z = 0; return; }
  if ((a.tk -= dt) <= 0) {
    a.tk = .12 + random() * .1; let best = 1e9, foe = null, see = false;
    for (const b of all) if (b.team !== a.team && b.hp > 0) { const l = a.p.distanceTo(b.p), s = sees(a, b); const front = aim(a.yaw, 0).dot(b.p.clone().sub(a.p).setY(0).normalize()) > -.1 || l < 3 || a.spun > 0; const score = l + (s && front ? 0 : 60); if (score < best) { best = score; foe = b; see = s && front; } }
    if (foe !== a.foe) a.seen = 0; a.foe = foe; a.see = see;
  }
  a.spun -= dt; const f = a.foe; if (!f) { w.x = w.z = 0; return; }
  a.seen = a.see ? a.seen + dt : max(0, a.seen - dt * 2); const to = f.p.clone().sub(a.p), dist = to.length(), W0 = W[a.kit[0]];
  // which blaster
  if (dist < 2.3 && a.see) swap(a, 2); else if (a.slot === 2) swap(a, a.ammo[0] || !a.see ? 0 : 1); else if (a.slot === 0 && !a.ammo[0] && a.see && a.ammo[1]) swap(a, 1); else if (a.slot === 1 && !a.load && (!a.see || !a.ammo[1])) swap(a, 0);
  const g = gun(a); if (g.mag && !a.load && (a.ammo[a.slot] === 0 || !a.see && a.ammo[a.slot] < g.mag * .5)) reload(a);
  // where to go
  if ((a.goT -= dt) <= 0 || !a.path.length) {
    a.goT = .7 + random() * .9; const here = cell(a.p); let goal = cell(f.p);
    if (a.see || a.hp < 35 && random() < .6) { const like = a.see ? W0.like : 14; let top = -1e9; for (let i = 0; i < 14; i++) { const x = clamp(here % cols + floor(random() * 13) - 6, 0, cols - 1), y = clamp(floor(here / cols) + floor(random() * 13) - 6, 0, rows - 1), c = y * cols + x; if (map[c] > 20) continue; const [X, Z] = spot(c), l = hypot(X - f.p.x, Z - f.p.z), s = -abs(l - like) + random() * 5 + map[c] * 1.2; if (s > top) { top = s; goal = c; } } }
    const start = foothold(here); a.path = route(start, foothold(goal)); if (start !== here) a.path.unshift(start);
    if (!a.path.length) { const x = clamp(here % cols + floor(random() * 5) - 2, 0, cols - 1), y = clamp(floor(here / cols) + floor(random() * 5) - 2, 0, rows - 1); a.path = [foothold(y * cols + x)]; }   // no way through: shuffle about and try again
  }
  w.x = w.z = 0;
  if (a.path.length) {
    const [x, z] = spot(a.path[0]), X = x - a.p.x, Z = z - a.p.z, l = hypot(X, Z); if (l < .38) { a.path.shift(); a.stuck = 0; } else { w.x = X / l; w.z = Z / l; if (map[a.path[0]] - a.p.y > STEP - .04 && l < 1.5) w.jump = true; }
    a.stuck += dt; if (a.stuck > .9) { w.jump = true; a.stuck = 0; a.path = []; a.goT = 0; }
    if (a.see && dist < 14 && random() < dt * .5 * L.fire) w.jump = true;
  }
  // aim: turn towards the target at a limited speed, with an error that shrinks the longer it is in view
  if ((a.errT -= dt) <= 0) { a.errT = .35 + random() * .3; const e = L.err * (1 + 1.4 / (1 + a.seen * 1.6)); a.err = [(random() * 2 - 1) * e, (random() * 2 - 1) * e * .6]; }
  let ty, tp = 0; if (a.see || a.spun > 0) { const lob = g.shot ? dist * dist * g.shot.g / (2 * g.shot.v * g.shot.v) : 0; if (g.shot) { const q = min(.6, dist / g.shot.v) * .8; to.x += f.v.x * q; to.z += f.v.z * q; } ty = Math.atan2(-to.x, -to.z) + a.err[0]; tp = Math.atan2(to.y + (g.shot ? .2 : .85) + lob - EYE, hypot(to.x, to.z)) + a.err[1]; } else ty = w.x || w.z ? Math.atan2(-w.x, -w.z) : a.yaw;
  const dy = turn(ty - a.yaw), s = L.turn * dt; a.yaw += clamp(dy * min(1, dt * 14), -s, s); a.pitch += clamp((tp - a.pitch) * min(1, dt * 14), -s, s);
  a.zoomed = !!(g.scope && a.see);
  a.calm -= dt; if ((a.burst -= dt) < -[.45, .3, .16][a.team ? save.level : 1]) a.burst = .45 + random() * .5;
  if (a.see && a.calm <= 0 && (a.burst > 0 || !g.auto) && a.seen > L.react && abs(dy) < .12 + .5 / max(1, dist)) w.fire = g.reach ? dist < g.reach : random() < L.fire * (g.auto ? 1 : dt * 9);
  if (a.gad <= 0) { const k = a.kit[3]; if (k === 'tape' && a.hp < 50 && !a.see) gadget(a); if (k === 'sand' && a.see && dist < 7 && random() < dt * .8) gadget(a); if (k === 'jack' && a.see && a.seen > 1 && dist > 5 && dist < 14 && random() < dt * .35 * L.fire) { const old = a.pitch; a.pitch += .15; gadget(a); a.pitch = old; } }
}

// ---------- one step of play ----------
function step(a, dt) {
  if (a.hp <= 0) return; const w = a.want, g = gun(a), l = hypot(w.x, w.z) || 1, sp = a.bot ? a.team ? [5.2, 5.8, 6.4][save.level] : 6 : a.zoomed ? 4.2 : 6.9, k = a.ground ? a.dashT > 0 ? 1.2 : 17 : a.bot ? 3.2 : l > .1 && (w.x || w.z) ? 5.5 : 1.2;
  a.slow -= dt; const go = sp * (a.slow > 0 ? .45 : 1), tx = w.x / max(1, l) * go, tz = w.z / max(1, l) * go; a.v.x += (tx - a.v.x) * min(1, k * dt); a.v.z += (tz - a.v.z) * min(1, k * dt);
  a.air = a.ground ? 0 : a.air + dt; a.jumpT -= dt;
  if ((w.jump || a.jumpT > 0) && (a.ground || a.air < .1 && a.v.y <= 0)) { a.v.y = 8.5; a.ground = false; a.air = 1; a.jumpT = 0; play('jump', a.p); }
  if (a.rec > 0) { const b = a.rec * min(1, dt * 8); a.rec -= b; a.pitch -= b; } a.v.y -= G * dt; move(a, dt);
  a.lift *= Math.exp(-dt * 11); a.dash -= dt; a.dashT -= dt; a.cool -= dt; a.gad -= dt; a.bloom = max(0, a.bloom - dt * 2.2); a.kick *= Math.exp(-dt * 13); a.swing = max(0, a.swing - dt / .28); a.flash = max(0, a.flash - dt * 6);
  if (a.load) { a.load -= dt; if (a.load <= 0) { a.load = 0; a.ammo[a.slot] = g.mag; if (a === me) play('ready'); } }
  if (a.mend > 0) { const n = min(a.mend, dt * 38); a.mend -= n; a.hp = min(100, a.hp + n); }
  if (a.que > 0 && (a.queT -= dt) <= 0) { a.que--; a.queT = .065; a.cool = 0; if (a.ammo[a.slot] > 0) fire(a, true); else a.que = 0; }
  if ((w.fire || a.tap > 0) && !a.que) { if (a.cool <= 0) a.tap = 0; fire(a); } a.tap = max(0, a.tap - dt);
}
function skid(a) { if (a.dash > 0 || a.hp <= 0 || state !== 'play') return; const w = a.want, l = hypot(w.x, w.z), d = l ? V(w.x / l, 0, w.z / l) : aim(a.yaw, 0); a.v.x = d.x * 13; a.v.z = d.z * 13; a.dash = 1.25; a.dashT = .32; if (a.ground) dust(a.p, 6); play('skid', a.p); }
function fly(dt) {
  for (let i = shots.length; i--;) {
    const s = shots[i]; s.fuse -= dt; s.v.y -= s.g * dt; const l = s.v.length() * dt, d = s.v.clone().normalize(), h = ray(s.p, d, l + .15 + s.wide, s.a);
    if (s.hit) { if (h.a || h.wall) s.p.addScaledVector(d, max(0, h.t - .12)); else s.p.addScaledVector(d, l); s.m.position.copy(s.p); if (s.k === 'disco') s.m.rotation.y += dt * 25; if (touchDown(s, h, d) || s.fuse <= 0) { shots.splice(i, 1); scene.remove(s.m); } continue; }
    if (h.a || h.wall && s.pop) { s.p.addScaledVector(d, max(0, h.t - .1)); s.fuse = 0; }
    else if (h.wall) { s.p.addScaledVector(d, max(0, h.t - .16)); const k = 'xyz'[h.wall[0]]; s.v[k] *= -.5; if (k === 'y') { s.v.x *= .7; s.v.z *= .7; } if (s.v.length() > 2) play('tick'); } else s.p.addScaledVector(d, l);
    s.m.position.copy(s.p); s.m.rotation.x += dt * 9; s.m.rotation.z += dt * 6; if (s.fuse <= 0) { shots.splice(i, 1); scene.remove(s.m); boom(s); }
  }
}
function pose(a, dt, t) {
  const m = a.m, sp = hypot(a.v.x, a.v.z); a.walk += sp * dt * 2.1; m.g.position.copy(a.r); m.g.position.y += a.lift; m.shade.visible = a.ground; const ft = floor(a.walk / PI); if (ft !== a.foot) { a.foot = ft; if (a.ground && sp > 2 && a.hp > 0) play('step', a.p); } m.g.rotation.y = a.yaw; const q = a.ground ? sin(a.walk) * min(1, sp / 4) * .8 : .5;
  m.legs[0].rotation.x = q; m.legs[1].rotation.x = -q; m.body.position.y = abs(cos(a.walk)) * min(1, sp / 5) * .07; m.body.rotation.z = sin(a.walk) * min(1, sp / 5) * .06; m.body.rotation.x += ((a.dashT > 0 ? .4 : min(.14, sp * .02)) - m.body.rotation.x) * min(1, dt * 14); m.head.rotation.x = a.pitch * .6;
  m.arm.rotation.x = a.pitch + a.kick * .18 - (a.load ? .7 : 0) - (a.swing ? sin(a.swing * PI) * 1.2 : 0); m.key.rotation.z += dt * (1 + a.hp * .07); if (m.spin) m.spin.rotation.y += dt * 14; const s = 1 + a.flash * .09; m.body.scale.set(s, 2 - s, s);
  if (a.arms) a.arms.forEach((b, i) => { b.visible = i === a.slot; });
}

// ---------- rounds ----------
function begin() {
  wake(); keep(); build(save.arena); for (const a of all) { scene.remove(a.m.g); if (a.tag) a.tag.remove(); } all = []; wins = [0, 0]; const n = save.size + 1, names = K.NAMES.filter(x => x !== save.toy);
  me = make(0, 0, [...save.kit], save.toy, true); me.bot = false; all.push(me);
  const kit = () => [any(['cork', 'cork', 'marble', 'band', 'glitter', 'catapult', 'disco', 'zapper', 'zapper']), any(['pea', 'button', 'sling', 'pirate', 'bubble']), any(['ruler', 'hammer', 'club', 'sword']), any(['jack', 'tape', 'jack', 'tape', 'sand'])];
  for (let i = 1; i < n; i++) all.push(make(0, i, kit(), names[i])); for (let i = 0; i < n; i++) all.push(make(1, i, kit(), names[i % 3]));
  if (view && view.gun) camera.remove(view.gun); view = { third: false, a: null }; if (doll) { scene.remove(doll.g); doll = null; } $('menu').hidden = $('go').hidden = $('over').hidden = true; $('hud').hidden = false; $('touch').hidden = !document.body.classList.contains('touch'); $('feed').replaceChildren(); arm(); round(); lock();
}
function arm() {   // the blaster you see in front of you
  if (view.gun) camera.remove(view.gun); view.gun = new T.Group(); view.arms = me.kit.slice(0, 3).map(k => { const b = K.blaster(k, save.finish); b.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); const h = K.mesh(K.ball(.1, 16), K.mat('#ffffff', .5), 0, -.16, W[k].s === 2 ? .04 : .13, b); h.scale.set(1, 1.1, 1.05); const c = K.mesh(K.cyl(.075, .1, .3), K.mat('#159a9c', .3, .25), 0, -.24, .3, b); c.rotation.x = 1.1; for (const q of [h, c]) q.castShadow = false; view.gun.add(b); return b; }); view.gun.scale.setScalar(.42); camera.add(view.gun);
}
function round() {
  clean(); if (me.kit.join() !== save.kit.join()) { me.kit = [...save.kit]; me.arms.forEach(b => me.m.hand.remove(b)); me.arms = me.kit.slice(0, 3).map(k => { const b = hand(k, save.finish); me.m.hand.add(b); return b; }); arm(); }
  all.forEach(place); view.third = false; view.a = null; state = 'count'; wait = 2.4; clock = ROUND; lead = 4; hurt = 0; aside(); slots(); pips();
}
function finish(team) {
  state = 'end'; wait = 2.1; slowmo = .55; if (team >= 0) wins[team]++; pips(); const last = max(...wins) >= WIN; play(team === 0 ? 'win' : 'lose');
  say(team < 0 ? 'Draw' : team ? 'They win the round' : 'You win the round', last ? '' : `${wins[0]} to ${wins[1]}`);
}
function done() {
  const before = earned(); state = 'over'; free(); const won = wins[0] > wins[1], k = save.arena + '-' + save.level, fresh = won && !save.w[k]; if (won) { save.w[k] = 1; keep(); }
  $('oTitle').textContent = won ? 'You win!' : 'So close'; $('oText').textContent = `${wins[0]} to ${wins[1]} on ${A.name}, ${LEVEL[save.level].n}.`;
  const gain = earned() - before; $('stars').textContent = fresh ? gain ? `You earned ${gain} arcade ${gain === 1 ? 'star' : 'stars'}.` : 'Arena beaten! You already have all 30 arcade stars.' : won ? 'You already have the stars for this one. Try another arena or tougher rivals.' : `Win here for ${LEVEL[save.level].star} arcade stars.`;
  if (fresh) { const now = earned(), was = before, got = [...Object.entries(K.PAINT).map(e => [e[0] + ' toy skin', e[1].need]), ...Object.entries(K.FINISH).map(e => [e[0] + ' blaster skin', e[1].need])].filter(e => e[1] > was && e[1] <= now).map(e => e[0]); if (got.length) $('stars').textContent += ` Unlocked: ${got.join(', ')}.`; }
  if (won && !fresh || fresh) spark(camera.position.clone().add(aim(me.yaw, 0).multiplyScalar(4)), 40, ['#f5b526', '#35c4c0', '#e4442f'], 6); $('over').hidden = false; $('touch').hidden = true; $('again').focus();
}
function menu() { state = 'menu'; free(); clean(); for (const a of all) { scene.remove(a.m.g); if (a.tag) a.tag.remove(); } all = []; if (view && view.gun) camera.remove(view.gun); for (const i of ['hud', 'touch', 'pause', 'over']) $(i).hidden = true; $('menu').hidden = $('go').hidden = false; camera.fov = 45; options(); showDoll(); aside(); }

// ---------- what you see on screen ----------
let shake = 0, slowmo = 0, swayX = 0, swayY = 0, kickF = 0, hurt = 0, from = 0, fromT = 0, mark = 0, markX = false, shown = {};
const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
function say(a, b = '') { const k = a + b; if (shown.say === k) return; shown.say = k; $('banner').replaceChildren(...(a ? [el('div', 'big', a), el('p', '', b)] : [])); }
function pips() { for (const [id, n] of [['us', wins[0]], ['them', wins[1]]]) $(id).replaceChildren(...Array.from({ length: WIN }, (_, i) => el('i', i < n ? 'on' : ''))); }
function slots() { $('slots').replaceChildren(...me.kit.map((k, i) => el('div', i === me.slot ? 'on' : '', `${i < 3 ? i + 1 : 'Q'} ${W[k].n}`))); }
function feed(a, b, k, part) { const p = el('p'), who = x => el('span', 't' + x.team, x === me ? 'You' : x.name); if (a === b) p.append(who(b), ' popped on their own ' + W[k].n); else p.append(who(a), part === 'key' ? ' stopped the key of ' : ' wound down ', who(b)); $('feed').append(p); while ($('feed').children.length > 4) $('feed').firstChild.remove(); setTimeout(() => p.remove(), 5000); }
const nums = []; function number(b, n, x) { const u = nums.find(q => q.b === b && q.t > .45); if (u) { u.n += n; u.t = .8; u.e.textContent = u.n; if (x) u.e.className = 'num x'; return; } const e = el('div', 'num' + (x ? ' x' : ''), n), p = b.p.clone(); p.y += 1.9; p.x += random() * .5 - .25; $('nums').append(e); nums.push({ e, p, b, n, t: .8 }); }
function hud(dt) {
  const w = gun(me); put('hp', Math.ceil(me.hp)); $('hpbar').style.width = me.hp + '%'; $('hpbar').style.background = me.hp > 35 ? '' : 'var(--red)'; put('clock', String(max(0, Math.ceil(clock))));
  const am = w.mag ? me.load ? 'Reloading' : `${me.ammo[me.slot]} / ${w.mag}` : w.n; put('ammo', am); const gd = $('slots').children[3]; if (gd) { const c = Math.ceil(me.gad); gd.classList.toggle('wait', c > 0); gd.textContent = `Q ${W[me.kit[3]].n}${c > 0 ? ' ' + c : ''}`; } put('tGad', me.gad > 0 ? String(Math.ceil(me.gad)) : 'Gadget');
  const n = t => all.filter(a => a.team === t && a.hp > 0).length; put('alive', me.slow > 0 && me.hp > 0 ? 'Slowed by an Hourglass' : all.length > 2 ? `${n(0)} against ${n(1)}` : '');
  const sc = me.zoomed && w.scope && !view.third; $('scope').hidden = !sc; $('cross').hidden = view.third || w.scope && !me.zoomed; $('cross').style.setProperty('--g', (sc ? 3 : 5 + ((w.spr || 0) * (me.zoomed ? .5 : 1) + me.bloom * .012) * 420) + 'px');
  hurt = max(0, hurt - dt * 1.6); $('hurt').style.opacity = hurt * .7; fromT = max(0, fromT - dt); $('from').style.opacity = fromT; $('from').style.transform = `rotate(${-from}rad)`; mark = max(0, mark - dt * 5); $('mark').style.opacity = mark; $('mark').style.color = ''; $('mark').firstElementChild.style.stroke = markX ? '#f5b526' : '#fff';
  for (const a of all) if (a.team) {   // a health bar over rivals you have just hit
    a.bar = max(0, (a.bar || 0) - dt); if (!a.tag) { a.tag = el('div', 'tag'); a.tag.append(el('i')); $('nums').append(a.tag); }
    const q = V(a.r.x, a.r.y + 2.05, a.r.z).project(camera), on = a.bar > 0 && a.hp > 0 && q.z < 1; a.tag.hidden = !on; if (on) { a.tag.firstChild.style.width = a.hp + '%'; a.tag.style.transform = `translate(${(q.x + 1) / 2 * innerWidth}px,${(1 - q.y) / 2 * innerHeight}px) translate(-50%,-50%)`; }
  }
  $('mark').style.transform = `scale(${(markX ? 1.5 : 1) + mark * .35})`;
  for (let i = nums.length; i--;) { const o = nums[i]; o.t -= dt; o.p.y += dt * 1.1; if (o.t <= 0) { o.e.remove(); nums.splice(i, 1); continue; } const q = o.p.clone().project(camera); o.e.style.opacity = min(1, o.t * 3); o.e.style.transform = `translate(${(q.x + 1) / 2 * innerWidth}px,${(1 - q.y) / 2 * innerHeight}px) translate(-50%,-50%)`; o.e.hidden = q.z > 1; }
}
// Upright screens are narrow, so they see further up and down to keep enough of the sides in view.
const widen = f => { const k = clamp(1.25 / camera.aspect, 1, 1.55); return k === 1 ? f : 2 * Math.atan(Math.tan(f * PI / 360) * k) * 180 / PI; };
function look(dt, t) {
  let fov = 76;
  if (state === 'over') return;
  if (view.third) {   // knocked out: float above, then follow a teammate
    const mate = all.find(a => a.team === 0 && a !== me && a.hp > 0), c = mate || me, d = aim(mate ? mate.yaw : me.yaw + t * .25, -.35), o = c.p.clone(); o.y += 1.6; const far = min(mate ? 4 : 6, wall(o, d.clone().negate(), 6).t - .3), goal = o.clone().addScaledVector(d, -far); camera.position.lerp(goal, min(1, dt * 6)); camera.lookAt(o); view.gun.visible = false;
  } else {
    camera.position.set(me.r.x, me.r.y + EYE + me.lift + sin(me.walk * 2) * .016 - kickF * .28, me.r.z); const q = shake * shake * .012; camera.rotation.set(clamp(me.pitch + sin(t * 71) * q, -1.55, 1.55), me.yaw + sin(t * 83) * q, kickF * .035 + clamp(-(me.v.x * cos(me.yaw) - me.v.z * sin(me.yaw)) * .0022, -.02, .02), 'YXZ'); const w = gun(me); kickF += ((me.dashT > 0 ? 1 : 0) - kickF) * min(1, dt * 12); if (me.zoomed && w.zoom) fov = w.zoom; else fov += kickF * 8; swayX *= Math.exp(-dt * 10); swayY *= Math.exp(-dt * 10);
    const g = view.gun, z = me.zoomed ? 1 : 0; view.z = (view.z || 0) + (z - (view.z || 0)) * min(1, dt * 14); g.visible = !(me.zoomed && w.scope); view.arms.forEach((b, i) => { b.visible = i === me.slot; }); const sw = me.swing ? sin(me.swing * PI) : 0, dip = me.load ? sin(clamp(me.load / w.rl) * PI) : 0, sp = min(1, hypot(me.v.x, me.v.z) / 6) * (me.ground ? 1 : 0);
    g.position.set(.19 * (1 - view.z) + swayX * (1 - view.z * .8) + sin(me.walk) * .008 * sp - sw * .12, -.17 + view.z * .055 + swayY + clamp(-me.v.y * .004, -.03, .03) + abs(cos(me.walk)) * .008 * sp - dip * .12 - max(0, -me.kick) * .2, -.36 + max(0, me.kick) * .05 - sw * .12); g.rotation.set(max(0, me.kick) * .1 - dip * .7 - sw * 1.1, .04 * (1 - view.z), sw * .5 + dip * .3);
  }
  camera.fov += (widen(fov) - camera.fov) * min(1, dt * 19); camera.updateProjectionMatrix();
}

// ---------- the loop ----------
let last = 0, spareT = 0, slow = 0, count = 0;
function tick(now) {
  requestAnimationFrame(tick); const dt = min(.08, (now - last) / 1000 || 0); last = now; run(dt, now / 1000); paint();
  if (dt > .024 && state === 'play') slow++; else slow = max(0, slow - 1); if (slow > 90 && (post && rich || ratio > .7)) { if (post && rich) rich = false; else ratio *= .8; slow = 0; fit(); }
}
function run(dt, t) {
  tune();
  if (A.group.userData.tick && state !== 'pause') A.group.userData.tick(t);
  if (state === 'menu') { if (doll) { doll.key.rotation.z += dt * 4; doll.g.rotation.y = PI + .45 + sin(t * .7) * .35; doll.body.position.y = abs(sin(t * 2.4)) * .03; if (doll.spin) doll.spin.rotation.y += dt * 14; } return; }
  if (state === 'pause') return;
  if (slowmo > 0) { slowmo -= dt; dt *= .35; } shake *= Math.exp(-dt * 9); glint = max(0, glint - dt * 11); spot1.intensity = glint * 2.2; if (A.motes) { A.motes.position.x = sin(t * .13) * .8; A.motes.position.y = sin(t * .21) * .3; }
  spareT = min(.1, spareT + dt); keysToWant(); while (spareT >= 1 / 60) { spareT -= 1 / 60; for (const a of all) a.o.copy(a.p); world(1 / 60); if (state === 'over') break; }
  for (const a of all) a.r.lerpVectors(a.o, a.p, spareT * 60);   // draw between steps, so motion is smooth on any screen
  if (!all.length) return; for (const a of all) pose(a, dt, t); me.m.g.visible = false; for (let i = bits.length; i--;) { const b = bits[i]; b.t -= dt; b.v.y -= 16 * dt; b.m.position.addScaledVector(b.v, dt); if (b.m.position.y < .06) { b.m.position.y = .06; b.v.y *= -.4; b.v.x *= .6; b.v.z *= .6; } b.m.rotation.x += b.w * dt; b.m.scale.setScalar(b.s * min(1, b.t * 3)); if (b.t <= 0) { scene.remove(b.m); bits.splice(i, 1); } }
  for (let i = fades.length; i--;) { const f = fades[i]; f.t -= dt; const k = clamp(f.t / f.all); f.m.material.opacity = k * .8; if (f.grow) f.m.scale.setScalar(f.grow * (1 - k * .8)); if (f.t <= 0) { scene.remove(f.m); f.m.material.dispose(); fades.splice(i, 1); } }
  look(dt, t); hud(dt);
}
function world(dt) {
  if (state === 'count') { wait -= dt; const n = Math.ceil(wait / .8); if (n !== lead && n > 0) { lead = n; play('tick'); } say(n > 0 ? String(n) : '', `Round ${wins[0] + wins[1] + 1}`); if (wait <= 0) { state = 'play'; play('start'); say('Go!'); wait = .8; } for (const a of all) { a.want.fire = false; } return; }
  if (state === 'over' || state === 'menu') return;
  if (state === 'play') { if (wait > 0 && (wait -= dt) <= 0) say(''); clock -= dt; if (clock < 6 && Math.ceil(clock) !== lead) { lead = Math.ceil(clock); play('tick'); } }
  for (const a of all) { if (a.bot && a.hp > 0) think(a, dt); step(a, dt); }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; if (a.hp <= 0 || b.hp <= 0 || abs(a.p.y - b.p.y) > 1.5) continue; const x = b.p.x - a.p.x, z = b.p.z - a.p.z, l = hypot(x, z) || .01; if (l < .8) { const q = (.8 - l) / 2 / l; for (const [c, s] of [[a, -1], [b, 1]]) if (!hits(c.p.x + x * q * s, c.p.y + .01, c.p.z + z * q * s)) { c.p.x += x * q * s; c.p.z += z * q * s; } } }
  fly(dt);
  if (state === 'play') { const hp = t => all.reduce((s, a) => s + (a.team === t ? a.hp : 0), 0), a = hp(0), b = hp(1); if (!a || !b) finish(a ? 0 : b ? 1 : -1); else if (clock <= 0) finish(abs(a - b) < 1 ? -1 : a > b ? 0 : 1); }
  else if (state === 'end' && (wait -= dt) <= 0) { say(''); if (max(...wins) >= WIN) done(); else round(); }
}

// ---------- keyboard and mouse ----------
const down = {}, stickV = { x: 0, y: 0 }; let locked = false, firing = false, was = 'play';
const live = () => state === 'play' || state === 'count' || state === 'end';
function keysToWant() { if (!me) return; if (firing && document.body.classList.contains('touch') && me.hp > 0) { const c = close(.14); if (c) { me.yaw += clamp(c.y, -.012, .012); me.pitch += clamp(c.p, -.008, .008); } } const f = (down.KeyW || down.ArrowUp ? 1 : 0) - (down.KeyS || down.ArrowDown ? 1 : 0) - stickV.y, s = (down.KeyD || down.ArrowRight ? 1 : 0) - (down.KeyA || down.ArrowLeft ? 1 : 0) + stickV.x, w = me.want; w.x = -sin(me.yaw) * f + cos(me.yaw) * s; w.z = -cos(me.yaw) * f - sin(me.yaw) * s; w.jump = !!down.Space; w.fire = firing || selfFire(); }
function lock() {
  if (document.body.classList.contains('touch')) {   // fill the screen where the browser allows it, and turn phones sideways
    const d = document.documentElement; if (!touch || document.fullscreenElement || !d.requestFullscreen) return;
    try { const p = d.requestFullscreen({ navigationUI: 'hide' }); if (p) p.then(() => screen.orientation && screen.orientation.lock && min(screen.width, screen.height) < 600 ? screen.orientation.lock('landscape') : 0).catch(() => {}); } catch {}
    return;
  } try { const p = $('view').requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch {} }
const free = () => { firing = false; for (const k in down) down[k] = false; if (document.pointerLockElement) document.exitPointerLock(); };
function halt() { if (!live()) return; was = state; state = 'pause'; free(); $('pause').hidden = false; kit($('pKit')); $('resume').focus(); }
function resume() { $('pause').hidden = true; keep(); state = was; lock(); }
document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === $('view'); if (locked && !on) halt(); locked = on; });
function glance(x, y) { if (!live() || me.hp <= 0) return; let s = .0022 * save.sens * camera.fov / widen(76); if (document.body.classList.contains('touch') && close(.1)) s *= .55; me.yaw -= x * s; me.pitch = clamp(me.pitch - y * s, -1.5, 1.5); if (y > 0) me.rec = max(0, me.rec - y * s); swayX = clamp(swayX - x * .00022, -.035, .035); swayY = clamp(swayY + y * .00022, -.03, .03); }
// Touch only: fire without the button while the view is right on a rival in range.
function selfFire() { const g = gun(me); if (!save.auto || state !== 'play' || me.hp <= 0 || !document.body.classList.contains('touch') || g.scope && !me.zoomed) return false; const c = close(g.reach ? .5 : .055); return !!c && c.l < (g.reach || (g.fall ? 13 : 26)); }
// Touch only: the rival nearest the middle of the view, within `r` radians. Looking slows over them and firing leans towards them.
function close(r) { let best = null; for (const b of all) if (b.team && b.hp > 0) { const q = eye(b).sub(eye(me)); q.y -= .5; const l = q.length(), y = turn(Math.atan2(-q.x, -q.z) - me.yaw), p = Math.asin(q.y / l) - me.pitch, d = hypot(y, p); if (d < r && l < 26 && sees(me, b)) { r = d; best = { y, p, l }; } } return best; }
addEventListener('mousemove', e => { if (!document.body.classList.contains('touch')) glance(e.movementX, e.movementY); });
$('view').addEventListener('mousedown', e => { if (!live() || document.body.classList.contains('touch')) return; if (!locked) lock(); if (e.button === 0) { firing = true; me.tap = .2; } if (e.button === 2) me.zoomed = !!gun(me).zoom; });
addEventListener('mouseup', e => { if (e.button === 0) { firing = false; } if (e.button === 2 && me) me.zoomed = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (live() && me.hp > 0) swap(me, (me.slot + (e.deltaY > 0 ? 1 : 2)) % 3); }, { passive: true });
addEventListener('keydown', e => {
  if (!live()) { if (e.code === 'Escape' && state === 'pause' && !e.repeat) resume(); return; }
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; down[e.code] = true; if (e.code === 'Space') me.jumpT = .13;
  if (/^Digit[123]$/.test(e.code)) swap(me, e.code.slice(-1) - 1); if (e.code === 'KeyQ' || e.code === 'Digit4') gadget(me); if (e.code === 'KeyR' && state === 'play') reload(me); if (e.code.startsWith('Shift')) { keysToWant(); skid(me); } if (e.code === 'Escape' || e.code === 'KeyP') halt();
});
addEventListener('keyup', e => { down[e.code] = false; });
addEventListener('blur', () => { if (live()) halt(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); });

// ---------- touch ----------
function fingers() { if (document.body.classList.contains('touch')) return; document.body.classList.add('touch'); if (live()) $('touch').hidden = false; }
if (touch) fingers(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') fingers(); }, true);   // laptops with a touch screen switch over on the first touch
for (const n of ['gesturestart', 'dblclick', 'selectstart']) document.addEventListener(n, e => e.preventDefault());
{
  let sid = null, lid = null, sx = 0, sy = 0, lx = 0, ly = 0; const st = $('stick'), v = $('view'), hold = (b, id) => { try { b.setPointerCapture(id); } catch {} };
  v.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !live()) return; if (e.clientX < innerWidth * .42 && sid === null) { sid = e.pointerId; sx = e.clientX; sy = e.clientY; st.hidden = false; st.style.left = sx + 'px'; st.style.top = sy + 'px'; } else if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } hold(v, e.pointerId); });
  const drag = e => { if (e.pointerId === sid) { const x = e.clientX - sx, y = e.clientY - sy, l = max(1, hypot(x, y) / 52); stickV.x = x / l / 52; stickV.y = y / l / 52; st.firstElementChild.style.transform = `translate(${x / l}px,${y / l}px)`; } else if (e.pointerId === lid) { glance((e.clientX - lx) * 2.4, (e.clientY - ly) * 2.4); lx = e.clientX; ly = e.clientY; } };
  const up = e => { if (e.pointerId === sid) { sid = null; stickV.x = stickV.y = 0; st.hidden = true; st.firstElementChild.style.transform = ''; } if (e.pointerId === lid) lid = null; };
  v.addEventListener('pointermove', drag); v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up); v.addEventListener('lostpointercapture', up);
  const press = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); hold(b, e.pointerId); b.classList.add('held'); if (live()) on(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('held'); if (off) off(); }); };
  press('tFire', () => { firing = true; me.tap = .2; }, () => { firing = false; }); press('tJump', () => { down.Space = true; }, () => { down.Space = false; }); press('tSkid', () => { keysToWant(); skid(me); }); press('tAim', () => { me.zoomed = !me.zoomed && !!gun(me).zoom; }); press('tSwap', () => swap(me, (me.slot + 1) % 3)); press('tLoad', () => reload(me)); press('tGad', () => gadget(me)); press('tPause', halt);
  let fx = 0, fy = 0; $('tFire').addEventListener('pointerdown', e => { fx = e.clientX; fy = e.clientY; }); $('tFire').addEventListener('pointermove', e => { if (firing) { glance((e.clientX - fx) * 2.4, (e.clientY - fy) * 2.4); fx = e.clientX; fy = e.clientY; } });
}

// ---------- menu ----------
let doll;
function showDoll() { build(save.arena); if (doll) scene.remove(doll.g); doll = K.toy(save.toy, 0, save.skin); const b = K.blaster(save.kit[0], save.finish); b.scale.setScalar(1.15); doll.hand.add(b); const z = A.hz - 3.4, x = A.x; doll.g.position.set(x, 0, z); scene.add(doll.g); camera.position.set(x, 1.35, z + 4.4); camera.rotation.set(-.09, 0, 0, 'YXZ'); }
function pickers(box, list, now, set) { box.replaceChildren(...list.map(([v, n, d, x, sw, shut]) => { const b = el('button', 'opt', n); if (sw) { const c = el('span', 'sw'); c.style.background = sw; b.prepend(c); } b.disabled = !!shut; b.type = 'button'; b.setAttribute('aria-pressed', String(v === now)); if (d) b.append(el('small', '', d)); if (x) b.append(el('i', '', x)); b.onclick = () => { wake(); play('tick'); const i = [...box.children].indexOf(b); set(v); keep(); if (box.children[i]) box.children[i].focus({ preventScroll: true }); }; return b; })); }
function kit(box) {
  box.replaceChildren(...SLOT.flatMap((s, i) => { const r = el('div', 'row'); pickers(r, Object.keys(W).filter(k => W[k].s === i).map(k => [k, W[k].n, W[k].era || 'Toy box']), save.kit[i], k => { save.kit[i] = k; if (state === 'menu') { $('about').textContent = W[k].d; showDoll(); } [...r.children].forEach(c => c.setAttribute('aria-pressed', String(c.firstChild.textContent === W[k].n))); }); return [el('b', '', s), r]; }));
}
function options() {
  pickers($('oArena'), K.ARENAS.map((a, i) => [i, a.name, a.note, `${LEVEL.reduce((s, l, j) => s + (save.w[i + '-' + j] ? l.star : 0), 0)} of 10 stars`]), save.arena, i => { save.arena = i; options(); showDoll(); });
  pickers($('oSize'), SIZE.map((s, i) => [i, s.n, s.d]), save.size, i => { save.size = i; options(); });
  pickers($('oLevel'), LEVEL.map((l, i) => [i, l.n, save.w[save.arena + '-' + i] ? 'Stars earned' : `Win for ${l.star} stars`]), save.level, i => { save.level = i; options(); });
  pickers($('oToy'), K.NAMES.map(n => [n, TOY_NAME[n]]), save.toy, n => { save.toy = n; options(); showDoll(); }); kit($('oKit'));   const have = earned(), shelf = (id, L, key) => pickers($(id), Object.keys(L).map(n => [n, n, L[n].need > have ? `${L[n].need} stars` : '', '', L[n].a ? `linear-gradient(120deg,${L[n].a} 55%,${L[n].b} 55%)` : 'linear-gradient(120deg,#b8703a 55%,#e8ac3c 55%)', L[n].need > have]), save[key], n => { save[key] = n; options(); showDoll(); });
  shelf('oSkin', K.PAINT, 'skin'); shelf('oFinish', K.FINISH, 'finish'); $('skinNote').textContent = have >= 30 ? 'You have every skin.' : `Win matches to earn stars and unlock skins. You have ${have} of 30.`;
  if (post) pickers($('oGfx'), [[true, 'Rich', 'Glow and deeper colour'], [false, 'Fast', 'Smoother on older devices']], save.rich, v => { save.rich = rich = v; options(); }); else $('gfx').hidden = true;
  pickers($('oAuto'), [[true, 'Fires by itself', 'When you aim at a rival'], [false, 'Fire button only', 'You choose every shot']], save.auto, v => { save.auto = v; options(); }); if (!$('about').textContent) $('about').textContent = W[save.kit[0]].d;
}
for (const k of ['sens', 'vol', 'mus']) { $(k).value = save[k]; $(k).oninput = e => { save[k] = +e.target.value; volume(); keep(); }; }
$('play').onclick = $('again').onclick = begin; $('resume').onclick = resume; $('quit').onclick = $('home').onclick = menu; $('arcade').onclick = () => { location.href = '/games/'; };
if (save.rich === undefined) save.rich = !touch; rich = save.rich; addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300)); menu(); fit(); requestAnimationFrame(tick);
if (location.hostname === 'localhost') window.WS = { get s() { return { state, all, me, wins, clock, A, solids, map, cols, shots, view }; }, save, run, begin, menu, round, camera, scene, gl, route, cell, sees, K, V, set state(x) { state = x; }, draw: paint, set rich(v) { rich = v; } };
})();
