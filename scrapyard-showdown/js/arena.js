/* Draws an arena from its layout in js/data/world.js, plus the scenery around it. */
(function () {
  const SS = window.SS, T = window.THREE, Kit = SS.Kit;
  const RUBBER = 0x23242b, DARK = 0x2c2f38, STEEL = 0x8d97a5, RUST = 0x9a5231, CHROME = 0xdfe6ee;
  // Scrap colours for each arena; set at the start of buildArena.
  const JUNKS = {
    rusty: [0xc4603a, 0x9a5231, 0x6f7d8c, 0x3f8fb5, 0xd9a13b, 0x5d9b58, 0xb34a4a, 0x7a6a8c],
    frost: [0x7fa6c9, 0x9db9d4, 0x6f8fb0, 0x4f8fc0, 0xc7d6e6, 0x7bb0a8, 0xb56a72, 0x8a86b0],
    neon: [0x6a3f9a, 0x3f4fa8, 0xa83f86, 0x2f7f9a, 0x55408a, 0x8a3f5a, 0x3f6a9a, 0x7a5ab0],
    works: [0x8a5a44, 0x6d6670, 0x5a5560, 0xb0703a, 0x7a4a3a, 0x8d97a5, 0x9a8a5a, 0x4f5a66],
  };
  let JUNK = JUNKS.rusty;
  const pick = (r, list) => list[(r() * list.length) | 0];

  /* A flattened car, the building block of the perimeter wall and the scrap piles. */
  function wreck(k, r, x, y, z, ry, s = 1) {
    const c = pick(r, JUNK), rz = (r() - 0.5) * 0.16, cos = Math.cos(ry), sin = Math.sin(ry);
    k.box(4 * s, 0.85 * s, 2.2 * s, c, x, y + 0.45 * s, z, 0, ry, rz);
    k.box(1.9 * s, 0.55 * s, 2 * s, pick(r, JUNK), x - cos * 0.3 * s, y + 1.1 * s, z + sin * 0.3 * s, 0, ry, rz);
    for (const a of [-1.3, 1.3]) for (const b of [-1.15, 1.15]) {
      k.cyl(0.42 * s, 0.42 * s, 0.3 * s, RUBBER, x + (cos * a + sin * b) * s, y + 0.3 * s, z + (-sin * a + cos * b) * s, Math.PI / 2, ry, 0, 8);
    }
  }

  const PROPS = {
    barrel(k) {
      k.cyl(0.7, 0.7, 1.5, 0xd8453c, 0, 0.75, 0);
      for (const y of [0.35, 1.15]) k.cyl(0.74, 0.74, 0.14, 0xffc928, 0, y, 0);
      k.cyl(0.55, 0.55, 0.06, DARK, 0, 1.52, 0);
    },
    crate(k) {
      k.box(1.5, 1.4, 1.5, 0xc99054, 0, 0.7, 0);
      for (const y of [0.1, 1.32]) k.box(1.62, 0.18, 1.62, 0x8a5a2e, 0, y, 0);
      k.box(1.9, 0.16, 0.12, 0x8a5a2e, 0, 0.7, 0.77, 0, 0, 0.75); k.box(1.9, 0.16, 0.12, 0x8a5a2e, 0, 0.7, -0.77, 0, 0, -0.75);
    },
    tires(k) { for (let i = 0; i < 4; i++) k.torus(0.62, 0.27, i % 2 ? RUBBER : 0x33353f, (i % 2) * 0.1, 0.27 + i * 0.44, 0, Math.PI / 2); },
    cone(k) { k.box(0.9, 0.12, 0.9, 0xff7a1a, 0, 0.06, 0); k.cone(0.34, 1.1, 0xff7a1a, 0, 0.66, 0); k.cyl(0.17, 0.23, 0.2, 0xffffff, 0, 0.66, 0); },
    potty(k) {
      k.box(1.8, 2.8, 1.8, 0x3fa7d6, 0, 1.4, 0); k.box(2, 0.25, 2, 0xe9f4f8, 0, 2.92, 0);
      k.box(1.3, 2.3, 0.1, 0x2d86b0, 0, 1.25, 0.92); k.cyl(0.18, 0.18, 0.06, 0xffffff, 0, 1.9, 0.99, Math.PI / 2);
      k.box(0.1, 0.25, 0.1, CHROME, 0.45, 1.25, 1); k.cyl(0.12, 0.12, 0.6, DARK, 0.6, 3.3, -0.5);
    },
    fence(k) {
      for (let i = -2; i <= 2; i++) { k.box(0.3, 1.15, 0.14, 0xe2d2b0, i * 0.45, 0.6, 0); k.cone(0.2, 0.24, 0xe2d2b0, i * 0.45, 1.28, 0, 0, Math.PI / 4, 0, 4); }
      k.box(2.1, 0.16, 0.12, 0xb39b72, 0, 0.4, 0.08); k.box(2.1, 0.16, 0.12, 0xb39b72, 0, 0.9, 0.08);
    },
    duck(k) {
      k.ball(1.1, 0xffd23e, 0, 0.9, -0.1, 1, 0.82, 1.2); k.ball(0.66, 0xffd23e, 0, 2.05, 0.5);
      k.cone(0.3, 0.6, 0xff8a1f, 0, 1.95, 1.25, Math.PI / 2);
      for (const s of [-1, 1]) { k.ball(0.14, 0xffffff, s * 0.3, 2.25, 0.98); k.ball(0.07, DARK, s * 0.3, 2.25, 1.11); k.ball(0.45, 0xf2bd1d, s * 1.02, 1, -0.2, 0.35, 0.7, 1.2); }
      k.cone(0.35, 0.8, 0xffd23e, 0, 1.3, -1.45, -1.1);
    },
    fridge(k) {
      k.box(1.3, 2.3, 1.2, 0xeef2f4, 0, 1.15, 0); k.box(1.34, 0.08, 1.24, STEEL, 0, 1.55, 0);
      for (const y of [1.9, 1.05]) k.box(0.09, 0.45, 0.09, STEEL, 0.45, y, 0.65);
      k.box(0.3, 0.22, 0.03, 0xff6fb5, -0.2, 1.2, 0.61); k.box(0.22, 0.22, 0.03, 0x4fbf46, -0.35, 1.85, 0.61);
    },
  };

  Object.assign(PROPS, {
    snowman(k) {
      k.ball(1, 0xffffff, 0, 0.8, 0); k.ball(0.72, 0xf4f8ff, 0, 1.95, 0); k.ball(0.5, 0xffffff, 0, 2.85, 0);
      k.cone(0.1, 0.55, 0xff8a1f, 0, 2.85, 0.65, Math.PI / 2, 0, 0, 5); for (const s of [-1, 1]) { k.ball(0.08, DARK, s * 0.18, 3.0, 0.44); k.box(0.9, 0.07, 0.07, 0x6b4a2c, s * 1.05, 2.1, 0, 0, 0, s * 0.5); }
      k.cyl(0.55, 0.55, 0.08, 0x2b2d36, 0, 3.22, 0); k.cyl(0.36, 0.36, 0.5, 0x2b2d36, 0, 3.5, 0); k.cyl(0.38, 0.38, 0.12, 0xe8433a, 0, 3.32, 0);
      k.torus(0.48, 0.13, 0xe8433a, 0, 2.45, 0, Math.PI / 2); for (const y of [1.7, 2.05]) k.ball(0.08, DARK, 0, y, 0.7);
    },
    teddy(k) {
      const B = 0xc98a4e, L = 0xf0d0a0;
      k.ball(0.85, B, 0, 0.85, 0, 1, 1, 0.9); k.ball(0.55, L, 0, 0.8, 0.38, 1, 1, 0.8); k.ball(0.62, B, 0, 2, 0.05); k.ball(0.27, L, 0, 1.88, 0.56);
      for (const s of [-1, 1]) { k.ball(0.24, B, s * 0.48, 2.5, 0); k.ball(0.14, L, s * 0.48, 2.5, 0.14); k.ball(0.32, B, s * 0.62, 0.3, 0.6, 1, 0.9, 1.2); k.ball(0.3, B, s * 0.92, 1.15, 0.15, 0.8, 1.3, 0.8); k.ball(0.07, DARK, s * 0.22, 2.12, 0.58); k.cone(0.2, 0.35, 0xe8433a, s * 0.2, 1.48, 0.6, 0, 0, s * Math.PI / 2, 5); }
      k.ball(0.09, DARK, 0, 1.96, 0.82);
    },
    popcorn(k) {
      k.box(1.7, 1.1, 1.3, 0xe8262f, 0, 0.95, 0); k.box(1.5, 1.2, 1.1, 0xfff6d8, 0, 2.05, 0); for (const s of [-1, 1]) { k.box(0.12, 1.3, 1.34, 0xe8262f, s * 0.75, 2.05, 0); k.torus(0.42, 0.09, DARK, s * 0.92, 0.45, 0.25, 0, Math.PI / 2); }
      for (let i = 0; i < 12; i++) k.ball(0.22, i % 3 ? 0xffe9a0 : 0xffffff, (i % 4 - 1.5) * 0.36, 2.72 + (i % 2) * 0.12, ((i / 4 | 0) - 1) * 0.36);
      k.box(1.9, 0.18, 1.5, 0xffc928, 0, 1.48, 0);
    },
  });

  const protos = {};
  SS.propMesh = kind => {
    if (!protos[kind]) { const k = new Kit(); PROPS[kind](k); protos[kind] = k.bake(); }
    return protos[kind].clone();
  };
  SS.propColor = { barrel: 0xd8453c, crate: 0xc99054, tires: 0x33353f, cone: 0xff7a1a, potty: 0x3fa7d6, fence: 0xe2d2b0, duck: 0xffd23e, fridge: 0xeef2f4, snowman: 0xffffff, teddy: 0xc98a4e, popcorn: 0xffe9a0 };

  function groundTexture(arena, r) {
    const c = document.createElement('canvas'), N = 1024;
    c.width = c.height = N;
    const g = c.getContext('2d'), span = arena.half * 2 + 40, px = v => (v / span + 0.5) * N;
    const look = arena.look;
    g.fillStyle = look.ground; g.fillRect(0, 0, N, N);
    const blob = (x, y, rad, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); };
    for (let i = 0; i < 700; i++) blob(r() * N, r() * N, 6 + r() * 34, pick(r, look.blobs));
    for (let i = 0; i < 5000; i++) blob(r() * N, r() * N, 0.6 + r() * 2.2, pick(r, look.specks));
    g.lineCap = 'round';
    for (let i = 0; i < 40; i++) {                        // old tyre tracks
      let x = r() * N, y = r() * N, a = r() * 7;
      const bend = (r() - 0.5) * 0.14;
      for (const off of [-8, 8]) {
        g.strokeStyle = look.snow ? 'rgba(110,150,190,.3)' : look.night ? 'rgba(28,18,60,.3)' : 'rgba(92,62,36,.3)'; g.lineWidth = 6; g.beginPath();
        let cx = x, cy = y, ca = a;
        g.moveTo(cx - Math.sin(ca) * off, cy + Math.cos(ca) * off);
        for (let s = 0; s < 22; s++) { ca += bend; cx += Math.cos(ca) * 9; cy += Math.sin(ca) * 9; g.lineTo(cx - Math.sin(ca) * off, cy + Math.cos(ca) * off); }
        g.stroke();
      }
    }
    for (let i = 0; i < 26; i++) blob(px((r() - 0.5) * arena.half * 1.8), px((r() - 0.5) * arena.half * 1.8), 4 + r() * 16, look.snow ? 'rgba(170,215,245,.55)' : 'rgba(48,32,30,.3)');
    if (look.snow) { // cracks and shine on the ice
      for (let i = 0; i < 46; i++) {
        let x = r() * N, y = r() * N, a = r() * 7;
        g.strokeStyle = i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(90,150,205,.5)'; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 6; s++) { a += (r() - 0.5) * 1.6; x += Math.cos(a) * 24; y += Math.sin(a) * 24; g.lineTo(x, y); }
        g.stroke();
      }
    }
    if (look.night) { // painted midway stars
      for (let i = 0; i < 60; i++) {
        const x = r() * N, y = r() * N, R = 7 + r() * 15; g.fillStyle = pick(r, ['rgba(255,214,90,.35)', 'rgba(255,120,200,.32)', 'rgba(110,220,255,.3)']); g.beginPath();
        for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283 + i, d = j % 2 ? R * 0.45 : R; g.lineTo(x + Math.sin(a) * d, y + Math.cos(a) * d); }
        g.fill();
      }
    }
    if (arena.stampers) { // factory floor plates and press warning circles
      g.strokeStyle = 'rgba(50,44,48,.4)'; g.lineWidth = 3;
      for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(i * N / 24, 0); g.lineTo(i * N / 24, N); g.moveTo(0, i * N / 24); g.lineTo(N, i * N / 24); g.stroke(); }
      g.lineWidth = 12; g.setLineDash([16, 14]); g.strokeStyle = 'rgba(255,200,40,.85)';
      for (const s of arena.stampers) { g.beginPath(); g.arc(px(s.x), px(s.z), (s.r + 0.7) / span * N, 0, 7); g.stroke(); }
      g.setLineDash([]);
    }
    g.strokeStyle = look.snow ? 'rgba(226,80,90,.5)' : look.night ? 'rgba(255,140,220,.7)' : 'rgba(255,214,64,.55)'; g.lineWidth = 9; g.setLineDash([30, 22]);
    g.beginPath(); g.arc(N / 2, N / 2, (16 / span) * N, 0, 7); g.stroke();
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }

  function sign(text, sub) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 192;
    const g = c.getContext('2d');
    g.fillStyle = '#ffd23e'; g.fillRect(0, 0, 512, 192);
    g.lineWidth = 14; g.strokeStyle = '#7a3b1d'; g.strokeRect(8, 8, 496, 176);
    g.fillStyle = '#7a3b1d'; g.textAlign = 'center';
    g.font = '900 76px "Arial Black", Arial'; g.fillText(text, 256, 98, 460);
    g.font = '700 34px Arial'; g.fillText(sub, 256, 154, 460);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    return new T.Mesh(new T.PlaneGeometry(18, 6.75), new T.MeshBasicMaterial({ map: t }));
  }

  /* Solid scenery that is not a scrap pile. k is lit, glow is not (lamps, neon, lava). */
  const CIRCLES = {
    mast(k, glow, c) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.3, 9, 0.3, 0xffb52b, sx * 1.1, 4.5, sz * 1.1);
      for (let i = 0; i < 7; i++) for (let s = 0; s < 4; s++) k.box(s % 2 ? 0.14 : 2.6, 0.14, s % 2 ? 2.6 : 0.14, 0xe0951c, s === 1 ? 1.1 : s === 3 ? -1.1 : 0, 0.6 + i * 1.35, s === 0 ? 1.1 : s === 2 ? -1.1 : 0);
      k.cyl(2.3, 2.4, 0.9, 0x6f7480, 0, 0.45, 0); k.box(3, 1.4, 3, 0xffb52b, 0, 9.6, 0); k.cone(0.8, 1.2, 0xe8433a, 0, 10.9, 0);
    },
    carousel() {},
    igloo(k, glow, c) {
      k.ball(c.r, 0xf2f8ff, c.x, 0, c.z, 1, 0.9, 1);
      for (let y = 0; y < 4; y++) for (let i = 0; i < 14 - y * 2; i++) { const a = (i + (y % 2) / 2) / (14 - y * 2) * 6.283, d = Math.cos((y + 0.5) * 0.36) * c.r; k.box(1.7 - y * 0.12, 1.15, 0.5, (i + y) % 2 ? 0xd6e8f8 : 0xeaf4ff, c.x + Math.sin(a) * d, Math.sin((y + 0.4) * 0.36) * c.r * 0.92, c.z + Math.cos(a) * d, 0, a, 0); }
      k.box(2.6, 2.4, 1.6, 0xd6e8f8, c.x, 1.1, c.z - c.r + 0.2); glow.box(1.5, 1.7, 0.1, 0xffc86a, c.x, 0.95, c.z - c.r - 0.63);
      k.cyl(0.08, 0.08, 2, RUST, c.x, c.h + 0.8, c.z); k.box(1.4, 0.8, 0.06, 0xe8433a, c.x + 0.75, c.h + 1.4, c.z);
    },
    berg(k, glow, c, r) {
      for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i ? c.r * 0.55 : 0, h = i ? c.h * (0.5 + r() * 0.5) : c.h * 1.7; k.cone(i ? 1.6 + r() * 1.3 : 2.8, h, pick(r, [0xbfe3fb, 0x9fd0f2, 0xe6f5ff]), c.x + Math.sin(a) * d, h * 0.45, c.z + Math.cos(a) * d, (r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.3, 5); }
      k.cyl(c.r, c.r + 0.3, 0.5, 0xffffff, c.x, 0.2, c.z);
    },
    pine(k, glow, c) {
      k.cyl(0.4, 0.55, 2.4, 0x6b4a2c, c.x, 1.2, c.z);
      for (let i = 0; i < 4; i++) { k.cone(2.8 - i * 0.6, 2.6, i % 2 ? 0x2f7a5a : 0x3a8a64, c.x, 3 + i * 1.7, c.z, 0, i, 0, 8); k.cone(2.2 - i * 0.5, 1.2, 0xffffff, c.x, 3.85 + i * 1.7, c.z, 0, i, 0, 8); }
      for (let i = 0; i < 12; i++) { const a = i * 2.1, t = i / 12; glow.ball(0.16, [0xff5d5d, 0xffd23e, 0x66e0ff, 0x7dff95][i % 4], c.x + Math.sin(a) * (2.5 - t * 1.9), 2.4 + t * 5.4, c.z + Math.cos(a) * (2.5 - t * 1.9)); }
      glow.ball(0.35, 0xffe14a, c.x, 9.6, c.z);
    },
    bumper(k, glow, c, r, i) {
      const col = [0xff5db0, 0x4dd8ff, 0xffd23e, 0x7dff95][i % 4];
      k.cyl(c.r, c.r + 0.2, 1.4, 0xf4f0ff, c.x, 0.7, c.z, 0, 0, 0, 16); k.cyl(c.r * 0.7, c.r * 0.9, 0.6, 0x3a2c5e, c.x, 2.3, c.z, 0, 0, 0, 16);
      glow.torus(c.r, 0.3, col, c.x, 1.1, c.z, Math.PI / 2); glow.torus(c.r * 0.92, 0.18, 0xffffff, c.x, 1.8, c.z, Math.PI / 2); glow.cone(c.r * 0.5, 0.9, col, c.x, 3, c.z, 0, 0, 0, 5);
    },
    tent(k, glow, c, r, i) {
      const col = i % 2 ? 0x2f8fe8 : 0xe8262f;
      for (let j = 0; j < 14; j++) { const a = j / 14 * 6.283; k.box(c.r * 0.46, 3, 0.3, j % 2 ? 0xffffff : col, c.x + Math.sin(a) * c.r * 0.95, 1.5, c.z + Math.cos(a) * c.r * 0.95, 0, a, 0); }
      k.cone(c.r * 1.18, 3.4, col, c.x, 4.6, c.z, 0, 0, 0, 14); k.cone(c.r * 0.6, 1.75, 0xffffff, c.x, 5.46, c.z, 0, 0, 0, 14); k.cyl(0.1, 0.1, 2, 0xffffff, c.x, 7, c.z); k.box(1.4, 0.7, 0.08, 0xffd23e, c.x + 0.7, 7.6, c.z);
      for (let j = 0; j < 14; j++) { const a = j / 14 * 6.283; glow.ball(0.2, j % 2 ? 0xffe9a0 : 0xffa0dc, c.x + Math.sin(a) * c.r * 1.15, 2.95, c.z + Math.cos(a) * c.r * 1.15); }
    },
    furnace(k, glow, c) {
      k.cyl(c.r, c.r + 0.3, 2.2, 0x6d5a58, c.x, 1.1, c.z, 0, 0, 0, 14); k.cyl(c.r * 0.6, c.r * 0.96, 4, 0x57494c, c.x, 4.2, c.z, 0, 0, 0, 14); k.cyl(1.5, 1.5, 5, 0x4a4048, c.x, 8.4, c.z);
      for (const y of [0.4, 2.2, 6.1]) k.torus(y > 5 ? c.r * 0.62 : c.r * 0.99, 0.22, 0xffb52b, c.x, y, c.z, Math.PI / 2);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; glow.box(1.5, 1, 0.3, i % 2 ? 0xff7a1a : 0xffb52b, c.x + Math.sin(a) * c.r * 1.0, 1.25, c.z + Math.cos(a) * c.r * 1.0, 0, a, 0); for (const o of [-0.4, 0, 0.4]) k.box(0.12, 1.1, 0.4, DARK, c.x + Math.sin(a) * c.r * 1.03 + Math.cos(a) * o, 1.25, c.z + Math.cos(a) * c.r * 1.03 - Math.sin(a) * o, 0, a, 0); }
      glow.cyl(1.2, 1.2, 0.1, 0xff9a2a, c.x, 10.95, c.z);
    },
    chimney(k, glow, c) {
      for (let i = 0; i < 6; i++) k.cyl(c.r * (1 - i * 0.07), c.r * (1.03 - i * 0.07), 1.9, i % 2 ? 0xf0e6dc : 0xc4453c, c.x, 0.9 + i * 1.85, c.z, 0, 0, 0, 12);
      k.cyl(c.r + 0.35, c.r + 0.5, 0.6, 0xffc928, c.x, 0.3, c.z, 0, 0, 0, 12); glow.ball(0.3, 0xff3b30, c.x, 11.4, c.z);
    },
  };

  SS.buildArena = sim => {
    JUNK = JUNKS[sim.arenaId] || JUNKS.rusty;
    const look = sim.arena.look, glow = new Kit();
    const arena = sim.arena, r = SS.rng(77), group = new T.Group(), half = arena.half;
    const mounds = SS.terrain({ mounds: arena.mounds, ramps: [] });

    const span = half * 2 + 40, ground = new T.PlaneGeometry(span, span, 120, 120);
    ground.rotateX(-Math.PI / 2);
    const pos = ground.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, mounds(pos.getX(i), pos.getZ(i)));
    ground.computeVertexNormals();
    const gm = new T.Mesh(ground, new T.MeshLambertMaterial({ map: groundTexture(arena, r) }));
    gm.receiveShadow = true; group.add(gm);
    const far = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshLambertMaterial({ color: look.far }));
    far.rotation.x = -Math.PI / 2; far.position.y = -0.08; group.add(far);

    const k = new Kit();
    // Perimeter wall of crushed cars and tyres.
    for (let side = 0; side < 4; side++) {
      for (let s = -half; s <= half; s += 4.3) {
        const out = half + 1.3, ry = side % 2 ? Math.PI / 2 : 0;
        const at = o => (side === 0 ? [s, o] : side === 1 ? [o, s] : side === 2 ? [s, -o] : [-o, s]);
        const [x, z] = at(out + r() * 0.3);
        wreck(k, r, x, 0, z, ry + (r() - 0.5) * 0.08);
        if (r() < 0.75) wreck(k, r, x, 1.35, z, ry + (r() - 0.5) * 0.3, 0.9);
        if (r() < 0.25) wreck(k, r, x, 2.6, z, ry + (r() - 0.5) * 0.6, 0.75);
        if (look.snow) { const [cx, cz] = at(out); k.box(4.6, 0.7 + r() * 0.5, 2.6, 0xffffff, cx, 2.35, cz, 0, ry + (r() - 0.5) * 0.2, (r() - 0.5) * 0.12); }
        if (look.night) { const [cx, cz] = at(half + 0.4); for (let j = -1; j <= 1; j++) { const [lx, lz] = side % 2 ? [cx, cz + j * 1.4] : [cx + j * 1.4, cz]; glow.ball(0.2, [0xffd23e, 0xff5db0, 0x4dd8ff][((s + half) / 4.3 + j + 3 | 0) % 3], lx, 3.4 - (j ? 0 : 0.35), lz); } }
        if (r() < 0.6) { const [bx, bz] = at(out + 5 + r() * 6); wreck(k, r, bx, r() * 2, bz, r() * 7, 1 + r() * 0.5); }
      }
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) k.torus(1.3, 0.55, RUBBER, sx * (half + 1.4), 0.5 + i * 0.95, sz * (half + 1.4), Math.PI / 2);
    // Scrap piles, machinery and ramps.
    arena.circles.forEach((c, n) => {
      if (c.kind !== 'pile') { CIRCLES[c.kind](k, glow, c, r, n); return; }
      for (let i = 0; i < 26; i++) {
        const a = r() * 7, d = Math.sqrt(r()) * c.r * 0.75, y = (1 - d / c.r) * c.h * 0.8;
        if (i < 7) wreck(k, r, c.x + Math.sin(a) * c.r * 0.45, i * c.h / 11, c.z + Math.cos(a) * c.r * 0.45, r() * 7, 0.85);
        else k.box(0.5 + r() * 2.2, 0.3 + r() * 1.3, 0.5 + r() * 1.6, pick(r, JUNK), c.x + Math.sin(a) * d, y, c.z + Math.cos(a) * d, r(), r() * 7, r());
      }
      for (let i = 0; i < 9; i++) { const a = i / 9 * 7 + r(); k.torus(0.7, 0.3, RUBBER, c.x + Math.sin(a) * (c.r - 0.4), 0.35, c.z + Math.cos(a) * (c.r - 0.4), Math.PI / 2 + (r() - 0.5) * 0.8); }
      k.cyl(0.12, 0.12, 2.4, RUST, c.x, c.h + 0.6, c.z, 0.3, 0, 0.5); k.box(1.6, 1.1, 0.1, 0x3f8fb5, c.x + 0.9, c.h + 1.5, c.z, 0, r() * 3, 0.4);
      if (look.snow) for (let i = 0; i < 12; i++) { const a = r() * 7, d = r() * c.r * 0.7; k.ball(0.8 + r() * 0.7, 0xffffff, c.x + Math.sin(a) * d, (1 - d / c.r) * c.h + 0.35, c.z + Math.cos(a) * d, 1.4, 0.45, 1.4); }
    });
    for (const b of arena.boxes) {
      const sin = Math.sin(b.rot), cos = Math.cos(b.rot);
      const at = (lx, lz) => [b.x + lx * cos + lz * sin, b.z - lx * sin + lz * cos];
      const box = (w, h, d, color, lx, y, lz, rx = 0, rz = 0) => { const [x, z] = at(lx, lz); k.box(w, h, d, color, x, y, z, rx, b.rot, rz); };
      const w = b.hx * 2, d = b.hz * 2;
      if (b.kind === 'press') {
        box(w, 1.3, d, RUST, 0, 0.65, 0); box(w * 0.85, 0.5, d * 0.9, DARK, 0, 1.55, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.6, 4.4, 0.6, 0xd9a13b, sx * (b.hx - 0.4), 2.2, sz * (b.hz - 0.4));
        box(w, 0.9, d, 0xd9a13b, 0, 4.6, 0); box(w * 0.7, 0.7, d * 0.7, STEEL, 0, 3.1, 0); box(0.8, 1.6, 0.8, CHROME, 0, 3.8, 0);
      } else if (b.kind === 'digger') {
        for (const sx of [-1, 1]) box(1.5, 1.2, d, RUBBER, sx * (b.hx - 0.75), 0.6, 0);
        box(w * 0.8, 1.6, d * 0.65, 0xffb52b, 0, 2, -1); box(2.2, 1.8, 2.2, 0xffb52b, 1.2, 3.6, -0.5); box(1.9, 1.1, 0.1, 0x9fe3ff, 1.2, 3.8, 0.66);
        box(0.8, 0.8, 5.5, 0xffb52b, -1.2, 3.6, 2, -0.45); box(0.7, 3.6, 0.7, 0xffb52b, -1.2, 3, 4.6); box(2.2, 1, 1.6, DARK, -1.2, 0.8, 4.8, 0.3);
      } else if (b.kind === 'booth') {
        box(w, 1.3, d, 0xe8262f, 0, 0.65, 0); for (let i = 0; i < 7; i++) box(w / 14, 1.32, d + 0.04, 0xffffff, -b.hx + (i + 0.5) * w / 7, 0.66, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.25, 3.4, 0.25, 0xffd23e, sx * (b.hx - 0.15), 1.7, sz * (b.hz - 0.15)); box(w + 0.6, 0.5, d + 1, 0x2f8fe8, 0, 3.6, 0); box(w - 0.4, 1, 0.3, 0x3a2c5e, 0, 2.4, 0);
        for (let i = 0; i < 9; i++) { const [x, z] = at(-b.hx + 0.6 + i * (w - 1.2) / 8, 0); glow.ball(0.22, [0xffd23e, 0xff5db0, 0x4dd8ff][i % 3], x, 3.95, z); k.ball(0.32, [0xff6fb5, 0xffd23e, 0x7dff95][i % 3], x, 1.55, z); }
      } else if (b.kind === 'crates') {
        for (let i = 0; i < 3; i++) { box(w, 1.5, d / 3 - 0.2, [0x3f7f9a, 0xc4603a, 0x6a8a4a][i], 0, 0.75, (i - 1) * d / 3); for (let j = -1; j <= 1; j++) box(w + 0.06, 1.3, 0.14, DARK, 0, 0.75, (i - 1) * d / 3 + j); }
        box(w * 0.95, 1.5, d * 0.62, 0xd9a13b, 0, 2.25, 0.4); for (let j = -2; j <= 2; j++) box(w, 1.3, 0.14, DARK, 0, 2.25, 0.4 + j * 1.2);
      } else {
        box(w, 2.6, d, 0xffc928, 0, 2.1, 0); box(w * 0.96, 0.25, d * 0.96, 0xe0a81c, 0, 3.5, 0); box(w + 0.06, 0.2, d + 0.06, DARK, 0, 1.5, 0);
        for (let i = -4; i <= 3; i++) box(1.1, 0.9, d + 0.08, 0x9fe3ff, i * 1.45 + 0.7, 2.65, 0);
        for (const sx of [-4.4, 4.4]) { const [x, z] = at(sx, 0); k.cyl(1, 1, d + 0.2, RUBBER, x, 0.9, z, Math.PI / 2, b.rot); }
      }
    }
    for (const rp of arena.ramps) {
      const sin = Math.sin(rp.rot), cos = Math.cos(rp.rot), slope = Math.atan2(rp.h, rp.len), long = Math.hypot(rp.len, rp.h);
      const wedge = new T.BufferGeometry(), w = rp.wid / 2, L = rp.len / 2, h = rp.h;
      const A = [-w, 0, -L], B = [w, 0, -L], C = [w, 0, L], D = [-w, 0, L], E = [w, h, L], F = [-w, h, L];
      const tris = [A, F, E, A, E, B, D, C, E, D, E, F, B, E, C, A, D, F];
      wedge.setAttribute('position', new T.Float32BufferAttribute(tris.flat(), 3));
      wedge.computeVertexNormals();
      k.add(wedge, 0x8a5a36, rp.x, 0.01, rp.z, 0, rp.rot);
      // planks, hazard stripes and side rails on the slope
      const on = (u, v, up) => [rp.x + u * sin + v * cos, h * (u / rp.len + 0.5) + up, rp.z + u * cos - v * sin];
      for (let i = 0; i < 9; i++) {
        const [x, y, z] = on(-L + (i + 0.5) * rp.len / 9, 0, 0.05);
        k.box(rp.wid - 0.5, 0.1, long / 9 - 0.14, i === 8 ? 0xffc928 : i % 2 ? 0xc99054 : 0xb57f47, x, y, z, -slope, rp.rot);
      }
      for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
        const [x, y, z] = on(-L + (i + 0.5) * rp.len / 8, s * (w - 0.12), 0.12);
        k.box(0.3, 0.22, long / 8, i % 2 ? 0xffc928 : DARK, x, y, z, -slope, rp.rot);
      }
    }
    // Boost arrows and conveyor belts lie flat on the ground; their arrows move (see update).
    const arrows = [];
    for (const p of arena.pads || []) {
      const sin = Math.sin(p.rot), cos = Math.cos(p.rot), L = p.long || 3.4, W = p.wide || 2.6;
      k.box(W * 2, 0.08, L * 2, p.belt ? 0x35323c : 0x2a1f4c, p.x, 0.04, p.z, 0, p.rot);
      for (const s of [-1, 1]) (p.belt ? k : glow).box(0.24, 0.24, L * 2, p.belt ? 0xffb52b : 0x4dd8ff, p.x + s * W * cos, 0.1, p.z - s * W * sin, 0, p.rot);
      const n = p.belt ? 6 : 3, a = new Kit();
      for (const s of [-1, 1]) a.box(W * 0.75, 0.05, 0.5, p.belt ? 0xffc928 : 0xff8be0, s * W * 0.27, 0, 0, 0, s * 0.7, 0);
      for (let i = 0; i < n; i++) { const m = i ? arrows[arrows.length - 1].m.clone() : a.bake(new T.MeshBasicMaterial({ vertexColors: true })); m.castShadow = false; m.rotation.y = p.rot; group.add(m); arrows.push({ m, p, L, sin, cos, at: i / n, speed: p.belt ? 0.22 : 0.9 }); }
    }
    // Stamping presses: a frame overhead and a plate that drops.
    const plates = (arena.stampers || []).map(p => {
      for (const s of [-1, 1]) { k.box(0.7, 9, 0.7, 0xffb52b, p.x + s * (p.r + 1.2), 4.5, p.z); for (let i = 0; i < 5; i++) k.box(0.74, 0.5, 0.74, DARK, p.x + s * (p.r + 1.2), 0.8 + i * 1.8, p.z); }
      k.box(p.r * 2 + 3.4, 1, 1.4, 0xffb52b, p.x, 9.2, p.z); k.cyl(1.1, 1.1, 0.9, DARK, p.x, 8.4, p.z);
      const a = new Kit(); a.cyl(p.r * 0.92, p.r * 0.96, 0.9, STEEL, 0, 0.45, 0, 0, 0, 0, 18); a.torus(p.r * 0.92, 0.2, 0xe8433a, 0, 0.85, 0, Math.PI / 2); a.cyl(0.6, 0.6, 9, CHROME, 0, 5.2, 0);
      const m = a.bake(); m.position.set(p.x, 7, p.z); group.add(m);
      return { m, p };
    });
    // Weeds and loose bolts.
    for (let i = 0; i < 130; i++) {
      const x = (r() - 0.5) * half * 1.95, z = (r() - 0.5) * half * 1.95;
      if (sim.height(x, z) > 0.05) continue;
      if (r() < 0.6) for (let j = 0; j < 3; j++) k.cone(0.12, 0.5 + r() * 0.4, look.snow ? 0xcfe6f8 : look.night ? 0x5fae8a : arena.stampers ? 0x8a8a5a : 0x7f9a44, x + (r() - 0.5) * 0.5, 0.2, z + (r() - 0.5) * 0.5, (r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6, 4);
      else k.box(0.3 + r() * 0.5, 0.08, 0.15 + r() * 0.3, pick(r, JUNK), x, 0.05, z, 0, r() * 7, 0);
    }
    group.add(k.bake());
    if (glow.pos.length) { const m = glow.bake(new T.MeshBasicMaterial({ vertexColors: true })); m.castShadow = false; group.add(m); }

    // Distant scenery: hills, water tower, dead crane, clouds.
    const s = new Kit();
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2, d = 150 + r() * 60;
      s.cone(30 + r() * 30, 16 + r() * 26, pick(r, look.hills), Math.sin(a) * d, 6, Math.cos(a) * d, 0, r() * 3, 0, 6);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) s.cyl(0.6, 0.6, 22, STEEL, -78 + sx * 4, 11, -70 + sz * 4);
    s.cyl(8, 8, 9, 0x6fb3c9, -78, 25, -70); s.cone(8.6, 5, 0xc4603a, -78, 32, -70);
    s.box(2, 36, 2, 0xe0951c, 84, 18, 40); s.box(34, 1.6, 1.6, 0xe0951c, 72, 36, 40); s.box(0.2, 12, 0.2, DARK, 58, 30, 40); s.torus(2.4, 0.8, RUBBER, 58, 22, 40);
    const far2 = new Kit();
    if (look.night) { // big wheel and stars
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; far2.ball(1.7, [0xff5db0, 0x4dd8ff, 0xffd23e, 0x7dff95][i % 4], -70 + Math.sin(a) * 24, 32 + Math.cos(a) * 24, 90); far2.box(0.5, 24, 0.5, 0x8a6ad0, -70 + Math.sin(a) * 12, 32 + Math.cos(a) * 12, 90, 0, 0, -a); }
      far2.torus(24, 0.6, 0xffa0dc, -70, 32, 90); for (const q of [-1, 1]) far2.box(1, 34, 1, 0x6a4ab0, -70 + q * 8, 16, 90, 0, 0, q * 0.46);
      for (let i = 0; i < 90; i++) { const a = r() * 7, e = 0.12 + r() * 0.9, d = 260; far2.ball(0.5 + r() * 0.7, 0xfff6d8, Math.sin(a) * d * Math.cos(e), Math.sin(e) * d, Math.cos(a) * d * Math.cos(e)); }
      far2.ball(13, 0xfff2c0, 110, 120, -180);
    }
    if (arena.stampers) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3, d = 95 + r() * 35, h = 26 + r() * 22; s.box(24, h * 0.5, 14, pick(r, [0x4a4050, 0x55454a, 0x3d3644]), Math.sin(a) * d, h * 0.25, Math.cos(a) * d, 0, a); s.cyl(2, 2.6, h, 0x6d5a58, Math.sin(a) * d + 6, h / 2, Math.cos(a) * d); for (let j = 0; j < 4; j++) far2.box(2, 2.4, 0.6, 0xffb95a, Math.sin(a) * (d - 7.4) + Math.cos(a) * (j * 4.5 - 7), h * 0.3, Math.cos(a) * (d - 7.4) - Math.sin(a) * (j * 4.5 - 7), 0, a); }
    if (far2.pos.length) { const m = far2.bake(new T.MeshBasicMaterial({ vertexColors: true, fog: false })); m.castShadow = false; group.add(m); }
    if (!look.night) for (let i = 0; i < 12; i++) {
      const x = (r() - 0.5) * 320, z = (r() - 0.5) * 320, y = 60 + r() * 25;
      for (let j = 0; j < 4; j++) s.ball(5 + r() * 5, arena.stampers ? 0xc98a6a : 0xffffff, x + j * 6 - 9, y + r() * 3, z + r() * 5, 1.2, 0.6, 1);
    }
    const scenery = s.bake(); scenery.castShadow = false; group.add(scenery);
    const board = sign(...arena.sign);
    board.position.set(0, 9, half + 6); board.rotation.y = Math.PI; group.add(board);
    const post = new Kit(); post.box(0.7, 9, 0.7, RUST, -7, 3.5, half + 6.4); post.box(0.7, 9, 0.7, RUST, 7, 3.5, half + 6.4); group.add(post.bake());

    // Moving parts.
    const sweepers = sim.sweepers.map(sw => {
      const g = new T.Group(), arm = new Kit();
      for (let i = 1.4; i < sw.len - 1.2; i += 0.55) arm.torus(0.28, 0.08, STEEL, 0, 1.5 + (1 - i / sw.len) * 6, i, i % 1.1 > 0.5 ? 0 : Math.PI / 2, Math.PI / 2);
      arm.torus(1.2, 0.55, RUBBER, 0, 1.6, sw.len, 0, Math.PI / 2);
      arm.cyl(0.65, 0.65, 0.7, 0xe8433a, 0, 1.6, sw.len, 0, 0, Math.PI / 2);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 7; arm.cone(0.24, 0.8, CHROME, 0, 1.6 + Math.cos(a) * 1.85, sw.len + Math.sin(a) * 1.85, a, 0, 0, 5); }
      g.add(arm.bake()); g.position.set(sw.x, 0, sw.z); group.add(g);
      return g;
    });

    // The painted horses on the carnival's carousel.
    let ride = null;
    const hub = arena.circles.find(c => c.kind === 'carousel');
    if (hub) {
      const c = new Kit(), g2 = new Kit(), R = hub.r;
      c.cyl(R, R + 0.2, 0.5, 0x8b52d9, 0, 0.25, 0, 0, 0, 0, 18); c.cyl(1.1, 1.1, 5, 0xffc23a, 0, 2.7, 0); c.cone(R * 1.12, 2, 0xe8262f, 0, 6.2, 0, 0, 0, 0, 16); c.cone(R * 0.6, 1.1, 0xffffff, 0, 6.72, 0, 0, 0, 0, 16);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * 6.283, x = Math.sin(a) * R * 0.74, z = Math.cos(a) * R * 0.74, y = 1.7 + (i % 2) * 0.6, col = [0xffffff, 0xff9cc9, 0x9fe3ff, 0xffe9a0][i % 4];
        c.cyl(0.07, 0.07, 5, 0xffc23a, x, 2.8, z); c.box(0.5, 0.6, 1.3, col, x, y, z, 0, a + Math.PI / 2); c.box(0.32, 0.8, 0.36, col, x + Math.cos(a) * 0.7, y + 0.5, z - Math.sin(a) * 0.7, 0, a + Math.PI / 2); c.box(0.54, 0.2, 0.5, 0xe8262f, x, y + 0.35, z, 0, a + Math.PI / 2);
        g2.ball(0.24, i % 2 ? 0xffd23e : 0xff5db0, Math.sin(a) * R * 1.05, 5.25, Math.cos(a) * R * 1.05); g2.ball(0.24, 0x4dd8ff, Math.sin(a + 0.39) * R * 1.05, 5.25, Math.cos(a + 0.39) * R * 1.05);
      }
      ride = new T.Group(); const lamps = g2.bake(new T.MeshBasicMaterial({ vertexColors: true })); lamps.castShadow = false;
      ride.add(c.bake(), lamps); ride.position.set(hub.x, 0, hub.z); group.add(ride);
    }

    /* Moving scenery that does not affect play, plus the press plates. */
    const update = (time, dt) => {
      if (ride) ride.rotation.y -= dt * 0.5;
      for (const a of arrows) { const u = ((time * a.speed + a.at) % 1 - 0.5) * 2 * (a.L - 0.5); a.m.position.set(a.p.x + a.sin * u, 0.12, a.p.z + a.cos * u); }
      for (const { m, p } of plates) {
        const t = (time + p.at) % p.every;   // warning for 1.1 s, slam, then a slow lift
        m.position.y = t < 0.95 ? 7 : t < 1.1 ? 7 - 6.9 * (t - 0.95) / 0.15 : t < 1.6 ? 0.1 : Math.min(7, 0.1 + (t - 1.6) * 3.4);
      }
    };
    return { group, sweepers, update };
  };
})();
