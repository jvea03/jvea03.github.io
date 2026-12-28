// Ember Camp: every model, built from simple shapes and baked into single meshes with painted vertex colors.
window.Forest = T => {
const { sin, cos, PI, random } = Math, TAU = PI * 2;
const col = c => new T.Color(c).convertSRGBToLinear();
const uni = { t: { value: 0 }, who: { value: new T.Vector3(-999, -999, 1) }, deep: { value: 0 }, me: { value: new T.Vector3(0, 0, 999) }, sunV: { value: new T.Vector3(0, 1, 0) }, sunC: { value: new T.Color(0, 0, 0) }, rim: { value: new T.Color(.3, .35, .4) } };
const lean = matchMedia('(pointer: coarse)').matches, water = [];

// ---------- materials ----------
const solid = new T.MeshPhongMaterial({ vertexColors: true, specular: 0, shininess: 1 });
// a soft edge of sky light, so shapes stand out from what is behind them
solid.onBeforeCompile = s => { s.uniforms.uRim = uni.rim; s.fragmentShader = 'uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <envmap_fragment>', '#include <envmap_fragment>\n outgoingLight += (diffuseColor.rgb * .75 + .05) * uRim * pow(1. - max(dot(normal, normalize(vViewPosition)), 0.), 3.) * (.45 + .55 * clamp((vec4(normal, 0.) * viewMatrix).y + .4, 0., 1.));'); };
const glow = new T.MeshBasicMaterial({ vertexColors: true, fog: false }); glow.color.setScalar(2.6);
const white = new T.MeshBasicMaterial({ color: 0xffffff });
// Plants sway, and thin out where they would hide the player from the camera.
function plant(sway, tuft) {
  const m = new T.MeshPhongMaterial({ vertexColors: true, specular: 0, shininess: 1, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: uni.t, uWho: uni.who, uDeep: uni.deep, uMe: uni.me, uSunV: uni.sunV, uSunC: uni.sunC });
    s.vertexShader = 'uniform float uT; uniform vec3 uMe;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .4;
        transformed.x += sin(uT * 1.3 + ph) * position.y * ${sway.toFixed(3)};
        transformed.z += cos(uT * 1.05 + ph) * position.y * ${(sway * .7).toFixed(3)};
        ${tuft ? `float gust = sin(uT * .8 + instanceMatrix[3].x * .11 + instanceMatrix[3].z * .07); transformed.x += gust * gust * position.y * .22;
        transformed *= 1. - smoothstep(${lean ? '20., 30.' : '34., 48.'}, distance(cameraPosition.xz, instanceMatrix[3].xz)) ;
        vec2 off = instanceMatrix[3].xz - uMe.xy; float close = 1. - smoothstep(.25, 1.1, length(off)); vec3 shove = transpose(mat3(instanceMatrix)) * vec3(off.x, 0., off.y); transformed.xz += normalize(shove.xz + .001) * close * position.y * .9; transformed.y *= 1. - close * .55;` : ''}
      #endif`);
    s.fragmentShader = 'uniform vec3 uWho, uSunV, uSunC; uniform float uDeep;\n' + s.fragmentShader
    .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;') // leaves are lit as one soft crown, whichever way they face
    .replace('#include <envmap_fragment>', `#include <envmap_fragment>
      vec3 toEye = normalize(vViewPosition); outgoingLight += diffuseColor.rgb * uSunC * (pow(max(dot(-toEye, uSunV), 0.), 4.) * .55 + pow(1. - abs(dot(normal, toEye)), 3.) * .1);`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vViewPosition.z < uDeep - .9) {
        float away = distance(gl_FragCoord.xy, uWho.xy) / uWho.z, grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
        if (grain < max(.94 * (1. - smoothstep(.55, 1., away)), 1.05 * (1. - smoothstep(.56, .8, vViewPosition.z / uDeep)))) discard;
      }`);
  };
  m.customProgramCacheKey = () => 'plant' + sway + !!tuft;
  return m;
}
const leafy = plant(.012), grassy = plant(.1, true);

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
    raw: l => { lit.push(l.map(a => new Float32Array(a))); return k; },
    ball: (c, s, x, y, z, rx = 0, ry = 0, rz = 0, o = {}) => add(new T.SphereGeometry(1, 20, 14), c, x, y, z, rx, ry, rz, { soft: 1, ...o, scale: Array.isArray(s) ? s : [s, s, s] }),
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
// triangles that carry their own light direction and color: v = [x, y, z], n = normal, c = color for each corner
const sheet = () => { const P = [], N = [], C = []; return { l: [P, N, C], tri(v, n, c) { for (let i = 0; i < 3; i++) { P.push(...v[i]); N.push(...(n[i].length ? n[i] : n)); const q = c[i] || c; C.push(q.r, q.g, q.b); } } }; };
const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const trunk = (k, c, r, h, n = 9) => { k.cyl(c, r * .45, r, h, 0, h / 2, 0, 0, 0, 0, { n, rough: r * .06, seed: 3 }); for (let i = 0; i < 5; i++) { const a = i * 1.26 + .3; k.cone(c[0], r * .42, r * 2.6, sin(a) * r * .95, r * .55, cos(a) * r * .95, -cos(a) * .75 + 0, 0, sin(a) * .75, { n: 5 }); } return k; };
const pine = (tall, wide, lo, hi, tip, far) => k => { // far: the light version used in the distance
  trunk(k, ['#33231f', '#6a4a38'], .3, tall * .72); const s = sheet(), A = col(lo), B = col(hi), D = col(tip), n = far ? (tall > 10 ? 8 : 7) : (tall > 10 ? 13 : 11) - lean * 2;
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), y = tall * (.2 + .74 * f), R = wide * (1 - f * .84) * (.92 + random() * .16), m = far ? 5 : Math.round((lean ? 7 : 9) - f * 4);
    k.cone([hi, hi], R * (far ? .7 : .5), tall * (far ? .17 : .14), 0, y + .1, 0, 0, i, 0, { n: 6 });
    for (let j = 0; j < m; j++) {
      const a = (j + random() * .5) / m * TAU + i * .8, S = sin(a), Cc = cos(a), len = R * (.86 + random() * .3), dr = len * (.42 + random() * .14), w = len * .34, p = (r, o, h) => [S * r + Cc * o, y + h, Cc * r - S * o], nn = (o, u) => unit(S * .72 + Cc * o, u, Cc * .72 - S * o), sh = .82 + random() * .36;
      const a0 = A.clone(), b0 = B.clone().multiplyScalar(sh), d0 = D.clone().multiplyScalar(sh), rt = p(.06, 0, .3), md = p(len * .55, 0, .3 - dr * .34), l1 = p(len * .5, w, .12 - dr * .5), r1 = p(len * .5, -w, .12 - dr * .5), l2 = p(len * .8, w * .6, .02 - dr * .82), r2 = p(len * .8, -w * .6, .02 - dr * .82), tp = p(len, 0, -dr * .94), ml = p(len * .72, w * .28, .2 - dr * .55), mr = p(len * .72, -w * .28, .2 - dr * .55);
      const up = nn(0, .8), L = nn(.5, .55), Q = nn(-.5, .55); if (far) { const x = p(len * .72, w * 1.5, .1 - dr * .7), y = p(len * .72, -w * 1.5, .1 - dr * .7); s.tri([rt, x, tp], [up, L, up], [b0, b0, d0]); s.tri([rt, tp, y], [up, up, Q], [b0, d0, b0]); continue; }
      s.tri([rt, l1, md], [up, L, up], [a0, b0, b0]); s.tri([rt, md, r1], [up, up, Q], [a0, b0, b0]); s.tri([md, l1, ml], [up, L, L], [b0, b0, b0]); s.tri([md, mr, r1], [up, Q, Q], [b0, b0, b0]);
      s.tri([ml, l2, tp], [L, L, up], [b0, d0, d0]); s.tri([mr, tp, r2], [Q, up, Q], [b0, d0, d0]); s.tri([md, ml, tp], [up, L, up], [b0, b0, d0]); s.tri([md, tp, mr], [up, up, Q], [b0, d0, b0]);
    }
  }
  k.raw(s.l).cone([hi, tip], .16, tall * .12, 0, tall * .99, 0, 0, 0, 0, { n: 6 });
};
const crown = (k, blobs, cols, per, leaf = lean ? .34 : .25) => { // many small leaf sprays over dark cores
  const s = sheet(), pal = cols.map(col), dark = pal[0]; let lowY = 99, topY = -99; for (const [, y, , r] of blobs) { lowY = Math.min(lowY, y - r * .8); topY = Math.max(topY, y + r * .8); }
  for (const [x, y, z, r] of blobs) {
    k.rock([cols[0], cols[1]], [r * .74, r * .62, r * .74], x, y, z, r, { fine: 1, rough: .1 });
    for (let i = 0, m = Math.round(per * r * r); i < m; i++) {
      const h = 1 - 2 * (i + .5) / m, a = i * 2.39996, q = Math.sqrt(1 - h * h), d = [sin(a) * q, h, cos(a) * q], rr = r * (.8 + random() * .26), c = [x + d[0] * rr, y + d[1] * rr * .82, z + d[2] * rr], n = unit(d[0] + (random() - .5) * .9, d[1] + (random() - .5) * .9, d[2] + (random() - .5) * .9), t = unit(n[1] - n[2], n[2] - n[0], n[0] - n[1]), b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], N = unit(d[0] * .8 + x * .12, d[1] * .8 + .28, d[2] * .8 + z * .12);
      const f = Math.max(0, Math.min(.999, (c[1] - lowY) / (topY - lowY) * .75 + random() * .32)) * (pal.length - 1), base = pal[Math.floor(f)].clone().lerp(pal[Math.floor(f) + 1], f % 1), edge = base.clone().multiplyScalar(1.16), size = leaf * (1 + random() * .55), k5 = 4, pts = []; for (let j = 0; j < k5; j++) { const u = j / k5 * TAU + i, l = size * (j % 2 ? .66 : 1.3); pts.push([c[0] + (t[0] * cos(u) + b[0] * sin(u)) * l, c[1] + (t[1] * cos(u) + b[1] * sin(u)) * l - .05, c[2] + (t[2] * cos(u) + b[2] * sin(u)) * l]); }
      s.tri([pts[0], pts[1], pts[2]], N, [base, edge, edge]); s.tri([pts[0], pts[2], pts[3]], N, [base, edge, edge]);
    }
  }
  k.raw(s.l);
};
const tufts = (n, rad, hMin, hMax, w) => k => { const s = sheet(); for (let i = 0; i < n; i++) { const a = i * 2.4, r = rad * Math.sqrt((i + .5) / n), x = sin(a) * r, z = cos(a) * r, h = hMin + random() * (hMax - hMin), t = a + random() * 2, bx = sin(t) * h * .5, bz = cos(t) * h * .5, wx = cos(t) * w, wz = -sin(t) * w, lo = new T.Color(.42, .46, .4), mi = new T.Color(.95, .98, .8), hi = new T.Color(1.5, 1.42, .95), U = unit(bx * .4, 1, bz * .4), A = [x - wx, 0, z - wz], B = [x + wx, 0, z + wz], C = [x + bx * .35 - wx * .75, h * .58, z + bz * .35 - wz * .75], D = [x + bx * .35 + wx * .75, h * .58, z + bz * .35 + wz * .75], E = [x + bx, h * .96, z + bz]; s.tri([A, B, D], U, [lo, lo, mi]); s.tri([A, D, C], U, [lo, mi, mi]); s.tri([C, D, E], U, [mi, mi, hi]); } k.raw(s.l); };
const plants = {
  pineFar: get('pineFar', pine(8.2, 2.15, '#17413a', '#34795a', '#7cb46a', 1)).lit, tallFar: get('tallFar', pine(12, 2.1, '#153a40', '#2c6b62', '#62a57c', 1)).lit,
  oakFar: get('oakFar', k => { trunk(k, ['#463026', '#8a654a'], .36, 4.6, 5); crown(k, [[0, 5.5, 0, 1.75], [1.35, 4.55, .45, 1.3], [-1.25, 4.75, -.35, 1.3], [0, 4.4, 0, 1.4]], ['#7a2f1c', '#c9562a', '#ee8f3a', '#ffc65c'], 9, .5); }).lit,
  pine: get('pine', pine(8.2, 2.15, '#17413a', '#34795a', '#7cb46a')).lit,
  tall: get('tall', pine(12, 2.1, '#153a40', '#2c6b62', '#62a57c')).lit,
  oak: get('oak', k => { trunk(k, ['#463026', '#8a654a'], .36, 4.6).cyl('#6a4a38', .07, .15, 2, .65, 3.3, 0, 0, 0, -.8).cyl('#6a4a38', .06, .13, 1.8, -.55, 3.5, .2, .3, 0, .7).cyl('#6a4a38', .05, .11, 1.5, 0, 3.6, -.5, -.7, 0, 0); crown(k, [[0, 5.5, 0, 1.75], [1.35, 4.55, .45, 1.3], [-1.25, 4.75, -.35, 1.3], [.2, 4.45, -1.25, 1.15], [-.2, 4.35, 1.3, 1.1]], ['#7a2f1c', '#c9562a', '#ee8f3a', '#ffc65c'], lean ? 20 : 44); }).lit,
  stump: get('stump', k => k.cyl(['#3a2620', '#6b4630'], .3, .42, .45, 0, .22, 0).cyl('#d8a868', .27, .27, .04, 0, .46, 0)).lit,
  grass: get('grass', tufts(13, .55, .16, .42, .028)).lit,
  fern: get('fern', k => { const s = sheet(), A = col('#1d5a3f'), B = col('#79bb62'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, S = sin(a), C = cos(a), at = f => [S * f * .95, .1 + sin(f * 2.5) * .46, C * f * .95]; for (let j = 1; j < 8; j++) { const f = j / 8, p = at(f), q = at(f + .1), w = .24 * sin(f * 2.9), U = unit(S * .4, 1, C * .4), c = A.clone().lerp(B, f); for (const d of [-1, 1]) s.tri([p, q, [p[0] + C * w * d + S * .1, p[1] - .05, p[2] - S * w * d + C * .1]], U, [A, c, B]); } } k.raw(s.l); }).lit,
  bloom: get('bloom', k => { for (const [x, z, c] of [[0, 0, '#f4e2b0'], [.22, .1, '#e9a6c0'], [-.12, .2, '#f4e2b0']]) { k.cyl('#3f7a44', .012, .016, .3, x, .15, z, 0, 0, 0, { n: 4 }).rock(c, [.075, .05, .075], x, .32, z).rock('#f2b035', .03, x, .36, z); } }).lit,
  rock: get('rock', k => k.rock(['#3d4650', '#8d98a0'], [.95, .7, .8], 0, .35, 0, 0, { fine: 1, rough: .12 }).rock(['#3d4650', '#7c878f'], [.5, .38, .45], .8, .18, .35, 1).rock(['#4f8a4c', '#7fb35a'], [.55, .12, .45], -.1, .95, 0, 2)).lit,
};
const bush = () => { const o = part('bush', k => crown(k, [[0, .45, 0, .72], [.55, .34, .25, .48], [-.45, .32, .3, .42]], ['#1c4a35', '#3f8350', '#79b75f'], lean ? 90 : 170, lean ? .16 : .115), leafy); o.berries = part('berries', k => { for (let i = 0; i < 11; i++) { const a = i * 2.4, y = .35 + (i % 4) * .15; k.ball(['#8f1734', '#f0476a'], .085, sin(a) * (.92 - y * .3), y, cos(a) * (.92 - y * .3)); } }); o.add(o.berries); return o; };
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
  lights: () => part('lights', k => { // bulbs on a string, from the tent to a pole
    k.cyl(['#4a3022', '#8a5c3a'], .06, .09, 3, 0, 1.5, 0); const n = 10, X = 6.4, y = f => 2.85 - sin(f * PI) * .7; for (let i = 0; i < n; i++) { const f = i / n, g = (i + 1) / n, dy = y(g) - y(f); k.cyl('#2a2024', .012, .012, Math.hypot(X / n, dy), (f + g) / 2 * X, (y(f) + y(g)) / 2, 0, 0, 0, Math.atan2(dy, X / n) - PI / 2, { n: 4 }); if (i) k.cyl('#2a2024', .025, .025, .07, f * X, y(f) - .04, 0).ball(['#ffcf6a', '#ff9a4a', '#ffe9a8'][i % 3], .062, f * X, y(f) - .12, 0, 0, 0, 0, { glow: 1 }); } }),
  stake: () => get('stake', k => k.cyl(['#4a3022', '#8a5c3a'], .17, .2, 1.9, 0, .85, 0, 0, 0, 0, { n: 6 }).cone(['#c08a52', '#e0b375'], .17, .45, 0, 2, 0, 0, 0, 0, { n: 6 })).lit,
  gate: () => part('gate', k => { for (let i = 0; i < 5; i++) k.box(['#8a5a34', '#b5834a'], .3, 1.5, .1, .2 + i * .33, .85, 0); k.box('#6b4630', 1.7, .14, .14, .86, .5, 0).box('#6b4630', 1.7, .14, .14, .86, 1.25, 0); }),
  lamp: () => part('lamp', k => k.cyl(['#4a3022', '#8a5c3a'], .08, .12, 2.6, 0, 1.3, 0).cyl('#6b4630', .05, .05, .7, .28, 2.5, 0, 0, 0, PI / 2).box('#3b3a44', .3, .06, .3, .55, 2.34, 0).box('#3b3a44', .26, .05, .26, .55, 1.94, 0).ball('#ffc861', [.12, .16, .12], .55, 2.14, 0, 0, 0, 0, { glow: 1 })),
  plot: () => part('plot', k => { k.box('#4a3022', 4.2, .22, 1.6, 0, .1, 0).box('#8a5a34', 4.4, .3, .12, 0, .14, .84).box('#8a5a34', 4.4, .3, .12, 0, .14, -.84).box('#8a5a34', .12, .3, 1.7, 2.18, .14, 0).box('#8a5a34', .12, .3, 1.7, -2.18, .14, 0); }),
};
const chest = () => { const g = new T.Group(); g.add(part('chB', k => k.box(['#6b4630', '#a3713d'], 1, .5, .64, 0, .28, 0).box('#f2b13c', .1, .54, .68, -.36, .28, 0).box('#f2b13c', .1, .54, .68, .36, .28, 0).box('#2a1a20', .9, .02, .54, 0, .535, 0))); g.lid = at(part('chL', k => k.cyl(['#8a5a34', '#c08a52'], .32, .32, 1, 0, 0, .32, 0, 0, PI / 2, { n: 10, scale: [.7, 1, 1] }).box('#f2b13c', .18, .22, .06, 0, -.02, .65)), 0, .54, -.32); g.add(g.lid); return g; };
const places = {
  boat: () => { const g = part('boat', k => { k.cyl(['#6b2f22', '#c9503c'], 1, .72, .6, 0, .28, 0, 0, 0, 0, { n: 12, open: 1, scale: [.9, 1, 1.9] }).cyl('#8a5a34', .74, .74, .06, 0, .08, 0, 0, 0, 0, { n: 12, scale: [.9, 1, 1.9] }).ring('#f6e3bd', 1, .05, 0, .58, 0, PI / 2, 0, 0, { scale: [.9, 1.9, 1] }).box('#a3713d', 1.5, .08, .35, 0, .42, -.9).cyl('#a3713d', .04, .04, 2.6, 1.1, .7, .3, .4, 0, 1.1); for (let i = 0; i < 9; i++) { const a = i * 1.9 + .4, r = 5.4 + (i % 3) * .4; for (let j = 0; j < 3; j++) k.cyl('#5f8f4a', .03, .04, 1.5 + j * .2, sin(a + j * .05) * r, .7, cos(a + j * .05) * r, 0, 0, .06 * j, { n: 4 }).cyl('#6b3f24', .07, .07, .3, sin(a + j * .05) * r - .08 * j, 1.4 + j * .1, cos(a + j * .05) * r, 0, 0, 0, { n: 5 }); } }); const w = new T.Mesh(new T.CircleGeometry(6, 40), new T.MeshPhongMaterial({ color: col('#2f7f94'), specular: col('#9fd0d8'), shininess: 60, transparent: true, opacity: .88 })); w.rotation.x = -PI / 2; w.position.y = .05; w.receiveShadow = true; for (const f of water) f(w); g.add(w); return g; },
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
return { water, col, uni, solid, glow, white, leafy, grassy, plants, part, kit, kid, KIDS, axe, sling, acorn, brambler, stumpling, gloam, hare, bush, cap, scrap, log, roast, berry, band, camp, chest, places };
};
