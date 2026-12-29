// Holdout Highway: every model is a toy: painted tin, brass and wood, built from simple shapes and merged into one mesh each so crowds stay fast.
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
  const lathe = (k, pts, n = 14) => make('l' + k, () => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n));
  const tube = (a, b, h, s = 14) => make('o' + [a, b, h, s], () => new T.CylinderGeometry(a, b, h, s, 1, true));
  // Finishes: [roughness, metal, print]. Print 1 is wood grain, 2 is worn tin with chipped paint, 3 glows. Some colours always mean one material.
  const BRASS = '#e8ac3c', STEEL = '#aebac8', INK = '#2b1d2e', CREAM = '#fff1d0', PAINT = [.36, .06, 0], WOOD = [.55, 0, 1], WORN = [.42, .3, 2];
  const FIN = { [BRASS]: [.24, .92, 0], [STEEL]: [.28, .8, 0], '#d5dee6': [.28, .75, 0], '#c9d3da': [.28, .75, 0], [INK]: [.2, 0, 0], '#fffbe6': [.12, 0, 0], '#fff7de': [.2, 0, 0], '#a3202a': [.1, 0, 0] };
  for (const c of ['#8a5a34', '#7b5230', '#b9793f', '#8a5529', '#8a5a38', '#7a4d2e', '#e0b071', '#c98f52']) FIN[c] = WOOD;
  for (const c of ['#ffd98a', '#ffbf5e', '#ffd877', '#ff9fd0', '#fff3c0', '#ff5fa8', '#4fe0e8']) FIN[c] = [.4, 0, 3];   // lit windows and lamps
  // One part: shape, colour, position, then optional rotation, scale and limb [swing, pivot height]. A swing of 9 turns like a key.
  const merge = (parts, base = PAINT) => {
    let n = 0; for (const p of parts) n += p[0].attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), L = new Float32Array(n * 2), F = new Float32Array(n * 3), m = new T.Matrix4(), nm = new T.Matrix3(), q = new T.Quaternion(), v = new T.Vector3(), c = new T.Color();
    let o = 0;
    for (const [g, col, at, rot, sc, limb] of parts) {
      m.compose(new T.Vector3(...at), q.setFromEuler(new T.Euler(...(rot || [0, 0, 0]))), typeof sc === 'number' ? new T.Vector3(sc, sc, sc) : new T.Vector3(...(sc || [1, 1, 1]))); nm.getNormalMatrix(m); c.set(col).convertSRGBToLinear();
      const p = g.attributes.position, k = g.attributes.normal, f = FIN[col] || base;
      for (let i = 0; i < p.count; i++, o++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.set([v.x, v.y, v.z], o * 3); v.fromBufferAttribute(k, i).applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], o * 3); C.set([c.r, c.g, c.b], o * 3); F.set(f, o * 3); if (limb) L.set(limb, o * 2); }
    }
    const g = new T.BufferGeometry(); for (const [k, a, w] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['limb', L, 2], ['fin', F, 3]]) g.setAttribute(k, new T.BufferAttribute(a, w)); return g;
  };
  // Legs, arms and keys move in the graphics chip: each copy only passes its step and a flash amount.
  const NOISE = 'float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat grit(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
  const mat = (o = {}) => {
    const m = new T.MeshStandardMaterial({ vertexColors: true, ...o });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 limb;\nattribute vec3 fin;\nvarying float vHit;\nvarying vec3 vFin;\nvarying vec3 vAt;\n#ifdef USE_INSTANCING\nattribute vec2 pace;\n#endif')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n#ifdef USE_INSTANCING\nif(limb.x>5.){float a=pace.x*.45,c=cos(a),s=sin(a);objectNormal.xy=mat2(c,s,-s,c)*objectNormal.xy;}\n#endif')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHit=0.;vFin=fin;vAt=position;\n#ifdef USE_INSTANCING\nvHit=pace.y;\nif(limb.x>5.){float a=pace.x*.45,c=cos(a),s=sin(a);transformed.y-=limb.y;transformed.xy=mat2(c,s,-s,c)*transformed.xy;transformed.y+=limb.y;}\nelse if(limb.x!=0.){float a=sin(pace.x)*limb.x,y=transformed.y-limb.y;transformed.yz=vec2(limb.y+y*cos(a)-transformed.z*sin(a),y*sin(a)+transformed.z*cos(a));}\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHit;\nvarying vec3 vFin;\nvarying vec3 vAt;\n' + NOISE)
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat chip=0.;\nif(vFin.z>2.5){}\nelse if(vFin.z>1.5){chip=smoothstep(.6,.66,grit(vAt*8.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.085,.035),chip*.8);}\nelse if(vFin.z>.5){float g=grit(vAt*vec3(1.3,15.,15.));diffuseColor.rgb*=.8+.36*g;}')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(vFin.x,.85,chip);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFin.y*(1.-chip);')
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'if(vFin.z>2.5)outgoingLight=diffuseColor.rgb*1.75;\noutgoingLight+=(diffuseColor.rgb*.75+.05)*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.2)*.42;\noutgoingLight=mix(outgoingLight,vec3(1.),vHit);\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');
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
    const g = (geo, c, p, r) => [geo, c, [x + p[0] * s, y + p[1] * s, z + p[2] * s], r, s], B = STEEL, W = '#8a5a34', H = [Math.PI / 2, 0, 0];
    return [
      [g(box(.09, .11, .3), B, [0, 0, -.1]), g(box(.08, .16, .08), W, [0, -.1, .04])],
      [g(box(.1, .13, .4), B, [0, 0, -.1]), g(box(.07, .24, .08), B, [0, -.15, -.08]), g(cyl(.03, .03, .2, 6), DARK, [0, .01, -.38], H)],
      [g(box(.1, .13, .5), '#3d8a57', [0, 0, -.12]), g(cyl(.03, .03, .36, 6), DARK, [0, .02, -.5], H), g(box(.09, .13, .2), W, [0, -.03, .22]), g(cyl(.045, .045, .2, 6), DARK, [0, .13, -.1], H)],
      [g(box(.12, .14, .4), W, [0, 0, .04]), g(cyl(.05, .05, .5, 7), B, [-.05, .03, -.36], H), g(cyl(.05, .05, .5, 7), B, [.05, .03, -.36], H)],
      [g(cyl(.13, .13, .26, 8), BRASS, [0, 0, .08], H), ...[0, 1, 2, 3].map(k => g(cyl(.035, .035, .6, 5), B, [Math.cos(k * 1.57) * .07, Math.sin(k * 1.57) * .07, -.32], H)), g(cyl(.12, .12, .05, 8), DARK, [0, 0, -.52], H)],
      [g(cyl(.11, .11, .9, 9), '#57714f', [0, .05, -.05], H), g(cyl(.17, .11, .12, 9), '#3f5239', [0, .05, .45], H), g(cyl(.02, .11, .2, 9), '#e2573b', [0, .05, -.58], [-Math.PI / 2, 0, 0])],
    ][t];
  };
  // The tin body: a turned drum with a printed band of diamonds, brass rims and a wind-up key in the back.
  const DRUM = [[0, .4], [.265, .4], [.29, .435], [.278, .55], [.258, .7], [.24, .82], [.2, .885], [0, .9]], SQ = [1, 1, .86];
  const gems = () => geos.gems || (geos.gems = (() => {
    const n = 9, P = [], N = [], at = (a, y) => { const r = .287 - (y - .5) * .115; P.push(Math.sin(a) * r, y, Math.cos(a) * r); N.push(Math.sin(a), 0, Math.cos(a)); };
    for (let k = 0; k < n; k++) { const a = k / n * 6.2832, d = .2; for (const [q, y] of [[0, .705], [-d, .615], [0, .525], [0, .705], [0, .525], [d, .615]]) at(a + q, y); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
  })());
  const loop = (r, t) => make('k' + [r, t], () => new T.TorusGeometry(r, t, 4, 9));
  const key = (y = .68, z = .24, s = 1, x = 0) => [[cyl(.032, .032, .24, 6), BRASS, [x, y, z + .08 * s], [Math.PI / 2, 0, 0], s, [9, y]], ...[-1, 1].map(k => [loop(.095, .034), BRASS, [x + k * .095 * s, y, z + .21 * s], 0, s, [9, y]])];
  const legs = o => [-1, 1].flatMap(k => [[cyl(.075, .075, .3, 8), o.leg, [k * .13, .31, 0], 0, 1, [-k * .75, .42]], [ball(.13, 8), o.boot || INK, [k * .13, .09, -.035], 0, [.85, .8, 1.35], [-k * .75, .42]], [cyl(.12, .12, .04, 8), CREAM, [k * .13, .02, -.035], 0, [.85, 1, 1.4], [-k * .75, .42]]]);
  const drum = o => [[lathe('drum', DRUM), o.top, [0, 0, 0], 0, SQ], [tube(.263, .287, .22), o.band || CREAM, [0, .615, 0], 0, SQ], [gems(), o.gem || o.leg, [0, 0, 0], 0, SQ],
    [cyl(.297, .297, .04, 14), o.rim || BRASS, [0, .44, 0], 0, SQ], [cyl(.245, .245, .035, 14), o.rim || BRASS, [0, .84, 0], 0, SQ]];
  const body = o => [...legs(o), ...drum(o), [ball(.245, 14), o.skin || SKIN, [0, 1.03, 0]]];
  const arms = (o, hold = -.32) => [[cyl(.065, .075, .42, 8), o.top, [.29, .72, -.14], [1.82, .28, 0]], [cyl(.065, .075, .42, 8), o.top, [-.29, .72, -.14], [1.82, -.4, 0]], [ball(.09, 8), '#ffffff', [.2, .72, hold]], [ball(.09, 8), '#ffffff', [-.12, .74, hold - .06]]];
  // Big glossy toy eyes, rosy cheeks and a smile.
  const eyes = (y, z, r = .035, w = .09, c = INK) => [-1, 1].flatMap(k => [[ball(r * 2, 8), '#fffbe6', [k * w * 1.1, y, z + .02], 0, [1, 1.1, .5]], [ball(r * 1.15, 6), c, [k * w * 1.02, y, z - .012], 0, [1, 1, .5]]]);
  const smile = () => [[ball(.045, 5), '#ff8f7a', [-.17, .97, -.17], 0, [1, .7, .5]], [ball(.045, 5), '#ff8f7a', [.17, .97, -.17], 0, [1, .7, .5]], [make('sm', () => new T.TorusGeometry(.055, .014, 4, 6, 3.14)), INK, [0, .955, -.237], [0, 0, 3.14]]];
  const BLUE = { leg: '#1d4f94', top: '#2b7fdc', gem: '#1c5fb8', skin: CREAM };
  M.soldier = t => merge([...legs(BLUE), ...drum(BLUE), ...arms(BLUE), ...key(.7, .25, 1.15), ...eyes(1.06, -.25, .037, .1), ...smile().map(([g, c, [x, y, z], r, s]) => [g, c, [x * 1.1, y, z * 1.13], r, s]),
    [ball(.255, 14), CREAM, [0, 1.03, 0]], [cyl(.215, .22, .25, 14), '#1c5fb8', [0, 1.34, -.02]], [cyl(.225, .225, .03, 14), BRASS, [0, 1.455, -.02]], [cyl(.235, .235, .045, 14), BRASS, [0, 1.235, -.02]], [cyl(.185, .185, .02, 14), '#2b7fdc', [0, 1.465, -.02]],
    [cyl(.17, .17, .03, 10), INK, [0, 1.235, -.17], [-.12, 0, 0], [1.05, 1, .62]], [cyl(.075, .075, .03, 6), BRASS, [0, 1.35, -.23], [1.57, 0, 0]], [ball(.075, 9), '#e8452f', [0, 1.52, -.16], 0, [1, 1.4, 1]], ...gun(t, .06, .74, -.38)]);
  M.gun = t => merge(gun(t, 0, 0, 0, 2));
  const H = {
    mags: { leg: '#6b4a2f', top: '#a5653a', x: [[ball(.25, 12), '#6b3f22', [0, 1.09, .03], 0, [1, .9, 1]], [box(.48, .1, .1), '#2c2f36', [0, 1.13, -.2]], [ball(.085, 8), '#7fd8ef', [-.1, 1.13, -.24]], [ball(.085, 8), '#7fd8ef', [.1, 1.13, -.24]], [box(.44, .13, .36), '#f3e6c4', [0, .88, 0]], [box(.12, .5, .06), '#e2573b', [.12, .72, .25], [.35, 0, .15]], ...gun(1, .06, .72, -.36)] },
    bruno: { leg: '#38404b', top: '#5a6f8c', skin: '#a56c47', x: [[ball(.27, 12), '#2c333c', [0, 1.09, .02], 0, [1, .9, 1]], [box(.62, .3, .4), '#2c333c', [0, .78, 0]], [box(.62, .86, .07, .1), '#e8b23a', [-.12, .62, -.48]], [box(.44, .16, .04), '#22303a', [-.12, .8, -.52]], [box(.44, .1, .04), '#fff3d0', [-.12, .5, -.52]]] },
    rosa: { leg: '#5a3b63', top: '#d8494f', skin: '#c98a5e', x: [[ball(.27, 12), '#33201c', [0, 1.06, .06], 0, [1.05, 1, .95]], [ball(.13, 8), '#33201c', [0, 1.2, .27]], [box(.54, .07, .5), '#f0c04a', [0, 1.19, -.03]], [cyl(.24, .1, .36, 16), '#fffaf0', [.16, .7, -.6], [-1.75, 0, 0]], [cyl(.25, .25, .04, 16), BRASS, [.16, .67, -.77], [-1.75, 0, 0]], [cyl(.2, .2, .05, 16), '#d8494f', [.16, .67, -.78], [-1.75, 0, 0]], [cyl(.1, .09, .2, 8), '#d8494f', [.16, .73, -.36], [-1.75, 0, 0]]] },
    fizz: { leg: '#3e5a52', top: '#eef2ee', x: [[ball(.17, 8), '#c9ccd6', [-.22, 1.13, .05]], [ball(.17, 8), '#c9ccd6', [.22, 1.13, .05]], [ball(.15, 8), '#dfe2ea', [0, 1.24, .08]], [ring(.085, .022), '#20303a', [-.095, 1.05, -.23]], [ring(.085, .022), '#20303a', [.095, 1.05, -.23]], [box(.54, .32, .38), '#eef2ee', [0, .42, .01]], [cyl(.05, .17, .3, 10), '#58d6d0', [.08, .76, -.48]], [cyl(.05, .05, .12, 8), '#dff6f4', [.08, .95, -.48]]] },
    volt: { leg: '#7a5a8c', top: '#f0b030', x: [[ball(.27, 10), '#d8d4e4', [0, 1.09, .05], 0, [1.05, .95, 1]], [ball(.14, 8), '#d8d4e4', [0, 1.34, .06]], [ring(.09, .02), '#7a2f5c', [-.1, 1.03, -.23]], [ring(.09, .02), '#7a2f5c', [.1, 1.03, -.23]], [box(.5, .3, .3), '#7a5a8c', [0, .4, 0]], [cyl(.05, .05, .7, 8), '#39424c', [.06, .74, -.5], [1.57, 0, 0]], [ring(.12, .035), '#53c8ff', [.06, .74, -.6]], [ring(.12, .035), '#53c8ff', [.06, .74, -.74]], [ball(.09, 8), '#e6fbff', [.06, .74, -.9]]] },
    otis: { leg: '#4a6b8a', top: '#c9563c', x: [[cyl(.46, .46, .04, 16), '#e2bf6b', [0, 1.17, 0]], [cyl(.2, .26, .2, 12), '#e2bf6b', [0, 1.27, 0]], [ball(.19, 10), '#b9692f', [0, .92, -.12], 0, [1, 1, .7]], [cyl(.03, .03, 1.5, 6), '#7b5230', [.24, .8, -.36], [.1, 0, 0]], [ring(.13, .03, 3.6), '#7b5230', [.36, 1.55, -.44]]] },
  };
  M.hero = id => { const h = H[id]; return merge([...body(h), ...arms(h), ...key(), ...eyes(1.03, -.222), ...smile(), ...h.x]); };
  M.goat = () => merge([[box(.42, .42, .8, .3), '#f2ede2', [0, .58, 0]], [box(.26, .3, .34, .25), '#fbf8f0', [0, .88, -.5]], [box(.18, .16, .16), '#e8b9a4', [0, .8, -.68]], [cyl(.02, .06, .3, 6), '#7b6a55', [-.09, 1.12, -.42], [.6, 0, 0]], [cyl(.02, .06, .3, 6), '#7b6a55', [.09, 1.12, -.42], [.6, 0, 0]], [box(.05, .16, .08), '#cfc7b4', [0, .68, -.6]], ...eyes(.92, -.64, .035, .1),
    ...[[-.13, -.26, 1], [.13, -.26, -1], [-.13, .28, -1], [.13, .28, 1]].map(([x, z, s]) => [box(.1, .44, .1), '#8f8372', [x, .2, z], 0, 1, [s * .7, .42]])]);

  // ---------- the horde ----------
  const G1 = '#8fd04e', ragged = (o, x = []) => {
    const k = o.skin || G1, y = o.reach ?? .8;
    return [...legs({ boot: k, leg: o.leg }), ...drum({ top: o.top, leg: o.leg, band: o.band || k, gem: o.leg, rim: '#8c7a5c' }), ...key(1.02, .22, 1.25), [ball(.27, 13), k, [.02, 1.03, -.05], [0, 0, .12], [1, 1.05, 1]], [box(.24, .12, .16), '#5c2b33', [.02, .9, -.24]], [box(.06, .05, .04), '#fff7de', [-.04, .94, -.32]], [box(.06, .05, .04), '#fff7de', [.08, .93, -.32]],
      [ball(.075, 8), '#fffbe6', [-.09, 1.09, -.26]], [ball(.095, 8), '#fffbe6', [.12, 1.1, -.25]], [ball(.032, 6), '#a3202a', [-.09, 1.09, -.33]], [ball(.036, 6), '#a3202a', [.12, 1.1, -.34]],
      [cyl(.075, .085, .34, 8), o.top, [-.3, y, -.14], [1.57, 0, 0], 1, [.18, .8]], [ball(.105, 8), k, [-.3, y + .02, -.42], 0, [1, .9, 1.5], [.18, .8]], [cyl(.075, .085, .34, 8), o.top, [.3, y - .06, -.14], [1.57, 0, 0], 1, [-.18, .8]], [ball(.105, 8), k, [.3, y - .04, -.42], 0, [1, .9, 1.5], [-.18, .8]], ...x];
  };
  const hair = c => [[ball(.26, 8), c, [.02, 1.13, .04], 0, [1.03, .75, 1]]];
  M.walker = v => merge(ragged([{ leg: '#5a5470', top: '#d9603c' }, { leg: '#4d4038', top: '#8a5fd0', skin: '#a2cc68' }, { leg: '#38434e', top: '#e9dfc0', skin: '#7fb560' }][v], v === 2 ? [[box(.08, .3, .03), '#c23b3b', [0, .66, -.19]]] : hair(['#4a3527', '#2e2a3c'][v])), WORN);
  M.runner = () => merge(ragged({ leg: '#e0e4e8', top: '#e8853a', skin: '#b4d65c', reach: .72 }, [[ring(.255, .045), '#e14a4a', [.02, 1.13, 0], [1.57, 0, 0]], [box(.2, .22, .02), '#fff', [0, .68, .18]]]), WORN);
  M.brute = () => merge(ragged({ leg: '#5b4a3c', top: '#8f45a3', skin: '#6fa352' }, [[box(.82, .36, .5, .35), '#7a4f86', [0, .82, .02]], [ball(.2, 8), '#6fa352', [-.44, .78, -.1]], [ball(.2, 8), '#6fa352', [.44, .74, -.1]], [box(.24, .24, .4), '#6fa352', [-.44, .74, -.42]], [box(.24, .24, .4), '#6fa352', [.44, .7, -.42]], [box(.3, .07, .06), '#3b2a22', [.02, 1.18, -.25]]]), WORN);
  M.spitter = () => merge(ragged({ leg: '#4a4a5c', top: '#1f8291', skin: '#c9d94e' }, [[ball(.23, 10), '#e4f07a', [.02, .88, -.26]], [cyl(.1, .07, .12, 8), '#5c2b33', [.02, .96, -.46], [1.57, 0, 0]], [ball(.09, 6), '#e4f07a', [-.18, 1.2, .1]], [ball(.07, 6), '#e4f07a', [.2, 1.22, .06]]]), WORN);
  M.bloater = () => merge(ragged({ leg: '#41506b', top: '#e09a26', skin: '#a9c94b' }, [[ball(.5, 12), '#b8d85a', [0, .68, -.08], 0, [1, .92, .95]], [box(.98, .12, .5, .3), '#cfa24a', [0, .92, .05]], [ball(.08, 6), '#e8f59a', [.24, .82, -.46]], [ball(.06, 6), '#e8f59a', [-.18, .6, -.52]], [ball(.05, 6), '#e8f59a', [.04, .78, -.55]]]), WORN);
  const big = (o, x) => merge(ragged(o, [[box(.8, .5, .5, .35), o.top, [0, .76, .02]], [box(.24, .24, .42), o.skin || G1, [-.44, .76, -.42], 0, 1, [.14, .8]], [box(.24, .24, .42), o.skin || G1, [.44, .72, -.42], 0, 1, [-.14, .8]], ...x]), WORN);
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
  // Letters for the alphabet blocks, drawn flat from small bars: [x, y, width, height, turn].
  const GLYPH = { A: [[-.17, 0, .13, .74, -.32], [.17, 0, .13, .74, .32], [0, -.1, .36, .12, 0]], H: [[-.2, 0, .14, .72, 0], [.2, 0, .14, .72, 0], [0, 0, .4, .13, 0]], T: [[0, -.06, .14, .62, 0], [0, .29, .6, .14, 0]], Z: [[0, .29, .56, .14, 0], [0, -.29, .56, .14, 0], [0, 0, .13, .62, -.7]] };
  const letter = k => geos['g' + k] || (geos['g' + k] = merge(GLYPH[k].map(([x, y, w, h, r]) => [box(w, h, .1, .15), '#fff', [x, y, 0], [0, 0, r]])));
  const HALF = Math.PI / 2, wheel = (x, z, r = .33) => [[cyl(r, r, .22, 14), INK, [x, r, z], [0, 0, HALF]], [cyl(r * .55, r * .55, .26, 10), BRASS, [x, r, z], [0, 0, HALF]]];
  const cube = (c, k, s, at, ry = 0) => {                                  // one alphabet block, turned to any angle
    const C = Math.cos(ry), S = Math.sin(ry), to = (x, y, z) => [at[0] + (x * C + z * S) * s, at[1] + y * s, at[2] + (z * C - x * S) * s];
    return [[box(1, 1, 1, .08), c, to(0, 0, 0), [0, ry, 0], s], [box(.8, 1.03, .8, .02), CREAM, to(0, 0, 0), [0, ry, 0], s], [box(1.03, .8, .8, .02), CREAM, to(0, 0, 0), [0, ry, 0], s], [box(.8, .8, 1.03, .02), CREAM, to(0, 0, 0), [0, ry, 0], s],
      ...[0, HALF, -HALF].map(a => [letter(k), c, to(Math.sin(a) * .52, 0, Math.cos(a) * .52), [0, ry + a, 0], s * .9]), [letter(k), c, to(0, .52, 0), [-HALF, 0, ry], s * .9]];
  };
  const pencil = (c, h, x = 0, y = 0, z = 0) => [[cyl(.24, .24, h, 6), c, [x, y + h / 2, z]], [cyl(.075, .24, .42, 6), '#e0b071', [x, y + h + .21, z]], [cyl(0, .08, .15, 6), c, [x, y + h + .49, z]]];
  const P = {
    house: c => [[box(3.4, 2.4, 3, .05), c, [0, 1.2, 0]], roof(4.2, 1.7, 3.8, '#e4472f', 2.35), [ball(.2, 10), BRASS, [0, 4.08, 0]], [box(3.56, .22, 3.16, .2), CREAM, [0, 2.32, 0]], [box(3.56, .2, 3.16, .2), CREAM, [0, .1, 0]], [box(.5, 1.2, .5), '#3f8fe0', [1, 3.4, .4]], [box(.8, 1.35, .12), '#2468bd', [0, .7, 1.5]], [ball(.07, 7), BRASS, [.25, .7, 1.6]],
      ...[-1.05, 1.05].flatMap(x => [win(x, 1.35, 1.5, '#fffaf0', .76, .86), win(x, 1.35, 1.54, '#7fd0ee', .56, .66)]), ...[-1.71, 1.71].flatMap(x => [[box(.1, .86, 1, .05), '#fffaf0', [x, 1.3, 0]], [box(.18, .66, .8, .05), '#7fd0ee', [x, 1.3, 0]]]), [box(1.4, .15, .7), CREAM, [0, .08, 1.8]]],
    tree: c => [[cyl(.62, .66, .14, 18), CREAM, [0, .07, 0]], [cyl(.13, .17, 1.1, 9), '#8a5a34', [0, .6, 0]], [ball(1, 18), c, [0, 1.6, 0], 0, [1.05, .62, 1.05]], [ball(.8, 16), c, [0, 2.2, 0], 0, [1, .62, 1]], [ball(.55, 14), c, [0, 2.72, 0], 0, [1, .68, 1]], [ball(.15, 9), BRASS, [0, 3.12, 0]]],
    lolly: c => [[cyl(.62, .66, .14, 18), CREAM, [0, .07, 0]], [cyl(.12, .16, 1.3, 9), '#8a5a34', [0, .7, 0]], [ball(1.05, 20), c, [0, 2.15, 0]], [ring(1.05, .06), CREAM, [0, 2.15, 0], [HALF, .25, 0]]],
    car: c => [[box(1.5, .55, 3, .25), c, [0, .58, 0]], [box(1.3, .55, 1.5, .3), '#8fdcf2', [0, 1.02, .15]], [box(1.26, .14, 1.4, .2), c, [0, 1.3, .15]], [box(1.54, .1, 3.04, .2), CREAM, [0, .56, 0]], ...[[-.72, -1], [.72, -1], [-.72, 1], [.72, 1]].flatMap(a => wheel(...a)), ...[-.45, .45].map(x => [ball(.15, 9), '#fffbe6', [x, .66, 1.48], 0, [1, 1, .5]]), [box(1.4, .14, .16, .3), STEEL, [0, .36, 1.52]],
      [cyl(.05, .05, .5, 7), BRASS, [0, 1.6, .15]], ...[-1, 1].map(k => [loop(.17, .055), BRASS, [k * .17, 1.95, .15]])],
    block: (c, k) => cube(c, k, 1.5, [0, .75, 0]),
    stack: (a, b, c) => [...cube(a, 'T', 1.6, [-.9, .8, 0], .15), ...cube(b, 'H', 1.6, [.9, .8, .1], -.12), ...cube(c, 'A', 1.6, [0, 2.4, .05], .3)],
    pencil: c => pencil(c, 4.2).map(([g, k, [x, y, z]]) => [g, k, [0, .24, y - 2.4], [HALF, 0, 0]]).concat([[cyl(.25, .25, .3, 14), STEEL, [0, .24, -2.5], [HALF, 0, 0]], [cyl(.24, .24, .34, 14), '#ff8fb0', [0, .24, -2.8], [HALF, 0, 0]]]),
    button: c => [[cyl(.8, .8, .2, 24), c, [0, .1, 0]], [ring(.72, .1), c, [0, .2, 0], [HALF, 0, 0]], ...[[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].map(([x, z]) => [cyl(.1, .1, .03, 9), INK, [x, .205, z]])],
    top: c => [[cyl(.02, .1, .3, 8), BRASS, [0, .15, 0]], [lathe('spin', [[0, .25], [.15, .3], [.95, .85], [1, 1], [.9, 1.12], [.2, 1.3], [0, 1.32]], 22), c, [0, 0, 0]], [cyl(1.02, 1.02, .1, 22), CREAM, [0, .98, 0]], [cyl(.07, .07, .6, 8), BRASS, [0, 1.6, 0]], [ball(.15, 9), BRASS, [0, 1.9, 0]]].map(([g, k, [x, y, z]]) => [g, k, [y * .2, y, z], [0, 0, -.2]]),
    duck: () => [[ball(1.1, 18), '#ffc928', [0, -3.5, 0], 0, [1, .72, 1.35]], [ball(.7, 16), '#ffc928', [0, -2.45, .75]], [cyl(.12, .3, .4, 10), '#ff7a2f', [0, -2.5, 1.5], [HALF, 0, 0], [1.2, 1, .5]], [ball(.42, 10), '#ffb71c', [0, -3.1, -1.45], [.6, 0, 0], [.8, .7, 1]], ...[-1, 1].flatMap(k => [[ball(.12, 8), INK, [k * .34, -2.25, 1.3]], [ball(.55, 12), '#ffb71c', [k * 1, -3.3, -.1], 0, [.35, .6, 1.1]]])],
    domino: () => [0, 1, 2].flatMap(k => { const a = -.18 * k; return [[box(1.1, 2.1, .34, .15), '#fffaf0', [0, 1.05, k * .95], [a, 0, 0]], ...[[-.25, .5], [.25, .5], [0, 0], [-.25, -.5], [.25, -.5]].slice(0, 5 - k).map(([x, y]) => [cyl(.11, .11, .04, 10), INK, [x, 1.05 + y * Math.cos(a) - .17 * Math.sin(a), k * .95 + .17 * Math.cos(a) + y * Math.sin(a)], [HALF + a, 0, 0]])]; }),
    bucket: c => [[lathe('pail', [[0, 0], [.72, 0], [1, 1.5], [1.08, 1.52], [1.08, 1.64], [.96, 1.64]], 22), c, [0, 0, 0]], [cyl(.97, .97, .04, 22), '#f0d08a', [0, 1.56, 0]], [ring(.98, .05, 3.14), '#fffaf0', [0, 1.55, 0], [-.7, 0, 0]], [cyl(.06, .06, 1.6, 8), '#ffb71c', [.35, 2.2, 0], [0, 0, -.3]], [box(.55, .12, .14, .4), '#ffb71c', [.6, 3, 0], [0, 0, -.3]]],
    lamp: c => [[cyl(.3, .36, .2, 14), BRASS, [0, .1, 0]], [cyl(.07, .09, 4, 9), '#e4472f', [0, 2, 0]], ...[.8, 1.6, 2.4, 3.2].map(y => [cyl(.092, .094, .3, 9), CREAM, [0, y, 0]]), [box(1.2, .08, .1), BRASS, [-.55, 4, 0]], [cyl(.1, .32, .3, 12), '#2468bd', [-1.1, 3.95, 0]], [ball(.2, 10), c, [-1.1, 3.78, 0]]],
    cone: () => [[cyl(.04, .2, .55, 9), '#f2672a', [0, .3, 0]], [cyl(.1, .14, .14, 9), '#fff', [0, .33, 0]], [box(.5, .06, .5), '#d9531e', [0, .03, 0]]],
    rail: () => [[box(.2, .26, 5.9, .2), '#e4472f', [0, 1.12, 0]], [box(.14, .2, 5.9, .2), '#ffb71c', [0, .68, 0]], ...[-2, 0, 2].flatMap(z => [[cyl(.12, .14, 1.3, 9), CREAM, [0, .62, z]], [ball(.17, 9), BRASS, [0, 1.34, z]]])],
    pylon: () => [[box(1, 15, 1.2, .1), '#c8453a', [0, 2, 0]], [box(1.4, .6, 1.6, .1), '#a5372e', [0, 9.6, 0]], ...[-1, 1].map(s => [cyl(.07, .07, 16, 5), '#8c2f27', [0, 5, s * 6.3], [s * .92, 0, 0]])],
    boat: () => [[box(2, .8, 4.6, .35), '#e4472f', [0, -3.5, 0]], [box(2.06, .16, 4.66, .3), CREAM, [0, -3.3, 0]], [box(1.3, .8, 1.6, .15), '#fffaf0', [0, -2.75, .5]], [cyl(.28, .28, .9, 12), '#2468bd', [0, -2, .5]], [cyl(.29, .29, .2, 12), BRASS, [0, -1.75, .5]]],
    cactus: () => [[cyl(.32, .36, 2.6, 9), '#3fa85a', [0, 1.3, 0]], [ball(.32, 9), '#3fa85a', [0, 2.6, 0]], [cyl(.18, .18, .7, 7), '#3fa85a', [.5, 1.3, 0], [0, 0, 1.57]], [cyl(.18, .18, .9, 7), '#3fa85a', [.8, 1.7, 0]], [ball(.18, 7), '#3fa85a', [.8, 2.15, 0]], [ball(.18, 7), '#3fa85a', [.8, 1.3, 0]], [cyl(.16, .16, .6, 7), '#3fa85a', [-.45, 1.7, 0], [0, 0, 1.57]], [cyl(.16, .16, .7, 7), '#3fa85a', [-.7, 2, 0]], [ball(.12, 6), '#f26d8f', [0, 2.95, 0]]],
    rock: c => [[ball(.9, 14), c, [0, .35, 0], [.3, .5, 0], [1.2, .8, 1]], [ball(.5, 11), c, [.9, .2, .4], [0, 1, .3]]],
    mesa: () => [[cyl(4, 4.6, 3.2, 24), '#eec27c', [0, 1.6, 0]], [cyl(2.5, 3, 2.6, 22), '#f3cc8a', [0, 4.4, 0]], ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => [box(1.1, .8, .8, .1), '#f3cc8a', [Math.cos(k * .628) * 3.6, 3.5, Math.sin(k * .628) * 3.6], [0, -k * .628 + HALF, 0]]), ...[0, 1, 2, 3, 4, 5].map(k => [box(1, .7, .7, .1), '#f7d79c', [Math.cos(k * 1.047) * 2.1, 5.95, Math.sin(k * 1.047) * 2.1], [0, -k * 1.047 + HALF, 0]]), [cyl(.06, .06, 2.4, 7), CREAM, [0, 6.8, 0]], [box(1.5, .8, .06, .1), '#e4472f', [.8, 7.5, 0]]],
    sign: () => [[cyl(.14, .14, 6, 7), '#8d98a4', [0, 3, 0]], [box(2.6, 1.6, .3, .1), '#e2573b', [0, 5.8, 0]], [box(2, .3, .34), '#fff3d0', [0, 6.1, 0]], [box(1.3, .3, .34), '#fff3d0', [0, 5.5, 0]]],
    pine: () => [[cyl(.15, .2, .8, 6), '#6b4a30', [0, .4, 0]], ...[0, 1, 2].flatMap(k => [[cyl(0, 1.3 - k * .32, 1.4, 16), '#1f8f78', [0, 1.3 + k * .85, 0]], [cyl(0, .95 - k * .24, .9, 16), '#f4fbff', [0, 1.62 + k * .85, 0]]])],
    drift: () => [[ball(1.5, 18), '#f2f9ff', [0, 0, 0], 0, [1.3, .5, 1]], [ball(.9, 14), '#e2eff8', [1.3, 0, .5], 0, [1.2, .5, 1]]],
    cabin: () => [...[0, 1, 2, 3].map(k => [box(3.4, .5, 2.8, .3), k % 2 ? '#8a5a38' : '#7a4d2e', [0, .28 + k * .5, 0]]), roof(4.4, 1.7, 3.8, '#f4fbff', 2.15), win(-.9, 1.2, 1.42, '#ffd877'), win(.9, 1.2, 1.42, '#ffd877'), [box(.7, 1.3, .1), '#4a2e1c', [0, .7, 1.42]]],
    works: c => [[box(5, 4, 5, .04), c, [0, 2, 0]], ...[-1.6, 0, 1.6].map(x => [box(1.5, 1.1, 5, .04), '#6d5347', [x, 4.3, 0], [0, 0, .5]]), [cyl(.5, .7, 7, 10), '#8c5a48', [1.7, 5, -1.4]], [cyl(.56, .58, .7, 10), '#f0e4d0', [1.7, 7.6, -1.4]], ...[-1.5, 0, 1.5].map(x => win(x, 1.8, 2.5, '#ffbf5e', .9, .9)), [box(.1, 1.2, 3.4, .04), '#ffbf5e', [-2.5, 2.2, 0]], [box(.1, 1.2, 3.4, .04), '#ffbf5e', [2.5, 2.2, 0]]],
    drum: () => [[cyl(.4, .4, 1.1, 12), '#3f8f8a', [0, .55, 0]], [cyl(.42, .42, .08, 12), '#2f6d69', [0, .75, 0]], [cyl(.42, .42, .08, 12), '#2f6d69', [0, .35, 0]], [cyl(.4, .4, 1.1, 12), '#d9772e', [.9, .55, .2]], [cyl(.4, .4, 1.1, 12), '#d9772e', [.35, .42, 1], [1.57, 0, .5]]],
    pipe: () => [[cyl(.35, .35, 8, 10), '#a87a4d', [0, 1.6, 0], [1.57, 0, 0]], ...[-3, 0, 3].map(z => [box(.3, 1.6, .3), '#5c5149', [0, .8, z]]), [cyl(.45, .45, .3, 10), '#7a5636', [0, 1.6, 1.5], [1.57, 0, 0]]],
    tower: c => [[box(4, 11, 4, .03), '#2c3357', [0, 5.5, 0]], ...[1, 2.6, 4.2, 5.8, 7.4, 9].flatMap((y, k) => [win(0, y + .4, 2, k % 3 ? '#ffd98a' : c, 3, .5), [box(.1, .5, 3, .03), k % 2 ? '#ffd98a' : c, [-2, y + .4, 0]], [box(.1, .5, 3, .03), k % 2 ? c : '#ffd98a', [2, y + .4, 0]]]), [box(4.2, .25, 4.2, .03), c, [0, 11, 0]], [cyl(.05, .05, 2.4, 5), '#8d98a4', [1, 12, 0]]],
    crate: c => [[box(2.2, 2, 4.6, .03), c, [0, 1, 0]], ...[-1.5, -.5, .5, 1.5].map(z => [box(2.3, 1.8, .16, .03), '#20264a', [0, 1, z]])],
    crane: () => [[box(.6, 9, .6, .05), '#e8853a', [-1.4, 4.5, 0]], [box(.6, 9, .6, .05), '#e8853a', [1.4, 4.5, 0]], [box(8, .7, .7, .05), '#e8853a', [-1, 9, 0]], [box(1.2, 1, 1, .1), '#ffd98a', [1, 8.2, 0]], [cyl(.04, .04, 4, 4), '#d5dee6', [-4, 7, 0]], [box(1.4, .9, .9, .03), '#f0588c', [-4, 4.8, 0]]],
  };
  // Each stretch of road: colours, then roadside things as [model, how many, how far out, spread].
  const ABC = [['#e4472f', 'A'], ['#2b7fdc', 'H'], ['#ffb71c', 'Z'], ['#1f9e6e', 'T']], toys = (n, out, spread) => [...ABC.map(a => [P.block(...a), n, out, spread]), [P.pencil('#ffb71c'), n, out, spread], [P.pencil('#e4472f'), n, out, spread], [P.button('#8a5fd0'), n, out, spread], [P.top('#1f9ec4'), Math.max(1, n - 1), out, spread]];
  M.zones = [
    { sky: '#8fdcf8', low: '#e4f6ee', ground: '#5fae45', road: '#59616f', line: '#fff1d0', edge: '#e0b071', sun: '#fff0d2', mat: 'felt', props: [[P.house('#ffcf5a'), 5, 10.5, 1, 1], [P.house('#6fc6e0'), 4, 11, 1, 1], [P.tree('#2f9e4f'), 10, 7.4, 10], [P.lolly('#ff8a2f'), 7, 7.6, 12], [P.car('#e4472f'), 3, 6.7, .2], [P.lamp('#fff3c0'), 7, 5.9, 0, 1], ...toys(2, 7.4, 6)] },
    { sky: '#74cdf4', low: '#dcf5fa', ground: '#27a9cf', road: '#5f6b7d', line: '#ffd34a', edge: '#fffaf0', sun: '#fff6e0', water: 1, props: [[P.rail(), 32, 5.15, 0, 1], [P.pylon(), 6, 5.9, 0, 1], [P.boat(), 4, 13, 12], [P.duck(), 7, 10, 11], [P.lamp('#fff3c0'), 8, 5.5, 0, 1]] },
    { sky: '#ffd08a', low: '#ffedc4', ground: '#efc078', road: '#7d6357', line: '#ffedc4', edge: '#c98f52', sun: '#ffe2ac', mat: 'sand', props: [[P.cactus(), 12, 7, 10], [P.rock('#d9804a'), 10, 6.6, 12], [P.mesa(), 6, 20, 8], [P.sign(), 3, 7.4, 1, 1], [P.car('#1f9ea6'), 2, 6.8, .4], [P.bucket('#e4472f'), 3, 7.4, 6], [P.bucket('#2b7fdc'), 3, 7.4, 6], ...toys(1, 7.4, 7)] },
    { sky: '#b4def7', low: '#f0f8fd', ground: '#eaf4fb', road: '#6d7f96', line: '#ffffff', edge: '#e0b071', sun: '#f6f9ff', mat: 'snow', props: [[P.pine(), 24, 7, 11], [P.drift(), 14, 6.6, 9], [P.cabin(), 4, 11, 2, 1], [P.lamp('#ffd877'), 6, 5.9, 0, 1], ...toys(1, 7, 6)] },
    { sky: '#f0ac7c', low: '#ffd9ac', ground: '#c98a55', road: '#565560', line: '#ffb71c', edge: '#8c7a6c', sun: '#ffdcae', mat: 'board', props: [[P.works('#d9603c'), 5, 11.5, 2, 1], [P.works('#3f9ea0'), 4, 12, 2, 1], [P.drum(), 12, 6.4, 4], [P.pipe(), 8, 8, 2], [P.lamp('#ffbf5e'), 6, 5.9, 0, 1], [P.domino(), 5, 7.4, 5], ...toys(1, 7.2, 5)] },
    { sky: '#2b2f63', low: '#6a4a8c', ground: '#37408a', road: '#444b7c', line: '#ff8fc0', edge: '#53d8e0', sun: '#c9c4ff', night: 1, mat: 'stars', props: [[P.tower('#ff5fa8'), 6, 12, 3, 1], [P.tower('#4fe0e8'), 6, 12.5, 4, 1], [P.crate('#ff4f7a'), 7, 7.4, 2], [P.crate('#22b8cc'), 7, 7.6, 3], [P.crane(), 3, 9.5, 2, 1], [P.lamp('#ff9fd0'), 7, 5.9, 0, 1], ...toys(1, 7, 4)] },
  ];
  M.crate = () => merge([[box(2.9, 1.6, 1.3, .06), '#e0b071', [0, .85, 0]], ...[.14, 1.56].map(y => [box(3.1, .26, 1.42, .15), '#e4472f', [0, y, 0]]), ...[-1.42, 1.42].map(x => [box(.28, 1.72, 1.44, .15), '#e4472f', [x, .85, 0]]), ...[-1.42, 1.42].flatMap(x => [.14, 1.56].map(y => [ball(.085, 8), BRASS, [x, y, .72]]))]);
  M.post = () => merge([...[0, 1, 2, 3, 4, 5].map(k => [cyl(.15, .15, .46, 12), k % 2 ? '#e4472f' : CREAM, [0, .23 + k * .46, 0]]), [cyl(.3, .34, .18, 14), BRASS, [0, .09, 0]], [ball(.25, 12), BRASS, [0, 2.95, 0]]]);
  M.coin = () => merge([[cyl(.5, .5, .14, 20), BRASS, [0, 0, 0], [HALF, 0, 0]], [ring(.44, .07), BRASS, [0, 0, .06]], [ring(.44, .07), BRASS, [0, 0, -.06]], [cyl(.2, .2, .2, 6), BRASS, [0, 0, 0], [HALF, 0, 0]]]);
  // The base wall is a row of coloured pencils.
  M.fence = () => merge(['#e4472f', '#ffb71c', '#2b7fdc', '#1f9e6e'].flatMap((c, k) => pencil(c, 1.15, -.77 + k * .513)).concat([[box(2.1, .16, .56, .2), CREAM, [0, .62, 0]]]));
  M.bomb = () => merge([[ball(.35, 9), '#39424c', [0, 0, 0], 0, [1, 1.5, 1]], [box(.7, .3, .08), '#e2573b', [0, .55, 0]], [box(.08, .3, .7), '#e2573b', [0, .55, 0]]]);

  // ---------- the base: buildings grow at levels 4, 9 and 14 ----------
  const flag = (x, y, z, c) => [[cyl(.05, .05, 1.6, 6), BRASS, [x, y + .8, z]], [box(.9, .5, .05, .1), c, [x + .48, y + 1.3, z]]];
  const pad = [box(5, .26, 4.4, .12), CREAM, [0, .1, 0]];
  M.building = (id, l) => {
    const t = l > 13 ? 3 : l > 8 ? 2 : l > 3 ? 1 : 0, S = '#f1e4c6', B = '#2b7fdc';
    return merge([pad, ...{
      hq: () => [...Array(t + 1)].flatMap((_, k) => [[box(3.8 - k * .7, 1.5, 3 - k * .5, .06), k % 2 ? '#e8d5a8' : S, [0, .95 + k * 1.5, 0]], [box(4 - k * .7, .2, 3.2 - k * .5, .1), B, [0, 1.7 + k * 1.5, 0]], ...[-1, 0, 1].map(x => win(x * (1 - k * .2), 1.05 + k * 1.5, 1.5 - k * .25, '#7fc9e8', .55, .5))]).concat([[box(.8, 1, .12), '#7b5230', [0, .7, 1.52]], [cyl(.1, .5, .3, 12), '#d5dee6', [-.7, 2 + t * 1.5, 0], [.6, 0, .4]], ...flag(.6, 1.7 + t * 1.5, 0, '#ff7a2f')]),
      barracks: () => [...Array(Math.min(3, t + 1))].flatMap((_, k) => { const z = 1.1 - k * 1.15; return [[cyl(.8, .8, 3.6, 14), k % 2 ? '#2f8f56' : '#3fae68', [0, .35, z * .8], [0, 0, 1.57]], [box(.08, 1, .8), '#33424c', [1.8, .6, z * .8]], [box(.7, .8, .1), '#33424c', [0, .55, z * .8 + .76]]]; }).concat(flag(-2, .2, 1.6, B), t > 2 ? [[box(1, 3.4, 1), '#8a5a34', [2, 1.8, -1.4]], roof(1.6, .8, 1.6, '#c8453a', 3.4, 2, -1.4)] : []),
      armory: () => [[box(3.6, 1.8 + t * .5, 2.8, .05), '#5f86b0', [0, 1 + t * .25, 0]], [box(1.9, 1.4, .1), '#4c5560', [0, .85, 1.42]], ...[0, 1, 2].map(k => [box(1.9, .07, .14), '#f3c53a', [0, .5 + k * .4, 1.44]]), [box(3.8, .22, 3, .1), '#e4472f', [0, 1.95 + t * .5, 0]], ...[...Array(t + 1)].map((_, k) => [cyl(.02, .24, 1, 9), '#e2573b', [-1.2 + k * .8, 2.6 + t * .5, .3]]), ...[...Array(t + 1)].map((_, k) => [cyl(.24, .24, .6, 9), '#f1e4c6', [-1.2 + k * .8, 2.3 + t * .5, .3]])],
      range: () => [[box(4.2, .16, 3.4), '#d8b271', [0, .25, 0]], ...[...Array(2 + Math.min(2, t))].flatMap((_, k, a) => { const x = (k - (a.length - 1) / 2) * 1.05; return [[box(.1, 1, .1), '#8a5a34', [x, .8, -1.2]], ...[['#fff', .5], ['#e2573b', .36], ['#fff', .22], ['#e2573b', .1]].map(([c, r], j) => [cyl(r, r, .08 + j * .03, 14), c, [x, 1.4, -1.15], [1.57, 0, 0]])]; }), ...[-1.5, -.5, .5, 1.5].map(x => [box(.9, .4, .45, .35), '#c9a86a', [x, .5, 1.3]]), ...(t > 0 ? [[box(4.2, .14, 1.3), '#4f9a9a', [0, 2, 1.2], [.15, 0, 0]], ...[-2, 2].map(x => [box(.12, 1.8, .12), '#8a5a34', [x, 1.1, 1.5]])] : []), ...(t > 2 ? flag(2.1, 1.8, -1.2, '#f3c53a') : [])],
      clinic: () => [[box(3.4, 1.7 + t * .7, 2.6, .06), '#fbf7ee', [0, 1 + t * .35, 0]], [box(3.6, .2, 2.8, .1), '#22b0a4', [0, 1.9 + t * .7, 0]], [box(.3, .95, .1, .05), '#e2483f', [0, 1.45 + t * .6, 1.36]], [box(.95, .3, .1, .05), '#e2483f', [0, 1.45 + t * .6, 1.36]], win(-1.1, 1.1, 1.3), win(1.1, 1.1, 1.3), [box(.7, .8, .1), '#22b0a4', [0, .6, 1.32]], ...(t ? [[box(1.5, 1, 1.6, .15), '#fbf7ee', [2, .7, .9]], [box(1.2, .4, .1), '#7fc9e8', [2, .9, 1.7]]] : [])],
      yard: () => [[ball(1, 14), '#d9804a', [-1, .3, -.6], 0, [1.3, .9 + t * .25, 1]], [box(.8, .4, 1.4, .2), '#e2573b', [-1.2, 1.1 + t * .2, -.4], [.3, .5, .2]], [cyl(.35, .35, .24, 10), INK, [-.2, .5, .7], [1.2, .3, 0]], [cyl(.35, .35, .24, 10), INK, [-1.6, .45, .8], [1.4, .8, 0]], [box(.8, .7, .8), STEEL, [-.3, .7, -1], [.2, .6, .1]], [box(.4, 3.2 + t * .4, .4), '#f3b23a', [1.4, 1.7 + t * .2, -.6]], [box(2.8, .32, .32), '#f3b23a', [.5, 3.3 + t * .4, -.6]], [cyl(.03, .03, 1, 4), BRASS, [-.6, 2.8 + t * .4, -.6]], [cyl(.4, .4, .2, 12), '#e4472f', [-.6, 2.3 + t * .4, -.6]], [box(1, .9, 1), '#4f9a9a', [1.4, .7, .6]], ...[...Array(t)].map((_, k) => [box(.6, .6, .6), [STEEL, '#c9a86a', '#b56a4a'][k], [.3 + k * .5, .5, 1.5], [0, k, 0]])],
    }[id]()]);
  };
  M.tent = P; M.shapes = { box, ball, cyl, ring }; M.merge = merge; M.mat = mat; M.solid = solid; M.Crowd = Crowd;
}
