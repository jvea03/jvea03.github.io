// Holdout Highway: every model, built from simple shapes and merged into one mesh each so crowds stay fast.
const M = {};
{
  const T = THREE, geos = {};
  const box = (w, h, d, r = .18) => {                                      // a box with soft edges
    const k = 'b' + [w, h, d, r]; if (geos[k]) return geos[k];
    const m = Math.min(w, h, d) * Math.min(.5, r * 1.6), g = new T.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const f = (a, s) => { const e = Math.abs(a) > s / 2 - 1e-4; return e ? Math.sign(a) * s / 2 : Math.sign(a) * (s / 2 - m); }; v.set(f(v.x, w), f(v.y, h), f(v.z, d));
      c.set(T.MathUtils.clamp(v.x, -w / 2 + m, w / 2 - m), T.MathUtils.clamp(v.y, -h / 2 + m, h / 2 - m), T.MathUtils.clamp(v.z, -d / 2 + m, d / 2 - m)); v.sub(c).normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(m).add(c); p.setXYZ(i, v.x, v.y, v.z);
    }
    return geos[k] = g.toNonIndexed();
  };
  const make = (k, f) => geos[k] || (geos[k] = f().toNonIndexed());
  const ball = (r, s = 10) => make('s' + r + '_' + s, () => new T.SphereGeometry(r, s, Math.ceil(s * .7)));
  const cyl = (a, b, h, s = 10) => make('c' + [a, b, h, s], () => new T.CylinderGeometry(a, b, h, s));
  const ring = (r, t, arc = 6.2832) => make('t' + [r, t, arc], () => new T.TorusGeometry(r, t, 6, 16, arc));
  // One part: shape, colour, position, then optional rotation, scale and limb [swing, pivot height].
  const merge = parts => {
    let n = 0; for (const p of parts) n += p[0].attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), L = new Float32Array(n * 2), m = new T.Matrix4(), nm = new T.Matrix3(), q = new T.Quaternion(), v = new T.Vector3(), c = new T.Color();
    let o = 0;
    for (const [g, col, at, rot, sc, limb] of parts) {
      m.compose(new T.Vector3(...at), q.setFromEuler(new T.Euler(...(rot || [0, 0, 0]))), typeof sc === 'number' ? new T.Vector3(sc, sc, sc) : new T.Vector3(...(sc || [1, 1, 1]))); nm.getNormalMatrix(m); c.set(col).convertSRGBToLinear();
      const p = g.attributes.position, k = g.attributes.normal;
      for (let i = 0; i < p.count; i++, o++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.set([v.x, v.y, v.z], o * 3); v.fromBufferAttribute(k, i).applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], o * 3); C.set([c.r, c.g, c.b], o * 3); if (limb) L.set(limb, o * 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('limb', new T.BufferAttribute(L, 2)); return g;
  };
  // Legs and arms swing in the graphics chip: each copy only passes its step and a flash amount.
  const mat = (o = {}) => {
    const m = new T.MeshPhongMaterial({ vertexColors: true, shininess: 12, specular: 0x222222, ...o });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 limb;\nvarying float vHit;\n#ifdef USE_INSTANCING\nattribute vec2 pace;\n#endif')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHit=0.;\n#ifdef USE_INSTANCING\nvHit=pace.y;\nif(limb.x!=0.){float a=sin(pace.x)*limb.x,y=transformed.y-limb.y;transformed.yz=vec2(limb.y+y*cos(a)-transformed.z*sin(a),y*sin(a)+transformed.z*cos(a));}\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHit;')
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'outgoingLight+=diffuseColor.rgb*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*.45;\noutgoingLight=mix(outgoingLight,vec3(1.),vHit);\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');
    };
    return m;
  };
  const solid = mat();
  class Crowd {                                                            // many copies of one model
    constructor(geo, max, shadow = true, m = solid) {
      this.g = geo.clone(); this.pace = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2); this.g.setAttribute('pace', this.pace);
      this.m = new T.InstancedMesh(this.g, m, max); this.m.castShadow = shadow; this.m.receiveShadow = false; this.m.frustumCulled = false; this.max = max; this.i = 0; this.o = new T.Object3D();
    }
    start() { this.i = 0; }
    put(x, y, z, s = 1, ry = 0, ph = 0, hit = 0, rx = 0, sy = 1, rz = 0) { if (this.i >= this.max) return; const o = this.o; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(s, s * sy, s); o.updateMatrix(); this.m.setMatrixAt(this.i, o.matrix); this.pace.setXY(this.i++, ph, hit); }
    end() { this.m.count = this.i; this.m.visible = this.i > 0; this.m.instanceMatrix.needsUpdate = true; this.pace.needsUpdate = true; }
  }

  // ---------- people: everyone faces -z ----------
  const SKIN = '#e9b48a', DARK = '#22303a';
  const gun = (t, x, y, z, s = 1) => {
    const g = (geo, c, p, r) => [geo, c, [x + p[0] * s, y + p[1] * s, z + p[2] * s], r, s], B = '#39424c', W = '#8a5a34', H = [Math.PI / 2, 0, 0];
    return [
      [g(box(.09, .11, .3), B, [0, 0, -.1]), g(box(.08, .16, .08), W, [0, -.1, .04])],
      [g(box(.1, .13, .4), B, [0, 0, -.1]), g(box(.07, .24, .08), B, [0, -.15, -.08]), g(cyl(.03, .03, .2, 6), DARK, [0, .01, -.38], H)],
      [g(box(.1, .13, .5), '#4c5a48', [0, 0, -.12]), g(cyl(.03, .03, .36, 6), DARK, [0, .02, -.5], H), g(box(.09, .13, .2), W, [0, -.03, .22]), g(cyl(.045, .045, .2, 6), DARK, [0, .13, -.1], H)],
      [g(box(.12, .14, .4), W, [0, 0, .04]), g(cyl(.05, .05, .5, 7), B, [-.05, .03, -.36], H), g(cyl(.05, .05, .5, 7), B, [.05, .03, -.36], H)],
      [g(cyl(.13, .13, .26, 8), '#d99a2b', [0, 0, .08], H), ...[0, 1, 2, 3].map(k => g(cyl(.035, .035, .6, 5), B, [Math.cos(k * 1.57) * .07, Math.sin(k * 1.57) * .07, -.32], H)), g(cyl(.12, .12, .05, 8), DARK, [0, 0, -.52], H)],
      [g(cyl(.11, .11, .9, 9), '#57714f', [0, .05, -.05], H), g(cyl(.17, .11, .12, 9), '#3f5239', [0, .05, .45], H), g(cyl(.02, .11, .2, 9), '#e2573b', [0, .05, -.58], [-Math.PI / 2, 0, 0])],
    ][t];
  };
  const body = o => [
    [box(.19, .3, .22), o.boot || DARK, [-.13, .15, 0], 0, 1, [.75, .42]], [box(.19, .3, .22), o.boot || DARK, [.13, .15, 0], 0, 1, [-.75, .42]],
    [box(.18, .2, .2), o.leg, [-.13, .36, 0], 0, 1, [.75, .42]], [box(.18, .2, .2), o.leg, [.13, .36, 0], 0, 1, [-.75, .42]],
    [box(.5, .46, .34, .25), o.top, [0, .64, 0]], [ball(.235, 12), o.skin || SKIN, [0, 1.02, 0], 0, [1, 1.05, 1]],
  ];
  const arms = (o, hold = -.32) => [[box(.14, .16, .42), o.top, [.27, .7, -.14], [.25, .28, 0]], [box(.14, .16, .42), o.top, [-.27, .7, -.14], [.25, -.4, 0]], [ball(.085, 7), o.skin || SKIN, [.2, .7, hold]], [ball(.085, 7), o.skin || SKIN, [-.12, .72, hold - .06]]];
  const eyes = (y, z, r = .035, w = .09, c = '#1b1f24') => [[ball(r, 6), c, [-w, y, z]], [ball(r, 6), c, [w, y, z]]];
  const BLUE = { leg: '#2c5f9e', top: '#3f8fe0' };
  M.soldier = t => merge([...body(BLUE), ...arms(BLUE), [box(.52, .3, .36, .2), '#255080', [0, .66, 0]], [box(.34, .32, .16), '#e9c46a', [0, .68, .24]],
    [ball(.27, 12), '#2f74bd', [0, 1.09, .01], 0, [1, .82, 1.05]], [cyl(.29, .3, .05, 14), '#255f9f', [0, 1.05, .01]], [box(.1, .12, .03), '#fff3d0', [0, 1.14, .275]], ...eyes(1, -.22), ...gun(t, .06, .72, -.36)]);
  M.gun = t => merge(gun(t, 0, 0, 0, 2));
  const H = {
    mags: { leg: '#6b4a2f', top: '#a5653a', x: [[ball(.25, 12), '#6b3f22', [0, 1.09, .03], 0, [1, .9, 1]], [box(.48, .1, .1), '#2c2f36', [0, 1.13, -.2]], [ball(.085, 8), '#7fd8ef', [-.1, 1.13, -.24]], [ball(.085, 8), '#7fd8ef', [.1, 1.13, -.24]], [box(.44, .13, .36), '#f3e6c4', [0, .88, 0]], [box(.12, .5, .06), '#e2573b', [.12, .72, .25], [.35, 0, .15]], ...gun(1, .06, .72, -.36)] },
    bruno: { leg: '#38404b', top: '#4c5866', skin: '#a56c47', x: [[ball(.27, 12), '#2c333c', [0, 1.09, .02], 0, [1, .9, 1]], [box(.62, .3, .4), '#2c333c', [0, .78, 0]], [box(.62, .86, .07, .1), '#e8b23a', [-.12, .62, -.48]], [box(.44, .16, .04), '#22303a', [-.12, .8, -.52]], [box(.44, .1, .04), '#fff3d0', [-.12, .5, -.52]]] },
    rosa: { leg: '#5a3b63', top: '#d8494f', skin: '#c98a5e', x: [[ball(.27, 12), '#33201c', [0, 1.06, .06], 0, [1.05, 1, .95]], [ball(.13, 8), '#33201c', [0, 1.2, .27]], [box(.54, .07, .5), '#f0c04a', [0, 1.19, -.03]], [cyl(.3, .17, .36, 12), '#f3efe2', [.12, .84, -.62], [-1.75, 0, 0]], [cyl(.12, .1, .2, 8), '#d8494f', [.12, .82, -.36], [-1.75, 0, 0]]] },
    fizz: { leg: '#3e5a52', top: '#eef2ee', x: [[ball(.17, 8), '#c9ccd6', [-.22, 1.13, .05]], [ball(.17, 8), '#c9ccd6', [.22, 1.13, .05]], [ball(.15, 8), '#dfe2ea', [0, 1.24, .08]], [ring(.085, .022), '#20303a', [-.095, 1.05, -.23]], [ring(.085, .022), '#20303a', [.095, 1.05, -.23]], [box(.54, .32, .38), '#eef2ee', [0, .42, .01]], [cyl(.05, .17, .3, 10), '#58d6d0', [.08, .76, -.48]], [cyl(.05, .05, .12, 8), '#dff6f4', [.08, .95, -.48]]] },
    volt: { leg: '#7a5a8c', top: '#f0b030', x: [[ball(.27, 10), '#d8d4e4', [0, 1.09, .05], 0, [1.05, .95, 1]], [ball(.14, 8), '#d8d4e4', [0, 1.34, .06]], [ring(.09, .02), '#7a2f5c', [-.1, 1.03, -.23]], [ring(.09, .02), '#7a2f5c', [.1, 1.03, -.23]], [box(.5, .3, .3), '#7a5a8c', [0, .4, 0]], [cyl(.05, .05, .7, 8), '#39424c', [.06, .74, -.5], [1.57, 0, 0]], [ring(.12, .035), '#53c8ff', [.06, .74, -.6]], [ring(.12, .035), '#53c8ff', [.06, .74, -.74]], [ball(.09, 8), '#e6fbff', [.06, .74, -.9]]] },
    otis: { leg: '#4a6b8a', top: '#c9563c', x: [[cyl(.46, .46, .04, 16), '#e2bf6b', [0, 1.17, 0]], [cyl(.2, .26, .2, 12), '#e2bf6b', [0, 1.27, 0]], [ball(.19, 10), '#b9692f', [0, .92, -.12], 0, [1, 1, .7]], [cyl(.03, .03, 1.5, 6), '#7b5230', [.24, .8, -.36], [.1, 0, 0]], [ring(.13, .03, 3.6), '#7b5230', [.36, 1.55, -.44]]] },
  };
  M.hero = id => { const h = H[id]; return merge([...body(h), ...arms(h), ...eyes(1.02, -.225), ...h.x]); };
  M.goat = () => merge([[box(.42, .42, .8, .3), '#f2ede2', [0, .58, 0]], [box(.26, .3, .34, .25), '#fbf8f0', [0, .88, -.5]], [box(.18, .16, .16), '#e8b9a4', [0, .8, -.68]], [cyl(.02, .06, .3, 6), '#7b6a55', [-.09, 1.12, -.42], [.6, 0, 0]], [cyl(.02, .06, .3, 6), '#7b6a55', [.09, 1.12, -.42], [.6, 0, 0]], [box(.05, .16, .08), '#cfc7b4', [0, .68, -.6]], ...eyes(.92, -.64, .035, .1),
    ...[[-.13, -.26, 1], [.13, -.26, -1], [-.13, .28, -1], [.13, .28, 1]].map(([x, z, s]) => [box(.1, .44, .1), '#8f8372', [x, .2, z], 0, 1, [s * .7, .42]])]);

  // ---------- the horde ----------
  const G1 = '#8fc25a', ragged = (o, x = []) => {
    const k = o.skin || G1, y = o.reach ?? .8;
    return [...body({ boot: k, leg: o.leg, top: o.top, skin: k }).slice(0, 5), [ball(.27, 12), k, [.02, 1.03, -.05], [0, 0, .12], [1, 1.05, 1]], [box(.24, .12, .16), '#5c2b33', [.02, .9, -.24]], [box(.06, .05, .04), '#fff7de', [-.04, .94, -.32]], [box(.06, .05, .04), '#fff7de', [.08, .93, -.32]],
      [ball(.075, 8), '#fffbe6', [-.09, 1.09, -.26]], [ball(.095, 8), '#fffbe6', [.12, 1.1, -.25]], [ball(.032, 6), '#a3202a', [-.09, 1.09, -.33]], [ball(.036, 6), '#a3202a', [.12, 1.1, -.34]],
      [box(.14, .15, .3), o.top, [-.3, y, -.14], 0, 1, [.18, .8]], [box(.12, .13, .34), k, [-.3, y + .02, -.42], 0, 1, [.18, .8]], [box(.14, .15, .3), o.top, [.3, y - .06, -.14], 0, 1, [-.18, .8]], [box(.12, .13, .34), k, [.3, y - .04, -.42], 0, 1, [-.18, .8]], ...x];
  };
  const hair = c => [[ball(.26, 8), c, [.02, 1.13, .04], 0, [1.03, .75, 1]]];
  M.walker = v => merge(ragged([{ leg: '#5a5470', top: '#b86a4f' }, { leg: '#4d4038', top: '#8f7bb8', skin: '#a2cc68' }, { leg: '#38434e', top: '#e6e1cf', skin: '#7fb560' }][v], v === 2 ? [[box(.08, .3, .03), '#c23b3b', [0, .66, -.19]]] : hair(['#4a3527', '#2e2a3c'][v])));
  M.runner = () => merge(ragged({ leg: '#e0e4e8', top: '#e8853a', skin: '#b4d65c', reach: .72 }, [[ring(.255, .045), '#e14a4a', [.02, 1.13, 0], [1.57, 0, 0]], [box(.2, .22, .02), '#fff', [0, .68, .18]]]));
  M.brute = () => merge(ragged({ leg: '#5b4a3c', top: '#7a4f86', skin: '#6fa352' }, [[box(.82, .36, .5, .35), '#7a4f86', [0, .82, .02]], [ball(.2, 8), '#6fa352', [-.44, .78, -.1]], [ball(.2, 8), '#6fa352', [.44, .74, -.1]], [box(.24, .24, .4), '#6fa352', [-.44, .74, -.42]], [box(.24, .24, .4), '#6fa352', [.44, .7, -.42]], [box(.3, .07, .06), '#3b2a22', [.02, 1.18, -.25]]]));
  M.spitter = () => merge(ragged({ leg: '#4a4a5c', top: '#3f6f78', skin: '#c9d94e' }, [[ball(.23, 10), '#e4f07a', [.02, .88, -.26]], [cyl(.1, .07, .12, 8), '#5c2b33', [.02, .96, -.46], [1.57, 0, 0]], [ball(.09, 6), '#e4f07a', [-.18, 1.2, .1]], [ball(.07, 6), '#e4f07a', [.2, 1.22, .06]]]));
  M.bloater = () => merge(ragged({ leg: '#41506b', top: '#cfa24a', skin: '#a9c94b' }, [[ball(.5, 12), '#b8d85a', [0, .68, -.08], 0, [1, .92, .95]], [box(.98, .12, .5, .3), '#cfa24a', [0, .92, .05]], [ball(.08, 6), '#e8f59a', [.24, .82, -.46]], [ball(.06, 6), '#e8f59a', [-.18, .6, -.52]], [ball(.05, 6), '#e8f59a', [.04, .78, -.55]]]));
  const big = (o, x) => merge(ragged(o, [[box(.8, .5, .5, .35), o.top, [0, .76, .02]], [box(.24, .24, .42), o.skin || G1, [-.44, .76, -.42], 0, 1, [.14, .8]], [box(.24, .24, .42), o.skin || G1, [.44, .72, -.42], 0, 1, [-.14, .8]], ...x]));
  M.boss = z => [
    () => big({ leg: '#3f5876', top: '#f08a2c' }, [[cyl(.05, .24, .46, 12), '#f2672a', [.02, 1.42, 0]], [cyl(.115, .165, .13, 12), '#fff', [.02, 1.42, 0]], [box(.56, .05, .56), '#f2672a', [.02, 1.2, 0]], [box(.84, .08, .53), '#f5ee7a', [0, .72, .02]], [box(.09, .52, .53), '#f5ee7a', [-.2, .76, .02]], [box(.09, .52, .53), '#f5ee7a', [.2, .76, .02]], [cyl(.04, .04, 1.2, 6), '#7b5230', [.46, 1.0, -.6]], [cyl(.3, .3, .05, 8), '#d63a35', [.46, 1.6, -.6], [1.57, 0, 0]], [box(.36, .08, .07), '#fff', [.46, 1.6, -.63]]]),
    () => big({ leg: '#2f3b55', top: '#3d5a8c', skin: '#7fae7a' }, [[cyl(.3, .27, .13, 14), '#25365a', [.02, 1.28, 0]], [box(.44, .04, .2), '#161f33', [.02, 1.22, -.25]], [ball(.05, 6), '#f0c04a', [.02, 1.3, -.28]], [box(.12, .12, 1.7), '#fff', [.5, .82, -.7]], ...[0, 1, 2].map(k => [box(.13, .13, .25), '#d63a35', [.5, .82, -.2 - k * .52]]), [box(.3, .24, .2), '#6d7683', [0, .5, -.3]], [ball(.06, 6), '#f0c04a', [0, .52, -.42]]]),
    () => big({ leg: '#7a5236', top: '#5b3b2a', skin: '#e8dfc4' }, [[cyl(.58, .58, .05, 18), '#8a5a34', [.02, 1.23, 0]], [cyl(.2, .27, .3, 12), '#8a5a34', [.02, 1.4, 0]], [cyl(.28, .28, .06, 12), '#2c1d15', [.02, 1.28, 0]], [ball(.1, 5), '#f0c04a', [-.2, .84, -.27]], [box(.5, .14, .4), '#c23b3b', [0, .94, -.04]], ...[0, 1, 2].map(k => [box(.4, .05, .06), '#f5edd8', [0, .78 - k * .11, -.27]])]),
    () => big({ leg: '#4c5a70', top: '#b3392f', skin: '#a9d6ea' }, [[ball(.3, 10), '#7a4a2c', [.02, 1.14, .04], 0, [1.05, .85, 1.05]], [ball(.09, 7), '#7a4a2c', [-.28, 1.06, 0]], [ball(.09, 7), '#7a4a2c', [.32, 1.06, 0]], [box(.4, .34, .16), '#e6f7ff', [.02, .82, -.24]], [cyl(.02, .06, .3, 5), '#e6f7ff', [-.08, .62, -.28], [3.14, 0, 0]], [cyl(.02, .06, .36, 5), '#e6f7ff', [.08, .58, -.28], [3.14, 0, 0]], [box(.83, .08, .53), '#6b211b', [0, .8, .02]], [box(.1, .52, .53), '#6b211b', [.2, .76, .02]], [cyl(.04, .04, 1.3, 6), '#7b5230', [.48, .92, -.6]], [box(.06, .3, .4), '#d5dee6', [.48, 1.45, -.78]]]),
    () => big({ leg: '#3a4048', top: '#c98a2b', skin: '#8f9f86' }, [[ball(.31, 12), '#f3c53a', [.02, 1.13, 0], 0, [1, .85, 1.1]], [cyl(.37, .37, .04, 14), '#f3c53a', [.02, 1.12, -.02]], [ball(.08, 8), '#fffbe0', [.02, 1.26, -.28]], [cyl(.22, .22, .5, 10), '#737d88', [-.46, .74, -.62], [1.57, 0, 0]], [box(.5, .16, .3), '#59626d', [-.46, .74, -.98]], [box(.12, .16, .4), '#8d98a4', [-.66, .74, -1.2]], [box(.12, .16, .4), '#8d98a4', [-.26, .74, -1.2]], [cyl(.08, .08, .5, 8), '#59626d', [.24, 1.2, .3]]]),
    () => big({ leg: '#23465a', top: '#1f3f66', skin: '#6cc0a8' }, [[box(.74, .1, .5), '#f4f1e4', [.02, 1.27, 0], [0, 0, .06]], [cyl(.22, .27, .22, 12), '#152b47', [.02, 1.38, 0]], [box(.1, .1, .03), '#f0c04a', [.02, 1.38, -.27]], [ball(.24, 8), '#3f8f78', [.02, .83, -.18], 0, [1, 1, .6]], ...[-.16, -.02, .12].map((x, k) => [cyl(.03, .07, .4, 6), '#4fa88e', [x, .6, -.3], [2.9, 0, (k - 1) * .3]]), [cyl(.05, .05, .9, 8), '#c9d3da', [.48, .9, -.62]], [ring(.26, .05, 3.14), '#c9d3da', [.48, .5, -.62], [0, 0, 3.14]], [box(.3, .06, .06), '#c9d3da', [.48, 1.25, -.62]], [cyl(.06, .06, .14, 6), '#f0c04a', [-.4, .98, 0]], [cyl(.06, .06, .14, 6), '#f0c04a', [.4, .98, 0]]]),
    () => big({ leg: '#4b3f55', top: '#a33b52', skin: '#79ad55' }, [[ball(.29, 10), '#59636e', [.02, 1.13, .02], 0, [1.05, .8, 1.1]], [cyl(.02, .06, .22, 6), '#e8dcc0', [-.24, 1.28, 0], [0, 0, .7]], [cyl(.02, .06, .22, 6), '#e8dcc0', [.28, 1.28, 0], [0, 0, -.7]], [cyl(.07, .1, .9, 8), '#8a5a34', [.46, .95, -.6]], [ball(.17, 7), '#6d4526', [.46, 1.42, -.6]]]),
  ][z]();

  // ---------- roadside ----------
  const roof = (w, h, d, c, y, x = 0, z = 0) => [cyl(0, .7072, 1, 4), c, [x, y + h / 2, z], [0, Math.PI / 4, 0], [w, h, d]];
  const win = (x, y, z, c = '#bfe6f2', w = .5, h = .6) => [box(w, h, .1, .05), c, [x, y, z]];
  const P = {
    house: c => [[box(3.4, 2.4, 3, .05), c, [0, 1.2, 0]], roof(4.2, 1.7, 3.8, '#8c4a3c', 2.35), [box(.5, 1.2, .5), '#a86a54', [1, 3.4, .4]], [box(.7, 1.3, .12), '#5b3b2a', [0, .65, 1.5]], win(-1, 1.3, 1.5), win(1, 1.3, 1.5), [box(1.4, .15, .7), '#e8e0cc', [0, .08, 1.8]], ...[-1.71, 1.71].map(x => [box(.1, .6, .8, .05), '#bfe6f2', [x, 1.3, 0]])],
    tree: c => [[cyl(.14, .22, 1.3, 7), '#7b5230', [0, .65, 0]], [ball(1, 9), c, [0, 2, 0]], [ball(.75, 8), c, [.6, 1.6, .3]], [ball(.7, 8), c, [-.55, 1.7, -.2]], [ball(.6, 8), c, [.1, 2.7, .1]]],
    car: c => [[box(1.5, .55, 3, .25), c, [0, .55, 0]], [box(1.3, .5, 1.5, .3), '#33424c', [0, 1, .15]], [box(1.2, .12, 1.3, .2), c, [0, 1.25, .15]], ...[[-.7, -1], [.7, -1], [-.7, 1], [.7, 1]].map(([x, z]) => [cyl(.33, .33, .22, 10), '#23262b', [x, .33, z], [0, 0, 1.57]]), [box(.3, .16, .06), '#fff3c0', [-.45, .6, 1.5]], [box(.3, .16, .06), '#fff3c0', [.45, .6, 1.5]]],
    lamp: c => [[cyl(.07, .1, 4, 7), '#4a5560', [0, 2, 0]], [box(1.3, .08, .1), '#4a5560', [-.6, 4, 0]], [box(.5, .12, .25), c, [-1.1, 3.92, 0]]],
    cone: () => [[cyl(.04, .2, .55, 9), '#f2672a', [0, .3, 0]], [cyl(.1, .14, .14, 9), '#fff', [0, .33, 0]], [box(.5, .06, .5), '#d9531e', [0, .03, 0]]],
    rail: () => [[box(.16, .16, 6, .1), '#c8453a', [0, 1.1, 0]], [box(.1, .1, 6, .1), '#c8453a', [0, .65, 0]], ...[-2, 0, 2].map(z => [box(.18, 1.1, .18), '#a5372e', [0, .55, z]])],
    pylon: () => [[box(1, 15, 1.2, .1), '#c8453a', [0, 2, 0]], [box(1.4, .6, 1.6, .1), '#a5372e', [0, 9.6, 0]], ...[-1, 1].map(s => [cyl(.07, .07, 16, 5), '#8c2f27', [0, 5, s * 6.3], [s * .92, 0, 0]])],
    boat: () => [[box(2, .7, 5, .3), '#f1ead8', [0, -3.5, 0]], [box(1.5, .9, 1.8, .15), '#3f7fb0', [0, -2.8, .6]], [cyl(.05, .05, 2.4, 5), '#6b5a48', [0, -1.8, .4]]],
    cactus: () => [[cyl(.32, .36, 2.6, 9), '#5d9a53', [0, 1.3, 0]], [ball(.32, 9), '#5d9a53', [0, 2.6, 0]], [cyl(.18, .18, .7, 7), '#5d9a53', [.5, 1.3, 0], [0, 0, 1.57]], [cyl(.18, .18, .9, 7), '#5d9a53', [.8, 1.7, 0]], [ball(.18, 7), '#5d9a53', [.8, 2.15, 0]], [ball(.18, 7), '#5d9a53', [.8, 1.3, 0]], [cyl(.16, .16, .6, 7), '#5d9a53', [-.45, 1.7, 0], [0, 0, 1.57]], [cyl(.16, .16, .7, 7), '#5d9a53', [-.7, 2, 0]], [ball(.12, 6), '#f26d8f', [0, 2.95, 0]]],
    rock: c => [[ball(.9, 6), c, [0, .35, 0], [.3, .5, 0], [1.2, .8, 1]], [ball(.5, 6), c, [.9, .2, .4], [0, 1, .3]]],
    mesa: () => [[cyl(4, 5.5, 5, 9), '#c96f42', [0, 2.5, 0]], [cyl(3.4, 4, 2.6, 9), '#dd8a55', [0, 6, 0]], [cyl(4.02, 4.3, .7, 9), '#e8a26a', [0, 4.4, 0]]],
    sign: () => [[cyl(.14, .14, 6, 7), '#8d98a4', [0, 3, 0]], [box(2.6, 1.6, .3, .1), '#e2573b', [0, 5.8, 0]], [box(2, .3, .34), '#fff3d0', [0, 6.1, 0]], [box(1.3, .3, .34), '#fff3d0', [0, 5.5, 0]]],
    pine: () => [[cyl(.15, .2, .8, 6), '#6b4a30', [0, .4, 0]], ...[0, 1, 2].flatMap(k => [[cyl(0, 1.3 - k * .32, 1.4, 8), '#3f7a68', [0, 1.3 + k * .85, 0]], [cyl(0, .95 - k * .24, .9, 8), '#f4fbff', [0, 1.62 + k * .85, 0]]])],
    drift: () => [[ball(1.5, 9), '#f2f9ff', [0, 0, 0], 0, [1.3, .5, 1]], [ball(.9, 8), '#e2eff8', [1.3, 0, .5], 0, [1.2, .5, 1]]],
    cabin: () => [...[0, 1, 2, 3].map(k => [box(3.4, .5, 2.8, .3), k % 2 ? '#8a5a38' : '#7a4d2e', [0, .28 + k * .5, 0]]), roof(4.4, 1.7, 3.8, '#f4fbff', 2.15), win(-.9, 1.2, 1.42, '#ffd877'), win(.9, 1.2, 1.42, '#ffd877'), [box(.7, 1.3, .1), '#4a2e1c', [0, .7, 1.42]]],
    works: c => [[box(5, 4, 5, .04), c, [0, 2, 0]], ...[-1.6, 0, 1.6].map(x => [box(1.5, 1.1, 5, .04), '#6d5347', [x, 4.3, 0], [0, 0, .5]]), [cyl(.5, .7, 7, 10), '#8c5a48', [1.7, 5, -1.4]], [cyl(.56, .58, .7, 10), '#f0e4d0', [1.7, 7.6, -1.4]], ...[-1.5, 0, 1.5].map(x => win(x, 1.8, 2.5, '#ffbf5e', .9, .9)), [box(.1, 1.2, 3.4, .04), '#ffbf5e', [-2.5, 2.2, 0]], [box(.1, 1.2, 3.4, .04), '#ffbf5e', [2.5, 2.2, 0]]],
    drum: () => [[cyl(.4, .4, 1.1, 12), '#3f8f8a', [0, .55, 0]], [cyl(.42, .42, .08, 12), '#2f6d69', [0, .75, 0]], [cyl(.42, .42, .08, 12), '#2f6d69', [0, .35, 0]], [cyl(.4, .4, 1.1, 12), '#d9772e', [.9, .55, .2]], [cyl(.4, .4, 1.1, 12), '#d9772e', [.35, .42, 1], [1.57, 0, .5]]],
    pipe: () => [[cyl(.35, .35, 8, 10), '#a87a4d', [0, 1.6, 0], [1.57, 0, 0]], ...[-3, 0, 3].map(z => [box(.3, 1.6, .3), '#5c5149', [0, .8, z]]), [cyl(.45, .45, .3, 10), '#7a5636', [0, 1.6, 1.5], [1.57, 0, 0]]],
    tower: c => [[box(4, 11, 4, .03), '#2c3357', [0, 5.5, 0]], ...[1, 2.6, 4.2, 5.8, 7.4, 9].flatMap((y, k) => [win(0, y + .4, 2, k % 3 ? '#ffd98a' : c, 3, .5), [box(.1, .5, 3, .03), k % 2 ? '#ffd98a' : c, [-2, y + .4, 0]], [box(.1, .5, 3, .03), k % 2 ? c : '#ffd98a', [2, y + .4, 0]]]), [box(4.2, .25, 4.2, .03), c, [0, 11, 0]], [cyl(.05, .05, 2.4, 5), '#8d98a4', [1, 12, 0]]],
    crate: c => [[box(2.2, 2, 4.6, .03), c, [0, 1, 0]], ...[-1.5, -.5, .5, 1.5].map(z => [box(2.3, 1.8, .16, .03), '#20264a', [0, 1, z]])],
    crane: () => [[box(.6, 9, .6, .05), '#e8853a', [-1.4, 4.5, 0]], [box(.6, 9, .6, .05), '#e8853a', [1.4, 4.5, 0]], [box(8, .7, .7, .05), '#e8853a', [-1, 9, 0]], [box(1.2, 1, 1, .1), '#ffd98a', [1, 8.2, 0]], [cyl(.04, .04, 4, 4), '#d5dee6', [-4, 7, 0]], [box(1.4, .9, .9, .03), '#f0588c', [-4, 4.8, 0]]],
  };
  // Each stretch of road: colours, then roadside things as [model, how many, how far out, spread].
  M.zones = [
    { sky: '#9fdcf5', low: '#dff3f0', ground: '#86b957', road: '#6d7480', line: '#fff3d0', edge: '#d9d2bf', sun: '#fff0cf', props: [[P.house('#f0d9a8'), 5, 10.5, 1, 1], [P.house('#a9c9d8'), 4, 11, 1, 1], [P.tree('#5f9f45'), 14, 7.4, 10], [P.tree('#e39a3c'), 7, 7.6, 12], [P.car('#e2573b'), 3, 6.5, .2], [P.lamp('#fff3c0'), 7, 5.9, 0, 1]] },
    { sky: '#7cc4ec', low: '#d8f0f6', ground: '#3f94b8', road: '#767c86', line: '#ffe27a', edge: '#b8bcc2', sun: '#fff4dc', water: 1, props: [[P.rail(), 32, 5.15, 0, 1], [P.pylon(), 6, 5.9, 0, 1], [P.boat(), 6, 13, 12], [P.lamp('#fff3c0'), 8, 5.5, 0, 1]] },
    { sky: '#f7c98b', low: '#fbe6bf', ground: '#e0ae6a', road: '#80695c', line: '#fbe6bf', edge: '#c98f52', sun: '#ffdca0', props: [[P.cactus(), 14, 7, 10], [P.rock('#c07a4e'), 14, 6.6, 12], [P.mesa(), 6, 20, 8], [P.sign(), 3, 7.4, 1, 1], [P.car('#4f9a9a'), 2, 6.6, .4]] },
    { sky: '#bcdcf0', low: '#eef7fc', ground: '#e6f1f8', road: '#7c8a9a', line: '#ffffff', edge: '#cfe0ec', sun: '#f4f8ff', props: [[P.pine(), 24, 7, 11], [P.drift(), 14, 6.6, 9], [P.cabin(), 4, 11, 2, 1], [P.lamp('#ffd877'), 6, 5.9, 0, 1]] },
    { sky: '#d99a78', low: '#efc7a0', ground: '#8f7766', road: '#5e5a5c', line: '#f3c53a', edge: '#6d5b50', sun: '#ffcf9a', props: [[P.works('#a5624a'), 5, 11.5, 2, 1], [P.works('#7d8a8a'), 4, 12, 2, 1], [P.drum(), 12, 6.4, 4], [P.pipe(), 8, 8, 2], [P.lamp('#ffbf5e'), 6, 5.9, 0, 1]] },
    { sky: '#2b2f63', low: '#6a4a8c', ground: '#2f3764', road: '#424870', line: '#ff8fc0', edge: '#53d8e0', sun: '#c9c4ff', night: 1, props: [[P.tower('#ff5fa8'), 6, 12, 3, 1], [P.tower('#4fe0e8'), 6, 12.5, 4, 1], [P.crate('#e0506e'), 7, 7.4, 2], [P.crate('#2fa7b8'), 7, 7.6, 3], [P.crane(), 3, 9.5, 2, 1], [P.lamp('#ff9fd0'), 7, 5.9, 0, 1]] },
  ];
  M.crate = () => merge([[box(3, 1.7, 1.3, .06), '#b9793f', [0, .85, 0]], ...[.12, 1.58].map(y => [box(3.1, .24, 1.4, .1), '#8a5529', [0, y, 0]]), ...[-1.42, 1.42].map(x => [box(.26, 1.7, 1.42, .1), '#8a5529', [x, .85, 0]])]);
  M.bomb = () => merge([[ball(.35, 9), '#39424c', [0, 0, 0], 0, [1, 1.5, 1]], [box(.7, .3, .08), '#e2573b', [0, .55, 0]], [box(.08, .3, .7), '#e2573b', [0, .55, 0]]]);

  // ---------- the base: buildings grow at levels 4, 9 and 14 ----------
  const flag = (x, y, z, c) => [[cyl(.05, .05, 1.6, 6), '#d5dee6', [x, y + .8, z]], [box(.9, .5, .05, .1), c, [x + .48, y + 1.3, z]]];
  const pad = [box(5, .24, 4.4, .1), '#c9bfa6', [0, .1, 0]];
  M.building = (id, l) => {
    const t = l > 13 ? 3 : l > 8 ? 2 : l > 3 ? 1 : 0, S = '#f1e4c6', B = '#3f8fe0';
    return merge([pad, ...{
      hq: () => [...Array(t + 1)].flatMap((_, k) => [[box(3.8 - k * .7, 1.5, 3 - k * .5, .06), k % 2 ? '#e8d5a8' : S, [0, .95 + k * 1.5, 0]], [box(4 - k * .7, .2, 3.2 - k * .5, .1), B, [0, 1.7 + k * 1.5, 0]], ...[-1, 0, 1].map(x => win(x * (1 - k * .2), 1.05 + k * 1.5, 1.5 - k * .25, '#7fc9e8', .55, .5))]).concat([[box(.8, 1, .12), '#7b5230', [0, .7, 1.52]], [cyl(.1, .5, .3, 12), '#d5dee6', [-.7, 2 + t * 1.5, 0], [.6, 0, .4]], ...flag(.6, 1.7 + t * 1.5, 0, '#ff7a2f')]),
      barracks: () => [...Array(Math.min(3, t + 1))].flatMap((_, k) => { const z = 1.1 - k * 1.15; return [[cyl(.8, .8, 3.6, 14), k % 2 ? '#5d7f56' : '#6b9262', [0, .35, z * .8], [0, 0, 1.57]], [box(.08, 1, .8), '#33424c', [1.8, .6, z * .8]], [box(.7, .8, .1), '#33424c', [0, .55, z * .8 + .76]]]; }).concat(flag(-2, .2, 1.6, B), t > 2 ? [[box(1, 3.4, 1), '#8a5a34', [2, 1.8, -1.4]], roof(1.6, .8, 1.6, '#c8453a', 3.4, 2, -1.4)] : []),
      armory: () => [[box(3.6, 1.8 + t * .5, 2.8, .05), '#7d8794', [0, 1 + t * .25, 0]], [box(1.9, 1.4, .1), '#4c5560', [0, .85, 1.42]], ...[0, 1, 2].map(k => [box(1.9, .07, .14), '#f3c53a', [0, .5 + k * .4, 1.44]]), [box(3.8, .22, 3, .1), '#c8453a', [0, 1.95 + t * .5, 0]], ...[...Array(t + 1)].map((_, k) => [cyl(.02, .24, 1, 9), '#e2573b', [-1.2 + k * .8, 2.6 + t * .5, .3]]), ...[...Array(t + 1)].map((_, k) => [cyl(.24, .24, .6, 9), '#f1e4c6', [-1.2 + k * .8, 2.3 + t * .5, .3]])],
      range: () => [[box(4.2, .16, 3.4), '#d8b271', [0, .25, 0]], ...[...Array(2 + Math.min(2, t))].flatMap((_, k, a) => { const x = (k - (a.length - 1) / 2) * 1.05; return [[box(.1, 1, .1), '#8a5a34', [x, .8, -1.2]], ...[['#fff', .5], ['#e2573b', .36], ['#fff', .22], ['#e2573b', .1]].map(([c, r], j) => [cyl(r, r, .08 + j * .03, 14), c, [x, 1.4, -1.15], [1.57, 0, 0]])]; }), ...[-1.5, -.5, .5, 1.5].map(x => [box(.9, .4, .45, .35), '#c9a86a', [x, .5, 1.3]]), ...(t > 0 ? [[box(4.2, .14, 1.3), '#4f9a9a', [0, 2, 1.2], [.15, 0, 0]], ...[-2, 2].map(x => [box(.12, 1.8, .12), '#8a5a34', [x, 1.1, 1.5]])] : []), ...(t > 2 ? flag(2.1, 1.8, -1.2, '#f3c53a') : [])],
      clinic: () => [[box(3.4, 1.7 + t * .7, 2.6, .06), '#fbf7ee', [0, 1 + t * .35, 0]], [box(3.6, .2, 2.8, .1), '#58c0b4', [0, 1.9 + t * .7, 0]], [box(.3, .95, .1, .05), '#e2483f', [0, 1.45 + t * .6, 1.36]], [box(.95, .3, .1, .05), '#e2483f', [0, 1.45 + t * .6, 1.36]], win(-1.1, 1.1, 1.3), win(1.1, 1.1, 1.3), [box(.7, .8, .1), '#58c0b4', [0, .6, 1.32]], ...(t ? [[box(1.5, 1, 1.6, .15), '#fbf7ee', [2, .7, .9]], [box(1.2, .4, .1), '#7fc9e8', [2, .9, 1.7]]] : [])],
      yard: () => [[ball(1, 7), '#a5765a', [-1, .3, -.6], 0, [1.3, .9 + t * .25, 1]], [box(.8, .4, 1.4, .2), '#e2573b', [-1.2, 1.1 + t * .2, -.4], [.3, .5, .2]], [cyl(.35, .35, .24, 10), '#33383f', [-.2, .5, .7], [1.2, .3, 0]], [cyl(.35, .35, .24, 10), '#33383f', [-1.6, .45, .8], [1.4, .8, 0]], [box(.8, .7, .8), '#8d98a4', [-.3, .7, -1], [.2, .6, .1]], [box(.4, 3.2 + t * .4, .4), '#f3b23a', [1.4, 1.7 + t * .2, -.6]], [box(2.8, .32, .32), '#f3b23a', [.5, 3.3 + t * .4, -.6]], [cyl(.03, .03, 1, 4), '#33383f', [-.6, 2.8 + t * .4, -.6]], [cyl(.4, .4, .2, 12), '#4c5560', [-.6, 2.3 + t * .4, -.6]], [box(1, .9, 1), '#4f9a9a', [1.4, .7, .6]], ...[...Array(t)].map((_, k) => [box(.6, .6, .6), ['#8d98a4', '#c9a86a', '#b56a4a'][k], [.3 + k * .5, .5, 1.5], [0, k, 0]])],
    }[id]()]);
  };
  M.tent = P; M.shapes = { box, ball, cyl, ring }; M.merge = merge; M.mat = mat; M.solid = solid; M.Crowd = Crowd;
}
