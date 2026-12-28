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

  /* A little guy at the wheel, in a crash helmet. */
  function driver(k, x, y, z, helmet) {
    k.box(0.5, 0.45, 0.35, 0x3b6fd4, x, y, z);
    k.ball(0.34, SKIN, x, y + 0.48, z);
    k.ball(0.38, helmet, x, y + 0.62, z - 0.03, 1, 0.75, 1);
    k.ball(0.07, DARK, x - 0.12, y + 0.5, z + 0.3); k.ball(0.07, DARK, x + 0.12, y + 0.5, z + 0.3);
    k.box(0.2, 0.05, 0.05, 0x8a3b2b, x, y + 0.36, z + 0.31);
  }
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

  /* Build a whole vehicle for a loadout. */
  SS.buildVehicle = loadout => {
    const l = SS.cleanLoadout(loadout), paint = SS.PARTS.paint[l.paint].hex;
    const wp = SS.PARTS.wheels[l.wheels], betty = l.chassis === 'betty', monster = l.chassis === 'monster' || betty, cart = l.chassis === 'cart';
    const scale = monster ? 1.35 : cart ? 0.8 : 1;
    const size = betty ? 2 : 1;   // how much the finished model is scaled up
    const wr = betty ? 1.12 : wp.wr * scale, ww = betty ? 0.72 : wp.ww * scale;
    const base = l.wheels === 'tracks' ? (monster ? 1.0 : 0.7) : wr + (monster ? 0.4 : cart ? 0.2 : 0.05) + (l.wheels === 'springs' ? 0.35 : 0);

    const root = new T.Group(), tilt = new T.Group(), inner = new T.Group();
    tilt.position.y = 1.2; inner.position.y = -1.2; tilt.add(inner); root.add(tilt);
    const k = new Kit();
    const a = CHASSIS[l.chassis](k, base, paint);
    ENGINE[l.engine](k, a);
    ARMOR[l.armor](k, a);
    if (!betty) ABILITY[l.ability](k, a);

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
    if (betty) {
      const t = new Kit();
      t.cyl(0.42, 0.42, 1.65, 0xffffff, 0, 0, 0, 0, 0, Math.PI / 2, 12);
      for (const s of [-1, 0, 1]) t.cyl(0.46, 0.46, 0.12, 0xb0b0b0, s * 0.6, 0, 0, 0, 0, Math.PI / 2, 12);
      tank = t.bake(new T.MeshBasicMaterial({ vertexColors: true, color: 0xffb52b }));
      tank.position.set(0, base + 0.72, -2.65); inner.add(tank);
      for (const w of wheels) w.r *= size;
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
    panel(a.half * 2.1, 0.26, 0.26, CHROME, 0, a.base + (betty ? -0.42 : 0.22), a.len / 2 + 0.02);

    const front = weapon(l.front, a, 1, paint), rear = weapon(l.rear, a, -1, paint);
    for (const w of [front, rear]) if (w) inner.add(w.group);

    return { root, tilt, inner, body, wheels, panels, front, rear, tank, size, height: a.roofY + 0.9, len: a.len, half: a.half, loadout: l, paint };
  };

  /* Spin wheels and weapons. opts: {speed, steer, spinFront, spinRear, glove, gloveR, magnet, time} */
  SS.animateVehicle = (m, dt, o) => {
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
