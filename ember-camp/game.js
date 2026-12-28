// Ember Camp: the forest, the fire, the nights, creatures, crafting, sound and controls. Models are in models.js.
(() => {
const $ = id => document.getElementById(id), T = window.THREE;
if (!T) { $('broken').hidden = false; return; }
let gl; try { gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true }); } catch { $('broken').hidden = false; return; }
const F = window.Forest(T); const { sin, cos, PI, min, max, abs, hypot, floor, random, sign, atan2, sqrt, exp } = Math, TAU = PI * 2, col = F.col;
gl.outputEncoding = T.sRGBEncoding; gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, f) => a + (b - a) * f, any = a => a[floor(random() * a.length)];
const turn = a => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; }, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z), rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------- the numbers ----------
const DAY = 80, LONG = 130, LAST = 20;              // seconds of daylight, seconds in a whole day, nights to win
const NEED = [0, 8, 24, 48, 80], EDGE = [46, 66, 88, 112, 140]; // logs burned for each fire level, and how far the mist sits
const SACK = [12, 20, 32, 50], AXE = [1, 1.7, 3], FENCE = 13.4, RAIDS = n => n % 3 === 0 || n === LAST || (n > LAST && n % 2 === 0);
const LOST = [
  { id: 'pip', n: 'Pip', r: 54, at: 'boat', where: 'the pond', perk: 'Pip cooks: 3 roast caps every dawn.' },
  { id: 'moss', n: 'Moss', r: 77, at: 'balloon', where: 'the fallen balloon', perk: 'Moss gathers: 5 logs every dawn.' },
  { id: 'juno', n: 'Juno', r: 100, at: 'mine', where: 'the old mine', perk: 'Juno tinkers: 3 scrap every dawn.' },
  { id: 'wren', n: 'Wren', r: 126, at: 'tower', where: 'the watchtower', perk: 'Wren keeps watch and shoots at anything near camp.' },
];
const HOME = [[-3.2, 3.9], [3.6, 3.7], [4.3, -2.6], [-3.9, -1.6]];
const BUILD = [
  { k: 'sack', n: ['Bigger sack', 'Huge sack', 'Giant sack'], d: ['Carry 20 things.', 'Carry 32 things.', 'Carry 50 things.'], c: [[0, 5], [0, 14], [6, 26]] },
  { k: 'axe', n: ['Keen axe', 'Ember axe'], d: ['Chops faster and hits harder.', 'Fells most trees in two swings.'], c: [[6, 8], [14, 24]] },
  { k: 'sling', n: ['Slingshot', 'Strong slingshot'], d: ['Shoot acorns from far away. You never run out.', 'Acorns hit twice as hard.'], c: [[5, 8], [8, 20]] },
  { k: 'coat', n: ['Padded coat'], d: ['Take a third less damage.'], c: [[0, 14]] },
  { k: 'light', n: ['Bright flashlight'], d: ['Reaches further and lasts twice as long.'], c: [[0, 12]] },
  { k: 'fence', n: ['Camp fence'], d: ['Keeps creatures out until they break it. You use the gates.'], c: [[18, 4]] },
  { k: 'fix', n: ['Mend the fence'], d: ['Makes the fence as good as new.'], c: [[10, 0]] },
  { k: 'roof', n: ['Fire roof'], d: ['The fire burns a third slower and rain cannot reach it.'], c: [[18, 10]] },
  { k: 'garden', n: ['Berry garden'], d: ['Three bushes in camp, full every dawn.'], c: [[10, 5]] },
  { k: 'lamp', n: ['Lamp post'], d: ['A small safe light. Plant it anywhere outside camp with Use.'], c: [[5, 5]] },
  { k: 'band', n: ['Bandage'], d: ['Heals 50 health.'], c: [[0, 3]] },
];

// ---------- save: the arcade reads `n` (nights) and `c` (campers brought home) ----------
const KEY = 'ember-camp-1';
let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
save = { n: 0, c: [0, 0, 0, 0], win: 0, run: null, sens: 1, vol: .7, mus: .5, ...save };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const stars = () => min(20, save.n) + save.c.filter(Boolean).length * 2 + (save.win ? 2 : 0);

// ---------- sound: all made here, nothing loaded ----------
let ac, out, music, hiss, dest = null, crackle, wind, dread, chordAt = 0, chirpAt = 0;
function loop(freq, q, type = 'bandpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(); return g.gain; }
function wake() {
  if (!ac) try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); music = ac.createGain(); out.connect(ac.destination); music.connect(ac.destination);
    hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
    crackle = loop(420, .7); wind = loop(260, .8);
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 46; o2.frequency.value = 49.5; o.type = 'triangle'; g.gain.value = 0; o.connect(g); o2.connect(g); g.connect(out); o.start(); o2.start(); dread = g.gain; volume();
  } catch { return; }
  if (ac.state !== 'running') ac.resume();
}
const volume = () => { if (ac) { out.gain.value = save.vol * .6; music.gain.value = save.mus * .3; } };
function tone(a, b, len, type = 'sine', v = .3, wait = 0, to = dest || out) { if (!ac) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(max(1, b), t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + min(.02, len / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len + .02); }
function puff(f, len, v = .3, wait = 0, to = dest || out) { if (!ac) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(q); q.connect(g); g.connect(to); s.start(t, random()); s.stop(t + len + .02); }
const SND = {
  swing: v => puff(1100, .12, .3 * v), chop: v => { puff(900, .07, 1 * v); tone(210, 90, .09, 'triangle', .6 * v); }, fall: v => { for (let i = 0; i < 5; i++) puff(500 + i * 90, .06, .5 * v, i * .09); puff(180, .5, 1.4 * v, .75); tone(90, 40, .35, 'triangle', .8 * v, .75); },
  pick: v => { tone(520, 780, .07, 'triangle', .22 * v); tone(780, 1040, .08, 'triangle', .16 * v, .05); }, full: () => { tone(210, 180, .1, 'square', .1); tone(180, 150, .12, 'square', .1, .11); },
  feed: v => { puff(300, .4, .8 * v); puff(1500, .16, .4 * v, .06); tone(130, 300, .22, 'triangle', .35 * v); }, eat: () => { for (let i = 0; i < 3; i++) puff(1300, .05, .5, i * .1); }, heal: () => [392, 494, 587].forEach((f, i) => tone(f, f, .22, 'sine', .22, i * .08)),
  click: () => puff(3500, .02, .6), shoot: v => { tone(720, 170, .1, 'triangle', .4 * v); puff(2200, .05, .3 * v); }, hit: v => { puff(620, .09, .9 * v); tone(260, 120, .1, 'square', .16 * v); }, pop: v => { puff(400, .25, .9 * v); tone(330, 90, .22, 'triangle', .4 * v); },
  growl: v => { tone(95, 60, .5, 'sawtooth', .3 * v); puff(220, .45, .5 * v); }, bite: v => { puff(1700, .06, .7 * v); tone(140, 70, .12, 'sawtooth', .3 * v); }, ouch: () => { puff(300, .14, .8); tone(240, 110, .16, 'square', .2); },
  knock: v => { puff(480, .09, 1.1 * v); tone(120, 60, .12, 'triangle', .7 * v); }, chest: () => { puff(500, .2, .5); [523, 659, 880].forEach((f, i) => tone(f, f, .18, 'triangle', .2, .12 + i * .07)); }, make: () => { for (let i = 0; i < 3; i++) { puff(1800, .05, .8, i * .14); tone(620, 500, .06, 'square', .14, i * .14); } },
  level: () => { [262, 330, 392, 523, 659].forEach((f, i) => tone(f, f, .5, 'triangle', .25, i * .09)); puff(240, 1.4, 1.2); }, found: () => [392, 523, 659, 784].forEach((f, i) => tone(f, f, .3, 'triangle', .25, i * .1)), dawn: () => [294, 370, 440, 587, 740].forEach((f, i) => tone(f, f, .9, 'sine', .2, i * .16)),
  dusk: () => { [220, 208, 165].forEach((f, i) => tone(f, f * .99, 1.3, 'triangle', .22, i * .3)); }, horn: () => { tone(110, 116, 1.1, 'sawtooth', .3); tone(165, 174, 1.1, 'sawtooth', .16); tone(110, 123, 1.2, 'sawtooth', .3, 1.2); }, over: () => [294, 262, 220, 147].forEach((f, i) => tone(f, f * .97, .7, 'triangle', .3, i * .28)),
  moan: v => { tone(150, 88, 1.5, 'sine', .5 * v); tone(157, 84, 1.6, 'triangle', .3 * v, .1); puff(420, 1.3, .3 * v); }, shriek: v => { tone(900, 1700, .25, 'sawtooth', .16 * v); tone(1600, 320, .8, 'sawtooth', .15 * v, .2); puff(2400, .8, .6 * v); }, beat: v => { tone(62, 40, .13, 'sine', 1.1 * v); tone(56, 38, .15, 'sine', .8 * v, .2); }, step: v => puff(700 + random() * 300, .05, .13 * v),
};
function play(n, p) {
  if (!ac || !SND[n] || state === 'menu') return; let v = 1;
  if (p) { v = clamp(1.15 - dist(p, me.p) / 34, 0, 1); if (v < .04) return; if (ac.createStereoPanner) { const a = turn(atan2(p.x - me.p.x, p.z - me.p.z) - yaw), s = ac.createStereoPanner(); s.pan.value = -sin(a) * .7 * clamp(dist(p, me.p) / 4); s.connect(out); dest = s; } }
  SND[n](v); dest = null;
}
function score(dt) { // slow made-up music: a soft guitar by day, long low notes at night
  if (!ac || document.hidden) return; const n = now(), near = state === 'play' ? clamp(1 - hypot(me.p.x, me.p.z) / 26) : .8, go = (g, v) => g.setTargetAtTime(v, ac.currentTime, .3);
  go(crackle, run.fuel > 0 ? near * (.25 + random() * .5) : 0); go(wind, .1 + (n.dark * .12) + sin(clock * .3) * .05 + (rain ? .55 : 0)); go(dread, state === 'play' && gloam.on ? clamp(1.2 - dist(gloam.p, me.p) / 30) * .55 : 0);
  if (chirpAt < clock) { chirpAt = clock + (n.dark > .5 ? .5 + random() * 1.4 : 1.5 + random() * 5); if (!rain) { if (n.dark > .5) for (let i = 0; i < 3; i++) tone(4300, 4200, .03, 'sine', .035, i * .06); else { const f = 1800 + random() * 1500; for (let i = 0; i < 3; i++) tone(f, f * 1.3, .08, 'sine', .04, i * .13); } } }
  if (chordAt < clock) { const night = n.dark > .5, set = night ? [[147, 175, 220], [131, 156, 196], [117, 147, 175]] : [[196, 247, 294, 392], [165, 196, 247, 330], [131, 196, 262, 330], [147, 220, 294, 370]], c = any(set); chordAt = clock + (night ? 5.5 : 3.6); c.forEach((f, i) => tone(f, f, night ? 5 : 2.4, night ? 'sine' : 'triangle', night ? .3 : .4, i * (night ? .5 : .22), music)); if (!night && random() < .6) tone(any(c) * 2, any(c) * 2, 1.4, 'triangle', .22, 1.5, music); }
}

// ---------- scene ----------
const scene = new T.Scene(), camera = new T.PerspectiveCamera(66, 1, .1, 400); scene.add(camera); scene.fog = new T.Fog(0x0e1b20, 20, 90);
const touch = matchMedia('(pointer: coarse)').matches || location.hash === '#touch'; document.body.classList.toggle('touch', touch);
let ratio = min(devicePixelRatio, touch ? 1.3 : 1.6);
const look3 = window.Look(T, gl, F, touch);
const hemi = new T.HemisphereLight(0xffffff, 0x445544, 1), sun = new T.DirectionalLight(0xffffff, 1); scene.add(hemi, sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 130 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
const fireLight = new T.PointLight(col('#ff9a45'), 2, 30, 1.6), lampLight = [0, 1].map(() => new T.PointLight(col('#ffc070'), 0, 13, 1.6)), beam = new T.SpotLight(col('#fff0c8'), 0, 30, .42, .55, 1.1); scene.add(fireLight, ...lampLight, beam, beam.target);
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new T.CanvasTexture(c); }
const haloMap = canvas(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const fireMap = canvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 40, 0, 78); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
const halo = (c, s, o) => { const m = new T.Sprite(new T.SpriteMaterial({ map: haloMap, color: col(c), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false })); m.scale.setScalar(s); return m; };
// sky
const skyMat = look3.sky;
const sky = new T.Group(); sky.add(new T.Mesh(new T.SphereGeometry(300, 24, 16), skyMat)); scene.add(sky);
const starMat = new T.PointsMaterial({ color: new T.Color(1.6, 1.6, 1.8), size: 1.7, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }); { const n = 500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = random() * TAU, h = .12 + random() * .88, r = sqrt(1 - h * h); p.set([sin(a) * r * 280, h * 280, cos(a) * r * 280], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); sky.add(new T.Points(g, starMat)); }
const moon = new T.Group(); { const m = new T.Mesh(new T.SphereGeometry(11, 32, 24), look3.moon); m.rotation.y = 1.9; moon.add(m, halo('#8fa8e8', 62, .35)); moon.position.set(-120, 125, -190); sky.add(moon); }
// mist: two curtains around the part of the forest the fire has cleared
const mistMap = canvas(512, 128, (g, w, h) => { for (let i = 0; i < 170; i++) { const x = random() * w, y = h * (.25 + random() * .8), r = 18 + random() * 40; for (const o of [-w, 0, w]) { const q = g.createRadialGradient(x + o, y, 0, x + o, y, r); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x + o - r, y - r, r * 2, r * 2); } } g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.55, 'rgba(0,0,0,.85)'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
const mist = [0, 1, 2].map(i => { const t = mistMap.clone(); t.needsUpdate = true; t.wrapS = T.RepeatWrapping; t.repeat.x = 7 + i * 2; const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 72, 1, true), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, opacity: .8 })); m.renderOrder = 2 + i; m.frustumCulled = false; scene.add(m); return m; });
let mistAt = EDGE[0];

// ---------- the forest ----------
let land = new T.Group(), R = rng(1), sites = [], cells = new Map(), items = [], bushes = [], chests = [], lampSpots = [], flat = [];
const CELL = 26, WORLD = 152, trees = [], key = (x, z) => floor(x / CELL) + ',' + floor(z / CELL);
const raw = (x, z) => (sin(x * .045 + 1.3) * cos(z * .05) + sin(x * .021 - z * .03) * 1.2 + sin(z * .09 + x * .05) * .3) * 1.35;
function ground(x, z) { let h = raw(x, z) * smooth(15, 34, hypot(x, z)); for (const f of flat) { const d = hypot(x - f.x, z - f.z); if (d < f.r * 2) h = mix(f.h, h, smooth(f.r, f.r * 2, d)); } return h; }
const blocks = new Map(); // round things you cannot walk through, by cell
function block(x, z, r, o) { const b = { x, z, r, o }; for (let i = floor((x - r - 1) / CELL); i <= floor((x + r + 1) / CELL); i++) for (let j = floor((z - r - 1) / CELL); j <= floor((z + r + 1) / CELL); j++) { const k = i + ',' + j; if (!blocks.has(k)) blocks.set(k, []); blocks.get(k).push(b); } return b; }
function push(p, r) { for (const b of blocks.get(key(p.x, p.z)) || []) { if (b.off) continue; const x = p.x - b.x, z = p.z - b.z, d = hypot(x, z), m = b.r + r; if (d < m && d > .001) { p.x = b.x + x / d * m; p.z = b.z + z / d * m; } } }
const put = (o, x, z, y = 0, ry) => { o.position.set(x, ground(x, z) + y, z); if (ry !== undefined) o.rotation.y = ry; land.add(o); return o; };
let campParts = {};
function world(seed) {
  scene.remove(land); land.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.own) o.geometry.dispose(); }); land = new T.Group(); scene.add(land); R = rng(seed);
  for (const a of [sites, items, bushes, chests, trees, flat, lampSpots]) a.length = 0; cells.clear(); blocks.clear(); campParts = {};
  // where everything is
  let a0 = R() * TAU; LOST.forEach((l, i) => { const a = a0 + i * (TAU * .38) + (R() - .5) * .4, x = sin(a) * l.r, z = cos(a) * l.r; sites.push({ x, z, a, kind: l.at, lost: i }); flat.push({ x, z, r: 8, h: raw(x, z) }); });
  const kinds = ['cart', 'hut', 'stones', 'cart', 'hut', 'stones', 'cart', 'hut', 'cart', 'stones'], rs = [34, 41, 60, 64, 80, 86, 98, 106, 120, 131];
  rs.forEach((r, i) => { let x, z, n = 0; do { const a = R() * TAU; x = sin(a) * r; z = cos(a) * r; } while (n++ < 60 && sites.some(s => hypot(s.x - x, s.z - z) < 21)); sites.push({ x, z, a: R() * TAU, kind: kinds[i] }); flat.push({ x, z, r: 5, h: raw(x, z) }); });
  // ground, with a worn trail from the camp towards each lost camper
  const ends = sites.slice(0, 4), trail = (x, z) => { const r = hypot(x, z); let b = 99; if (r > 6) ends.forEach((s, i) => { if (r > hypot(s.x, s.z) - 5) return; const a = turn(atan2(x, z) - s.a); if (abs(a) > 1) return; b = min(b, abs(sin(a) * r - sin(r * .11 + i * 2) * 3.4 * smooth(8, 26, r))); }); return b; };
  const bare = (x, z) => { let d = 1 - smooth(7, 12.5, hypot(x, z) + sin(atan2(x, z) * 7) * .8); for (const f of flat) d = max(d, (1 - smooth(f.r * .45, f.r * 1.05, hypot(x - f.x, z - f.z))) * .85); return max(d, (1 - smooth(.5, 1.75, trail(x, z))) * .72); };
  const A = col('#53903f'), B = col('#8fae4a'), E = col('#3f7f52'), hue = (x, z, q) => { const n = sin(x * .13 + sin(z * .11) * 2) * .5 + sin(z * .17 + x * .06) * .5; return q.copy(A).lerp(n > 0 ? B : E, abs(n) * .75); }; look3.paintDirt(bare);
  const g = new T.PlaneGeometry(380, 380, 170, 170); g.rotateX(-PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3), q = new T.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, ground(x, z)); hue(x, z, q).toArray(c, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); const floorMesh = new T.Mesh(g, look3.ground); floorMesh.receiveShadow = floorMesh.own = true; land.add(floorMesh);
  // plants, gathered into cells so far ones are never drawn
  const bag = {}; const drop = (kind, x, z, s, r, extra) => { const k = key(x, z); (bag[k] = bag[k] || {}); (bag[k][kind] = bag[k][kind] || []).push({ kind, x, z, s, r, ...extra }); };
  const open = (x, z, m) => hypot(x, z) > 17 + m && !flat.some(f => hypot(x - f.x, z - f.z) < f.r + 1.2 + m);
  for (let x = -WORLD; x < WORLD; x += 5.6) for (let z = -WORLD; z < WORLD; z += 5.6) { const X = x + R() * 4.6, Z = z + R() * 4.6, d = hypot(X, Z); if (d > WORLD || !open(X, Z, 0) || trail(X, Z) < 2.1) continue; const thick = sin(X * .05 + 2) * cos(Z * .06) * .5 + .5; if (R() > .5 + thick * .38) continue; const o = R(), kind = sin(X * .035) + sin(Z * .04 + 1) + (o - .5) > 1 ? 'oak' : o < .55 ? 'pine' : 'tall'; drop(kind, X, Z, .8 + R() * .5, R() * TAU, { tree: 1 }); }
  for (let i = 0; i < 5200; i++) { const a = R() * TAU, r = sqrt(R()) * WORLD, x = sin(a) * r, z = cos(a) * r; if (r < 9.5 || flat.some(f => hypot(x - f.x, z - f.z) < f.r * .6) || trail(x, z) < 1.6) continue; const o = R(); if (o < .74) continue; else if (o < .9) drop('fern', x, z, .7 + R() * .8, R() * TAU); else if (o < .97) drop('bloom', x, z, .8 + R() * .6, R() * TAU); else if (open(x, z, 1)) { const s = .5 + R() * .9; drop('rock', x, z, s, R() * TAU); block(x, z, s * .85); } }
  for (let i = 0; i < (touch ? 15000 : 42000); i++) { const a = random() * TAU, r = sqrt(random()) * WORLD, x = sin(a) * r, z = cos(a) * r; if (r < 8 || random() < bare(x, z) * 1.7) continue; drop('grass', x, z, .75 + random() * .8 + (sin(x * .2) * sin(z * .23) > .4 ? .5 : 0), random() * TAU); }
  const M = new T.Matrix4(), Q = new T.Quaternion(), U = V(0, 1, 0), tint = new T.Color();
  for (const k in bag) { const [i, j] = k.split(',').map(Number), cell = { x: (i + .5) * CELL, z: (j + .5) * CELL, big: [], small: [] }; cells.set(k, cell);
    for (const kind in bag[k]) { const list = bag[k][kind], tree = list[0].tree, m = new T.InstancedMesh(F.plants[kind], tree ? F.leafy : kind === 'rock' ? F.solid : F.grassy, list.length); m.frustumCulled = false; m.castShadow = !!tree || kind === 'rock'; m.receiveShadow = true; if (tree) m.lod = [F.plants[kind], F.plants[kind + 'Far']];
      list.forEach((t, n) => { t.y = ground(t.x, t.z) - .05; M.compose(V(t.x, t.y, t.z), Q.setFromAxisAngle(U, t.r), V(t.s, t.s, t.s)); m.setMatrixAt(n, M); if (kind === 'grass') m.setColorAt(n, hue(t.x, t.z, tint).multiplyScalar(.95 + random() * .35)); else if (kind !== 'rock' && !tree) m.setColorAt(n, tint.setRGB(1, 1, 1)); else if (tree) { const v = .84 + random() * .32, w = (random() - .5) * (kind === 'oak' ? .5 : .16); m.setColorAt(n, tint.setRGB(v, v * (1 + w), v * (1 - w * .4))); } if (tree) { Object.assign(t, { mesh: m, n, hp: 4, max: 4, b: block(t.x, t.z, .42 * t.s) }); trees.push(t); } });
      land.add(m); cell[tree || kind === 'rock' ? 'big' : 'small'].push(m); } }
  // places, lost campers' hiding spots and chests
  sites.forEach((s, i) => { put(F.places[s.kind](), s.x, s.z, 0, s.a + PI); const side = (d, w) => ({ x: s.x + sin(s.a + PI) * d + cos(s.a + PI) * w, z: s.z + cos(s.a + PI) * d - sin(s.a + PI) * w });
    const walls = { boat: [], balloon: [[0, -3.2, 2.7], [0, 2.6, 1.05]], mine: [[-2.6, 0, 2.6], [-1.4, 2.8, 1.7], [-1.4, -2.8, 1.7], [4.6, 0, .9]], tower: [[1.4, 1.4, .3], [1.4, -1.4, .3], [-1.4, 1.4, .3], [-1.4, -1.4, .3]], cart: [[0, 0, 1.1]], hut: [[-1.7, -1.4, .7], [-1.7, 0, .7], [-1.7, 1.4, .7], [-.4, -2, .6], [1, -2, .6], [-.4, 2, .5]], stones: Array.from({ length: 7 }, (_, j) => [cos(j / 7 * TAU) * 3.2, sin(j / 7 * TAU) * 3.2, .5]) }[s.kind];
    for (const [d, w, r] of walls) { const p = side(d, w); block(p.x, p.z, r); }
    s.sit = side(...({ boat: [0, 0], balloon: [2.4, 1.2], mine: [2.2, -.9], tower: [0, 0] }[s.kind] || [0, 0]));
    const spots = { boat: [[7.6, 2]], balloon: [[3.5, -3]], mine: [[3.4, 3], [2.6, 3.9]], tower: [[2.8, -3], [-3, 1]], cart: [[2, 1.6]], hut: [[-.3, .3]], stones: [[0, 0]] }[s.kind];
    for (const [d, w] of spots) { const p = side(d, w), m = put(F.chest(), p.x, p.z, 0, atan2(s.x - p.x, s.z - p.z) + PI + (s.kind === 'hut' || s.kind === 'stones' ? s.a : 0)); chests.push({ ...p, m, rich: hypot(p.x, p.z) / 45, open: 0, b: block(p.x, p.z, .5) }); }
    if (s.kind === 'stones') put(halo('#6fe0c8', 7, .22), s.x, s.z, 1.2); });
  for (let i = 0; i < 46; i++) spread('bush', 20, 138); for (let i = 0; i < 50; i++) spread('cap', 19, 142); for (let i = 0; i < 44; i++) spread('scrap', 20, 142);
  // camp
  const cp = campParts; put(F.camp.pit(), 0, 0); cp.pyre = put(F.camp.pyre(), 0, 0); block(0, 0, 1.45);
  put(F.camp.tent(), -6.4, -4.6, 0, atan2(6.4, 4.6)); block(-6.4, -4.6, 1.75); put(F.camp.bench(), 6.6, -4.4, 0, atan2(-6.6, 4.4)); block(6.6, -4.4, 1.05);
  put(F.camp.seat(), 0, 4.1, 0, 0); put(F.camp.seat(), -4.4, .9, 0, PI / 2 + .1); put(F.camp.seat(), 4.5, .4, 0, PI / 2 - .1);
  put(F.camp.lights(), -4.3, -6.3, 0, -.16); put(F.camp.lights(), 2.05, -7.3, 0, .16);
  cp.roof = put(F.camp.roof(), 0, 0); cp.plot = put(F.camp.plot(), -7, 5.6, 0, -.9); cp.garden = [-1.4, 0, 1.4].map(d => { const x = -7 + cos(-.9) * d, z = 5.6 - sin(-.9) * d, m = put(F.bush(), x, z, .15); return { x, z, m, ripe: 1, home: 1 }; });
  cp.fence = new T.Group(); land.add(cp.fence); const n = 118, st = new T.InstancedMesh(F.camp.stake(), F.solid, n); st.castShadow = st.receiveShadow = true; st.frustumCulled = false; let at = 0;
  for (let i = 0; i < n; i++) { const a = i / n * TAU; if (gate(a)) continue; M.compose(V(sin(a) * FENCE, ground(sin(a) * FENCE, cos(a) * FENCE) - .1, cos(a) * FENCE), Q.setFromAxisAngle(U, i * 2), V(1, .92 + (i * 7 % 5) * .05, 1)); st.setMatrixAt(at++, M); } st.count = at; cp.fence.add(st);
  cp.gates = [0, 1, 2, 3].map(i => { const a = i * PI / 2, w = .14, g = F.camp.gate(), h = a - w; g.position.set(sin(h) * FENCE, 0, cos(h) * FENCE); g.rotation.y = a; g.base = a; g.scale.x = 1.9; cp.fence.add(g); return g; });
  fires();
}

const gate = a => abs(turn(a * 4) / 4) < .125;
function spread(kind, lo, hi) { for (let n = 0; n < 30; n++) { const a = R() * TAU, r = lo + (hi - lo) * R() ** .8, x = sin(a) * r, z = cos(a) * r; if ((blocks.get(key(x, z)) || []).some(b => !b.off && hypot(b.x - x, b.z - z) < b.r + .9) || sites.some(s => hypot(s.x - x, s.z - z) < 6)) continue; const m = put(F[kind](), x, z, 0, R() * TAU); if (kind === 'bush') bushes.push({ x, z, m, ripe: 1 }); else items.push({ k: kind, x, z, m }); return; } }

// ---------- fire ----------
scene.add(look3.blobs, ...look3.wisps); const fireHalo = halo('#ff8a35', 9, .5), emberHalo = halo('#ffb060', 3.4, .6); fireHalo.material.map = emberHalo.material.map = fireMap;
function fires() { fireHalo.position.set(0, 1.9, 0); emberHalo.position.set(0, .8, 0); land.add(look3.fire, fireHalo, emberHalo); }
const glowR = () => run.fuel > 0 ? (9.5 + run.lv * 1.7) * (.45 + .55 * min(1, run.fuel / 45)) : 0;
const lit = p => hypot(p.x, p.z) < glowR() || run.lamps.some(l => hypot(p.x - l[0], p.z - l[1]) < 6.5);

// ---------- bits: chips, leaves, sparks ----------
function Bits(n, mat, geo) { const m = new T.InstancedMesh(geo, mat, n), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), list = Array.from({ length: n }, () => ({ life: 0, p: V(), v: V() })); m.frustumCulled = false; let at = 0; const c = new T.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c); scene.add(m);
  return { add(p, v, life, size, color, g = 9) { const b = list[at]; b.p.copy(p); b.v.copy(v); b.life = b.max = life; b.s = size; b.g = g; m.setColorAt(at, c.copy(col(color))); m.instanceColor.needsUpdate = true; at = (at + 1) % n; },
    step(dt) { for (let i = 0; i < n; i++) { const b = list[i]; if (b.life > 0) { b.life -= dt; b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); } const s = b.life > 0 ? b.s * min(1, b.life / b.max * 2) : 0; M.compose(b.p, Q.setFromEuler(E.set(b.life * 7, i, b.life * 5)), V(s, s, s)); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; } }; }
const chips = Bits(160, new T.MeshPhongMaterial({ specular: 0 }), new T.BoxGeometry(1, .5, .8)), sparks = Bits(110, new T.MeshBasicMaterial({ fog: false }), new T.OctahedronGeometry(1));
const burst = (p, n, color, sp = 3, size = .09) => { for (let i = 0; i < n; i++) chips.add(V(p.x, p.y, p.z), V((random() - .5) * sp * 2, random() * sp + 1, (random() - .5) * sp * 2), .5 + random() * .5, size * (.6 + random()), Array.isArray(color) ? any(color) : color); };
const flies = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ map: haloMap, color: col('#d8ff7a'), size: .3, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); { const n = 90, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(random() - .5) * 60, .5 + random() * 2.5, (random() - .5) * 60], i * 3); flies.geometry.setAttribute('position', new T.BufferAttribute(p, 3)); flies.frustumCulled = false; scene.add(flies); }
const drops = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x9fb8d8, transparent: true, opacity: .35 })); { const n = 500, p = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (random() - .5) * 34, y = random() * 14, z = (random() - .5) * 34; p.set([x, y, z, x + .05, y + .55, z], i * 6); } drops.geometry.setAttribute('position', new T.BufferAttribute(p, 3)); drops.frustumCulled = false; drops.visible = false; scene.add(drops); }

// ---------- state ----------
let state = 'menu', run, rain = false, clock = 0, yaw = PI, pitch = -.12, shake = 0, foes = [], loot = [], shots = [], falling = [], raidQ = [], placing = 0, lost = [], held = {}, hareList = [];
const me = { p: V(0, 0, 7), v: V(), y: 0, face: PI, hurt: 0, swing: 9, cool: 0, tool: 'axe', beam: false, charge: 100, walk: 0, hush: 0 };
me.g = F.kid(F.KIDS.you); scene.add(me.g); const axes = [0, 1, 2].map(F.axe), slingM = F.sling(); for (const a of [...axes, slingM]) { a.position.set(0, -.36, .06); a.rotation.x = 1.25; me.g.armR.add(a); }
const cone = new T.Mesh(new T.ConeGeometry(1, 1, 24, 1, true).translate(0, -.5, 0).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying float l; varying vec3 n, e; void main(){ l = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); e = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float l; varying vec3 n, e; void main(){ gl_FragColor = vec4(vec3(1., .88, .6), .2 * l * l * smoothstep(1., .75, l) * pow(abs(dot(normalize(n), e)), 1.5)); }' })); scene.add(cone);
const gloam = { g: F.gloam(), p: V(0, 0, 60), on: false, mode: 'wait', t: 0, burn: 0, a: 0 }; gloam.eyes = halo('#ff7a2a', 1.5, .8); gloam.eyes.position.set(0, .12, .55); gloam.g.head.add(gloam.eyes); scene.add(gloam.g); gloam.g.visible = false;
const blank = () => ({ seed: 1 + floor(random() * 1e9), day: 1, t: 4, hp: 100, food: 85, log: 0, scrap: 0, berry: 0, cap: 0, roast: 0, band: 1, st: { log: 0, scrap: 0 }, lv: 0, xp: 0, fuel: 62, sack: 0, axe: 0, sling: 0, coat: 0, light: 0, roof: 0, garden: 0, fence: 0, built: 0, lamps: [], home: [0, 0, 0, 0], opened: [], cut: 0, made: 0 });
const now = () => { const t = run.t, dark = t < 8 ? 1 - smooth(-6, 8, t) : smooth(DAY - 12, DAY + 3, t) * (1 - smooth(LONG - 5, LONG + 4, t)); return { dark, night: t >= DAY }; };
const load = () => run.log + run.scrap + run.berry + run.cap + run.roast, room = () => SACK[run.sack] - load();

function begin(from) {
  run = from ? JSON.parse(JSON.stringify(from)) : blank(); world(run.seed); for (const l of [...foes, ...loot, ...shots, ...falling, ...hareList]) scene.remove(l.g); foes = []; loot = []; shots = []; falling = []; raidQ = []; hareList = [];
  Object.assign(me, { p: V(1, 0, 6.6), v: V(), y: 0, face: PI, hurt: 0, swing: 9, cool: 0, tool: 'axe', beam: false, charge: 100, sta: 100, raw: 0 }); yaw = PI; pitch = -.12; mistAt = EDGE[run.lv]; gloam.on = false; gloam.g.visible = false; rain = false; placing = 0; seen = {};
  chests.forEach((c, i) => { c.open = run.opened[i] || 0; c.m.lid.rotation.x = c.open ? -1.9 : 0; });
  for (const l of lost) scene.remove(l.g); lost = LOST.map((l, i) => { const g = F.kid(F.KIDS[l.id]), s = sites[i]; scene.add(g); const o = { ...l, i, g, site: s, mode: run.home[i] ? 'home' : 'lost', p: V(), face: 0, walk: 0, cool: 0 }; if (o.mode === 'home') o.p.set(HOME[i][0], 0, HOME[i][1]); else o.p.set(s.sit.x, 0, s.sit.z); return o; });
  run.lamps.forEach(plantLamp); refreshCamp(); if (state !== 'menu') { critters(); for (let i = 0; i < 7; i++) { const g = F.hare(), a = random() * TAU, r = 18 + random() * 30; scene.add(g); hareList.push({ g, p: V(sin(a) * r, 0, cos(a) * r), a: random() * TAU, t: random() * 3, hop: 0 }); } }
}
function plantLamp(l) { const m = put(F.camp.lamp(), l[0], l[1], 0, l[2] || 0), h = halo('#ffb860', 3, .6); h.position.set(.55, 2.14, 0); m.add(h); block(l[0], l[1], .2); }
function refreshCamp() { const c = campParts; c.roof.visible = !!run.roof; c.plot.visible = !!run.garden; c.garden.forEach(b => { b.m.visible = !!run.garden; b.m.berries.visible = !!b.ripe; }); c.fence.visible = run.fence > 0; axes.forEach((a, i) => a.visible = me.tool === 'axe' && run.axe === i); slingM.visible = me.tool === 'sling'; }

// ---------- creatures ----------
const KIND = { bramble: { hp: 3, sp: 5.7, dmg: 9, reach: 1.7, r: .5 }, stump: { hp: 4, sp: 3.1, dmg: 12, reach: 1.7, r: .45 }, brute: { hp: 20, sp: 2.3, dmg: 26, reach: 2.8, r: .9 } };
function foe(kind, x, z, o = {}) { const k = KIND[kind], g = kind === 'bramble' ? F.brambler() : F.stumpling(kind === 'brute'), hp = k.hp * (1 + (run.day - 1) * .06); scene.add(g); const f = { kind, ...k, hp, g, p: V(x, 0, z), home: { x, z }, face: random() * TAU, walk: random() * 9, cool: 1, wind: 0, hurt: 0, knock: V(), t: random() * 3, ...o }; g.position.set(x, ground(x, z), z); foes.push(f); return f; }
function critters() { // creatures that roam by day; topped up at every dawn and when the mist moves
  const edge = EDGE[run.lv], want = min(11, 2 + run.lv * 2 + floor(run.day / 4)); let have = foes.filter(f => !f.raid && f.guard === undefined).length;
  for (let n = 0; have < want && n < 60; n++) { const a = random() * TAU, r = 30 + random() * (edge - 32), x = sin(a) * r, z = cos(a) * r; if (dist({ x, z }, me.p) < 26) continue; foe('bramble', x, z); have++; }
  LOST.forEach((l, i) => { if (run.home[i] || l.r > edge || foes.some(f => f.guard === i)) return; const s = sites[i]; for (let n = 0; n < 2 + (i > 1); n++) foe('bramble', s.x + sin(n * 2.2) * 5.5, s.z + cos(n * 2.2) * 5.5, { guard: i }); if (i > 1) foe('brute', s.x + 4, s.z + 4, { guard: i }); });
}
function hurtFoe(f, n, from, kick = 5) { f.hp -= n; f.hurt = .1; f.wake = 1; const d = f.p.clone().sub(from).setY(0).normalize(); f.knock.addScaledVector(d, kick / (f.kind === 'brute' ? 4 : 1)); const p = f.p.clone().setY(f.g.position.y + .9); burst(p, 6, f.kind === 'bramble' ? ['#5f7a45', '#b5482f', '#6b3a4a'] : ['#8a5c3a', '#f5a33c', '#e0b375'], 3); play('hit', f.p); if (f.hp <= 0) fell(f); }
function fell(f, quiet) { f.dead = 1; scene.remove(f.g); burst(f.p.clone().setY(f.g.position.y + .7), f.kind === 'brute' ? 40 : 18, f.kind === 'bramble' ? ['#5f7a45', '#b5482f', '#4e6340'] : ['#8a5c3a', '#f5a33c', '#e0b375', '#69a94e'], 4, .12); if (quiet) return; play('pop', f.p); if (f.kind === 'bramble') { spill('log', f.p, 1); if (random() < .45) spill('scrap', f.p, 1); } else spill('scrap', f.p, f.kind === 'brute' ? 7 : 1 + (random() < .4)); if (f.kind === 'brute') spill('band', f.p, 1); }
function spill(k, p, n) { for (let i = 0; i < n; i++) { const g = F[k](), a = random() * TAU; scene.add(g); loot.push({ k, g, p: V(p.x, ground(p.x, p.z) + .8, p.z), v: V(sin(a) * (1 + random() * 1.6), 3.5 + random() * 1.5, cos(a) * (1 + random() * 1.6)), t: 0, spin: random() * 6 }); } }
function raid(n) { const k = min(13, 2 + floor(n / 2)); raidQ = Array.from({ length: k }, (_, i) => ({ t: DAY + 5 + i * 1.6, kind: 'stump' })); if (n >= 9) raidQ.push({ t: DAY + 14, kind: 'brute' }); if (n >= 18) raidQ.push({ t: DAY + 22, kind: 'brute' }); }
function moveFoe(f, dt, to, sp) { const d = atan2(to.x - f.p.x, to.z - f.p.z); f.face += turn(d - f.face) * min(1, dt * 7); f.p.x += sin(f.face) * sp * dt; f.p.z += cos(f.face) * sp * dt; f.walk += sp * dt; }
function stepFoes(dt) {
  const shine = beaming();
  for (const f of foes) {
    if (f.dead) continue; const d = dist(f.p, me.p); if (d > 75 && !f.raid) { f.g.visible = false; continue; } f.g.visible = true; f.cool -= dt; f.hurt -= dt; f.t -= dt; let sp = f.sp;
    const r = hypot(f.p.x, f.p.z), safe = lit(f.p), wall = run.fence > 0 && r > FENCE - .5;
    if (shine && d < 15 && shine(f.p) && f.kind !== 'brute') sp *= .45;
    let goal = null, mark = 'me';
    if (f.raid) { if (!(d < 8 && (!wall || hypot(me.p.x, me.p.z) > FENCE))) { goal = { x: 0, z: 0 }; mark = 'fire'; } else goal = me.p; }
    else { const see = (now().night ? 17 : 12) + (f.wake ? 14 : 0), far = dist(f.p, f.home) > 34; if (f.mad ? d < see + 8 && !far : d < see) { if (!f.mad) play('growl', f.p); f.mad = 1; goal = me.p; } else { f.mad = f.wake = 0; if (far) goal = f.home; } if (f.mad && lit(me.p) && safe) { goal = { x: f.p.x * 2, z: f.p.z * 2 }; mark = 'away'; } else if (f.mad && lit(me.p) && d < 9) mark = 'wait'; }
    if (f.wind > 0) { f.wind -= dt; if (f.wind <= 0) strike(f, d); }
    else if (goal && mark !== 'wait') {
      const g = dist(f.p, goal), stop = mark === 'fire' ? (wall ? FENCE + .9 : 2.2) : mark === 'me' ? f.reach * .8 : 0, reached = mark === 'fire' ? r < stop + .3 : g < stop;
      if (reached) { f.face += turn(atan2(goal.x - f.p.x, goal.z - f.p.z) - f.face) * min(1, dt * 8); if (f.cool <= 0) { f.wind = f.kind === 'brute' ? .75 : .38; f.what = mark; f.cool = (f.kind === 'brute' ? 2.2 : 1.3) + random() * .4; } } else moveFoe(f, dt, goal, sp * (f.mad || f.raid ? 1 : .5));
    } else if (!goal) { if (f.t < 0) { f.t = 2 + random() * 4; f.go = random() < .6 ? { x: f.home.x + (random() - .5) * 12, z: f.home.z + (random() - .5) * 12 } : null; } if (f.go && dist(f.p, f.go) > .7) moveFoe(f, dt, f.go, 1.3); } else f.face += turn(atan2(me.p.x - f.p.x, me.p.z - f.p.z) - f.face) * min(1, dt * 5);
    f.p.addScaledVector(f.knock, dt); f.knock.multiplyScalar(exp(-dt * 7)); push(f.p, f.r);
    for (const o of foes) if (o !== f && !o.dead) { const x = f.p.x - o.p.x, z = f.p.z - o.p.z, q = hypot(x, z), m = f.r + o.r; if (q < m && q > .01) { f.p.x += x / q * (m - q) * .5; f.p.z += z / q * (m - q) * .5; } }
    if (run.fence > 0) { const q = hypot(f.p.x, f.p.z); if (r >= FENCE && q < FENCE + .7) { f.p.x *= (FENCE + .7) / q; f.p.z *= (FENCE + .7) / q; } }
    const g = f.g; g.position.set(f.p.x, ground(f.p.x, f.p.z), f.p.z); g.rotation.y = f.face; const w = f.walk * (f.kind === 'bramble' ? 2.6 : 3.2), hit = f.wind > 0 ? 1 - f.wind / (f.kind === 'brute' ? .75 : .38) : 0, s = 1 + max(0, f.hurt) * 1.6; g.scale.setScalar((f.kind === 'brute' ? 1.9 : 1) * s);
    if (f.kind === 'bramble') { g.legs.forEach((l, i) => l.rotation.x = sin(w + (i % 3 ? PI : 0)) * .6); g.body.position.y = .72 + abs(sin(w)) * .08; g.head.rotation.x = hit * -.6; g.body.position.z = hit * -.25 + (f.cool > 1 ? .3 : 0); }
    else { g.legL.rotation.x = sin(w) * .6; g.legR.rotation.x = -sin(w) * .6; g.body.rotation.z = sin(w) * .09; g.armR.rotation.x = f.wind > 0 ? -hit * 2.9 : f.cool > 1 ? .5 : sin(w) * .4; g.armL.rotation.x = f.kind === 'brute' ? g.armR.rotation.x : -sin(w) * .4; }
  }
  foes = foes.filter(f => !f.dead);
}
function strike(f, d) {
  if (f.what === 'fire') { if (run.fence > 0) { run.fence -= f.dmg * .55; play('knock', f.p); burst(V(f.p.x * .94, ground(f.p.x, f.p.z) + 1.2, f.p.z * .94), 7, ['#8a5c3a', '#e0b375'], 2.4); if (run.fence <= 0) { run.fence = 0; refreshCamp(); play('fall', f.p); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; burst(V(sin(a) * FENCE, 1, cos(a) * FENCE), 3, ['#8a5c3a', '#6b4630'], 3, .16); } say('The fence is down', 'Mend it at the workbench.'); } } else if (hypot(f.p.x, f.p.z) < 3.4) { run.fuel = max(0, run.fuel - f.dmg * .55); play('feed', f.p); burst(V(0, .7, 0), 8, ['#ff8f2e', '#2a2024'], 3); } return; }
  if (d < f.reach + .5) ouch(f.dmg, f.p); else play('swing', f.p);
  if (f.kind === 'brute') { shake = max(shake, .5 - d * .03); play('knock', f.p); burst(f.p.clone().setY(ground(f.p.x, f.p.z) + .1), 12, ['#7d5b3c', '#98a2a8'], 4, .13); } else if (f.kind === 'bramble') play('bite', f.p);
}
function ouch(n, from) { if (state !== 'play' || me.hush > 0) return; run.hp -= n * (run.coat ? .67 : 1); me.hush = .45; me.hurt = 1; shake = max(shake, .35); play('ouch'); if (from) { const d = me.p.clone().sub(from).setY(0).normalize(); me.v.addScaledVector(d, 6); } if (run.hp <= 0) finish(); }

// ---------- the Gloam: comes at night, cannot stand light ----------
const beaming = () => me.beam && me.charge > 0 ? p => { const x = p.x - me.p.x, z = p.z - me.p.z, d = hypot(x, z); return d < (run.light ? 26 : 18) && abs(turn(atan2(x, z) - yaw)) < .34 + 1.2 / max(2, d); } : null;
function stepGloam(dt) {
  const G = gloam, n = run.day, night = run.t > DAY + (n === 1 ? 12 : 6) && run.t < LONG - 2; G.t -= dt;
  if (!night) { if (G.on) { G.on = false; G.g.visible = false; burst(G.p.clone().setY(ground(G.p.x, G.p.z) + 2), 24, ['#14111f', '#2b2540'], 3, .2); } return; }
  if (!G.on) { G.on = true; G.mode = 'stalk'; const a = yaw + PI + (random() - .5) * 2; G.p.set(me.p.x + sin(a) * 40, 0, me.p.z + cos(a) * 40); G.g.visible = true; G.near = 24; G.a = a; G.t = 5; play('moan', G.p); if (n === 1) say('The Gloam is out', 'It cannot stand light. Stay by the fire or shine your flashlight at it.', 5); }
  const d = dist(G.p, me.p), safe = lit(me.p), ang = atan2(G.p.x - me.p.x, G.p.z - me.p.z), shine = beaming(); let to, sp;
  if (shine && shine(G.p) && G.mode !== 'flee') { G.burn += dt; if (random() < dt * 30) sparks.add(G.p.clone().setY(ground(G.p.x, G.p.z) + 2 + random() * 1.6), V(random() - .5, 1.5, random() - .5), .5, .06, '#fff0c0', -1); if (G.burn > .5) { G.mode = 'flee'; G.t = max(5, 12 - n * .3); G.burn = 0; play('shriek', G.p); burst(G.p.clone().setY(ground(G.p.x, G.p.z) + 2.4), 20, ['#14111f', '#2b2540', '#d9d2b4'], 4, .15); } } else G.burn = max(0, G.burn - dt);
  if (G.mode === 'flee') { to = { x: me.p.x + sin(ang) * 48, z: me.p.z + cos(ang) * 48 }; sp = 13; if (G.t < 0) { G.mode = 'stalk'; G.near = 22; G.t = 3; } }
  else if (G.mode === 'charge') { to = me.p; sp = 6.3 + min(2, n * .1); if (safe) { G.mode = 'stalk'; G.near = 15; G.t = 4; } else if (d < 2.3) { ouch(34, G.p); play('shriek', G.p); G.mode = 'flee'; G.t = 7; } }
  else { G.a += dt * .16; G.near = max(safe ? 11 : 9, G.near - dt * (safe ? .5 : 1.5 + n * .05)); to = { x: me.p.x + sin(ang + .12) * G.near, z: me.p.z + cos(ang + .12) * G.near }; sp = clamp(dist(G.p, to) * 1.4, 0, 7); if (!safe && G.t < 0 && G.near < 17) { G.mode = 'charge'; play('moan', G.p); } }
  const k = min(1, sp * dt / max(.01, dist(G.p, to))), x = G.p.x + (to.x - G.p.x) * k, z = G.p.z + (to.z - G.p.z) * k; G.p.x = x; G.p.z = z;
  const edge = glowR() + 1.2, r = hypot(G.p.x, G.p.z); if (r < edge) { G.p.x *= edge / max(.1, r); G.p.z *= edge / max(.1, r); } for (const l of run.lamps) { const q = hypot(G.p.x - l[0], G.p.z - l[1]); if (q < 7 && q > .01) { G.p.x = l[0] + (G.p.x - l[0]) / q * 7; G.p.z = l[1] + (G.p.z - l[1]) / q * 7; } }
  if (random() < dt * .07) play('moan', G.p); G.beat = (G.beat || 0) - dt; if (d < 20 && G.beat < 0) { G.beat = .55 + d * .04; play('beat'); }
  poseGloam(dt, atan2(me.p.x - G.p.x, me.p.z - G.p.z), G.mode);
}
function poseGloam(dt, face, mode) { const G = gloam, g = G.g, c = clock, on = mode === 'charge'; g.position.set(G.p.x, ground(G.p.x, G.p.z) + sin(c * 1.4) * .12, G.p.z); g.rotation.y += turn(face + (mode === 'flee' ? PI : 0) - g.rotation.y) * min(1, dt * 5); G.r = (G.r || 0) + ((on ? 1 : 0) - (G.r || 0)) * min(1, dt * 4); g.body.rotation.x = .08 + G.r * .28; g.body.rotation.z = sin(c * .9) * .04; g.head.rotation.z = sin(c * .55) * .28; g.head.rotation.x = -.05 - G.r * .2; g.armL.rotation.x = -G.r * 1.7 + sin(c * 1.1) * .12; g.armR.rotation.x = -G.r * 1.5 - sin(c * 1.3) * .12; g.armL.rotation.z = .16 + sin(c) * .05; g.armR.rotation.z = -.16 - sin(c * 1.2) * .05; }

// ---------- the player ----------
const dir = () => V(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
const input = { x: 0, z: 0, run: false, hit: false, use: false, jump: false };
function stepMe(dt) {
  const f = input.z, s = input.x, l = hypot(f, s), go = l > .1; let sp = 0; me.hush -= dt; me.hurt = max(0, me.hurt - dt * 1.6); me.cool -= dt; me.swing += dt;
  const fast = input.run && go && me.sta > 0 && !me.tired; if (fast) { me.sta -= dt * 13; if (me.sta <= 0) me.tired = 1; } else { me.sta = min(100, me.sta + dt * 16); if (me.sta > 25) me.tired = 0; }
  if (go) { sp = (fast ? 7.9 : 5.1) * min(1, l) * (run.food <= 0 ? .85 : 1); const a = atan2(sin(yaw) * f - cos(yaw) * s, cos(yaw) * f + sin(yaw) * s); me.go = a; me.v.x += (sin(a) * sp - me.v.x) * min(1, dt * 11); me.v.z += (cos(a) * sp - me.v.z) * min(1, dt * 11); } else { me.v.x *= exp(-dt * 11); me.v.z *= exp(-dt * 11); }
  const r0 = hypot(me.p.x, me.p.z); me.p.x += me.v.x * dt; me.p.z += me.v.z * dt; push(me.p, .34);
  let r = hypot(me.p.x, me.p.z); const edge = mistAt - 1.5; if (r > edge) { me.p.x *= edge / r; me.p.z *= edge / r; r = edge; if (!me.told || clock > me.told) { me.told = clock + 25; say('The mist is too thick', run.lv < 4 ? 'Burn more logs to push it back.' : 'This is the end of the woods.'); } }
  if (run.fence > 0 && !gate(atan2(me.p.x, me.p.z))) { const inn = r0 < FENCE, lim = inn ? FENCE - .5 : FENCE + .5; if (inn ? r > lim : r < lim) { me.p.x *= lim / r; me.p.z *= lim / r; } }
  if (input.jump && me.y <= 0) { me.vy = 6.4; me.y = .01; play('swing'); } input.jump = false; if (me.y > 0) { me.vy -= 17 * dt; me.y += me.vy * dt; if (me.y <= 0) { me.y = 0; play('step'); } }
  const aimed = me.beam || me.swing < .45 || (me.tool === 'sling' && input.hit), want = aimed ? (me.at ?? yaw) : go ? me.go : me.face; if (!aimed || me.swing > .45) me.at = undefined; me.face += turn(want - me.face) * min(1, dt * 13);
  const was = floor(me.walk * .62); me.walk += hypot(me.v.x, me.v.z) * dt; if (floor(me.walk * .62) !== was && me.y <= 0) play('step');
  // flashlight
  if (me.beam) { me.charge -= dt * (run.light ? 5.5 : 11); if (me.charge <= 0) { me.charge = 0; me.beam = false; play('click'); } } else me.charge = min(100, me.charge + dt * (lit(me.p) ? 16 : now().night ? 1.2 : 7));
  // needs
  run.food = max(0, run.food - dt * (fast ? .75 : .42)); if (run.food <= 0) { run.hp -= dt * 1.4; if (run.hp <= 0) return finish(); } else if (run.food > 45) run.hp = min(100, run.hp + dt * .9);
  if (run.cap && r < 4 && run.fuel > 0) { me.raw += dt; if (me.raw > .8) { me.raw = 0; run.cap--; run.roast++; play('feed'); sparks.add(V(0, 1.4, 0), V(0, 2, 0), .6, .09, '#ffd25a', 0); } }
  if ((input.hit || input.tap) && me.cool <= 0) { input.tap = false; me.tool === 'axe' ? swing() : shoot(); }
  if (me.land && me.swing > .16) { me.land = 0; land1(); }
  collect(dt);
}
function pickTarget() { let best = null, b = 9; const look = o => { const d = dist(o.p || o, me.p), a = abs(turn(atan2((o.p || o).x - me.p.x, (o.p || o).z - me.p.z) - yaw)); return [d, a]; }; for (const f of foes) { const [d, a] = look(f), q = d - f.r; if (q < 2.3 && a < 1.5 && q + a < b) { b = q + a; best = { f }; } } if (best) return best; b = 9; for (const t of trees) { if (t.gone || abs(t.x - me.p.x) > 3 || abs(t.z - me.p.z) > 3) continue; const [d, a] = look(t); if (d < 2.35 && a < 1.25 && d + a * 1.5 < b) { b = d + a * 1.5; best = { t }; } } return best; }
function swing() { me.cool = .46; me.swing = 0; me.land = 1; const g = pickTarget(); if (g) { const o = g.f ? g.f.p : g.t; me.at = atan2(o.x - me.p.x, o.z - me.p.z); } play('swing'); }
function land1() { const g = pickTarget(); if (!g) return; if (g.f) { hurtFoe(g.f, AXE[run.axe], me.p, 7); shake = max(shake, .08); } else chop(g.t); }
const tm = new T.Matrix4(), tq = new T.Quaternion(), te = new T.Euler();
function setTree(t, s, lean = 0, a = 0) { t.mesh.setMatrixAt(t.n, tm.compose(V(t.x, t.y, t.z), tq.setFromEuler(te.set(cos(a) * lean, t.r, -sin(a) * lean, 'XYZ')), V(s, s, s))); t.mesh.instanceMatrix.needsUpdate = true; }
let shaking = [];
function chop(t) {
  t.hp -= AXE[run.axe]; play('chop', t); const a = atan2(t.x - me.p.x, t.z - me.p.z), p = V(t.x - sin(a) * .4, t.y + .95, t.z - cos(a) * .4); burst(p, 7, ['#e0b375', '#8a5c3a', '#c08a52'], 2.4); for (let i = 0; i < 4; i++) chips.add(V(t.x + (random() - .5) * 2, t.y + 4 + random() * 2, t.z + (random() - .5) * 2), V(0, 0, 0), 1.4, .11, t.kind === 'oak' ? '#e08a35' : '#4a8a5a', 2.5); shake = max(shake, .07);
  if (t.hp > 0) { shaking.push({ t, a, k: 0 }); return; }
  t.gone = run.day; t.b.off = 1; setTree(t, 0); run.cut++; const g = new T.Group(), m = new T.Mesh(F.plants[t.kind], F.leafy); m.castShadow = true; m.rotation.y = t.r - a; m.scale.setScalar(t.s); g.add(m); g.position.set(t.x, t.y + .3, t.z); g.rotation.order = 'YXZ'; g.rotation.y = a; scene.add(g); falling.push({ g, t: 0, tree: t, a }); play('fall', t);
  t.stump = t.stump || (() => { const s = new T.Mesh(F.plants.stump, F.solid); s.castShadow = s.receiveShadow = true; s.position.set(t.x, t.y, t.z); s.scale.setScalar(t.s); land.add(s); return s; })(); t.stump.visible = true;
}
function shoot() { me.cool = .55; me.swing = 0; let d = dir(), o = me.p.clone().setY(me.g.position.y + 1.15), best = .16; for (const f of foes) { const q = f.p.clone().setY(f.g.position.y + (f.kind === 'brute' ? 1.6 : .8)).sub(o), l = q.length(); if (l > 34) continue; q.normalize(); const a = q.angleTo(d) - f.r / l * .6; if (a < best) { best = a; d = q; } } me.at = atan2(d.x, d.z); acorn(o, d.multiplyScalar(34).add(V(0, .9, 0)), run.sling > 1 ? 2.4 : 1.2); play('shoot'); }
function acorn(p, v, dmg) { const g = F.acorn(); g.position.copy(p); scene.add(g); shots.push({ g, p: p.clone(), v, dmg, t: 1.6 }); }
function stepShots(dt) { for (const s of shots) { s.t -= dt; s.v.y -= 5 * dt; s.p.addScaledVector(s.v, dt); s.g.position.copy(s.p); s.g.rotation.x += dt * 14; for (const f of foes) if (!f.dead && hypot(f.p.x - s.p.x, f.p.z - s.p.z) < f.r + .3 && abs(s.p.y - f.g.position.y - (f.kind === 'brute' ? 1.5 : .7)) < (f.kind === 'brute' ? 1.7 : 1)) { hurtFoe(f, s.dmg, s.p.clone().sub(s.v), 4); s.t = 0; break; } if (s.p.y < ground(s.p.x, s.p.z)) { burst(s.p, 3, '#8a5c3a', 1.5, .05); s.t = 0; } if (s.t <= 0) scene.remove(s.g); } shots = shots.filter(s => s.t > 0); }
function gain(k) { if (k !== 'band' && room() <= 0) { if (!me.full || clock > me.full) { me.full = clock + 2.5; play('full'); say('Your sack is full', 'Feed the fire, or put logs and scrap away at the workbench.', 2); } return false; } run[k]++; play('pick'); return true; }
function collect(dt) {
  for (const l of loot) { l.t += dt; const d = dist(l.p, me.p); if (l.t > .45 && d < 3 && (l.k === 'band' || room() > 0)) { l.p.lerp(me.p.clone().setY(me.g.position.y + .8), min(1, dt * 13)); if (d < .7) { gain(l.k); l.gone = 1; } } else { l.v.y -= 14 * dt; l.p.addScaledVector(l.v, dt); const h = ground(l.p.x, l.p.z) + .04; if (l.p.y < h) { l.p.y = h; l.v.multiplyScalar(0); } if (l.t > 1 && d < 1.2 && room() <= 0) gain(l.k); } l.g.position.copy(l.p); l.g.rotation.y = l.spin; if (l.t > 150) l.gone = 1; if (l.gone) scene.remove(l.g); } loot = loot.filter(l => !l.gone);
  for (const i of items) if (!i.got && hypot(i.x - me.p.x, i.z - me.p.z) < 1.25 && gain(i.k)) { i.got = run.day; i.m.visible = false; }
  for (const b of run.garden ? [...bushes, ...campParts.garden] : bushes) if (b.ripe && hypot(b.x - me.p.x, b.z - me.p.z) < 1.5) { let n = 0; while (n < 3 && gain('berry')) n++; if (n) { b.ripe = 0; b.day = run.day; b.m.berries.visible = false; burst(V(b.x, ground(b.x, b.z) + .6, b.z), 6, ['#4f9455', '#f0476a'], 2, .06); } }
}
function eat() { if (run.food > 92) return say('You are not hungry', '', 1.2); const k = run.roast && (run.food < 72 || !run.berry) ? 'roast' : run.berry ? 'berry' : null; if (!k) return say('Nothing to eat', run.cap ? 'Stand by the fire to roast your caps.' : 'Look for berry bushes and orange caps.', 2.4); run[k]--; run.food = min(100, run.food + (k === 'roast' ? 26 : 9)); run.hp = min(100, run.hp + (k === 'roast' ? 5 : 1)); play('eat'); }
function patch() { if (!run.band) return say('No bandages', 'Make one at the workbench.', 1.6); if (run.hp > 96) return say('You feel fine', '', 1.2); run.band--; run.hp = min(100, run.hp + 50); play('heal'); }
function lightOn() { if (me.charge < 6 && !me.beam) return play('full'); me.beam = !me.beam; play('click'); }
function tool(t) { if (t === 'sling' && !run.sling) return; me.tool = t; $('tHit').textContent = t === 'axe' ? 'Swing' : 'Shoot'; refreshCamp(); play('click'); }

// ---------- using things ----------
function reach() { // what Use would do here
  const p = me.p, near = (x, z, d) => hypot(p.x - x, p.z - z) < d;
  if (placing) return hypot(p.x, p.z) > FENCE + 2 ? { t: 'Plant the lamp post', f: () => { const l = [p.x + sin(yaw) * 1.4, p.z + cos(yaw) * 1.4, yaw]; run.lamps.push(l); plantLamp(l); placing--; play('make'); } } : { t: 'Carry the lamp post out of camp' };
  for (const l of lost) if (l.mode === 'lost' && dist(l.p, p) < 3.4) return { t: `Help ${l.n}`, f: () => { l.mode = 'follow'; play('found', l.p); say(`${l.n} is with you`, 'Lead the way back to the fire.'); } };
  for (const c of chests) if (!c.open && near(c.x, c.z, 2)) return { t: 'Open the chest', f: () => openChest(c) };
  if (near(6.6, -4.4, 3)) return { t: 'Use the workbench', f: craft };
  if (near(0, 0, 4)) { const n = run.log + run.st.log; return n ? { t: `Feed the fire (${n} ${n === 1 ? 'log' : 'logs'})`, f: feed, again: 1 } : { t: 'You need logs to feed the fire' }; }
  if (near(-6.4, -4.6, 3.3) && run.t < DAY - 6 && run.day > 1) return { t: 'Rest until dusk', f: () => { const d = DAY - 2 - run.t; run.t += d; run.food = max(8, run.food - d * .25); run.fuel = max(5, run.fuel - burn() * d); run.hp = min(100, run.hp + d); play('heal'); say('You slept till dusk', ''); } };
  return null;
}
function openChest(c) { c.open = run.day; run.opened[chests.indexOf(c)] = run.day; play('chest'); const at = V(c.x + (me.p.x - c.x) * .4, 0, c.z + (me.p.z - c.z) * .4); spill('scrap', at, 3 + floor(c.rich * 1.6 + random() * 2)); if (random() < .45) spill('band', at, 1); for (let i = 0; i < 14; i++) sparks.add(V(c.x, ground(c.x, c.z) + .7, c.z), V((random() - .5) * 2, 2 + random() * 2, (random() - .5) * 2), .8, .05, '#ffd25a', 4); }
const burn = () => (now().night ? .92 : .5) * (run.roof ? .67 : 1) * (rain && !run.roof ? 1.5 : 1) * (1 + run.lv * .05);
function feed() {
  if (run.log) run.log--; else if (run.st.log) run.st.log--; else return; run.fuel = min(100, run.fuel + 11); run.xp++; run.made |= 1; play('feed'); for (let i = 0; i < 9; i++) sparks.add(V((random() - .5), .8, (random() - .5)), V((random() - .5) * 2, 3 + random() * 3, (random() - .5) * 2), .9 + random(), .055, any(['#ffb347', '#ff7a2a', '#ffe08a']), 0);
  if (run.lv < 4 && run.xp >= NEED[run.lv + 1]) { run.lv++; run.fuel = 100; play('level'); shake = .4; for (let i = 0; i < 60; i++) { const a = random() * TAU; sparks.add(V(sin(a), 1, cos(a)), V(sin(a) * 7, 3 + random() * 6, cos(a) * 7), 1.4, .08, any(['#ffb347', '#ff7a2a', '#ffe08a']), 5); } say('The fire grows', 'The mist pulls back. There is more forest to explore.'); critters(); }
}
function stepLost(dt) {
  for (const l of lost) {
    const d = dist(l.p, me.p), g = l.g; let sp = 0, face = l.face, y = 0;
    if (l.mode === 'follow') { if (d > 2) { sp = min(8.4, (d - 1.6) * 3); face = atan2(me.p.x - l.p.x, me.p.z - l.p.z); } if (d > 40) { l.p.x = me.p.x - sin(yaw) * 4; l.p.z = me.p.z - cos(yaw) * 4; } if (hypot(l.p.x, l.p.z) < 9.5) { l.mode = 'home'; run.home[l.i] = 1; if (!save.c[l.i]) { save.c[l.i] = 1; keep(); } play('level'); say(`${l.n} is home`, l.perk, 5); for (let i = 0; i < 30; i++) sparks.add(l.p.clone().setY(1), V((random() - .5) * 5, 3 + random() * 3, (random() - .5) * 5), 1, .07, any(['#a3c95a', '#ffe08a', '#4cc2b8']), 7); } }
    else if (l.mode === 'home') { const [hx, hz] = HOME[l.i], q = hypot(l.p.x - hx, l.p.z - hz); if (q > .3) { sp = min(3, q * 3); face = atan2(hx - l.p.x, hz - l.p.z); } else face = atan2(-l.p.x, -l.p.z); if (l.id === 'wren' && state === 'play') { l.cool -= dt; const f = foes.filter(f => dist(f.p, l.p) < 24).sort((a, b) => dist(a.p, l.p) - dist(b.p, l.p))[0]; if (f) { face = atan2(f.p.x - l.p.x, f.p.z - l.p.z); if (l.cool < 0) { l.cool = 1.5; const o = l.p.clone().setY(1.4), q = f.p.clone().setY(f.g.position.y + .8).sub(o).normalize(); acorn(o, q.multiplyScalar(34).add(V(0, .8, 0)), 1.6); play('shoot', l.p); } } } }
    else { face = d < 14 ? atan2(me.p.x - l.p.x, me.p.z - l.p.z) : l.site.a + PI; if (l.site.kind === 'boat') y = .2; }
    if (sp) { l.p.x += sin(face) * sp * dt; l.p.z += cos(face) * sp * dt; push(l.p, .3); l.walk += sp * dt; } l.face += turn(face - l.face) * min(1, dt * 8); g.visible = d < 80; g.position.set(l.p.x, ground(l.p.x, l.p.z) + y, l.p.z); g.rotation.y = l.face; stroll(g, l.walk, min(1, sp / 4)); if (l.mode === 'lost' && d < 14) { g.armR.rotation.x = -2.7; g.armR.rotation.z = sin(clock * 9) * .35; } else g.armR.rotation.z = -.12; g.body.position.y = .36 + (l.mode === 'home' && !sp ? abs(sin(clock * 2 + l.i)) * .03 : 0);
  }
}
function stroll(g, w, k) { const s = sin(w * 2.3) * .85 * k; g.legL.rotation.x = s; g.legR.rotation.x = -s; g.armL.rotation.x = -s * .8; g.armR.rotation.x = s * .8; g.armL.rotation.z = .12; g.body.rotation.z = sin(w * 2.3) * .05 * k; g.head.rotation.z = -sin(w * 2.3) * .04 * k; }

// ---------- days and nights ----------
let seen = {};
function stepDay(dt) {
  const was = run.t; run.t += dt; run.fuel = max(0, run.fuel - burn() * dt);
  if (run.fuel <= 0 && !seen.out) { seen.out = 1; say('The fire is out', 'Feed it before something finds you.'); play('over'); } if (run.fuel > 10) seen.out = 0;
  if (was < DAY - 8 && run.t >= DAY - 8) { say(RAIDS(run.day) ? 'Drums in the woods' : 'Night is falling', RAIDS(run.day) ? 'Stumplings are coming for the fire tonight.' : 'Get back to the fire.'); play(RAIDS(run.day) ? 'horn' : 'dusk'); }
  if (was < DAY && run.t >= DAY) { if (RAIDS(run.day)) raid(run.day); rain = run.day > 2 && random() < .28; }
  while (raidQ.length && run.t > raidQ[0].t) { const q = raidQ.shift(), a = (seen.side = seen.side ?? random() * TAU) + (random() - .5) * 1.4 + (run.day > 8 && raidQ.length % 2 ? PI : 0), r = min(mistAt - 4, 36); foe(q.kind, sin(a) * r, cos(a) * r, { raid: 1 }); }
  if (run.t >= LONG) dawn();
}
function dawn() {
  run.t = 0; run.day++; rain = false; seen.side = undefined; const n = run.day - 1; save.n = max(save.n, n);
  for (const f of foes) if (f.raid) fell(f, 1); foes = foes.filter(f => !f.dead);
  if (run.home[0]) { for (let i = 0; i < 3; i++) if (room() > 0) run.roast++; } if (run.home[1]) run.st.log += 5; if (run.home[2]) run.st.scrap += 3;
  for (const t of trees) if (t.gone && run.day - t.gone > 3 && hypot(t.x - me.p.x, t.z - me.p.z) > 12) { t.gone = 0; t.hp = t.max; t.b.off = 0; t.stump.visible = false; setTree(t, t.s); }
  for (const b of bushes) if (!b.ripe && run.day - b.day > 1) { b.ripe = 1; b.m.berries.visible = true; } for (const b of campParts.garden) { b.ripe = 1; } for (const i of items) if (i.got && run.day - i.got > (i.k === 'scrap' ? 3 : 2)) { i.got = 0; i.m.visible = true; }
  chests.forEach((c, i) => { if (c.open && run.day - c.open > 5) { c.open = 0; run.opened[i] = 0; c.m.lid.rotation.x = 0; } });
  refreshCamp(); critters(); play('dawn');
  const won = n === LAST; if (won && run.home.every(Boolean)) save.win = 1; save.run = JSON.parse(JSON.stringify(run)); keep();
  if (won) return end(true); say(`Night ${n} survived`, `${stars()} of 30 arcade stars. Camp saved.`);
}
function goal() { // one thing to do next, with progress
  const s = run, L = LOST.findIndex((l, i) => !s.home[i] && l.r < EDGE[s.lv]), f = lost.find(l => l.mode === 'follow');
  if (placing) return ['Plant your lamp post outside camp']; if (s.fuel <= 0) return ['Light the fire again: feed it logs'];
  if (now().night && !lit(me.p)) return ['Get back to the light']; if (s.fuel < 22) return ['The fire is low. Feed it logs', s.fuel / 22];
  if (!s.cut) return [touch ? 'Chop down a tree: walk up to it and hold Swing' : 'Chop down a tree: walk up to it and hold click']; if (!(s.made & 1)) return ['Carry the logs to the fire and feed it']; if (f) return [`Lead ${f.n} back to the fire`];
  if (s.food < 35) return ['Find food: berries, or orange caps to roast']; if (!s.sack && s.day < 4) return ['Find scrap and make a bigger sack at the workbench', (s.scrap + s.st.scrap) / 5];
  if (L >= 0) return [`Find ${LOST[L].n} near ${LOST[L].where}`]; if (s.lv < 4) return ['Burn logs to push back the mist', (s.xp - NEED[s.lv]) / (NEED[s.lv + 1] - NEED[s.lv])];
  return [s.day <= LAST ? `Keep the camp safe until dawn after night ${LAST}` : 'See how long the camp can last'];
}

// ---------- workbench ----------
const ICON = { log: '<svg viewBox="0 0 24 24"><rect x="2" y="7" width="17" height="10" rx="5" fill="#8a5c3a"/><ellipse cx="18" cy="12" rx="4" ry="5" fill="#e8bf85"/><ellipse cx="18" cy="12" rx="1.8" ry="2.4" fill="none" stroke="#8a5c3a"/></svg>', scrap: '<svg viewBox="0 0 24 24"><path d="M10 2h4l.6 3 2.6 1.500 2.900-1 2 3.500-2.300 2v3l2.300 2-2 3.500-2.900-1-2.600 1.500-.6 3h-4l-.6-3-2.600-1.500-2.900 1-2-3.500 2.300-2v-3l-2.300-2 2-3.500 2.900 1L9.400 5z" fill="#aebdc4"/><circle cx="12" cy="12.500" r="3.600" fill="#0e1b20"/></svg>', berry: '<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="6" fill="#e8436a"/><circle cx="16.500" cy="14" r="5" fill="#c22c50"/><path d="M8 9c1-4 4-6 8-6-1 4-4 6-8 6z" fill="#8fbf5a"/></svg>', cap: '<svg viewBox="0 0 24 24"><path d="M9 12h6l1 9H8z" fill="#f2e4c8"/><path d="M2 13C3 5 8 2 12 2s9 3 10 11z" fill="#f28a45"/><circle cx="9" cy="8" r="1.700" fill="#fff0cf"/><circle cx="15" cy="9" r="1.400" fill="#fff0cf"/></svg>', roast: '<svg viewBox="0 0 24 24"><path d="M9 12h6l1 9H8z" fill="#cfa877"/><path d="M2 13C3 5 8 2 12 2s9 3 10 11z" fill="#a8552a"/><path d="M7 9l3-4M12 10l3-5" stroke="#5e2a14" stroke-width="1.600"/></svg>', band: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="3" fill="#f6efe0"/><path d="M12 8v8M8 12h8" stroke="#d9423a" stroke-width="3.500"/></svg>' };
const NAME = { log: 'logs', scrap: 'scrap', berry: 'berries', cap: 'raw caps', roast: 'roast caps', band: 'bandages' };
function craft() { run.st.log += run.log; run.st.scrap += run.scrap; run.log = run.scrap = 0; state = 'craft'; loose(); $('craft').hidden = false; list(); play('click'); $('done').focus({ preventScroll: true }); }
function list() {
  const s = run.st; $('have').innerHTML = `<span>${ICON.log}${s.log} logs</span><span>${ICON.scrap}${s.scrap} scrap</span>`;
  $('list').replaceChildren(...BUILD.filter(b => b.k === 'fix' ? run.built && run.fence < 100 : b.k === 'fence' ? !run.built : true).map(b => {
    const at = ['sack', 'axe', 'sling', 'coat', 'light', 'roof', 'garden'].includes(b.k) ? run[b.k] : 0, own = at >= b.c.length, i = min(at, b.c.length - 1), [l, m] = b.c[i], o = document.createElement('button');
    o.className = 'item' + (own ? ' own' : ''); o.disabled = own || s.log < l || s.scrap < m; o.innerHTML = `<b>${b.n[i]}</b><span class="cost">${own ? 'Made' : (l ? `<span class="${s.log < l ? 'no' : ''}">${ICON.log} ${l}</span>` : '') + (m ? `<span class="${s.scrap < m ? 'no' : ''}">${ICON.scrap} ${m}</span>` : '')}</span><small>${b.d[i]}</small>`;
    o.onclick = () => { s.log -= l; s.scrap -= m; if (b.k === 'fence' || b.k === 'fix') { run.fence = 100; run.built = 1; me.p.set(5, 0, -2.4); } else if (b.k === 'lamp') { placing++; } else if (b.k === 'band') run.band++; else { run[b.k]++; if (b.k === 'sling') tool('sling'); } play('make'); refreshCamp(); list(); }; return o; }));
}

// ---------- words on screen ----------
let sayT = 0; function say(a, b = '', t = 3.4) { $('say1').textContent = a; $('say2').textContent = b; $('say').classList.add('on'); sayT = t; }
const cache = {}, text = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } }, html = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).innerHTML = v; } }, wide = (id, v) => { v = clamp(v, 0, 1) * 100 | 0; if (cache[id] !== v) { cache[id] = v; $(id).style.width = v + '%'; } };
const FACE = { pip: '#ffcf47', moss: '#69a94e', juno: '#ef7f3a', wren: '#8a80e0' };
const pins = {}; function pin(id, x, z, svg, label) { let e = pins[id]; if (!e) { e = pins[id] = document.createElement('div'); e.innerHTML = svg + '<span></span>'; $('compass').append(e); } const a = -turn(atan2(x - me.p.x, z - me.p.z) - yaw), w = $('compass').clientWidth; e.style.transform = `translateX(${w / 2 + clamp(a / 1.3, -.8, .8) * w / 2}px)`; const d = `${label} ${hypot(x - me.p.x, z - me.p.z) | 0}m`; if (e.d !== d) { e.d = d; e.lastChild.textContent = d; } e.used = clock; e.x = w / 2 + clamp(a / 1.3, -.8, .8) * w / 2; }
let hudT = 0;
function hud(dt) {
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on'); $('hurt').style.opacity = max(me.hurt, run.hp < 28 ? .35 + sin(clock * 5) * .15 : 0); $('cold').style.opacity = gloam.on ? clamp(1.1 - dist(gloam.p, me.p) / 14) * .8 : 0;
  const u = state === 'play' ? reach() : null; $('ask').hidden = !u; if (u) html('ask', (u.f ? `<b>${touch ? 'Use' : 'E'}</b>` : '') + u.t); $('tUse').classList.toggle('ready', !!(u && u.f));
  $('now').style.left = run.t / LONG * 100 + '%';
  const spot = c => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="${c}" stroke="#0e1b20" stroke-width="2"/><circle cx="8.500" cy="11" r="1.700" fill="#0e1b20"/><circle cx="15.500" cy="11" r="1.700" fill="#0e1b20"/><path d="M8 15q4 3 8 0" stroke="#0e1b20" stroke-width="1.600" fill="none"/></svg>`;
  pin('fire', 0, 0, '<svg viewBox="0 0 24 24"><path d="M12 1c1 5 7 7 7 14a7 7 0 0 1-14 0c0-4 3-5 3-8 2 1 3 2 3 4 1-3 1-6 1-10z" fill="#ff8f3a" stroke="#0e1b20" stroke-width="1.500"/></svg>', 'Fire');
  for (const l of lost) if (l.mode === 'lost' && l.r < EDGE[run.lv]) pin(l.id, l.p.x, l.p.z, spot(FACE[l.id]), l.n); const on = Object.keys(pins).filter(k => pins[k].used === clock); for (const k in pins) { pins[k].style.display = pins[k].used === clock ? '' : 'none'; pins[k].lastChild.style.visibility = on.some(o => o !== k && abs(pins[o].x - pins[k].x) < 62 && on.indexOf(o) > on.indexOf(k)) ? 'hidden' : ''; }
  if ((hudT -= dt) > 0) return; hudT = .1;
  text('night', now().night ? `Night ${run.day}` : `Day ${run.day}`); const [g, p] = goal(); text('aim', g); $('step').hidden = p === undefined; if (p !== undefined) wide('stepbar', p);
  text('lv', `Fire level ${run.lv + 1}`); wide('fuel', run.fuel / 100); $('fire').classList.toggle('low', run.fuel < 22); wide('hp', run.hp / 100); wide('food', run.food / 100); wide('sta', me.sta / 100); wide('charge', me.charge / 100); $('lamp').hidden = me.charge > 99 && !now().night;
  html('sack', Object.keys(ICON).filter(k => run[k]).map(k => `<span title="${NAME[k]}">${ICON[k]}${run[k]}</span>`).join('')); text('room', `Sack ${load()} of ${SACK[run.sack]}`); $('room').classList.toggle('full', room() <= 0);
  html('tools', `<div class="${me.tool === 'axe' ? 'on' : ''}">${touch ? '' : '1 '}Axe</div>` + (run.sling ? `<div class="${me.tool === 'sling' ? 'on' : ''}">${touch ? '' : '2 '}Slingshot</div>` : '')); $('tSwap').hidden = !run.sling;
}

// ---------- light and weather ----------
const C = { top: ['#5fa6cf', '#c9783f', '#070d1f'].map(col), low: ['#d3e4cf', '#f0b56a', '#152438'].map(col), hs: ['#dcebf0', '#f0c8a0', '#4a63a8'].map(col), hg: ['#56704a', '#6a4a3a', '#101a26'].map(col), sun: ['#ffe9bd', '#ff9850', '#7f9ae0'].map(col) }, tmp = new T.Color(), tone3 = (k, d, e) => tmp.copy(C[k][0]).lerp(C[k][2], d).lerp(C[k][1], e * .8);
let camT = 0; const FLY = col('#d8ff7a').multiplyScalar(2.4);
function paint(dt) {
  const { dark } = now(), t = run.t, edge = max(smooth(DAY - 22, DAY - 6, t) * (1 - smooth(DAY - 4, DAY + 5, t)), t < 14 ? 1 - smooth(3, 14, t) : 0) * .9, P = state === 'menu' ? V(0, 0, 0) : me.p;
  skyMat.uniforms.a.value.copy(tone3('top', dark, edge)); skyMat.uniforms.b.value.copy(tone3('low', dark, edge)); scene.fog.color.copy(skyMat.uniforms.b.value); scene.fog.near = mix(26, 9, dark); scene.fog.far = mix(98, 60, dark) * (rain ? .8 : 1);
  hemi.color.copy(tone3('hs', dark, edge)); hemi.groundColor.copy(tone3('hg', dark, edge)); hemi.intensity = mix(.95, .4, dark); sun.color.copy(tone3('sun', dark, edge)); sun.intensity = mix(1.75, .42, dark); gl.toneMappingExposure = mix(.74, 1.12, dark);
  const a = mix(-.9, .9, clamp(t / DAY)), sx = dark > .55 ? -26 : sin(a) * 44, sy = dark > .55 ? 44 : 24 + cos(a) * 26, q = 68 / sun.shadow.mapSize.x, X = floor(P.x / q) * q, Z = floor(P.z / q) * q; sun.position.set(X + sx, sy, Z - 24); sun.target.position.set(X, 0, Z);
  starMat.opacity = dark * (rain ? .2 : .9); moon.visible = dark > .3; sky.position.copy(camera.position).setY(0);
  const f = run.fuel > 0 ? .4 + .6 * min(1, run.fuel / 45) : 0, fl = .88 + sin(clock * 11) * .06 + sin(clock * 17.3) * .06; fireLight.position.set(sin(clock * 9) * .1, 2.1, cos(clock * 7) * .1); fireLight.intensity = f * fl * mix(.8, 3.1, dark); fireLight.distance = max(1, glowR() * 1.9); fireHalo.material.opacity = f * fl * mix(.05, .16, dark); fireHalo.scale.setScalar(6 + f * 6 + run.lv); emberHalo.material.opacity = f * .5;
  look3.burn(dt, f * (1 + run.lv * .12), camera, dark);
  look3.sky.uniforms.dark.value = dark; look3.sky.uniforms.sc.value.copy(sun.color); look3.sky.uniforms.sun.value.set(sin(a) * 44, 24 + cos(a) * 26, -24).normalize();
  F.uni.sunV.value.set(sx, sy, -24).normalize().transformDirection(camera.matrixWorldInverse); F.uni.sunC.value.copy(sun.color).multiplyScalar(sun.intensity * (rain ? .4 : 1)); F.uni.rim.value.copy(scene.fog.color).lerp(sun.color, .35).multiplyScalar(mix(.9, 1.7, dark)); F.uni.me.value.set(P.x, P.z, 0);
  look3.drift(dt, P, ground, dark, scene.fog.color, rain ? 1.4 : 1);
  if (state !== 'menu') look3.under(me.p.x, ground(me.p.x, me.p.z), me.p.z, .62 - min(.3, me.y * .2)); else look3.under(me.p.x, 0, me.p.z, .62); for (const l of lost) if (l.g.visible) look3.under(l.p.x, ground(l.p.x, l.p.z), l.p.z, .6); for (const o of foes) if (o.g.visible && !o.dead) look3.under(o.p.x, ground(o.p.x, o.p.z), o.p.z, o.r * 2); for (const h of hareList) if (h.g.visible) look3.under(h.p.x, ground(h.p.x, h.p.z), h.p.z, .32); look3.underDone();
  if (f && random() < dt * 9) sparks.add(V((random() - .5) * .8, 1.2, (random() - .5) * .8), V((random() - .5) * .7, 1.6 + random() * 1.6, (random() - .5) * .7), 1.6 + random(), .035, any(['#ffb347', '#ff7a2a']), -.3);
  const L = run.lamps.map(l => ({ l, d: hypot(l[0] - P.x, l[1] - P.z) })).sort((a, b) => a.d - b.d); lampLight.forEach((p, i) => { const l = L[i]; p.intensity = l && l.d < 60 ? mix(.3, 1.7, dark) : 0; if (l) p.position.set(l.l[0] + cos(l.l[2] || 0) * .55, ground(l.l[0], l.l[1]) + 2.1, l.l[1] - sin(l.l[2] || 0) * .55); });
  mistAt += (EDGE[run.lv] - mistAt) * min(1, dt * .8); mist.forEach((m, i) => { const r = mistAt + 1 + i * 3.5; m.scale.set(r, 20 + i * 5, r); m.position.y = 6.5 + i; m.material.map.offset.x += dt * (.006 + i * .004) * (i % 2 ? -1 : 1); m.material.color.copy(scene.fog.color).lerp(tmp.set(0xffffff), mix(.3, .035, dark)); });
  flies.visible = !rain; if (flies.visible) { const p = flies.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 1.3 + sin(clock * .7 + i * 1.9) * 1.1 + (i % 5) * .3); p.needsUpdate = true; flies.position.set(floor(P.x / 30) * 30, ground(P.x, P.z), floor(P.z / 30) * 30); flies.material.opacity = dark > .4 ? (dark - .4) * (1 + sin(clock * 2) * .5) : (.4 - dark) * .9; flies.material.size = dark > .4 ? .17 : .09; flies.material.color.copy(dark > .4 ? FLY : sun.color); }
  drops.visible = rain; if (rain) drops.position.set(camera.position.x, ground(P.x, P.z) - (clock * 15 % 5), camera.position.z);
  F.uni.t.value = clock;
}
function cull() { // draw only the cells near the camera and in front of it
  const c = camera.position, d = camera.getWorldDirection(V()), far = scene.fog.far + (touch ? 0 : CELL); for (const k of cells.values()) { const x = k.x - c.x, z = k.z - c.z, q = hypot(x, z), v = q < CELL * 1.5 || (q < far && (x * d.x + z * d.z) / q > (camera.aspect > 1.4 ? .3 : .5)); const thin = q > (touch ? 24 : 46); for (const m of k.big) { m.visible = v; m.castShadow = q < (touch ? 36 : 54); if (m.lod && m.thin !== thin) { m.thin = thin; m.geometry = m.lod[thin ? 1 : 0]; } } for (const m of k.small) m.visible = v && q < (touch ? 38 : 52); }
  for (const l of [items, bushes]) for (const o of l) if (!o.got) o.m.visible = hypot(o.x - c.x, o.z - c.z) < 62;
}
function look(dt) {
  const shook = V((random() - .5) * shake, (random() - .5) * shake, (random() - .5) * shake); shake = max(0, shake - dt * 1.5);
  if (state === 'menu') { camT += dt; const wideMenu = innerWidth > 760 && innerWidth > innerHeight, a = .35 + sin(camT * .08) * .16; camera.position.set(sin(a) * 10.5, 2.9, cos(a) * 10.5); camera.lookAt(0, 1.7, 0); if (wideMenu) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * .17, 0, innerWidth, innerHeight); else camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * .2, innerWidth, innerHeight); return; }
  if (camera.view && camera.view.enabled) camera.clearViewOffset(); const h = me.g.position.y, d = dir(), tall = innerHeight > innerWidth, back = tall ? 6 : 5, side = tall ? .3 : .75; let b = back; const head = V(me.p.x - cos(yaw) * side, h + 1.75, me.p.z + sin(yaw) * side);
  const pos = head.clone().addScaledVector(d, -b); const g = ground(pos.x, pos.z) + .35; if (pos.y < g) pos.y = g; camera.position.copy(pos).add(shook); camera.lookAt(head.clone().addScaledVector(d, 12)); camera.updateMatrixWorld();
  const c = V(me.p.x, h + 1, me.p.z), v = c.clone().applyMatrix4(camera.matrixWorldInverse.copy(camera.matrixWorld).invert()); F.uni.deep.value = -v.z; c.project(camera); const w = gl.domElement.width, H = gl.domElement.height; F.uni.who.value.set((c.x + 1) / 2 * w, (c.y + 1) / 2 * H, H * .24);
}
function pose(dt) {
  const g = me.g; g.position.set(me.p.x, ground(me.p.x, me.p.z) + me.y, me.p.z); g.rotation.y = me.face; stroll(g, me.walk, min(1, hypot(me.v.x, me.v.z) / 4.5)); if (me.y > 0) { g.legL.rotation.x = -.6; g.legR.rotation.x = .5; }
  if (me.tool === 'axe') { const s = me.swing; if (s < .42) { g.armR.rotation.x = s < .14 ? mix(-.4, -2.8, s / .14) : s < .24 ? mix(-2.8, .25, (s - .14) / .1) : mix(.25, 0, (s - .24) / .18); g.body.rotation.y = s < .14 ? -.4 * s / .14 : mix(-.4, .35, min(1, (s - .14) / .1)); } else g.body.rotation.y *= .8; } else { g.body.rotation.y = 0; if (me.swing < .5) { g.armR.rotation.x = -1.5; g.armL.rotation.x = -1.4 + (me.swing < .15 ? .3 : 0); } }
  const on = me.beam ? 1 : 0; if (on) g.armL.rotation.x = -1.45; const o = V(me.p.x + sin(yaw - .5) * .3 + cos(yaw) * .3, g.position.y + 1.05, me.p.z + cos(yaw - .5) * .3 - sin(yaw) * .3), d = dir(); d.y = clamp(d.y + .1, -.3, .5); beam.position.copy(o); beam.target.position.copy(o).addScaledVector(d, 10); beam.intensity = on * (run.light ? 4.6 : 3.4) * (me.charge < 15 ? .6 + random() * .4 : 1); beam.distance = run.light ? 42 : 30; cone.visible = !!on; cone.position.copy(o); cone.lookAt(o.clone().sub(d)); cone.rotateY(PI); const len = run.light ? 13 : 10; cone.scale.set(len * .36, len * .36, len);
  me.g.visible = state !== 'over' || run.hp > 0;
}

// ---------- screens ----------
function finish() { if (state !== 'play') return; run.hp = 0; play('over'); burst(me.p.clone().setY(me.g.position.y + .8), 30, ['#22999a', '#e8503f', '#f2b13c'], 4, .12); end(false); }
function end(won) {
  state = 'over'; loose(); held = {}; $('touch').hidden = true; setTimeout(() => { if (state === 'over') $('over').hidden = false; }, won ? 1200 : 1500); const n = run.day - 1, left = LOST.filter((l, i) => !run.home[i]).map(l => l.n);
  $('oTitle').textContent = won ? 'Dawn at last' : 'The dark got you'; $('oText').textContent = won ? left.length ? `You made it through all ${LAST} nights. ${left.join(' and ')} ${left.length > 1 ? 'are' : 'is'} still out there, and the camp can go on.` : `You made it through all ${LAST} nights and brought everyone home. The camp can go on as long as you like.` : `You survived ${n} ${n === 1 ? 'night' : 'nights'}. ${save.run ? 'You can go back to your last dawn.' : ''}`;
  $('stars').textContent = `${stars()} of 30 arcade stars`; $('again').textContent = won ? 'Keep going' : save.run ? `Try again from day ${save.run.day}` : 'Try again';
}
const loose = () => { input.hit = input.tap = input.run = false; input.x = input.z = 0; held = {}; if (document.pointerLockElement) document.exitPointerLock(); };
function lock() { if (!touch) { try { const p = $('view').requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch {} } }
function start(from) { wake(); state = 'play'; $('menu').hidden = $('over').hidden = true; $('hud').hidden = false; $('touch').hidden = !touch; begin(from); tool('axe'); lock(); say(from ? `Day ${run.day}` : 'Day 1', from ? 'Your camp is just as you left it.' : 'Get wood before dark.'); }
function menu() { state = 'menu'; loose(); for (const s of ['over', 'pause', 'craft', 'hud', 'touch']) $(s).hidden = true; $('menu').hidden = false; begin(save.run || { ...blank(), seed: 7 }); run.t = 104; run.fuel = 100; run.lv = max(1, run.lv); me.p.set(-1.6, 0, 3.4); me.face = .9; gloam.g.visible = true; gloam.p.set(-6.6, 0, -11.5); const s = save.run; $('go').textContent = s ? `Continue day ${s.day}` : 'Start'; $('fresh').hidden = !s; $('best').hidden = !save.n; $('best').textContent = `Most nights survived: ${save.n}. ${stars()} of 30 arcade stars.`; }
function halt() { if (state !== 'play') return; state = 'pause'; loose(); $('pause').hidden = false; }
function back(id) { $(id).hidden = true; state = 'play'; lock(); }
$('go').onclick = () => start(save.run); $('fresh').onclick = e => { if (e.target.sure) { save.run = null; keep(); start(); } else { e.target.sure = 1; e.target.textContent = 'Tap again to replace your saved camp'; setTimeout(() => { e.target.sure = 0; e.target.textContent = 'Start a new camp'; }, 4000); } };
$('again').onclick = () => start(save.run); $('home').onclick = $('quit').onclick = menu; $('arcade').onclick = () => location.href = '/games/'; $('resume').onclick = () => back('pause'); $('done').onclick = () => back('craft');
for (const k of ['sens', 'vol', 'mus']) { $(k).value = save[k]; $(k).oninput = e => { save[k] = +e.target.value; volume(); keep(); }; }

// ---------- controls ----------
let useT = 0; function use(first) { if (state !== 'play') return; const u = reach(); if (!u) return; if (!u.f) { if (first) play('full'); return; } if (first || u.again) u.f(); }
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return; const k = e.code; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k) && state === 'play') e.preventDefault(); if (e.repeat) return;
  if (state === 'craft' && (k === 'KeyE' || k === 'Escape')) return back('craft'); if (state === 'pause' && (k === 'Escape' || k === 'KeyP')) return back('pause'); if (state !== 'play') return; held[k] = 1;
  if (k === 'KeyE') { use(true); useT = .35; } else if (k === 'KeyF') lightOn(); else if (k === 'KeyQ') eat(); else if (k === 'KeyH') patch(); else if (k === 'Digit1') tool('axe'); else if (k === 'Digit2') tool('sling'); else if (k === 'Space') input.jump = true; else if (k === 'Escape' || k === 'KeyP') halt();
});
addEventListener('keyup', e => { delete held[e.code]; }); addEventListener('blur', () => { held = {}; input.hit = false; if (state === 'play') halt(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { halt(); if (ac) ac.suspend(); } else if (ac) ac.resume(); });
let locked = false; document.addEventListener('pointerlockchange', () => { const on = !!document.pointerLockElement; if (locked && !on && state === 'play') halt(); locked = on; });
const spin = (x, y, k) => { yaw = turn(yaw - x * k * save.sens); pitch = clamp(pitch - y * k * save.sens, -1.1, .7); };
let drag = null; $('view').addEventListener('mousedown', e => { if (touch || state !== 'play') return; wake(); if (!document.pointerLockElement) { lock(); drag = [e.clientX, e.clientY]; } if (e.button === 0) input.hit = input.tap = true; else if (e.button === 2) lightOn(); });
addEventListener('mouseup', () => { input.hit = false; drag = null; }); addEventListener('mousemove', e => { if (touch || state !== 'play') return; if (document.pointerLockElement) spin(e.movementX, e.movementY, .0024); else if (drag) { spin(e.clientX - drag[0], e.clientY - drag[1], .005); drag = [e.clientX, e.clientY]; } });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', () => { if (state === 'play' && run.sling && (!useT || useT < 0)) { useT = .2; tool(me.tool === 'axe' ? 'sling' : 'axe'); } }, { passive: true });
let sid = null, lid = null, so, lo; $('view').addEventListener('pointerdown', e => { if (!touch || state !== 'play') return; wake(); if (e.clientX < innerWidth * .42 && sid === null) { sid = e.pointerId; so = [e.clientX, e.clientY]; $('stick').hidden = false; $('stick').style.left = so[0] + 'px'; $('stick').style.top = so[1] + 'px'; } else if (lid === null) { lid = e.pointerId; lo = [e.clientX, e.clientY]; } });
addEventListener('pointermove', e => { if (e.pointerId === sid) { let x = e.clientX - so[0], y = e.clientY - so[1], l = hypot(x, y); if (l > 52) { x *= 52 / l; y *= 52 / l; } input.x = x / 52; input.z = -y / 52; input.run = l > 60; $('stick').firstElementChild.style.transform = `translate(${x}px,${y}px)`; } else if (e.pointerId === lid) { spin(e.clientX - lo[0], e.clientY - lo[1], .0062); lo = [e.clientX, e.clientY]; } });
const lift = e => { if (e.pointerId === sid) { sid = null; input.x = input.z = 0; input.run = false; $('stick').hidden = true; $('stick').firstElementChild.style.transform = ''; } if (e.pointerId === lid) lid = null; }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
function pad(id, down, up) { const b = $(id); let at = null; b.addEventListener('pointerdown', e => { e.preventDefault(); wake(); b.classList.add('held'); at = [e.clientX, e.clientY]; try { b.setPointerCapture(e.pointerId); } catch {} down(); }); b.addEventListener('pointermove', e => { if (at && id === 'tHit') { spin(e.clientX - at[0], e.clientY - at[1], .0062); at = [e.clientX, e.clientY]; } }); const off = () => { b.classList.remove('held'); at = null; up && up(); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); }
pad('tHit', () => input.hit = input.tap = true, () => input.hit = false); pad('tUse', () => { use(true); useT = .35; held.KeyE = 1; }, () => delete held.KeyE); pad('tLight', lightOn); pad('tJump', () => input.jump = true); pad('tEat', () => run.band && run.hp < 40 ? patch() : eat()); pad('tSwap', () => tool(me.tool === 'axe' ? 'sling' : 'axe')); pad('tPause', halt);

// ---------- every frame ----------
function step(dt) {
  clock += dt; if (state === 'play') {
    if (!touch) { input.z = (held.KeyW || held.ArrowUp ? 1 : 0) - (held.KeyS || held.ArrowDown ? 1 : 0); input.x = (held.KeyD || held.ArrowRight ? 1 : 0) - (held.KeyA || held.ArrowLeft ? 1 : 0); const l = hypot(input.x, input.z); if (l > 1) { input.x /= l; input.z /= l; } input.run = !!(held.ShiftLeft || held.ShiftRight); }
    useT -= dt; if (held.KeyE && useT < 0) { useT = .16; use(false); }
    stepMe(dt); if (state === 'play') stepDay(dt); if (state === 'play') { stepFoes(dt); stepGloam(dt); stepShots(dt); } stepLost(dt);
  } else if (state === 'menu') { stepLost(dt); poseGloam(dt, atan2(-gloam.p.x, -gloam.p.z), 'stalk'); } else if (state === 'over') { stepLost(dt); if (gloam.on) poseGloam(dt, atan2(me.p.x - gloam.p.x, me.p.z - gloam.p.z), 'stalk'); }
  for (const s of shaking) { s.k += dt * 4; setTree(s.t, s.t.gone ? 0 : s.t.s, s.k < 1 ? sin(s.k * 14) * .035 * (1 - s.k) : 0, s.a); } shaking = shaking.filter(s => s.k < 1);
  for (const f of falling) { f.t += dt; const k = min(1, f.t / .95); f.g.rotation.x = k * k * 1.5; if (f.t > .95 && !f.done) { f.done = 1; shake = max(shake, .22); const n = f.tree.kind === 'tall' ? 4 : 3; for (let i = 0; i < n; i++) spill('log', V(f.tree.x + sin(f.a) * (1 + i), 0, f.tree.z + cos(f.a) * (1 + i)), 1); for (let i = 0; i < 6; i++) burst(V(f.tree.x + sin(f.a) * (1.5 + i), f.tree.y + .5, f.tree.z + cos(f.a) * (1.5 + i)), 4, f.tree.kind === 'oak' ? ['#e08a35', '#a04a20'] : ['#2d6a4a', '#5a9a5c'], 2.5, .13); } if (f.t > 1.05) { scene.remove(f.g); f.gone = 1; } } falling = falling.filter(f => !f.gone);
  for (const c of chests) if (c.open && c.m.lid.rotation.x > -1.9) c.m.lid.rotation.x = max(-1.9, c.m.lid.rotation.x - dt * 6);
  for (const h of hareList) { h.t -= dt; const d = dist(h.p, me.p); if (d < 7) { h.a = atan2(h.p.x - me.p.x, h.p.z - me.p.z); h.t = 1.2; h.go = 1; } if (h.t < 0) { h.t = 1 + random() * 3; h.go = random() < .5; h.a += (random() - .5) * 2.5; if (hypot(h.p.x, h.p.z) > EDGE[run.lv] - 6 || hypot(h.p.x, h.p.z) < 15) h.a = atan2(-h.p.x, -h.p.z) + (hypot(h.p.x, h.p.z) < 15 ? PI : 0); } if (h.go) { const s = d < 9 ? 6.5 : 2.2; h.hop += dt * (d < 9 ? 11 : 7); h.p.x += sin(h.a) * s * dt; h.p.z += cos(h.a) * s * dt; push(h.p, .25); } h.g.position.set(h.p.x, ground(h.p.x, h.p.z) + (h.go ? abs(sin(h.hop)) * .3 : 0), h.p.z); h.g.rotation.y += turn(h.a - h.g.rotation.y) * min(1, dt * 10); h.g.visible = d < 55; }
  if (run.fence > 0) for (const g of campParts.gates) { const o = hypot(sin(g.base) * FENCE - me.p.x, cos(g.base) * FENCE - me.p.z) < 3.4 ? 1.5 : 0; g.o = (g.o || 0) + (o - (g.o || 0)) * min(1, dt * 7); g.rotation.y = g.base + g.o; }
  campParts.pyre.children[1].visible = run.fuel > 0; chips.step(dt); sparks.step(dt); pose(dt); paint(dt); score(dt); look(dt); cull(); if (state !== 'menu') hud(dt);
}
function fit() { gl.setPixelRatio(ratio); gl.setSize(innerWidth, innerHeight, false); look3.size(); camera.aspect = innerWidth / innerHeight; camera.fov = innerHeight > innerWidth ? 74 : 64; camera.updateProjectionMatrix(); } addEventListener('resize', fit);
let last = 0, slow = 0, frames = 0;
function frame(t) { requestAnimationFrame(frame); const dt = min(.05, (t - last) / 1000 || .016); const gap = t - last; last = t; if (gap < 250) { slow += gap; if (++frames === 90) { if (slow / 90 > 26) { if (ratio > .8) { ratio = max(.8, ratio * .82); fit(); } else if (look3.glow) look3.off(scene); else sun.castShadow = false; } frames = slow = 0; } } if (state !== 'pause' && state !== 'craft') step(dt); draw(); }
const draw = () => look3.render(scene, camera, now().dark);
fit(); menu(); requestAnimationFrame(frame);
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__camp = { draw, look3, food: () => [...bushes.filter(b => b.ripe), ...items.filter(i => i.k === 'cap' && !i.got)], step, start, menu, me, gloam, input, feed, chop, craft, tool, foe, raid, critters, dawn, gl, scene, camera, trees, chests, sites, held: () => held, view: (y, p) => { yaw = y; pitch = p; }, get run() { return run; }, get foes() { return foes; }, get lost() { return lost; }, get state() { return state; }, set state(v) { state = v; }, reach, ground, lit, F, info: () => gl.info.render };
})();
