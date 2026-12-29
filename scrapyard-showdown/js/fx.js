/* Sparks, dust, smoke, fire and flying chunks. Each kind is one instanced mesh, so hundreds of
   particles cost a handful of draw calls. */
(function () {
  const SS = window.SS, T = window.THREE;
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color();

  class Pool {
    constructor(scene, geometry, material, max) {
      this.mesh = new T.InstancedMesh(geometry, material, max);
      this.mesh.frustumCulled = false;
      this.mesh.count = 0;
      this.mesh.setColorAt(0, C.set(0xffffff));
      this.max = max; this.list = [];
      scene.add(this.mesh);
    }
    add(p) {
      if (this.list.length >= this.max) this.list.shift();
      this.list.push(Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: 1, age: 0, size: 0.2, grow: 0, drag: 0, color: 0xffffff, rx: 0, ry: 0, spin: 0, floor: -1 }, p));
    }
    update(dt) {
      let n = 0;
      for (let i = 0; i < this.list.length; i++) {
        const p = this.list[i];
        p.age += dt;
        if (p.age >= p.life) continue;
        p.vy -= p.g * dt;
        const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy *= p.drag ? d : 1;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.floor >= 0 && p.y < p.floor) { p.y = p.floor; p.vy = Math.abs(p.vy) * 0.4; p.vx *= 0.7; p.vz *= 0.7; p.spin *= 0.6; }
        p.rx += p.spin * dt; p.ry += p.spin * 0.7 * dt;
        const t = p.age / p.life, s = Math.max(0.001, (p.size + p.grow * t) * (t > 0.6 ? (1 - t) / 0.4 : 1));
        M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.rx, p.ry, 0)), S.set(s, s, s));
        this.mesh.setMatrixAt(n, M);
        this.mesh.setColorAt(n, C.set(p.color));
        this.list[n++] = p;
      }
      this.list.length = n;
      this.mesh.count = n;
      this.mesh.instanceMatrix.needsUpdate = true;
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  SS.FX = class {
    constructor(scene, amount) {
      this.amount = amount;
      const box = new T.BoxGeometry(1, 1, 1), ball = new T.IcosahedronGeometry(1, 0), max = n => Math.ceil(n * amount);
      this.sparks = new Pool(scene, box, new T.MeshBasicMaterial({ toneMapped: false }), max(300));
      this.puffs = new Pool(scene, ball, new T.MeshLambertMaterial({ transparent: true, opacity: 0.55, depthWrite: false }), max(320));
      this.chunks = new Pool(scene, box, new T.MeshLambertMaterial({ flatShading: true }), max(220));
      this.pools = [this.sparks, this.puffs, this.chunks];
    }
    n(count) { const v = count * this.amount; return (v | 0) + (Math.random() < v % 1 ? 1 : 0); }
    burst(x, y, z, count, speed, colors = [0xfff2a0, 0xffb52b, 0xffffff]) {
      for (let i = this.n(count); i > 0; i--) {
        const a = Math.random() * 7, s = speed * (0.4 + Math.random());
        this.sparks.add({ x, y, z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: Math.random() * speed * 0.9, g: 28, life: 0.25 + Math.random() * 0.4, size: 0.14 + Math.random() * 0.14, color: colors[i % colors.length], spin: 12 });
      }
    }
    dust(x, y, z, count = 1, color = 0xd8b27c, size = 0.4) {
      for (let i = this.n(count); i > 0; i--) {
        this.puffs.add({ x: x + Math.random() - 0.5, y: y + 0.2, z: z + Math.random() - 0.5, vx: (Math.random() - 0.5) * 4, vz: (Math.random() - 0.5) * 4, vy: 0.6 + Math.random() * 1.6, drag: 2, life: 0.5 + Math.random() * 0.5, size: size * (0.6 + Math.random()), grow: 0.8, color });
      }
    }
    smoke(x, y, z, color = 0x5a5560) {
      if (this.n(1)) this.puffs.add({ x, y, z, vx: (Math.random() - 0.5), vz: (Math.random() - 0.5), vy: 2.5 + Math.random(), life: 1.1, size: 0.3, grow: 1, color });
    }
    flame(x, y, z) {
      if (this.n(1)) this.sparks.add({ x: x + (Math.random() - 0.5) * 0.7, y, z: z + (Math.random() - 0.5) * 0.7, vy: 2 + Math.random() * 2, life: 0.35, size: 0.4, color: Math.random() < 0.5 ? 0xff7a1a : 0xffd23e, spin: 8 });
    }
    debris(x, y, z, color, count, vx = 0, vz = 0, floor = 0.1, size = 0.45) {
      for (let i = this.n(count); i > 0; i--) {
        this.chunks.add({ x, y: y + 0.5, z, vx: vx * (0.3 + Math.random() * 0.7) + (Math.random() - 0.5) * 9, vz: vz * (0.3 + Math.random() * 0.7) + (Math.random() - 0.5) * 9, vy: 4 + Math.random() * 9, g: 26, life: 2 + Math.random(), size: size * (0.5 + Math.random()), color, spin: (Math.random() - 0.5) * 14, floor });
      }
    }
    snow(x, y, z) {
      this.sparks.add({ x: x + (Math.random() - 0.5) * 70, y: y + 14 + Math.random() * 8, z: z + (Math.random() - 0.5) * 70, vx: 2, vz: 1, vy: -7, life: 2.4, size: 0.16, color: 0xffffff, spin: 3 });
    }
    confetti(x, y, z, count = 60) {
      for (let i = this.n(count); i > 0; i--) {
        this.chunks.add({ x, y: y + 2, z, vx: (Math.random() - 0.5) * 14, vz: (Math.random() - 0.5) * 14, vy: 7 + Math.random() * 9, g: 12, drag: 0.8, life: 2.5, size: 0.22, color: [0xff5d5d, 0xffd23e, 0x4fd16a, 0x4da6ff, 0xc56bff][i % 5], spin: 10, floor: 0.05 });
      }
    }
    update(dt) { for (const p of this.pools) p.update(dt); }
  };
})();
