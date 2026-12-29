/* Low-poly models built from simple shapes. A Kit collects coloured shapes and bakes them into
   one mesh, which keeps draw calls low on phones. Vehicles face +z; +x is the driver's left. */
(function () {
  const SS = window.SS, T = window.THREE;

  const MAT = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const cache = new Map();
  const geo = (key, make) => { if (!cache.has(key)) cache.set(key, make().toNonIndexed()); return cache.get(key); };
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(1, 1, 1), N = new T.Matrix3(), V = new T.Vector3();

  class Kit {
    constructor() { this.pos = []; this.nor = []; this.col = []; }
    add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
      N.getNormalMatrix(M);
      const c = new T.Color(color), p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        V.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(V.x, V.y, V.z);
        V.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); this.nor.push(V.x, V.y, V.z);
        this.col.push(c.r, c.g, c.b);
      }
      return this;
    }
    box(w, h, d, color, x, y, z, rx, ry, rz) { return this.add(geo('box', () => new T.BoxGeometry(1, 1, 1)), color, x, y, z, rx, ry, rz, w, h, d); }
    /* cylinder along y; rt/rb radii */
    cyl(rt, rb, h, color, x, y, z, rx, ry, rz, seg = 10) {
      const k = rb ? rt / rb : 1;
      return this.add(geo(`cyl${k.toFixed(2)}_${seg}`, () => new T.CylinderGeometry(k, 1, 1, seg)), color, x, y, z, rx, ry, rz, rb || rt, h, rb || rt);
    }
    cone(r, h, color, x, y, z, rx, ry, rz, seg = 7) { return this.add(geo('cone' + seg, () => new T.ConeGeometry(1, 1, seg)), color, x, y, z, rx, ry, rz, r, h, r); }
    ball(r, color, x, y, z, sx = 1, sy = 1, sz = 1) { return this.add(geo('ball', () => new T.IcosahedronGeometry(1, 1)), color, x, y, z, 0, 0, 0, r * sx, r * sy, r * sz); }
    torus(r, tube, color, x, y, z, rx, ry, rz) { return this.add(geo('tor' + (tube / r).toFixed(2), () => new T.TorusGeometry(1, tube / r, 7, 14)), color, x, y, z, rx, ry, rz, r, r, r); }
    bake(mat = MAT) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
      g.computeBoundingSphere();
      const m = new T.Mesh(g, mat);
      m.castShadow = true; m.receiveShadow = true;
      return m;
    }
  }
  SS.Kit = Kit;

  const DARK = 0x2c2f38, STEEL = 0x8d97a5, CHROME = 0xdfe6ee, RUST = 0x9a5231, RUBBER = 0x23242b, GLASS = 0x9fe3ff, SKIN = 0xffc99a;
  const shade = (hex, k) => new T.Color(hex).multiplyScalar(k).getHex();

  /* Everyone who can sit at the wheel. Each draws its own hat, hair and extras around a shared
     body and head; (x, y, z) is the middle of the chest and h the height of the head. */
  const FACES = {
    guy: { suit: 0x3b6fd4, more(k, x, h, z, paint) { k.ball(0.38, paint, x, h + 0.14, z - 0.03, 1, 0.75, 1); k.box(0.5, 0.07, 0.2, shade(paint, 0.7), x, h + 0.12, z + 0.3); } },
    gary: { suit: 0x3a3a44, skin: 0xe8a878, more(k, x, h, z) {
      k.ball(0.38, 0x2b2d36, x, h + 0.15, z - 0.04, 1, 0.75, 1); k.box(0.12, 0.05, 0.6, 0xe8433a, x, h + 0.42, z - 0.05);
      for (const s of [-1, 1]) k.box(0.2, 0.06, 0.06, DARK, x + s * 0.13, h + 0.11, z + 0.33, 0, 0, s * 0.5);
      k.box(0.34, 0.1, 0.08, 0x5a3a22, x, h - 0.06, z + 0.33);
    } },
    nellie: { suit: 0xff9cc9, more(k, x, h, z) {
      k.ball(0.38, 0xe8743c, x, h + 0.13, z - 0.06, 1.05, 0.8, 1); for (const s of [-1, 1]) { k.ball(0.17, 0xe8743c, x + s * 0.38, h + 0.12, z - 0.1); k.torus(0.13, 0.035, 0x2fc4c0, x + s * 0.14, h + 0.03, z + 0.33); }
      k.box(0.06, 0.03, 0.03, 0x2fc4c0, x, h + 0.03, z + 0.35);
    } },
    dot: { suit: 0xffc928, more(k, x, h, z) {
      k.ball(0.4, 0xe8262f, x, h + 0.13, z - 0.03, 1, 0.8, 1); k.box(0.62, 0.12, 0.1, DARK, x, h + 0.2, z + 0.28);
      for (const s of [-1, 1]) k.ball(0.12, 0x9fe3ff, x + s * 0.14, h + 0.21, z + 0.33, 1, 0.8, 0.5);
      k.cone(0.09, 0.2, 0xffffff, x, h + 0.5, z - 0.05, 0, 0, 0, 5); k.box(0.7, 0.1, 0.5, 0xffffff, x, h - 0.28, z, 0, 0, 0.1);
    } },
    mo: { suit: 0x2f7a4a, more(k, x, h, z) {
      k.ball(0.38, 0x1d1d28, x, h + 0.13, z - 0.07, 1.02, 0.85, 1); k.box(0.12, 0.08, 0.6, 0xffffff, x + 0.1, h + 0.4, z - 0.05);
      for (let i = 0; i < 3; i++) k.cone(0.06, 0.4, i % 2 ? 0x3f8fb5 : 0x1d1d28, x - 0.2 - i * 0.08, h + 0.45 - i * 0.07, z - 0.2, -0.5, 0, 0.5 + i * 0.25, 4);
      k.torus(0.13, 0.03, 0xffc23a, x - 0.14, h + 0.03, z + 0.33); k.ball(0.1, 0xffc23a, x, h - 0.42, z + 0.22);
    } },
    quack: { suit: 0x2f4f9a, skin: 0xffffff, beak: true, more(k, x, h, z) {
      k.cone(0.2, 0.42, 0xff8a1f, x, h - 0.05, z + 0.45, Math.PI / 2); k.cyl(0.4, 0.34, 0.16, 0xffffff, x, h + 0.36, z - 0.02); k.cyl(0.36, 0.36, 0.1, 0x22305c, x, h + 0.26, z);
      k.box(0.44, 0.04, 0.2, DARK, x, h + 0.24, z + 0.3); k.ball(0.07, 0xffc23a, x, h + 0.36, z + 0.36); for (const s of [-1, 1]) k.box(0.2, 0.06, 0.3, 0xffc23a, x + s * 0.27, h - 0.24, z);
    } },
    brutus: { suit: 0x6a3a9a, skin: 0xd99a6a, more(k, x, h, z) {
      k.box(0.46, 0.2, 0.36, 0xd99a6a, x, h - 0.16, z + 0.08); k.ball(0.39, STEEL, x, h + 0.16, z - 0.04, 1, 0.75, 1);
      for (const s of [-1, 1]) { k.cone(0.11, 0.42, 0xf5ead0, x + s * 0.42, h + 0.36, z - 0.02, 0, 0, -s * 0.7, 6); k.box(0.08, 0.12, 0.06, 0xffffff, x + s * 0.12, h - 0.06, z + 0.3); }
    } },
    pete: { suit: 0x35353f, more(k, x, h, z) {
      k.ball(0.38, 0xe8743c, x, h + 0.18, z - 0.03, 1, 0.75, 1); k.ball(0.1, 0xffffff, x, h + 0.5, z - 0.03); k.box(0.62, 0.16, 0.2, 0x1d1d28, x, h + 0.03, z + 0.22);
      for (const s of [-1, 1]) k.ball(0.08, 0xffffff, x + s * 0.13, h + 0.04, z + 0.32); for (let i = 0; i < 3; i++) k.box(0.54, 0.07, 0.38, 0xffffff, x, h - 0.6 + i * 0.14, z);
    } },
    chef: { suit: 0xf6f3ea, skin: 0xf2b98c, more(k, x, h, z) {
      k.cyl(0.3, 0.3, 0.24, 0xffffff, x, h + 0.34, z); for (let i = 0; i < 5; i++) k.ball(0.2, 0xffffff, x + Math.sin(i * 1.26) * 0.2, h + 0.56, z + Math.cos(i * 1.26) * 0.2);
      for (const s of [-1, 1]) k.box(0.2, 0.07, 0.07, DARK, x + s * 0.11, h - 0.07, z + 0.33, 0, 0, s * 0.35); k.box(0.36, 0.1, 0.36, 0xe8262f, x, h - 0.3, z);
    } },
    tilda: { suit: 0x5a7a3a, more(k, x, h, z) {
      k.ball(0.42, 0x4a6a35, x, h + 0.17, z - 0.02, 1.05, 0.72, 1.1); k.cone(0.12, 0.06, 0xffd23e, x, h + 0.25, z + 0.42, Math.PI / 2, 0, 0, 5);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.ball(0.1 - i * 0.015, 0xffd76a, x + s * 0.36, h - 0.05 - i * 0.15, z - 0.05);
    } },
    zap: { suit: 0xf2f6fa, more(k, x, h, z) {
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; k.cone(0.13, 0.42, 0xf4f4ff, x + Math.sin(a) * 0.3, h + 0.24 + (i % 2) * 0.1, z - 0.08 + Math.cos(a) * 0.2, Math.cos(a) * 0.9, 0, -Math.sin(a) * 1.1, 5); }
      for (const s of [-1, 1]) { k.cyl(0.14, 0.14, 0.1, 0x8b52d9, x + s * 0.14, h + 0.04, z + 0.32, Math.PI / 2); k.cyl(0.1, 0.1, 0.03, 0xaaf5ff, x + s * 0.14, h + 0.04, z + 0.38, Math.PI / 2); }
      k.box(0.1, 0.3, 0.04, 0x2f8fe8, x, h - 0.5, z + 0.19);
    } },
  };
  let who = 'guy';   // set by buildVehicle, so chassis only say where the seat is
  function driver(k, x, y, z, paint) {
    const f = FACES[who] || FACES.guy, h = y + 0.48;
    k.box(0.5, 0.45, 0.35, f.suit, x, y, z);
    k.ball(0.34, f.skin || SKIN, x, h, z);
    for (const s of [-1, 1]) { k.ball(0.07, DARK, x + s * 0.12, h + 0.02, z + 0.3); k.ball(0.09, f.skin || SKIN, x + s * 0.3, y + 0.05, z + 0.25); }
    if (!f.beak) k.box(0.2, 0.05, 0.05, 0x8a3b2b, x, h - 0.12, z + 0.31);
    f.more(k, x, h, z, paint);
  }
  SS.face = (id, paint = 0xe8433a) => { const k = new Kit(), was = who; who = id; driver(k, 0, 0, 0, paint); who = was; return k.bake(); };
  /* Googly headlights: the face of every vehicle. */
  function eyes(k, half, y, z, r) {
    for (const s of [-1, 1]) {
      k.ball(r, 0xffffff, s * half, y, z, 1, 1, 0.7);
      k.ball(r * 0.45, DARK, s * half - s * r * 0.15, y - r * 0.2, z + r * 0.62);
    }
  }

  /* Each chassis fills the body kit and says where the other parts bolt on.
     Returns { base, top, hoodY, hoodZ, tailY, half, len, panels } */
  const CHASSIS = {
    pickup(k, base, paint) {
      const dark = shade(paint, 0.7);
      k.box(1.9, 0.35, 4.3, DARK, 0, base + 0.1, 0);
      k.box(2.15, 0.6, 1.45, paint, 0, base + 0.55, 1.35);                       // nose
      k.box(2.2, 0.75, 1.3, paint, 0, base + 0.62, 0.02);                        // cab lower
      for (const s of [-1, 1]) {
        k.box(0.14, 0.65, 2, paint, s * 1.03, base + 0.6, -1.42);                // bed sides
        k.box(0.12, 0.8, 0.14, dark, s * 0.92, base + 1.35, 0.58, -0.28);
        k.box(0.12, 0.8, 0.14, dark, s * 0.92, base + 1.35, -0.52);
        k.box(0.55, 0.16, 1.05, dark, s * 1.08, base + 0.45, 1.35);              // fenders
        k.box(0.55, 0.16, 1.05, dark, s * 1.08, base + 0.45, -1.35);
      }
      k.box(2.05, 0.65, 0.16, paint, 0, base + 0.6, -2.4);
      k.box(1.9, 0.12, 1.9, RUST, 0, base + 0.34, -1.4);
      k.box(2.05, 0.16, 1.15, paint, 0, base + 1.8, -0.02);                      // roof
      k.box(1.8, 0.55, 0.06, GLASS, 0, base + 1.12, -0.6);
      k.box(0.5, 0.3, 0.02, RUST, 0.6, base + 0.62, 2.09); k.box(0.03, 0.3, 0.5, RUST, 1.11, base + 0.55, -0.1);
      k.ball(0.14, RUST, -0.6, base + 0.86, 1.6, 1.6, 0.25, 1.2);
      k.box(0.5, 0.35, 0.5, 0xd9b44a, -0.45, base + 0.62, -1.7, 0, 0.3);         // hay bale
      driver(k, 0.45, base + 0.95, -0.05, paint);
      eyes(k, 0.65, base + 0.68, 2.07, 0.26);
      return { base, hoodY: base + 0.87, hoodZ: 1.35, roofY: base + 1.9, roofZ: 0, tailY: base + 0.7, half: 1.12, len: 4.4 };
    },
    cart(k, base, paint) {
      const wire = CHROME, rail = (w, y, z, l) => { k.box(0.1, 0.1, l, wire, -w, y, z); k.box(0.1, 0.1, l, wire, w, y, z); };
      k.box(1.4, 0.14, 2.9, STEEL, 0, base + 0.05, -0.05);
      rail(0.85, base + 0.55, 0.1, 3); rail(1.0, base + 1.45, 0.15, 3.35);
      for (let i = 0; i <= 8; i++) {
        const z = -1.35 + i * 0.37;
        for (const s of [-1, 1]) k.box(0.06, 0.98, 0.06, wire, s * 0.92, base + 1, z, 0, 0, -s * 0.16);
      }
      for (let i = -2; i <= 2; i++) {
        k.box(0.06, 0.98, 0.06, wire, i * 0.38, base + 1, 1.73, 0.14);
        k.box(0.06, 0.98, 0.06, wire, i * 0.38, base + 1, -1.45);
      }
      k.box(2.05, 0.12, 0.12, wire, 0, base + 1.45, 1.82); k.box(1.75, 0.12, 0.12, wire, 0, base + 0.55, 1.6);
      for (const s of [-1, 1]) k.box(0.1, 0.55, 0.1, wire, s * 0.85, base + 1.7, -1.65, -0.45);
      k.cyl(0.12, 0.12, 2, paint, 0, base + 1.95, -1.78, 0, 0, Math.PI / 2);     // handle
      k.box(1.95, 0.45, 0.1, paint, 0, base + 1.2, 1.86, 0.14);                  // nameplate
      k.box(0.7, 0.55, 0.55, 0xe8d9b0, -0.35, base + 0.45, 0.75, 0, 0.3);        // groceries
      k.cyl(0.18, 0.18, 0.55, 0xd8453c, 0.45, base + 0.45, 0.6);
      k.ball(0.25, 0x6fce4a, 0.2, base + 0.38, 1.1); k.box(0.2, 1, 0.2, 0xe0a455, 0.55, base + 0.75, 0.95, 0.5, 0, -0.3);
      driver(k, 0, base + 1.05, -0.65, paint);
      eyes(k, 0.55, base + 1.2, 1.98, 0.3);
      return { base, hoodY: base + 0.7, hoodZ: 1.05, roofY: base + 1.55, roofZ: -1.3, tailY: base + 0.6, half: 1.0, len: 3.8 };
    },
    monster(k, base, paint) {
      const dark = shade(paint, 0.65);
      k.box(1.6, 0.4, 3.9, DARK, 0, base - 0.15, 0);
      for (const s of [-1, 1]) for (const z of [-1.55, 1.55]) {
        k.cyl(0.1, 0.1, 0.9, 0xffd23e, s * 0.85, base - 0.2, z, 0, 0, s * 0.7);
        k.box(0.7, 0.22, 1.45, dark, s * 1.3, base + 0.55, z);
      }
      k.box(2.5, 0.85, 4.5, paint, 0, base + 0.55, 0);
      k.box(2.25, 0.9, 1.9, paint, 0, base + 1.4, -0.35);
      k.box(2.0, 0.55, 0.08, GLASS, 0, base + 1.48, 0.62, -0.18);
      for (const s of [-1, 1]) {
        k.box(0.06, 0.5, 1.2, GLASS, s * 1.14, base + 1.5, -0.35);
        for (let i = 0; i < 3; i++) k.cone(0.22, 0.9 - i * 0.18, i % 2 ? 0xffe14a : 0xff8a1f, s * 1.27, base + 0.5 + i * 0.05, 1.5 - i * 0.55, -Math.PI / 2, 0, 0, 4);
        k.cyl(0.14, 0.14, 1.5, CHROME, s * 0.95, base + 1.75, -1.55);
      }
      k.box(2.25, 0.18, 1.9, dark, 0, base + 1.95, -0.35);
      for (const x of [-0.75, -0.25, 0.25, 0.75]) k.ball(0.14, 0xfff3b0, x, base + 2.14, 0.45);
      driver(k, 0.45, base + 1.2, 0.35, paint);
      eyes(k, 0.75, base + 0.68, 2.24, 0.32);
      for (let x = -3; x <= 3; x++) k.cone(0.09, 0.22, 0xffffff, x * 0.17, base + 0.33, 2.28, Math.PI);
      return { base, hoodY: base + 0.99, hoodZ: 1.45, roofY: base + 2.06, roofZ: -0.55, tailY: base + 0.7, half: 1.27, len: 4.8 };
    },
  };

  const GOLD = 0xffc23a;
  const hull = (k, color, y, sx, sy, sz, z = 0) => k.add(geo('hull', () => new T.CylinderGeometry(1, 0.78, 1, 16)), color, 0, y, z, 0, 0, 0, sx, sy, sz);
  const rim = (k, color, y, sx, sz) => k.add(geo('rim', () => new T.TorusGeometry(1, 0.07, 7, 20)), color, 0, y, 0, Math.PI / 2, 0, 0, sx, sz, 1.4);
  Object.assign(CHASSIS, {
    tub(k, base, paint) {
      k.box(1.2, 0.2, 3.2, DARK, 0, base - 0.05, 0);
      hull(k, paint, base + 0.5, 1.12, 1, 2.05); hull(k, 0xf4f7fa, base + 1.0, 1.06, 0.1, 1.98); rim(k, 0xf4f7fa, base + 1.04, 1.12, 2.05);
      hull(k, 0x5cc8f5, base + 1.05, 0.98, 0.04, 1.88);
      for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.45 + (i % 4) * 0.16; k.ball(0.15 + (i % 3) * 0.06, i % 3 ? 0xffffff : 0xdff4ff, Math.sin(a) * d * 0.9, base + 1.13, Math.cos(a) * d * 1.8); }
      for (const s of [-1, 1]) for (const z of [-1.3, 1.3]) { k.ball(0.2, GOLD, s * 0.85, base + 0.12, z, 1, 1.4, 1); k.ball(0.16, GOLD, s * 1.0, base - 0.12, z + 0.08, 1, 0.7, 1.5); }
      // taps at the front, shower at the back, duck in the middle
      k.cyl(0.09, 0.09, 0.55, CHROME, 0, base + 1.35, 1.75); k.cyl(0.08, 0.08, 0.45, CHROME, 0, base + 1.6, 1.55, Math.PI / 2); for (const s of [-1, 1]) { k.cyl(0.1, 0.1, 0.2, CHROME, s * 0.35, base + 1.22, 1.72); k.box(0.3, 0.07, 0.07, s > 0 ? 0xe8433a : 0x2f8fe8, s * 0.35, base + 1.36, 1.72); }
      k.cyl(0.05, 0.05, 1.7, CHROME, 0.5, base + 1.85, -1.65); k.cyl(0.05, 0.05, 0.55, CHROME, 0.32, base + 2.7, -1.5, Math.PI / 2, 0.6); k.cone(0.26, 0.22, CHROME, 0.18, base + 2.62, -1.2, 0.4);
      k.ball(0.2, 0xffd23e, -0.5, base + 1.2, 0.75, 1, 0.8, 1.2); k.ball(0.13, 0xffd23e, -0.5, base + 1.4, 0.87); k.cone(0.06, 0.12, 0xff8a1f, -0.5, base + 1.38, 1.02, Math.PI / 2);
      driver(k, 0, base + 1.2, -0.4, paint);
      eyes(k, 0.42, base + 0.72, 1.9, 0.28);
      return { base, hoodY: base + 1.05, hoodZ: 1.0, roofY: base + 1.2, roofZ: -1.35, tailY: base + 0.6, half: 1.05, len: 4.2 };
    },
    garbage(k, base, paint) {
      const dark = shade(paint, 0.68);
      k.box(2, 0.4, 5.2, DARK, 0, base + 0.05, 0);
      k.box(2.5, 1.7, 1.35, paint, 0, base + 1.05, 1.9); k.box(2.2, 0.75, 0.08, GLASS, 0, base + 1.42, 2.6); k.box(2.3, 0.16, 1.2, dark, 0, base + 1.96, 1.9);
      for (const s of [-1, 1]) { k.box(0.06, 0.6, 0.75, GLASS, s * 1.26, base + 1.42, 1.95); k.box(0.12, 0.4, 0.2, DARK, s * 1.42, base + 1.35, 2.5); }
      // hopper with ribs, a packed back end and a stink line
      k.box(2.6, 1.95, 3.1, paint, 0, base + 1.25, -0.5); for (let i = 0; i < 5; i++) k.box(2.74, 2.05, 0.14, dark, 0, base + 1.25, 0.85 - i * 0.66);
      k.box(2.2, 1.4, 0.3, 0x201d28, 0, base + 1.1, -2.1); for (let i = 0; i < 6; i++) k.box(0.36, 0.22, 0.1, i % 2 ? DARK : 0xffc928, -0.95 + i * 0.38, base + 0.35, -2.5);
      k.box(2.5, 0.35, 0.75, dark, 0, base + 0.32, -2.15); k.box(2.5, 0.3, 0.8, dark, 0, base + 2.1, -2.1);
      for (const [x, y, z, r, c] of [[-0.6, 0.85, -2.2, 0.42, 0x2f3a2f], [0.35, 0.8, -2.25, 0.46, 0x26262e], [0, 1.4, -2.15, 0.4, 0x2f3a2f], [0.75, 1.35, -2.1, 0.3, 0x3f8f4a], [-0.3, 2.4, -0.3, 0.4, 0x26262e], [0.5, 2.35, -1, 0.36, 0x2f3a2f]]) { k.ball(r, c, x, base + y, z, 1, 0.9, 0.9); k.cone(0.09, 0.2, c, x, base + y + r * 0.95, z); }
      k.box(0.12, 0.7, 0.12, 0xf0dc9a, -0.1, base + 2.55, -1.2, 0.5, 0, 0.6); k.ball(0.12, 0xffe14a, 0.85, base + 2.45, -0.6, 1.8, 0.6, 0.6);
      k.torus(0.42, 0.1, 0xffffff, 1.34, base + 1.35, -0.5, 0, Math.PI / 2); k.torus(0.42, 0.1, 0xffffff, -1.34, base + 1.35, -0.5, 0, Math.PI / 2);
      k.ball(0.17, 0xff8a1f, 0, base + 2.12, 1.9);
      driver(k, 0.5, base + 1.0, 2.0, paint);
      eyes(k, 0.78, base + 0.6, 2.62, 0.3); k.box(1.1, 0.2, 0.08, DARK, 0, base + 0.42, 2.6);
      return { base, hoodY: base + 2.04, hoodZ: 1.85, roofY: base + 2.25, roofZ: 0.2, tailY: base + 0.75, half: 1.3, len: 5.4 };
    },
    sports(k, base, paint) {
      const dark = shade(paint, 0.7);
      k.box(1.85, 0.26, 4.4, DARK, 0, base + 0.02, 0);
      k.box(2.1, 0.46, 2.5, paint, 0, base + 0.34, -0.9); k.box(2.05, 0.4, 1.9, paint, 0, base + 0.3, 1.25, 0.1); k.box(1.95, 0.2, 0.5, paint, 0, base + 0.16, 2.15);
      for (const s of [-1, 1]) {
        k.box(0.5, 0.34, 1.15, paint, s * 0.93, base + 0.5, 1.35); k.box(0.52, 0.42, 1.25, paint, s * 0.93, base + 0.52, -1.35); k.box(0.3, 0.3, 0.8, 0x17151f, s * 1.0, base + 0.42, -0.35);
        k.box(0.22, 0.02, 1.9, 0xffffff, s * 0.2, base + 0.55, 1.2, 0.1); k.box(0.22, 0.02, 1.1, 0xffffff, s * 0.2, base + 0.585, -1.75);
        k.box(0.09, 0.5, 0.2, dark, s * 0.75, base + 0.85, -1.95); k.cyl(0.12, 0.12, 0.3, CHROME, s * 0.35, base + 0.18, -2.25, Math.PI / 2); k.box(0.5, 0.12, 0.05, 0xff3b30, s * 0.72, base + 0.45, -2.16);
      }
      k.box(2.2, 0.1, 0.55, paint, 0, base + 1.12, -2);                          // spoiler
      k.box(1.6, 0.5, 0.06, GLASS, 0, base + 0.78, 0.35, -0.75); k.box(1.5, 0.3, 0.9, 0x2a2230, 0, base + 0.55, -0.35); k.torus(0.2, 0.04, DARK, 0.35, base + 0.82, 0.12, -0.5);
      driver(k, 0.35, base + 0.68, -0.4, paint); k.box(0.14, 0.05, 0.7, 0xf6d76a, 0.1, base + 1.05, -0.95, 0.15, 0.3);
      eyes(k, 0.62, base + 0.46, 2.12, 0.23);
      return { base, hoodY: base + 0.52, hoodZ: 1.25, roofY: base + 0.62, roofZ: -1.15, tailY: base + 0.4, half: 1.08, len: 4.5 };
    },
    dozer(k, base, paint) {
      const dark = shade(paint, 0.65);
      k.box(1.9, 0.5, 4, DARK, 0, base, -0.2);
      k.box(1.7, 0.85, 1.9, paint, 0, base + 0.7, 0.7); for (let i = 0; i < 4; i++) k.box(1.76, 0.07, 0.9, dark, 0, base + 0.45 + i * 0.18, 1.0);
      k.box(2.3, 0.6, 1.9, paint, 0, base + 0.5, -1.15); k.box(2.1, 0.3, 0.6, 0x3a3340, 0, base + 0.95, -1.75);
      for (const s of [-1, 1]) for (const z of [-0.35, -1.9]) k.box(0.13, 1.6, 0.13, DARK, s * 0.95, base + 1.5, z);
      k.box(2.25, 0.16, 1.9, paint, 0, base + 2.3, -1.1); k.ball(0.17, 0xff8a1f, 0.7, base + 2.48, -1.1);
      k.cyl(0.13, 0.13, 1.1, STEEL, -0.5, base + 1.6, 0.9); k.cyl(0.17, 0.13, 0.18, DARK, -0.5, base + 2.2, 0.9);
      // the blade: three tilted plates with teeth and warning stripes
      for (const [y, z, rx] of [[0.12, 2.32, 0.35], [0.62, 2.24, 0], [1.1, 2.33, -0.35]]) k.box(3, 0.56, 0.16, y > 1 ? 0xffc928 : CHROME, 0, base + y, z, rx);
      for (let i = 0; i < 7; i++) { k.box(0.26, 0.2, 0.3, STEEL, -1.29 + i * 0.43, base - 0.16, 2.45); if (i % 2) k.box(0.3, 0.42, 0.18, DARK, -1.29 + i * 0.43, base + 1.12, 2.34, -0.35, 0, 0.35); }
      for (const s of [-1, 1]) k.box(0.2, 0.24, 1.7, dark, s * 1.05, base + 0.35, 1.45);
      driver(k, 0.2, base + 1.15, -1.05, paint);
      eyes(k, 0.45, base + 1.3, 1.62, 0.3); for (const s of [-1, 1]) k.box(0.5, 0.12, 0.14, DARK, s * 0.45, base + 1.58, 1.72, 0, 0, s * 0.35);
      return { base, hoodY: base + 1.13, hoodZ: 0.55, roofY: base + 2.38, roofZ: -1.1, tailY: base + 0.65, half: 1.15, len: 4.8 };
    },
    /* The other bosses are drawn at half size too. */
    compactor(k, base, paint) {
      const dark = shade(paint, 0.66), MAW = 0x1a1420;
      k.box(2.2, 0.6, 5, DARK, 0, base + 0.05, 0);
      k.box(2.9, 2.4, 3.3, paint, 0, base + 1.55, -0.75); for (let i = 0; i < 4; i++) k.box(3.02, 2.46, 0.16, dark, 0, base + 1.55, 0.5 - i * 0.82);
      // the mouth: jaws, teeth and a row of warning stripes
      k.box(2.5, 1.5, 0.5, MAW, 0, base + 1.25, 1.0); k.box(3, 0.6, 1.7, paint, 0, base + 0.3, 1.75); k.box(3, 0.7, 1.7, paint, 0, base + 2.45, 1.75);
      for (const s of [-1, 1]) k.box(0.3, 1.7, 1.3, dark, s * 1.35, base + 1.35, 1.5);
      for (let i = 0; i < 6; i++) { k.cone(0.2, 0.55, 0xffffff, -1.1 + i * 0.44, base + 0.85, 2.4, 0, 0, 0, 4); k.cone(0.2, 0.55, 0xffffff, -1.1 + i * 0.44, base + 1.85, 2.4, Math.PI, 0, 0, 4); k.box(0.28, 0.4, 0.06, i % 2 ? DARK : 0xffffff, -1.25 + i * 0.5, base + 0.28, 2.62, 0, 0, 0.4); }
      k.box(1.3, 0.12, 1.2, 0xe8536a, 0, base + 0.68, 1.75);
      eyes(k, 0.75, base + 3.05, 2.1, 0.48); for (const s of [-1, 1]) k.box(0.95, 0.2, 0.3, DARK, s * 0.75, base + 3.5, 2.3, 0, 0, s * 0.3);
      for (const s of [-1, 1]) { k.cyl(0.22, 0.22, 1.5, STEEL, s * 0.95, base + 3.3, -1.7); k.cyl(0.3, 0.22, 0.25, DARK, s * 0.95, base + 4.05, -1.7); k.cyl(0.16, 0.16, 2.6, CHROME, s * 1.55, base + 2.3, 0.3, Math.PI / 2); }
      for (const [x, z, c] of [[-0.6, -0.6, 0x3f8fb5], [0.4, -0.3, 0xc4603a], [0, -1.3, 0x5d9b58]]) k.box(0.8, 0.6, 0.8, c, x, base + 2.95, z, 0, x, 0);
      k.box(1.7, 1.7, 0.3, DARK, 0, base + 1.3, -2.45);
      return { base, hoodY: base + 2.6, hoodZ: 1.4, roofY: base + 3.6, roofZ: -0.5, tailY: base + 0.75, half: 1.45, len: 5.2 };
    },
    sergeant(k, base, paint) {
      const dark = shade(paint, 0.62), tan = 0xb7a56a;
      k.box(2.6, 0.95, 4.2, paint, 0, base + 0.55, -0.3); k.box(2.3, 0.5, 1.2, dark, 0, base + 0.6, 1.9);
      for (const [x, z] of [[-0.9, 0.9], [0.8, -0.6], [-0.7, -1.8]]) k.box(0.9, 0.98, 0.7, tan, x, base + 0.57, z);
      k.cyl(1.05, 1.25, 0.95, paint, 0, base + 1.45, -0.5, 0, 0, 0, 12);
      // helmet, star, scowl and a proper moustache
      k.ball(1.2, dark, 0, base + 2.35, -0.55, 1.05, 0.72, 1.1); k.cyl(1.35, 1.35, 0.14, dark, 0, base + 2.1, -0.5, 0, 0, 0, 14); k.cone(0.34, 0.12, 0xffd23e, 0, base + 2.6, 0.62, 1.2, 0, 0, 5);
      eyes(k, 0.5, base + 1.68, 0.55, 0.34); for (const s of [-1, 1]) { k.box(0.7, 0.18, 0.2, DARK, s * 0.48, base + 2.0, 0.72, 0, 0, s * 0.4); k.box(0.75, 0.24, 0.3, 0x5a3a22, s * 0.38, base + 1.22, 0.75, 0, 0, s * 0.3); k.cone(0.12, 0.4, 0x5a3a22, s * 0.85, base + 1.18, 0.75, 0, 0, -s * 1.1, 5); }
      for (const s of [-1, 1]) { k.box(0.5, 0.5, 1.5, dark, s * 1.35, base + 1.35, -0.7); for (const y of [0.18, -0.12]) k.cyl(0.11, 0.11, 0.2, 0xe8433a, s * 1.35, base + 1.38 + y, 0.1, Math.PI / 2); }
      k.cyl(0.05, 0.05, 1.9, STEEL, -0.8, base + 3.1, -1.3, -0.2); k.box(0.6, 0.36, 0.04, 0xe8433a, -0.5, base + 3.85, -1.5);
      k.cyl(1.0, 1.1, 0.4, STEEL, 0, base + 0.7, 2.45, Math.PI / 2);
      k.box(2, 0.7, 0.3, DARK, 0, base + 0.7, -2.45);
      return { base, hoodY: base + 1.0, hoodZ: 1.2, roofY: base + 3.0, roofZ: -0.5, tailY: base + 0.75, half: 1.35, len: 4.9, drill: [0, base + 0.7, 2.65] };
    },
    junkking(k, base, paint) {
      const dark = shade(paint, 0.65), RED = 0xb3202f;
      k.box(2, 0.5, 4.2, DARK, 0, base - 0.1, 0); k.box(2.8, 0.75, 4.5, paint, 0, base + 0.5, 0);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.ball(0.13, i % 2 ? GOLD : 0xffffff, s * 1.43, base + 0.75, -1.9 + i * 0.48);
      const J = [0xc4603a, 0x3f8fb5, 0xd9a13b, 0x5d9b58, 0xb34a4a, 0xeef2f4];
      for (let i = 0; i < 20; i++) { const a = i * 2.4; k.box(0.5 + (i % 3) * 0.25, 0.4, 0.5 + (i % 4) * 0.15, J[i % 6], Math.sin(a) * 0.9, base + 1.05 + (i % 4) * 0.16, Math.cos(a) * 1.35, i, i * 0.7, 0); }
      // red carpet hood, throne, and the King himself
      k.box(0.9, 0.06, 1.6, RED, 0, base + 0.92, 1.45); k.box(1.7, 0.4, 1.3, RED, 0, base + 1.7, -0.95); k.box(1.8, 2.5, 0.35, GOLD, 0, base + 2.6, -1.65); k.box(1.4, 2.1, 0.1, RED, 0, base + 2.6, -1.44);
      for (const s of [-1, 1]) { k.box(0.28, 0.75, 1.3, GOLD, s * 0.95, base + 2.0, -0.95); k.ball(0.26, 0xff6fb5, s * 0.9, base + 3.95, -1.65); }
      k.ball(0.85, paint, 0, base + 2.45, -0.85, 1, 1.05, 0.85); k.torus(0.55, 0.2, 0xffffff, 0, base + 3.05, -0.8, Math.PI / 2); k.ball(0.62, SKIN, 0, base + 3.5, -0.75);
      k.ball(0.5, 0xe8743c, 0, base + 3.15, -0.45, 1.1, 0.75, 0.7); k.ball(0.15, 0xff8f7a, 0, base + 3.45, -0.12); eyes(k, 0.22, base + 3.65, -0.28, 0.17);
      k.cyl(0.55, 0.48, 0.32, GOLD, 0, base + 4.08, -0.75); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; k.cone(0.14, 0.42, GOLD, Math.sin(a) * 0.46, base + 4.42, -0.75 + Math.cos(a) * 0.46, 0, 0, 0, 4); k.ball(0.08, i % 2 ? 0xe8433a : 0x2f8fe8, Math.sin(a) * 0.54, base + 4.08, -0.75 + Math.cos(a) * 0.54); }
      // his hammer: a fridge on a pole
      k.cyl(0.11, 0.11, 2.6, 0x8a5a2e, 1.35, base + 2.4, 0.75, 1.05); k.box(0.95, 1.0, 1.6, 0xeef2f4, 1.35, base + 3.1, 1.95, 1.05); k.box(1, 0.08, 1.64, STEEL, 1.35, base + 3.1, 1.95, 1.05);
      eyes(k, 0.75, base + 0.62, 2.28, 0.36); for (let x = -3; x <= 3; x++) k.box(0.2, 0.22, 0.1, x % 2 ? 0xffffff : GOLD, x * 0.24, base + 0.2, 2.3);
      for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) k.box(0.75, 0.22, 1.7, dark, s * 1.42, base + 0.72, z);
      return { base, hoodY: base + 1.0, hoodZ: 1.4, roofY: base + 4.2, roofZ: -0.75, tailY: base + 0.75, half: 1.4, len: 4.8 };
    },
  });

  /* Big Betty, drawn at half size and scaled up. */
  CHASSIS.betty = (k, base, paint) => {
    const TEAL = 0x2fc4c0, LIP = 0xd6203f, dark = shade(paint, 0.72);
    k.box(1.7, 0.45, 4, DARK, 0, base - 0.15, 0);
    for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) {
      k.box(0.75, 0.24, 1.75, TEAL, s * 1.35, base + 0.72, z);
      for (let i = 0; i < 3; i++) k.torus(0.2, 0.06, 0xffd23e, s * 0.95, base - 0.35 + i * 0.16, z, Math.PI / 2);
    }
    k.box(2.6, 0.95, 4.5, paint, 0, base + 0.62, 0);
    k.box(2.3, 0.95, 1.9, paint, 0, base + 1.55, -0.45);
    k.box(2.05, 0.6, 0.08, GLASS, 0, base + 1.62, 0.53, -0.18);
    k.box(2.4, 0.2, 2.05, TEAL, 0, base + 2.1, -0.45);
    // polka dots
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.cyl(0.15, 0.15, 0.05, 0xffffff, s * 1.31, base + 0.35 + (i % 2) * 0.6, -1.95 + i * 0.48, 0, 0, Math.PI / 2, 8);
    // big hair bow
    for (const s of [-1, 1]) k.cone(0.5, 0.95, LIP, s * 0.52, base + 2.62, -0.45, 0, 0, s * Math.PI / 2, 6);
    k.ball(0.27, 0xff6a80, 0, base + 2.62, -0.45);
    // smokestacks
    for (const s of [-1, 1]) { k.cyl(0.19, 0.19, 1.9, CHROME, s * 1.02, base + 2, -1.65); k.cyl(0.25, 0.19, 0.25, DARK, s * 1.02, base + 3, -1.65); }
    // eyes, lashes and a lipstick smile
    eyes(k, 0.72, base + 0.92, 2.24, 0.42);
    for (const s of [-1, 1]) {
      k.ball(0.45, 0x8b52d9, s * 0.72, base + 1.12, 2.2, 1, 0.55, 0.72);
      for (let i = -1; i <= 1; i++) k.box(0.07, 0.42, 0.07, DARK, s * 0.72 + i * 0.26, base + 1.5, 2.36, 0.4, 0, -i * 0.45);
    }
    k.torus(0.52, 0.17, LIP, 0, base + 0.3, 2.3); k.box(0.8, 0.22, 0.12, 0xffffff, 0, base + 0.34, 2.32);
    for (const s of [-1, 1]) k.cyl(0.2, 0.2, 0.05, 0xff9cc9, s * 1.12, base + 0.45, 2.27, Math.PI / 2);
    // frame around the fuel tank
    k.box(2, 0.2, 0.8, DARK, 0, base + 0.12, -2.55);
    for (const s of [-1, 1]) k.box(0.14, 1, 0.7, DARK, s * 0.92, base + 0.6, -2.5);
    return { base, hoodY: base + 1.1, hoodZ: 1.25, roofY: base + 2.2, roofZ: -0.5, tailY: base + 0.75, half: 1.32, len: 4.8 };
  };

  const ENGINE = {
    stock(k, a) { k.cyl(0.13, 0.13, 0.7, STEEL, -0.6, a.base + 0.25, -a.len / 2 - 0.05, Math.PI / 2); },
    mower(k, a) {
      const y = a.hoodY, z = a.hoodZ;
      k.box(0.65, 0.35, 0.6, 0x3fae4a, -0.1, y + 0.2, z); k.cyl(0.22, 0.26, 0.2, DARK, -0.1, y + 0.47, z);
      k.box(0.3, 0.06, 0.06, 0xffd23e, 0.3, y + 0.5, z); k.cyl(0.07, 0.07, 0.45, STEEL, -0.55, y + 0.3, z, 0, 0, 0.6);
    },
    bigblock(k, a) {
      const y = a.hoodY, z = a.hoodZ;
      k.box(0.95, 0.45, 1, CHROME, 0, y + 0.18, z); k.box(0.7, 0.3, 0.75, STEEL, 0, y + 0.52, z);
      for (const s of [-1, 0, 1]) k.cyl(0.16, 0.13, 0.25, 0xe8433a, s * 0.24, y + 0.8, z + 0.05);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.cyl(0.08, 0.08, 0.6, CHROME, s * 0.68, y + 0.2 + i * 0.02, z - 0.3 + i * 0.3, 0, 0, s * 1.05);
    },
    hamster(k, a) {
      const y = a.hoodY + 0.55, z = a.hoodZ;
      k.torus(0.52, 0.07, CHROME, 0, y, z, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++) k.box(0.05, 1, 0.05, STEEL, 0, y, z, i * Math.PI / 6);
      k.ball(0.22, 0xe09a4a, 0, y - 0.26, z, 1, 0.9, 1.2); k.ball(0.15, 0xe09a4a, 0, y - 0.14, z + 0.27);
      k.ball(0.045, DARK, 0.07, y - 0.1, z + 0.4); k.ball(0.045, DARK, -0.07, y - 0.1, z + 0.4);
      k.ball(0.06, 0xffb0b0, 0.11, y, z + 0.24); k.ball(0.06, 0xffb0b0, -0.11, y, z + 0.24);
      for (const s of [-1, 1]) k.box(0.1, 0.6, 0.1, RUST, s * 0.12, y - 0.45, z);
    },
    jet(k, a) {
      const y = a.hoodY, z = a.hoodZ;
      k.box(1.05, 0.55, 0.85, CHROME, 0, y + 0.28, z);
      for (const s of [-1, 1]) {
        k.box(0.32, 0.42, 0.6, 0xd99a4e, s * 0.24, y + 0.68, z, 0, 0, s * 0.08);
        k.box(0.22, 0.3, 0.62, 0xffdf9e, s * 0.24, y + 0.7, z, 0, 0, s * 0.08);
        k.cyl(0.32, 0.22, 1, STEEL, s * 0.72, a.tailY + 0.35, -a.len / 2 - 0.05, Math.PI / 2);
        k.cyl(0.2, 0.2, 0.06, 0xff7a1a, s * 0.72, a.tailY + 0.35, -a.len / 2 - 0.55, Math.PI / 2);
      }
      k.box(0.14, 0.3, 0.2, DARK, 0.6, y + 0.3, z);
    },
  };

  const ARMOR = {
    none() {},
    bubble(k, a) {
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++)
        k.ball(0.2, j ? 0xcdefff : 0xe9faff, s * (a.half + 0.06), a.base + 0.4 + j * 0.34, -a.len / 2 + 0.6 + i * (a.len - 1.2) / 6 + j * 0.15, 0.55, 1, 1);
    },
    spikes(k, a) {
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const z = -a.len / 2 + 0.6 + i * (a.len - 1.2) / 4;
        k.box(0.14, 0.34, 0.5, DARK, s * (a.half + 0.05), a.base + 0.55, z);
        k.cone(0.17, 0.65, CHROME, s * (a.half + 0.42), a.base + 0.55, z, 0, 0, -s * Math.PI / 2);
      }
    },
    plate(k, a) {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        const z = (i - 1) * (a.len / 3.2);
        k.box(0.18, 0.72, a.len / 3.5, STEEL, s * (a.half + 0.1), a.base + 0.55, z, 0, 0, s * 0.06);
        for (const dy of [0.3, 0.8]) for (const dz of [-0.35, 0.35]) k.ball(0.07, DARK, s * (a.half + 0.2), a.base + dy, z + dz);
      }
      k.box(a.half * 2, 0.6, 0.16, STEEL, 0, a.base + 0.6, -a.len / 2 - 0.1);
    },
    vault(k, a) {
      for (const s of [-1, 1]) {
        k.box(0.32, 1.15, a.len * 0.72, 0x6c7688, s * (a.half + 0.16), a.base + 0.72, -0.05);
        k.torus(0.38, 0.07, 0xffc23a, s * (a.half + 0.38), a.base + 0.75, 0, 0, Math.PI / 2);
        for (let i = 0; i < 3; i++) k.box(0.06, 0.75, 0.07, 0xffc23a, s * (a.half + 0.37), a.base + 0.75, 0, i * Math.PI / 3);
        for (const z of [-a.len * 0.3, a.len * 0.3]) for (const dy of [0.3, 1.15]) k.ball(0.1, 0xffc23a, s * (a.half + 0.33), a.base + dy, z);
      }
      k.box(a.half * 2.1, 1, 0.24, 0x6c7688, 0, a.base + 0.65, -a.len / 2 - 0.15);
    },
  };

  const ABILITY = {
    turbo(k, a) {
      for (const s of [-1, 1]) {
        k.cyl(0.23, 0.23, 1, 0x2f8fe8, s * 0.48, a.tailY + 0.25, -a.len / 2 + 0.35, Math.PI / 2);
        k.cone(0.23, 0.3, CHROME, s * 0.48, a.tailY + 0.25, -a.len / 2 + 0.98, Math.PI / 2);
        k.cyl(0.24, 0.16, 0.22, DARK, s * 0.48, a.tailY + 0.25, -a.len / 2 - 0.24, Math.PI / 2);
      }
    },
    hop(k, a) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) k.torus(0.2, 0.05, 0xff6fb5, s * (a.half - 0.05), a.base + 0.1 + i * 0.13, -a.len / 2 + 0.25, Math.PI / 2);
        k.cyl(0.28, 0.32, 0.14, DARK, s * (a.half - 0.05), a.base - 0.02, -a.len / 2 + 0.25);
      }
    },
    horn(k, a) {
      const y = a.roofY + 0.25;
      k.cyl(0.11, 0.11, 0.8, 0xffc23a, 0, y, a.roofZ - 0.1, Math.PI / 2); k.cyl(0.46, 0.12, 0.6, 0xffc23a, 0, y, a.roofZ + 0.55, Math.PI / 2);
      k.cyl(0.36, 0.36, 0.04, 0x8a5a10, 0, y, a.roofZ + 0.86, Math.PI / 2); k.ball(0.25, 0xe8433a, 0, y, a.roofZ - 0.6);
      k.box(0.12, 0.3, 0.12, DARK, 0, a.roofY + 0.08, a.roofZ);
    },
    quake(k, a) {
      const y = a.roofY;
      k.box(0.6, 0.75, 0.5, 0xd6203f, 0, y + 0.55, a.roofZ - 0.2); k.box(0.6, 0.38, 1.05, 0xd6203f, 0, y + 0.3, a.roofZ + 0.1);
      k.box(0.7, 0.14, 1.15, DARK, 0, y + 0.08, a.roofZ + 0.1); k.box(0.68, 0.14, 0.58, 0xffffff, 0, y + 0.95, a.roofZ - 0.2);
    },
    zap(k, a) {
      const y = a.roofY;
      k.box(0.9, 0.5, 0.6, 0x2b2d36, 0, y + 0.28, a.roofZ); k.box(0.92, 0.14, 0.62, 0xffd23e, 0, y + 0.36, a.roofZ);
      for (const s of [-1, 1]) { k.cyl(0.1, 0.1, 0.16, CHROME, s * 0.28, y + 0.6, a.roofZ); for (let i = 0; i < 4; i++) k.torus(0.15 - i * 0.02, 0.035, s > 0 ? 0xe8433a : 0x2f8fe8, s * 0.28, y + 0.7 + i * 0.12, a.roofZ, Math.PI / 2); k.ball(0.12, 0xaaf5ff, s * 0.28, y + 1.22, a.roofZ); }
    },
    vac(k, a) {
      const y = a.roofY;
      k.box(0.95, 0.55, 0.95, 0xffc928, 0, y + 0.3, a.roofZ); k.box(0.97, 0.12, 0.97, DARK, 0, y + 0.2, a.roofZ);
      k.cyl(0.6, 0.2, 0.5, STEEL, 0, y + 0.82, a.roofZ); k.cyl(0.5, 0.5, 0.05, 0x1a1420, 0, y + 1.06, a.roofZ); for (let i = 0; i < 6; i++) k.cone(0.09, 0.24, 0xffffff, Math.sin(i * 1.05) * 0.46, y + 1.15, a.roofZ + Math.cos(i * 1.05) * 0.46, 0, 0, 0, 4);
    },
    dig(k, a) {
      const y = a.roofY + 0.4, z = a.roofZ;
      k.box(0.5, 0.45, 0.7, 0x4fbf46, 0, y - 0.1, z - 0.4); for (let i = 0; i < 4; i++) { k.cyl(0.36 - i * 0.08, 0.42 - i * 0.08, 0.26, i % 2 ? STEEL : CHROME, 0, y, z + 0.1 + i * 0.25, Math.PI / 2, i * 0.4, 0, 7); }
      k.cone(0.12, 0.3, CHROME, 0, y, z + 1.1, Math.PI / 2);
    },
    decree(k, a) {
      const y = a.roofY;
      k.box(0.85, 0.2, 0.85, 0xb3202f, 0, y + 0.12, a.roofZ); k.cyl(0.42, 0.36, 0.26, GOLD, 0, y + 0.38, a.roofZ);
      for (let i = 0; i < 6; i++) { const t = i * 1.05; k.cone(0.11, 0.34, GOLD, Math.sin(t) * 0.34, y + 0.66, a.roofZ + Math.cos(t) * 0.34, 0, 0, 0, 4); k.ball(0.07, i % 2 ? 0xe8433a : 0x2f8fe8, Math.sin(t) * 0.42, y + 0.38, a.roofZ + Math.cos(t) * 0.42); }
    },
    shield(k, a) {
      const y = a.roofY;
      k.cyl(0.2, 0.3, 0.3, 0x8b52d9, 0, y + 0.12, a.roofZ); k.torus(0.36, 0.06, 0x66e0ff, 0, y + 0.68, a.roofZ);
      k.cyl(0.05, 0.05, 0.3, CHROME, 0, y + 0.34, a.roofZ); k.ball(0.14, 0xd6f7ff, 0.32, y + 1.05, a.roofZ); k.ball(0.09, 0xd6f7ff, -0.22, y + 1.2, a.roofZ);
    },
  };

  /* Weapons are separate groups so they can animate. dir is +1 front, -1 rear. */
  function weapon(id, a, dir, paint) {
    if (id === 'none') return null;
    const g = new T.Group(), k = new Kit(), z = dir * (a.len / 2), y = a.base + 0.35;
    const out = { group: g, type: id, spin: null, punch: null };
    if (id === 'cannon') {
      const cy = dir > 0 ? a.hoodY + 0.45 : a.tailY + 0.75, cz = dir > 0 ? a.hoodZ + 0.35 : -a.len / 2 + 0.55;
      for (const s of [-1, 1]) {
        const x = s * (dir > 0 ? 0.78 : 0.3);
        k.cyl(0.24, 0.24, 1.3, 0x4fbf46, x, cy, cz + dir * 0.15, Math.PI / 2);
        k.cyl(0.29, 0.29, 0.18, DARK, x, cy, cz + dir * 0.82, Math.PI / 2);
        k.ball(0.19, 0xd8f23a, x, cy, cz + dir * 0.9);
        k.box(0.14, 0.45, 0.14, DARK, x, cy - 0.32, cz);
      }
      for (let i = 0; i < 3; i++) k.ball(0.18, 0xd8f23a, (i - 1) * 0.2, cy + 0.2 + (i === 1 ? 0.22 : 0), cz - dir * 0.5);
    } else if (id === 'glove') {
      k.box(0.8, 0.45, 0.6, DARK, 0, y + 0.1, z + dir * 0.1);
      const fist = new Kit();
      for (let i = 0; i < 4; i++) fist.box(0.18, 0.42 - i % 2 * 0.2, 0.14, 0xffd23e, 0, 0, i * 0.15, 0, 0, i * 0.8);
      fist.ball(0.55, 0xe8262f, 0, 0.05, 0.9, 1.05, 0.95, 1.1); fist.ball(0.24, 0xe8262f, 0.45, -0.12, 0.85);
      fist.cyl(0.34, 0.34, 0.25, 0xffffff, 0, 0, 0.45, Math.PI / 2);
      const m = fist.bake(); m.position.set(0, y + 0.1, z + dir * 0.25); m.rotation.y = dir > 0 ? 0 : Math.PI;
      g.add(m); out.punch = m; out.punchHome = m.position.z; out.dir = dir;
    } else if (id === 'spinner') {
      for (const s of [-1, 1]) k.box(0.18, 0.18, 0.9, STEEL, s * 0.55, y, z + dir * 0.2);
      const drum = new Kit();
      drum.cyl(0.3, 0.3, a.half * 2.15, 0xffc928, 0, 0, 0, 0, 0, Math.PI / 2);
      for (let i = 0; i < 12; i++) {
        const x = -a.half + 0.2 + (i % 6) * (a.half * 2 - 0.4) / 5, t = i * 2.1;
        drum.cone(0.17, 0.5, i % 2 ? CHROME : 0xe8433a, x, Math.cos(t) * 0.45, Math.sin(t) * 0.45, t, 0, 0, 4);
      }
      for (const s of [-1, 1]) drum.cyl(0.5, 0.5, 0.14, DARK, s * a.half * 1.1, 0, 0, 0, 0, Math.PI / 2, 8);
      const m = drum.bake(); m.position.set(0, y, z + dir * 0.65); g.add(m); out.spin = m;
    } else if (id === 'magnet') {
      const zz = z + dir * 0.3;
      k.box(2, 0.42, 0.34, 0xe8433a, 0, y, zz);
      for (const s of [-1, 1]) {
        k.box(0.42, 0.42, 0.65, 0xe8433a, s * 0.8, y, zz + dir * 0.45);
        k.box(0.43, 0.43, 0.26, CHROME, s * 0.8, y, zz + dir * 0.9);
      }
      const ring = new Kit(); ring.torus(0.8, 0.07, 0x66e0ff, 0, 0, 0);
      const m = ring.bake(); m.position.set(0, y, zz + dir * 1.2); m.visible = false; g.add(m); out.ring = m;
    } else if (id === 'saw') {
      for (const s of [-1, 1]) k.box(0.12, 0.16, 1.1, STEEL, s * 0.22, y + 0.15, z + dir * 0.25);
      k.box(0.7, 0.4, 0.4, 0xb34a4a, 0, y + 0.1, z);
      const disc = new Kit();
      disc.cyl(0.72, 0.72, 0.1, 0xd9943a, 0, 0, 0, 0, 0, Math.PI / 2, 14); disc.cyl(0.6, 0.6, 0.14, 0xffd76a, 0, 0, 0, 0, 0, Math.PI / 2, 14);
      for (let i = 0; i < 12; i++) { const t = i / 12 * 6.28; disc.cone(0.12, 0.3, CHROME, 0, Math.cos(t) * 0.82, Math.sin(t) * 0.82, t, 0, 0, 4); if (i % 2) disc.cyl(0.12, 0.12, 0.17, 0xd6303a, 0, Math.cos(t) * 0.36, Math.sin(t) * 0.36, 0, 0, Math.PI / 2, 8); }
      const m = disc.bake(); m.position.set(0, y + 0.25, z + dir * 0.75); g.add(m); out.spin = m;
    } else if (id === 'flame') {
      const cy = a.hoodY + 0.5, cz = a.hoodZ + 0.1;
      k.cyl(0.32, 0.32, 0.95, 0xd6303a, 0.55, cy, cz, Math.PI / 2); k.cyl(0.34, 0.34, 0.34, 0xfff2d0, 0.55, cy, cz, Math.PI / 2); k.cyl(0.1, 0.3, 0.35, 0xd6303a, 0.55, cy, cz + 0.62, Math.PI / 2); k.cyl(0.11, 0.11, 0.22, 0x3f8f4a, 0.55, cy, cz + 0.88, Math.PI / 2);
      k.cone(0.12, 0.34, 0xffb52b, 0.55, cy + 0.36, cz, 0, 0, 0, 5); k.box(0.16, 0.5, 0.16, DARK, 0.55, cy - 0.35, cz);
      k.cyl(0.12, 0.12, 1.2, STEEL, 0, y + 0.1, z - 0.1, Math.PI / 2); k.cyl(0.3, 0.14, 0.45, DARK, 0, y + 0.1, z + 0.55, Math.PI / 2); k.ball(0.14, 0xff8a1f, 0, y + 0.1, z + 0.78);
    } else if (id === 'rocket') {
      const cy = a.hoodY + 0.5, cz = a.hoodZ;
      k.box(1.1, 0.16, 1, 0x8a5a2e, 0, cy - 0.32, cz); k.box(0.16, 0.4, 0.16, DARK, 0, cy - 0.5, cz);
      for (const [s, c] of [[-1, 0x2f8fe8], [0, 0xe8433a], [1, 0x8b52d9]]) {
        k.cyl(0.17, 0.17, 1, c, s * 0.38, cy, cz, Math.PI / 2 - 0.12); k.cyl(0.18, 0.18, 0.16, 0xffffff, s * 0.38, cy, cz + 0.05, Math.PI / 2 - 0.12); k.cone(0.22, 0.42, 0xffd23e, s * 0.38, cy + 0.09, cz + 0.7, Math.PI / 2 - 0.12);
        k.box(0.05, 0.05, 1.1, 0xe2d2b0, s * 0.38 + 0.16, cy - 0.12, cz - 0.4);
      }
    } else if (id === 'mine') {
      const ty = a.tailY + 0.1, tz = -a.len / 2 - 0.2;
      k.box(1.2, 0.12, 0.8, DARK, 0, ty - 0.2, tz); for (let i = 0; i < 3; i++) { k.ball(0.45, i % 2 ? 0xff9cc9 : 0xe8536a, 0, ty + i * 0.3, tz, 1.1, 0.4, 1); k.box(0.24, 0.1, 0.32, 0xb33a55, 0, ty + i * 0.3, tz - 0.5); }
      for (const s of [-1, 1]) k.box(0.08, 0.95, 0.08, STEEL, s * 0.55, ty + 0.25, tz);
    } else if (id === 'bees') {
      const ty = a.tailY + 0.55, tz = -a.len / 2 - 0.05;
      for (let i = 0; i < 5; i++) k.ball([0.34, 0.48, 0.52, 0.44, 0.26][i], i % 2 ? 0xe0a030 : 0xffc64a, 0, ty - 0.36 + i * 0.24, tz, 1, 0.45, 1);
      k.ball(0.15, 0x3a2412, 0, ty - 0.02, tz - 0.45); k.box(0.7, 0.12, 0.5, 0x8a5a2e, 0, ty - 0.55, tz);
      for (const [x, yy, zz] of [[0.6, 0.3, -0.3], [-0.55, 0.55, -0.35], [0.2, 0.95, -0.2]]) { k.ball(0.1, 0xffd23e, x, ty + yy, tz + zz, 1, 1, 1.4); k.ball(0.08, 0xffffff, x, ty + yy + 0.12, tz + zz, 1.6, 0.4, 0.8); }
    } else if (id === 'oil') {
      const ty = a.tailY + 0.3, tz = -a.len / 2 - 0.15;
      k.cyl(0.48, 0.48, 1, 0x2b2d36, 0, ty, tz, 0, 0, Math.PI / 2);
      for (const s of [-1, 1]) k.cyl(0.5, 0.5, 0.1, 0xffc928, s * 0.33, ty, tz, 0, 0, Math.PI / 2);
      k.cyl(0.14, 0.1, 0.5, DARK, 0, ty - 0.45, tz - 0.3, 0.9);
      k.ball(0.11, 0x15121c, 0, ty - 0.72, tz - 0.5, 1, 1.4, 1);
    }
    if (k.pos.length) g.add(k.bake());
    return out;
  }

  function wheel(p, giant) {
    const k = new Kit(), r = p.wr, w = p.ww;
    k.cyl(r, r, w, RUBBER, 0, 0, 0, 0, 0, Math.PI / 2, 12);
    k.cyl(r * 0.55, r * 0.55, w + 0.04, giant ? 0xffc928 : CHROME, 0, 0, 0, 0, 0, Math.PI / 2, 8);
    k.box(w + 0.08, r * 0.9, r * 0.16, DARK, 0, 0, 0); k.box(w + 0.08, r * 0.16, r * 0.9, DARK, 0, 0, 0);
    if (giant) for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; k.box(w * 1.05, 0.16, 0.3, RUBBER, 0, Math.cos(t) * r, Math.sin(t) * r, t); }
    return k.bake();
  }

  /* One part on its own, for the pictures on buttons and garage cards. */
  SS.partModel = (slot, id) => {
    const a = { base: 0.6, hoodY: 1.4, hoodZ: 1.1, roofY: 1, roofZ: 0, tailY: 1, half: 1, len: 4 }, k = new Kit(), g = new T.Group();
    if (slot === 'driver') return SS.face(id);
    if (slot === 'chassis') return SS.buildVehicle({ chassis: id, front: 'none', wheels: SS.PARTS.chassis[id].hidden && id !== 'betty' && id !== 'junkking' ? 'tracks' : 'stock', paint: { betty: 'pink', compactor: 'yellow', sergeant: 'green', junkking: 'purple' }[id] || 'red' }).root;
    if (slot === 'front' || slot === 'rear') { const w = weapon(id, a, slot === 'front' ? 1 : -1, 0xe8433a); if (w) { if (w.ring) w.ring.visible = true; if (slot === 'rear') w.group.rotation.y = Math.PI; g.add(w.group); return g; } k.box(2, 0.3, 0.3, CHROME, 0, 0, 0); return k.bake(); }
    if (slot === 'wheels') { if (id !== 'tracks') { const m = wheel(SS.PARTS.wheels[id], id === 'giant'); if (id === 'springs') { const s = new Kit(); for (let i = 0; i < 5; i++) s.torus(0.2, 0.05, 0xffd23e, 0, 0.6 + i * 0.16, 0, Math.PI / 2); g.add(s.bake()); } g.add(m); return g; } k.box(0.7, 0.7, 2, RUBBER, 0, 0, 0); for (const z of [-1, 1]) k.cyl(0.35, 0.35, 0.7, RUBBER, 0, 0, z, 0, 0, Math.PI / 2); for (const z of [-0.9, 0, 0.9]) k.cyl(0.22, 0.22, 0.76, CHROME, 0, 0, z, 0, 0, Math.PI / 2); for (let i = 0; i < 9; i++) k.box(0.78, 0.09, 0.12, DARK, 0, 0.38, -1 + i * 0.25); return k.bake(); }
    if (slot === 'armor') { a.half = 0.6; a.len = 3; k.box(1.2, 0.9, 3, 0x9aa3b5, 0, 1.1, 0); ARMOR[id](k, a); return k.bake(); }
    if (slot === 'engine') { ENGINE[id](k, a); return k.bake(); }
    ABILITY[id](k, a); return k.bake();
  };

  /* Build a whole vehicle for a loadout. */
  SS.buildVehicle = loadout => {
    const l = SS.cleanLoadout(loadout), paint = SS.PARTS.paint[l.paint].hex;
    const wp = SS.PARTS.wheels[l.wheels], boss = !!SS.PARTS.chassis[l.chassis].hidden, monster = l.chassis === 'monster' || boss, cart = l.chassis === 'cart';
    who = l.driver;
    const scale = monster ? 1.35 : cart ? 0.8 : l.chassis === 'garbage' ? 1.15 : 1;
    const size = boss ? 2 : 1;   // how much the finished model is scaled up
    const wr = boss ? 1.12 : wp.wr * scale, ww = boss ? 0.72 : wp.ww * scale;
    const base = l.wheels === 'tracks' ? (monster ? 1.0 : 0.7) : wr + (monster ? 0.4 : cart ? 0.2 : l.chassis === 'sports' ? -0.12 : 0.05) + (l.wheels === 'springs' ? 0.35 : 0);

    const root = new T.Group(), tilt = new T.Group(), inner = new T.Group();
    tilt.position.y = 1.2; inner.position.y = -1.2; tilt.add(inner); root.add(tilt);
    const k = new Kit();
    const a = CHASSIS[l.chassis](k, base, paint);
    if (!boss || l.engine !== 'stock') ENGINE[l.engine](k, a);
    ARMOR[l.armor](k, a);
    if (!boss) ABILITY[l.ability](k, a);

    const wheels = [];
    const wx = a.half + ww / 2 + 0.02, wzf = a.len / 2 - (cart ? 0.55 : 0.85), wzr = -wzf;
    if (l.wheels === 'tracks') {
      for (const s of [-1, 1]) {
        const x = s * (a.half + 0.28), h = monster ? 1.05 : 0.8;
        k.box(0.62, h * 0.62, a.len * 0.9, RUBBER, x, h * 0.52, 0);
        for (let i = 0; i < 13; i++) k.box(0.72, 0.09, 0.16, DARK, x, h * 0.86, -a.len * 0.45 + i * a.len * 0.075);
        for (const z of [-a.len * 0.45, a.len * 0.45]) k.cyl(h * 0.45, h * 0.45, 0.6, RUBBER, x, h * 0.48, z, 0, 0, Math.PI / 2);
        for (const z of [-a.len * 0.45, 0, a.len * 0.45]) {
          const m = wheel({ wr: h * 0.34, ww: 0.7 });
          m.position.set(x, h * 0.45, z); inner.add(m);
          wheels.push({ holder: m, mesh: m, r: h * 0.34, front: false, home: h * 0.45 });
        }
      }
    } else {
      for (const s of [-1, 1]) for (const z of [wzf, wzr]) {
        const holder = new T.Group(), m = wheel({ wr, ww }, l.wheels === 'giant' || monster);
        holder.position.set(s * wx, wr, z); holder.add(m); inner.add(holder);
        wheels.push({ holder, mesh: m, r: wr, front: z > 0, home: wr });
        if (l.wheels === 'springs') for (let i = 0; i < 4; i++) k.torus(0.2, 0.05, 0xffd23e, s * (a.half - 0.1), wr + 0.1 + i * 0.14, z, Math.PI / 2);
        k.cyl(0.1, 0.1, wx - 0.2, DARK, s * wx / 2, wr, z, 0, 0, Math.PI / 2);
        if (cart) k.box(0.1, Math.max(0.1, base - wr), 0.1, CHROME, s * (wx - ww), (base + wr) / 2, z);
      }
    }
    const body = k.bake(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    inner.add(body);

    let tank = null;
    if (boss) {
      const t = new Kit(), shape = l.chassis, W = 0xffffff, G = 0xb0b0b0;
      if (shape === 'compactor') { t.box(1.3, 1.2, 0.3, W, 0, 0.55, 0.1); for (let i = 0; i < 4; i++) t.box(1.4, 0.1, 0.42, G, 0, 0.1 + i * 0.3, 0.1); }
      else if (shape === 'sergeant') for (const s of [-1, 1]) { t.cyl(0.36, 0.3, 1, W, s * 0.5, 0.1, 0, Math.PI / 2, 0, 0, 12); t.cyl(0.4, 0.4, 0.12, G, s * 0.5, 0.1, -0.3, Math.PI / 2, 0, 0, 12); }
      else if (shape === 'junkking') { t.cyl(0.7, 0.7, 0.3, W, 0, 1.75, 0.68, Math.PI / 2, 0, 0, 6); t.torus(0.75, 0.1, G, 0, 1.75, 0.62); t.box(1.5, 0.7, 0.4, W, 0, 0.1, 0.2); t.box(1.6, 0.1, 0.46, G, 0, 0.1, 0.2); }
      else {
        t.cyl(0.42, 0.42, 1.65, W, 0, 0, 0, 0, 0, Math.PI / 2, 12);
        for (const s of [-1, 0, 1]) t.cyl(0.46, 0.46, 0.12, G, s * 0.6, 0, 0, 0, 0, Math.PI / 2, 12);
      }
      tank = t.bake(new T.MeshBasicMaterial({ vertexColors: true, color: 0xffb52b }));
      tank.position.set(0, base + 0.72, -2.65); inner.add(tank);
      for (const w of wheels) w.r *= size;
    }

    let drill = null;
    if (a.drill) {
      const d = new Kit();
      for (let i = 0; i < 6; i++) d.cyl(0.95 - i * 0.17, 1.02 - i * 0.17, 0.34, i % 2 ? STEEL : CHROME, 0, 0, i * 0.3, Math.PI / 2, i * 0.5, 0, 7);
      d.cone(0.16, 0.4, 0xffc928, 0, 0, 1.85, Math.PI / 2);
      drill = d.bake(); drill.position.set(...a.drill); inner.add(drill);
    }

    // Bits that fall off as the damage mounts.
    const panels = [];
    const panel = (w, h, d, color, x, y, z) => {
      const p = new Kit(); p.box(w, h, d, color, 0, 0, 0);
      const m = p.bake(); m.position.set(x, y, z); inner.add(m); panels.push({ mesh: m, color });
    };
    panel(a.half * 1.55, 0.1, 1.05, shade(paint, 0.88), 0, a.hoodY + 0.02, a.hoodZ);
    panel(a.half * 2.1, 0.26, 0.26, CHROME, 0, a.base + 0.22, -a.len / 2 - 0.08);
    panel(0.12, 0.55, 0.85, shade(paint, 0.82), a.half + 0.02, a.base + 0.65, 0.05);
    panel(a.half * 2.1, 0.26, 0.26, CHROME, 0, a.base + (boss ? -0.42 : 0.22), a.len / 2 + 0.02);

    const front = weapon(l.front, a, 1, paint), rear = weapon(l.rear, a, -1, paint);
    for (const w of [front, rear]) if (w) inner.add(w.group);

    return { root, tilt, inner, body, wheels, panels, front, rear, tank, drill, size, height: a.roofY + 0.9, len: a.len, half: a.half, loadout: l, paint };
  };

  /* Spin wheels and weapons. opts: {speed, steer, spinFront, spinRear, glove, gloveR, magnet, time} */
  SS.animateVehicle = (m, dt, o) => {
    if (m.drill) m.drill.rotation.z += dt * 9;
    for (const w of m.wheels) {
      w.mesh.rotation.x += (o.speed || 0) * dt / w.r;
      if (w.front) w.holder.rotation.y = SS.damp(w.holder.rotation.y, -(o.steer || 0) * 0.45, 12, dt);
    }
    for (const [w, hot, punch] of [[m.front, o.spinFront, o.glove], [m.rear, o.spinRear, o.gloveR]]) {
      if (!w) continue;
      if (w.spin) w.spin.rotation.x += dt * (hot ? 30 : 9);
      if (w.punch) {
        const t = punch ? Math.sin((1 - punch / 0.45) * Math.PI) : 0;
        w.punch.position.z = w.punchHome + w.dir * t * 5.2;
        w.punch.scale.setScalar(1 + t * 0.6);
      }
      if (w.ring) {
        w.ring.visible = !!o.magnet;
        w.ring.scale.setScalar(1 + ((o.time || 0) * 2.5 % 1));
      }
    }
  };
})();
