// Ember Camp: every model, built from simple shapes and baked into single meshes with painted vertex colors.
window.Forest = T => {
const { sin, cos, PI, random } = Math, TAU = PI * 2;
const col = c => new T.Color(c).convertSRGBToLinear();
const uni = { t: { value: 0 }, who: { value: new T.Vector3(-999, -999, 1) }, deep: { value: 0 } };

// ---------- materials ----------
const solid = new T.MeshPhongMaterial({ vertexColors: true, specular: 0, shininess: 1 });
const glow = new T.MeshBasicMaterial({ vertexColors: true, fog: false });
const white = new T.MeshBasicMaterial({ color: 0xffffff });
// Plants sway, and thin out where they would hide the player from the camera.
function plant(sway) {
  const m = new T.MeshPhongMaterial({ vertexColors: true, specular: 0, shininess: 1, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: uni.t, uWho: uni.who, uDeep: uni.deep });
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .4;
        transformed.x += sin(uT * 1.3 + ph) * position.y * ${sway.toFixed(3)};
        transformed.z += cos(uT * 1.05 + ph) * position.y * ${(sway * .7).toFixed(3)};
      #endif`);
    s.fragmentShader = 'uniform vec3 uWho; uniform float uDeep;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vViewPosition.z < uDeep - .9) {
        float away = distance(gl_FragCoord.xy, uWho.xy) / uWho.z, grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
        if (grain < max(.94 * (1. - smoothstep(.55, 1., away)), .9 * (1. - smoothstep(.5, .78, vViewPosition.z / uDeep)))) discard;
      }`);
  };
  m.customProgramCacheKey = () => 'plant' + sway;
  return m;
}
const leafy = plant(.012), grassy = plant(.12);

// ---------- baking ----------
function kit() {
  const lit = [], lamp = [], M = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion();
  function add(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}) {
    g = g.index ? g.toNonIndexed() : g;
    if (o.rough) { // the same corner always moves the same way, so faces stay joined
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i), n = k => (sin(a * 91.7 * k + b * 47.3 + d * 71.9 / k + (o.seed || 0)) * 437.5 % 1) * o.rough; p.setXYZ(i, a + n(1), b + n(2), d + n(3)); }
    }
    if (!o.soft) g.computeVertexNormals();
    g.computeBoundingBox(); const { min, max } = g.boundingBox, p = g.attributes.position, tint = new Float32Array(p.count * 3);
    const lo = col(Array.isArray(c) ? c[0] : c), hi = col(Array.isArray(c) ? c[1] : c), q = new T.Color(); let j = 1;
    for (let i = 0; i < p.count; i++) { if (i % 3 === 0 && !o.glow && !o.flat) j = .93 + random() * .14; q.copy(lo).lerp(hi, (p.getY(i) - min.y) / (max.y - min.y || 1)).multiplyScalar(o.soft ? 1 : j); q.toArray(tint, i * 3); }
    M.compose(new T.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new T.Vector3(...(o.scale || [1, 1, 1]))); g.applyMatrix4(M);
    (o.glow ? lamp : lit).push([g.attributes.position.array, g.attributes.normal.array, tint]); return k;
  }
  const join = list => {
    const g = new T.BufferGeometry(); ['position', 'normal', 'color'].forEach((n, i) => {
      const a = new Float32Array(list.reduce((s, l) => s + l[i].length, 0)); let at = 0; for (const l of list) { a.set(l[i], at); at += l[i].length; } g.setAttribute(n, new T.BufferAttribute(a, 3)); });
    g.computeBoundingSphere(); return g;
  };
  const k = {
    box: (c, w, h, d, ...r) => add(new T.BoxGeometry(w, h, d), c, ...r),
    ball: (c, s, x, y, z, rx = 0, ry = 0, rz = 0, o = {}) => add(new T.SphereGeometry(1, 14, 10), c, x, y, z, rx, ry, rz, { soft: 1, ...o, scale: Array.isArray(s) ? s : [s, s, s] }),
    rock: (c, s, x, y, z, ry = 0, o = {}) => add(new T.IcosahedronGeometry(1, o.fine || 0), c, x, y, z, 0, ry, 0, { rough: .16, ...o, scale: Array.isArray(s) ? s : [s, s, s] }),
    cyl: (c, a, b, h, x, y, z, rx, ry, rz, o = {}) => add(new T.CylinderGeometry(a, b, h, o.n || 8, 1, !!o.open), c, x, y, z, rx, ry, rz, o),
    cone: (c, r, h, x, y, z, rx, ry, rz, o = {}) => add(new T.ConeGeometry(r, h, o.n || 7), c, x, y, z, rx, ry, rz, o),
    ring: (c, r, t, x, y, z, rx, ry, rz, o = {}) => add(new T.TorusGeometry(r, t, 6, o.n || 16, o.arc || TAU), c, x, y, z, rx, ry, rz, { soft: 1, ...o }),
    tri: (c, pts, o = {}) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pts.flat()), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(pts.length * 3), 3)); return add(g, c, 0, 0, 0, 0, 0, 0, o); },
    done: () => ({ lit: lit.length && join(lit), lamp: lamp.length && join(lamp) }),
  };
  return k;
}
const shelf = {};
function get(name, make) { if (!shelf[name]) { const k = kit(); make(k); shelf[name] = k.done(); } return shelf[name]; }
function part(name, make, mat = solid) {
  const g = get(name, make), o = new T.Group();
  if (g.lit) { const m = new T.Mesh(g.lit, mat); m.castShadow = m.receiveShadow = true; o.add(m); }
  if (g.lamp) o.add(new T.Mesh(g.lamp, glow));
  return o;
}
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

// ---------- plants ----------
const pine = (tall, lo, hi, tip) => k => {
  k.cyl(['#3a2620', '#5b3b2a'], .16, .34, tall * .5, 0, tall * .25, 0);
  const n = 5; for (let i = 0; i < n; i++) { const f = i / (n - 1), r = 1.75 - f * 1.15; k.cone([lo, i > 2 ? tip : hi], r, tall * .3, sin(i * 2.4) * .08, tall * (.3 + f * .56), cos(i * 2.4) * .08, 0, i * .9, 0, { n: 9, rough: .13, seed: i }); }
};
const plants = {
  pine: get('pine', pine(8, '#12352f', '#2d6a4a', '#5a9a5c')).lit,
  tall: get('tall', pine(11.5, '#0f2c30', '#235a50', '#4a8a63')).lit,
  oak: get('oak', k => {
    k.cyl(['#4a3022', '#7a5436'], .2, .42, 3.6, 0, 1.8, 0, 0, 0, .05).cyl('#6a4730', .09, .15, 1.9, .6, 3.2, 0, 0, 0, -.8).cyl('#6a4730', .08, .13, 1.6, -.5, 3.4, .2, .3, 0, .7);
    k.rock(['#8a3f1e', '#e08a35'], [1.9, 1.5, 1.9], 0, 5, 0, 0, { fine: 1, rough: .13 }).rock(['#a04a20', '#f0a544'], [1.3, 1.05, 1.3], 1.3, 4.3, .4, 1, { fine: 1, rough: .13 }).rock(['#7d3a1f', '#cf7430'], [1.25, 1, 1.25], -1.2, 4.5, -.3, 2, { fine: 1, rough: .13 });
  }).lit,
  stump: get('stump', k => k.cyl(['#3a2620', '#6b4630'], .3, .42, .45, 0, .22, 0).cyl('#d8a868', .27, .27, .04, 0, .46, 0)).lit,
  grass: get('grass', k => { for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .1 + i * .05, x = sin(a) * r, z = cos(a) * r, h = .3 + (i * 37 % 10) * .03; k.tri(['#2f6a3c', '#9cc65a'], [[x - .05, 0, z], [x + .05, 0, z + .02], [x + sin(a) * .16, h, z + cos(a) * .16]], { flat: 1 }); } }).lit,
  fern: get('fern', k => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, s = sin(a), c = cos(a); k.tri(['#1f5a3e', '#5fa85c'], [[c * .13, .03, -s * .13], [-c * .13, .03, s * .13], [s * .5, .42, c * .5], [s * .5 + c * .11, .42, c * .5 - s * .11], [s * .5 - c * .11, .42, c * .5 + s * .11], [s * .92, .2, c * .92]], { flat: 1 }); } }).lit,
  bloom: get('bloom', k => { for (const [x, z, c] of [[0, 0, '#f4e2b0'], [.22, .1, '#e9a6c0'], [-.12, .2, '#f4e2b0']]) { k.cyl('#3f7a44', .012, .016, .3, x, .15, z, 0, 0, 0, { n: 4 }).rock(c, [.075, .05, .075], x, .32, z).rock('#f2b035', .03, x, .36, z); } }).lit,
  rock: get('rock', k => k.rock(['#3d4650', '#8d98a0'], [.95, .7, .8], 0, .35, 0, 0, { fine: 1, rough: .12 }).rock(['#3d4650', '#7c878f'], [.5, .38, .45], .8, .18, .35, 1).rock(['#4f8a4c', '#7fb35a'], [.55, .12, .45], -.1, .95, 0, 2)).lit,
};
const bush = () => { const o = part('bush', k => k.rock(['#1c4a35', '#4f9455'], [.7, .55, .7], 0, .45, 0, 0, { fine: 1, rough: .16 }).rock(['#1c4a35', '#61a55a'], [.45, .4, .45], .5, .33, .25, 1, { fine: 1, rough: .16 })); o.berries = part('berries', k => { for (let i = 0; i < 11; i++) { const a = i * 2.4, y = .35 + (i % 4) * .15; k.ball(['#8f1734', '#f0476a'], .085, sin(a) * (.78 - y * .3), y, cos(a) * (.78 - y * .3)); } }); o.add(o.berries); return o; };
const cap = () => part('cap', k => { for (const [x, z, s] of [[0, 0, 1], [.24, .12, .65], [-.16, .2, .5]]) k.cyl('#f2e4c8', .05 * s, .08 * s, .3 * s, x, .15 * s, z, 0, 0, 0, { soft: 1 }).cone(['#e8683a', '#ffb45e'], .24 * s, .24 * s, x, .38 * s, z, 0, 0, 0, { n: 10 }).ball('#fff0cf', .035 * s, x + .1 * s, .4 * s, z + .07 * s); });
const scrap = () => part('scrap', k => k.cyl('#a7b4ba', .2, .2, .07, 0, .1, 0, .3, 0, .2, { n: 8 }).box('#7f8d95', .46, .06, .12, .05, .2, .05, .2, .7, .1).cyl('#c98f4b', .07, .07, .26, -.18, .13, .12, 1.4, .4, 0));
const log = () => part('log', k => k.cyl('#6b4630', .13, .13, .62, 0, .13, 0, 0, 0, PI / 2).cyl('#e0b375', .11, .11, .64, 0, .13, 0, 0, 0, PI / 2));
const roast = () => part('roast', k => k.cyl('#d9b98c', .05, .08, .2, 0, .1, 0).cone('#a8552a', .2, .18, 0, .27, 0));
const berry = () => part('berry', k => k.ball(['#8f1734', '#f0476a'], .1, 0, .1, 0).ball(['#8f1734', '#f0476a'], .08, .12, .08, .05));
const band = () => part('band', k => k.box('#f6efe0', .4, .24, .24, 0, .14, 0).box('#d9423a', .16, .26, .06, 0, .14, 0).box('#d9423a', .05, .26, .18, 0, .14, 0));

// ---------- people ----------
const hats = {
  beanie: k => k.ball(['#b9302c', '#e8503f'], [.35, .27, .35], 0, .5, -.02).ring('#f6e3bd', .325, .06, 0, .44, -.02, PI / 2).ball('#f6e3bd', .1, 0, .8, -.02),
  hood: k => k.ball(['#d99a1c', '#ffcf47'], [.41, .4, .38], 0, .36, -.09).cone('#ffcf47', .16, .3, 0, .8, -.14, -.5),
  bobble: k => k.ball(['#2d6a3e', '#69a94e'], [.36, .3, .36], 0, .5, -.02).ring('#cfe39a', .33, .055, 0, .43, -.02, PI / 2).ball('#cfe39a', .12, 0, .84, -.02),
  goggles: k => k.ball(['#7a3f1c', '#b5652c'], [.36, .26, .36], 0, .46, -.05).ring('#3b3a44', .11, .035, -.13, .56, .27, -.35).ring('#3b3a44', .11, .035, .13, .56, .27, -.35).ball('#7fd6e8', [.1, .1, .03], -.13, .56, .27, -.35).ball('#7fd6e8', [.1, .1, .03], .13, .56, .27, -.35),
  feather: k => k.cone(['#2a4c86', '#4f82c4'], .42, .5, 0, .68, -.04, -.12, 0, 0, { n: 10 }).ring('#f0c04e', .33, .04, 0, .48, -.02, PI / 2).tri(['#f6efe0', '#e8503f'], [[.3, .5, 0], [.38, .5, -.08], [.52, 1.02, -.12]], { flat: 1 }),
};
function kid(o) { // coat colors, trousers, skin, hat
  const g = new T.Group(), n = 'kid' + o.id, body = part(n + 'b', k => {
    k.cyl(o.coat, .22, .33, .56, 0, .3, 0, 0, 0, 0, { n: 12, soft: 1 }).ball(o.coat[1], [.23, .12, .2], 0, .57, 0).ring(o.trim, .32, .035, 0, .05, 0, PI / 2).ring(o.trim, .2, .07, 0, .62, 0, PI / 2);
    for (const y of [.2, .34, .48]) k.ball('#f6e3bd', .03, 0, y, .315 - y * .16);
    if (o.pack) k.box(['#6a4526', '#a3713d'], .42, .44, .22, 0, .36, -.34).cyl('#c9503c', .1, .1, .5, 0, .64, -.36, 0, 0, PI / 2, { n: 10 }).box('#e8c27a', .1, .1, .03, 0, .3, -.46);
  });
  const head = part(n + 'h', k => {
    k.ball(o.skin, [.35, .33, .33], 0, .3, 0);
    for (const s of [-1, 1]) k.ball('#ffffff', [.092, .115, .05], s * .13, .33, .285, 0, s * .4, 0).ball('#241b26', [.056, .075, .03], s * .125, .325, .325, 0, s * .4, 0).ball('#ffffff', .018, s * .125 + .02, .355, .352).ball(o.cheek, [.06, .035, .03], s * .22, .22, .25, 0, s * .7, 0);
    k.ring('#5a2430', .06, .014, 0, .21, .312, -.1, 0, PI, { arc: PI, n: 8 }).ball(o.skin, .035, 0, .27, .34);
    hats[o.hat](k);
  });
  const arm = () => part(n + 'a', k => k.cyl(o.coat, .07, .085, .32, 0, -.15, 0, 0, 0, 0, { soft: 1 }).ball(o.trim, .092, 0, -.35, 0));
  const leg = () => part(n + 'l', k => k.cyl(o.legs, .1, .09, .26, 0, -.12, 0, 0, 0, 0, { soft: 1 }).ball('#4a2f22', [.11, .085, .16], 0, -.27, .04));
  g.body = at(body, 0, .36, 0); g.head = at(head, 0, .62, 0); body.add(head);
  g.armL = at(arm(), .29, .52, 0); g.armR = at(arm(), -.29, .52, 0); body.add(g.armL, g.armR);
  g.legL = at(leg(), .13, .36, 0); g.legR = at(leg(), -.13, .36, 0); g.add(body, g.legL, g.legR); g.scale.setScalar(1.12); return g;
}
const KIDS = {
  you: { id: 'you', coat: ['#0f5a5e', '#22999a'], trim: '#f2b13c', legs: '#3a3550', skin: '#e9b48c', cheek: '#e8806a', hat: 'beanie', pack: 1 },
  pip: { id: 'pip', coat: ['#d99a1c', '#ffcf47'], trim: '#f6efe0', legs: '#4d6a8a', skin: '#8a5a3c', cheek: '#b5604a', hat: 'hood' },
  moss: { id: 'moss', coat: ['#54331f', '#8a5c36'], trim: '#cfe39a', legs: '#2f4a3a', skin: '#f2c9a4', cheek: '#e8907a', hat: 'bobble' },
  juno: { id: 'juno', coat: ['#a8431e', '#ef7f3a'], trim: '#3b3a44', legs: '#3b3a44', skin: '#c98d62', cheek: '#d46f55', hat: 'goggles' },
  wren: { id: 'wren', coat: ['#35306e', '#6a62b8'], trim: '#f0c04e', legs: '#2b2b48', skin: '#f0c3a0', cheek: '#e58a80', hat: 'feather' },
};
const axe = lv => part('axe' + lv, k => { const c = [['#7d8a92', '#cfd8dc'], ['#4d7fa8', '#bfe6f5'], ['#c2410c', '#ffc05a']][lv]; k.cyl('#8a5a34', .028, .034, .8, 0, .28, 0).box(c, .05, .2, .2, 0, .6, .1).cone(c, .15, .2, 0, .6, .22, -PI / 2, 0, 0, { n: 4, scale: [.35, 1, 1.25] }).box('#d9423a', .07, .05, .07, 0, .4, 0); if (lv === 2) k.ball('#ffdf80', .05, 0, .6, .06, 0, 0, 0, { glow: 1 }); });
const sling = () => part('sling', k => k.cyl('#8a5a34', .035, .04, .34, 0, .1, 0).cyl('#8a5a34', .03, .03, .26, .09, .36, 0, 0, 0, -.5).cyl('#8a5a34', .03, .03, .26, -.09, .36, 0, 0, 0, .5).box('#c9503c', .3, .025, .025, 0, .45, -.03));
const acorn = () => part('acorn', k => k.ball(['#8a5226', '#d08c42'], [.08, .11, .08], 0, 0, 0).ball('#54331f', [.09, .05, .09], 0, .06, 0));

// ---------- creatures ----------
function brambler() {
  const g = new T.Group(), body = part('brB', k => {
    k.rock(['#2c1f33', '#4e6340'], [.38, .36, .72], 0, 0, 0, 0, { fine: 1, rough: .17 }).rock(['#2c1f33', '#5f7a45'], [.42, .42, .4], 0, .08, .4, 1, { fine: 1, rough: .17 });
    for (let i = 0; i < 16; i++) { const a = (i * 2.4 % 2.6) - 1.3, z = -.6 + i / 16 * 1.3; k.cone(['#6b3a4a', '#e8c0a0'], .055, .32, sin(a) * .42, cos(a) * .42 + .03, z, -.5, 0, -a, { n: 4 }); }
    k.cone(['#4e6340', '#a8462f'], .15, .7, 0, .16, -.92, -1.9, 0, 0, { n: 5, rough: .05 });
    for (let i = 0; i < 6; i++) k.rock('#b5482f', [.1, .02, .07], sin(i * 2) * .34, .22 + (i % 3) * .08, -.5 + i * .2, i);
  });
  const head = part('brH', k => { k.rock(['#2c1f33', '#5f7a45'], [.29, .27, .3], 0, 0, 0, 0, { fine: 1, rough: .13 }).cone(['#4e6340', '#2c1f33'], .19, .46, 0, -.06, .36, PI / 2, 0, 0, { n: 6 }); for (const s of [-1, 1]) { k.cone(['#4e6340', '#a8462f'], .1, .34, s * .17, .3, -.06, -.2, 0, -s * .25, { n: 4 }).ball('#ffd23e', [.062, .042, .03], s * .135, .07, .265, 0, s * .4, -s * .45, { glow: 1 }); for (let i = 0; i < 3; i++) k.cone('#f6e3bd', .022, .09, s * (.11 - i * .025), -.13, .32 + i * .08, PI, 0, 0, { n: 4 }); } });
  g.body = at(body, 0, .72, 0); g.head = at(head, 0, .26, .82); body.add(head); g.legs = [];
  for (const [x, z] of [[.24, .42], [-.24, .42], [.22, -.42], [-.22, -.42]]) { const l = at(part('brL', k => k.cyl(['#6b3a4a', '#3c4a35'], .11, .06, .6, 0, -.28, 0, 0, 0, 0, { n: 5 }).rock('#2c1f33', [.1, .07, .14], 0, -.6, .04)), x, .66, z); g.legs.push(l); g.add(l); }
  g.add(body); return g;
}
function stumpling(brute) {
  const g = new T.Group(), body = part(brute ? 'buB' : 'stB', k => {
    k.cyl(['#4a3022', '#8a5c3a'], .36, .44, .95, 0, .3, 0, 0, 0, 0, { n: 9, rough: .05 }).cyl('#e0b375', .32, .32, .04, 0, .78, 0, 0, 0, 0, { n: 9 }).ring('#b5834a', .2, .015, 0, .805, 0, PI / 2).ring('#b5834a', .1, .015, 0, .805, 0, PI / 2);
    k.ball(brute ? ['#5a6470', '#aab4ba'] : ['#c4491f', '#f5a33c'], [.33, .37, .1], 0, .4, .37); // mask
    for (const s of [-1, 1]) k.ball('#1c1420', [.085, .1, .03], s * .13, .47, .455, 0, 0, s * .4).ball('#bfff6a', [.035, .045, .02], s * .125, .465, .482, 0, 0, 0, { glow: 1 }).cone(brute ? '#7f8a92' : '#69a94e', .1, .4, s * .26, .88, .1, 0, 0, -s * .5, { n: 4 });
    k.box('#1c1420', .24, .045, .03, 0, .23, .45); for (const x of [-.07, 0, .07]) k.cone('#f6e3bd', .025, .06, x, .22, .47, PI, 0, 0, { n: 4 });
    if (brute) k.rock(['#4f8a4c', '#7fb35a'], [.42, .13, .36], 0, .84, -.06, 0, { fine: 1 }).rock(['#5a6470', '#8d98a0'], [.28, .24, .28], .5, .62, 0, 0).rock(['#5a6470', '#8d98a0'], [.28, .24, .28], -.5, .62, 0, 2);
  });
  const arm = () => part(brute ? 'buA' : 'stA', k => brute ? k.cyl('#6b4630', .09, .12, .5, 0, -.22, 0).rock(['#4a545e', '#8d98a0'], .25, 0, -.55, 0, 0, { fine: 1 }) : k.cyl('#6b4630', .05, .06, .44, 0, -.2, 0, 0, 0, 0, { n: 5 }).rock('#4a3022', .09, 0, -.44, 0));
  const leg = () => part('stL', k => k.cyl('#4a3022', .09, .07, .3, 0, -.13, 0, 0, 0, 0, { n: 5 }).cone('#4a3022', .1, .26, 0, -.27, .08, PI / 2, 0, 0, { n: 5 }));
  g.body = at(body, 0, .42, 0); g.armL = at(arm(), .46, .5, 0); g.armR = at(arm(), -.46, .5, 0); body.add(g.armL, g.armR);
  if (!brute) g.armR.add(at(part('club', k => { k.cyl(['#6b4630', '#8a5c3a'], .1, .05, .7, 0, .28, 0, 0, 0, 0, { n: 6 }); for (let i = 0; i < 5; i++) k.cone('#d5dde0', .03, .12, sin(i * 2.4) * .12, .45 + i * .035, cos(i * 2.4) * .12, cos(i * 2.4) * 1.5, 0, -sin(i * 2.4) * 1.5, { n: 4 }); }), 0, -.44, .05));
  g.legL = at(leg(), .18, .36, 0); g.legR = at(leg(), -.18, .36, 0); g.add(body, g.legL, g.legR); if (brute) g.scale.setScalar(1.9); return g;
}
function gloam() { // the night walker: a ragged cloak, a cracked moon for a face, arms that nearly reach the ground
  const g = new T.Group(), body = part('glB', k => {
    for (let i = 0; i < 6; i++) k.cone([i % 2 ? '#171329' : '#1f1a38', '#4b4278'], .98 - i * .11, 1.5, sin(i * 2) * .06, .75 + i * .42, cos(i * 2) * .06, 0, i, 0, { n: 9, rough: .15, seed: i });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; k.cone('#0b0a14', .17, .9, sin(a) * .74, .2, cos(a) * .74, PI + cos(a) * .15, 0, sin(a) * .15, { n: 4 }); }
    k.rock(['#14111f', '#5a5090'], [.72, .3, .5], 0, 2.75, 0, 0, { fine: 1 });
  });
  const head = part('glH', k => {
    k.rock(['#0b0a14', '#4b4278'], [.62, .7, .5], 0, .1, -.16, 0, { fine: 1, rough: .13 }).cone(['#14111f', '#5a5090'], .4, .9, 0, .85, -.32, -.45, 0, 0, { n: 6, rough: .08 });
    k.cyl('#d9d2b4', .5, .5, .1, 0, .08, .3, PI / 2, 0, 0, { n: 20, soft: 1 }).ball(['#b8b196', '#f3ecd0'], [.49, .49, .12], 0, .08, .33);
    for (const [x, y, r] of [[.27, .33, .07], [-.31, -.12, .055], [.2, -.24, .08], [-.1, .42, .05]]) k.ball('#a39c84', [r, r, .02], x, y + .06, .425);
    for (const s of [-1, 1]) k.ball('#0b0a14', [.13, .17, .04], s * .18, .12, .43, 0, 0, s * .3).ball('#ff8a3a', .046, s * .17, .1, .475, 0, 0, 0, { glow: 1 });
    k.tri('#0b0a14', [[.03, .6, .41], [.1, .56, .42], [-.03, .28, .47], [-.03, .28, .47], [.02, .3, .47], [.06, .14, .475]], { flat: 1 });
    k.ring('#0b0a14', .2, .022, 0, -.26, .43, 0, 0, .35, { arc: PI - .7, n: 10 }); for (let i = 0; i < 5; i++) k.box('#0b0a14', .016, .09, .02, -.13 + i * .065, -.09 - Math.abs(i - 2) * .025, .455);
  });
  const arm = () => part('glA', k => { k.cyl(['#14111f', '#4b4278'], .13, .08, 1.35, 0, -.6, 0, 0, 0, 0, { n: 6 }).cyl('#14111f', .08, .06, 1.25, 0, -1.75, .14, -.2, 0, 0, { n: 6 }); for (let i = -1; i < 3; i++) k.cone(['#d9d2b4', '#14111f'], .035, .55, i * .07 - .03, -2.55, .3, PI - .25, 0, i * .12, { n: 4 }); });
  g.body = at(body, 0, .2, 0); g.head = at(head, 0, 3.12, .32); g.armL = at(arm(), .66, 2.72, .1); g.armR = at(arm(), -.66, 2.72, .1); body.add(g.head, g.armL, g.armR); g.add(body); return g;
}
function hare() { const g = part('hare', k => { k.ball(['#7a5a44', '#c09a74'], [.15, .16, .23], 0, .18, 0).ball('#c09a74', .13, 0, .36, .19).ball('#f6efe0', .07, 0, .2, -.23); for (const s of [-1, 1]) k.ball('#a37c5a', [.035, .15, .025], s * .055, .56, .14, -.25, 0, -s * .15).ball('#241b26', .022, s * .1, .39, .27).ball('#7a5a44', [.05, .04, .1], s * .09, .05, .06); }); return g; }

// ---------- camp and places ----------
const camp = {
  pit: () => part('pit', k => { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; k.rock(['#444c56', '#98a2a8'], [.34, .28, .28], sin(a) * 1.25, .14, cos(a) * 1.25, a); } k.cyl('#2a2024', 1.1, 1.15, .1, 0, .04, 0, 0, 0, 0, { n: 14 }); }),
  pyre: () => part('pyre', k => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.cyl(['#3a2620', '#8a5c3a'], .11, .14, 1.05, sin(a) * .5, .34, cos(a) * .5, -cos(a) * .8, 0, sin(a) * .8); } k.rock('#ff7a2a', [.5, .12, .5], 0, .12, 0, 0, { glow: 1 }); }),
  tent: () => part('tent', k => {
    const a = [-1.7, 0, 1.9], b = [1.7, 0, 1.9], c = [0, 2.3, 1.9], d = [-1.7, 0, -1.7], e = [1.7, 0, -1.7], f = [0, 2, -1.7];
    k.tri(['#a8431e', '#ef8a44'], [a, c, d, d, c, f]).tri(['#97391b', '#e27c3a'], [b, e, c, e, f, c]).tri(['#7a2f18', '#c9602c'], [d, f, e]).tri(['#f2d9a4', '#fff0cc'], [a, [-.75, 0, 1.92], c]).tri(['#f2d9a4', '#fff0cc'], [[.75, 0, 1.92], b, c]).tri('#2a1a20', [[-.75, 0, 1.85], [.75, 0, 1.85], [0, 2.2, 1.85]]);
    k.cyl('#8a5a34', .05, .05, 2.6, 0, 1.25, 2, 0, 0, 0).cyl('#8a5a34', .05, .05, 3.9, 0, 2.18, .1, PI / 2 - .08, 0, 0).tri(['#22999a', '#0f5a5e'], [[0, 2.55, 2], [0, 2.95, 2], [.6, 2.7, 2.05]]);
  }),
  bench: () => part('bench', k => { k.box(['#8a5a34', '#c08a52'], 2.3, .16, .95, 0, .92, 0); for (const x of [-.95, .95]) for (const z of [-.33, .33]) k.box('#6b4630', .15, .86, .15, x, .43, z); k.box('#6b4630', 2, .1, .5, 0, .3, 0).box(['#5a6470', '#98a2a8'], .42, .24, .3, -.7, 1.12, 0).cyl('#8a5a34', .03, .03, .5, .2, 1.05, .15, 0, 0, 1.4).box('#aab4ba', .12, .12, .22, -.05, 1.08, .15).cyl('#f2b13c', .12, .12, .26, .8, 1.13, -.1).box('#22999a', .5, .03, .36, .4, 1.02, -.15, 0, .3, 0); for (const x of [-1, 1]) k.box('#6b4630', .1, 1.3, .1, x, 1.6, -.42); k.box('#8a5a34', 2.2, .5, .07, 0, 1.95, -.42).cyl('#aab4ba', .16, .16, .04, -.6, 1.95, -.36, PI / 2, 0, 0, { n: 10 }).box('#aab4ba', .1, .32, .03, 0, 1.95, -.36).box('#c9503c', .2, .08, .04, .55, 2, -.36); }),
  seat: () => part('seat', k => k.cyl(['#4a3022', '#8a5c3a'], .3, .3, 2.2, 0, .28, 0, 0, 0, PI / 2, { n: 9 }).cyl('#e0b375', .26, .26, 2.22, 0, .28, 0, 0, 0, PI / 2, { n: 9 })),
  roof: () => part('roof', k => { for (const [x, z] of [[1.7, 1.7], [-1.7, 1.7], [1.7, -1.7], [-1.7, -1.7]]) k.cyl('#6b4630', .08, .1, 3.7, x, 1.85, z); k.cyl(['#22787a', '#0f5a5e'], 1.1, 3, .9, 0, 4.1, 0, 0, PI / 4, 0, { n: 4, open: 1 }).cyl('#f2b13c', 3, 3.02, .08, 0, 3.66, 0, 0, PI / 4, 0, { n: 4, open: 1 }); }),
  stake: () => get('stake', k => k.cyl(['#4a3022', '#8a5c3a'], .17, .2, 1.9, 0, .85, 0, 0, 0, 0, { n: 6 }).cone(['#c08a52', '#e0b375'], .17, .45, 0, 2, 0, 0, 0, 0, { n: 6 })).lit,
  gate: () => part('gate', k => { for (let i = 0; i < 5; i++) k.box(['#8a5a34', '#b5834a'], .3, 1.5, .1, .2 + i * .33, .85, 0); k.box('#6b4630', 1.7, .14, .14, .86, .5, 0).box('#6b4630', 1.7, .14, .14, .86, 1.25, 0); }),
  lamp: () => part('lamp', k => k.cyl(['#4a3022', '#8a5c3a'], .08, .12, 2.6, 0, 1.3, 0).cyl('#6b4630', .05, .05, .7, .28, 2.5, 0, 0, 0, PI / 2).box('#3b3a44', .3, .06, .3, .55, 2.34, 0).box('#3b3a44', .26, .05, .26, .55, 1.94, 0).ball('#ffc861', [.12, .16, .12], .55, 2.14, 0, 0, 0, 0, { glow: 1 })),
  plot: () => part('plot', k => { k.box('#4a3022', 4.2, .22, 1.6, 0, .1, 0).box('#8a5a34', 4.4, .3, .12, 0, .14, .84).box('#8a5a34', 4.4, .3, .12, 0, .14, -.84).box('#8a5a34', .12, .3, 1.7, 2.18, .14, 0).box('#8a5a34', .12, .3, 1.7, -2.18, .14, 0); }),
};
const chest = () => { const g = new T.Group(); g.add(part('chB', k => k.box(['#6b4630', '#a3713d'], 1, .5, .64, 0, .28, 0).box('#f2b13c', .1, .54, .68, -.36, .28, 0).box('#f2b13c', .1, .54, .68, .36, .28, 0).box('#2a1a20', .9, .02, .54, 0, .535, 0))); g.lid = at(part('chL', k => k.cyl(['#8a5a34', '#c08a52'], .32, .32, 1, 0, 0, .32, 0, 0, PI / 2, { n: 10, scale: [.7, 1, 1] }).box('#f2b13c', .18, .22, .06, 0, -.02, .65)), 0, .54, -.32); g.add(g.lid); return g; };
const places = {
  boat: () => { const g = part('boat', k => { k.cyl(['#6b2f22', '#c9503c'], 1, .72, .6, 0, .28, 0, 0, 0, 0, { n: 12, open: 1, scale: [.9, 1, 1.9] }).cyl('#8a5a34', .74, .74, .06, 0, .08, 0, 0, 0, 0, { n: 12, scale: [.9, 1, 1.9] }).ring('#f6e3bd', 1, .05, 0, .58, 0, PI / 2, 0, 0, { scale: [.9, 1.9, 1] }).box('#a3713d', 1.5, .08, .35, 0, .42, -.9).cyl('#a3713d', .04, .04, 2.6, 1.1, .7, .3, .4, 0, 1.1); for (let i = 0; i < 9; i++) { const a = i * 1.9 + .4, r = 5.4 + (i % 3) * .4; for (let j = 0; j < 3; j++) k.cyl('#5f8f4a', .03, .04, 1.5 + j * .2, sin(a + j * .05) * r, .7, cos(a + j * .05) * r, 0, 0, .06 * j, { n: 4 }).cyl('#6b3f24', .07, .07, .3, sin(a + j * .05) * r - .08 * j, 1.4 + j * .1, cos(a + j * .05) * r, 0, 0, 0, { n: 5 }); } }); const w = new T.Mesh(new T.CircleGeometry(6, 40), new T.MeshPhongMaterial({ color: col('#2f7f94'), specular: col('#9fd0d8'), shininess: 60, transparent: true, opacity: .88 })); w.rotation.x = -PI / 2; w.position.y = .05; w.receiveShadow = true; g.add(w); return g; },
  balloon: () => part('balloon', k => { // a balloon that came down sideways
    const c = ['#d9423a', '#f6e3bd', '#22999a', '#f2b13c'];
    k.ball(['#a8322c', '#ef5f4c'], [3.1, 2.5, 3.1], -3.2, 2.1, 0, 0, 0, .5); for (let i = 0; i < 4; i++) k.ring(c[i % 2 ? 3 : 1], 3.02, .12, -3.2, 2.1, 0, 0, i * PI / 4, .5, { n: 28, scale: [1.02, .84, 1.02] });
    k.cone(['#8f2a26', '#d9423a'], 1.5, 1.9, -.7, .9, 0, 0, 0, 1.85, { n: 12 }).box(['#6b4630', '#c08a52'], 1.5, 1.1, 1.5, 2.6, .55, 0, 0, .3, .12).box('#8a5a34', 1.65, .16, 1.65, 2.54, 1.12, 0, 0, .3, .12);
    for (const [y, z] of [[1.2, .6], [1.2, -.6]]) k.cyl('#e8c27a', .02, .02, 3.2, 1, y - .1, z * .8, 0, 0, 1.75, { n: 4 });
  }),
  mine: () => part('mine', k => { k.rock(['#3d4650', '#7c878f'], [4.4, 3.8, 3], 0, 1.6, -2.4, 0, { fine: 1, rough: .15 }).rock(['#3d4650', '#8d98a0'], [2.2, 2, 2], 3.2, .8, -.9, 1, { fine: 1 }).rock(['#3d4650', '#8d98a0'], [2, 1.6, 2], -3.2, .7, -1, 2, { fine: 1 }).rock(['#4f8a4c', '#7fb35a'], [2.6, .5, 1.8], 0, 5, -2.6, 1, { fine: 1 }); k.box('#0b0a14', 2.3, 2.5, .8, 0, 1.25, .26).box('#8a5a34', .3, 2.8, .36, -1.3, 1.4, .72).box('#8a5a34', .3, 2.8, .36, 1.3, 1.4, .72).box(['#6b4630', '#a3713d'], 3.3, .34, .42, 0, 2.85, .72); for (const s of [-.45, .45]) k.box('#98a2a8', .08, .08, 5, s, .06, 3.2); for (let i = 0; i < 6; i++) k.box('#6b4630', 1.5, .07, .24, 0, .03, 1.1 + i * .85); k.box(['#5a6470', '#8d98a0'], 1.1, .7, 1.5, 0, .68, 4.6).rock('#f2b13c', .3, .1, 1.05, 4.5).rock('#7fd6e8', .26, -.25, 1.04, 4.8); }),
  tower: () => part('tower', k => { for (const [x, z] of [[1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]]) k.cyl('#6b4630', .13, .17, 6.4, x * 1.05, 3.1, z * 1.05, -z * .04, 0, x * .04); for (const [r, y] of [[0, 1.7], [PI / 2, 1.7], [0, 3.8], [PI / 2, 3.8]]) for (const s of [-1.4, 1.4]) k.box('#8a5a34', 3, .12, .1, r ? s : 0, y, r ? 0 : s, 0, r, .5); k.box(['#8a5a34', '#b5834a'], 4, .2, 4, 0, 6.2, 0); for (const s of [-1.9, 1.9]) k.box('#a3713d', 4, .9, .1, 0, 6.75, s).box('#a3713d', .1, .9, 4, s, 6.75, 0); for (const [x, z] of [[1.8, 1.8], [-1.8, 1.8], [1.8, -1.8], [-1.8, -1.8]]) k.cyl('#6b4630', .09, .09, 2.4, x, 7.4, z); k.cone(['#0f5a5e', '#2aa3a2'], 3.3, 1.7, 0, 9.3, 0, 0, PI / 4, 0, { n: 4 }); for (let i = 0; i < 12; i++) k.box('#c08a52', .7, .07, .08, 0, .5 + i * .5, 1.75 - i * .02); for (const s of [-.36, .36]) k.box('#8a5a34', .08, 6.2, .08, s, 3.1, 1.66); }),
  cart: () => part('cart', k => { k.box(['#6b4630', '#b5834a'], 2.4, .5, 1.3, 0, .75, 0, 0, 0, .16).ring('#8a5a34', .55, .08, .7, .55, .8, 0, 0, 0).ring('#8a5a34', .55, .08, -.9, .3, 1, 1.3, 0, 0); for (let i = 0; i < 4; i++) k.box('#8a5a34', 1.05, .07, .06, .7, .55, .8, 0, 0, i * PI / 4); k.cyl('#a3713d', .05, .05, 1.9, 1.9, .8, .4, 0, 0, 1.2).box('#c08a52', .6, .5, .6, -.4, 1.25, 0, 0, .4, .16); }),
  hut: () => part('hut', k => { for (let i = 0; i < 6; i++) { k.cyl(['#4a3022', '#8a5c3a'], .2, .2, 4.4, 0, .2 + i * .38, -1.7, 0, 0, PI / 2).cyl(['#4a3022', '#8a5c3a'], .2, .2, 3.6, -2, .2 + i * .38, 0, PI / 2, 0, 0); if (i < 4) k.cyl(['#4a3022', '#8a5c3a'], .2, .2, 3.6 - i * .7, 2, .2 + i * .38, -i * .35, PI / 2, 0, 0); } k.box(['#2d5a48', '#4f8a5c'], 3.4, .14, 4.4, -.9, 2.9, 0, 0, 0, .5).box('#6b4630', 1.6, .1, 2, 1.6, .5, .6, .2, .3, .5); }),
  stones: () => part('stones', k => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.rock(['#3d4650', '#98a2a8'], [.5, 1.3 + (i % 3) * .4, .4], sin(a) * 3.2, .9, cos(a) * 3.2, a, { fine: 1 }).rock('#6fe0c8', [.06, .24, .06], sin(a) * 2.76, 1.2, cos(a) * 2.76, a, { glow: 1 }); } }),
};
return { col, uni, solid, glow, white, leafy, grassy, plants, part, kit, kid, KIDS, axe, sling, acorn, brambler, stumpling, gloam, hare, bush, cap, scrap, log, roast, berry, band, camp, chest, places };
};
