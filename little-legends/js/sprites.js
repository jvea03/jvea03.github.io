/* Original pixel art, painted in code: fill a tiny grid with shapes, then add a 1px outline. */
(function () {
  const INK = '#1b1430';

  function painter(g) {
    const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
    return {
      r(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); },
      e(cx, cy, rx, ry, c) {
        for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
          for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
            const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
            if (dx * dx + dy * dy <= 1) px(x, y, c);
          }
      },
      p: px,
    };
  }

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function outline(c) {
    const g = c.getContext('2d'), img = g.getImageData(0, 0, c.width, c.height), d = img.data, w = c.width, h = c.height;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200;
    const edge = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) edge.push(x, y);
    g.fillStyle = INK;
    for (let i = 0; i < edge.length; i += 2) g.fillRect(edge[i], edge[i + 1], 1, 1);
    return c;
  }
  function tint(src, color, alpha) {
    const c = canvas(src.width, src.height), g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = alpha; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function mirror(src) {
    const c = canvas(src.width, src.height), g = c.getContext('2d');
    g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
    return c;
  }
  /* light from above: brighten top edges, darken undersides */
  function shade(c) {
    const g = c.getContext('2d'), img = g.getImageData(0, 0, c.width, c.height), d = img.data, w = c.width, h = c.height;
    const empty = (x, y) => x < 0 || y < 0 || x >= w || y >= h || d[(y * w + x) * 4 + 3] < 200;
    const change = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (empty(x, y)) continue;
      const k = empty(x, y - 1) ? 1.22 : empty(x, y + 1) ? 0.68 : empty(x, y + 2) || empty(x + 1, y) ? 0.84 : 1;
      if (k !== 1) change.push((y * w + x) * 4, k);
    }
    for (let i = 0; i < change.length; i += 2) for (let n = 0; n < 3; n++) d[change[i] + n] = Math.min(255, d[change[i] + n] * change[i + 1]);
    g.putImageData(img, 0, 0);
    return c;
  }
  function make(w, h, draw) {
    const frames = [0, 1].map(f => { const c = canvas(w, h); draw(painter(c.getContext('2d')), f); return outline(shade(c)); });
    const set = list => ({ r: list, l: list.map(mirror) });
    return { w, h, normal: set(frames), flash: set(frames.map(c => tint(c, '#fff', 1))), ice: set(frames.map(c => tint(c, '#7fd8ff', 0.65))) };
  }

  const eyes = (p, x1, x2, y, angry) => {
    for (const x of [x1, x2]) { p.r(x, y, 2, 3, '#fff'); p.r(x + 1, y + 1, 1, 2, INK); }
    if (angry) { p.r(x1, y - 1, 2, 1, INK); p.p(x1 + 2, y, INK); p.r(x2, y - 1, 2, 1, INK); p.p(x2 - 1, y, INK); }
  };
  const feet = (p, f, x1, x2, y, c) => { p.r(x1, y - (f ? 1 : 0), 3, 2, c); p.r(x2, y - (f ? 0 : 1), 3, 2, c); };

  const DEFS = {
    bonk: [20, 22, (p, f) => {
      p.r(9, 1, 3, 3, '#e8455c'); p.r(6, 2, 4, 2, '#e8455c'); p.r(5, 3, 2, 2, '#b4293f');
      p.r(6, 15, 8, 5, '#3f6fe0'); p.r(9, 15, 2, 5, '#ffd84a'); p.r(4, 15, 2, 3, '#aab6cc'); p.r(14, 15, 2, 3, '#aab6cc');
      p.e(10, 10, 7, 6.5, '#c8d2e6'); p.r(4, 8, 12, 2, '#eef3fc'); p.r(5, 10, 11, 4, '#3a3358');
      p.r(8, 11, 2, 2, '#fff'); p.r(13, 11, 2, 2, '#fff'); p.r(10, 4, 1, 6, '#8d99b4');
      feet(p, f, 6, 11, 20, '#6b4a2f');
    }],
    sparky: [20, 22, (p, f) => {
      p.r(9, 1, 2, 4, '#8d99b4'); p.r(8, 1, 4, 2, f ? '#fff59a' : '#ffd84a');
      p.r(4, 5, 12, 9, '#f08a34'); p.r(5, 4, 10, 1, '#f08a34'); p.r(4, 5, 12, 1, '#ffb05c');
      p.r(6, 7, 9, 5, '#14324a'); p.r(8, 8, 2, 3, '#7ef4ff'); p.r(12, 8, 2, 3, '#7ef4ff');
      p.r(2, 8, 2, 3, '#8d99b4'); p.r(16, 8, 2, 3, '#8d99b4');
      p.r(6, 14, 8, 5, '#c8d2e6'); p.r(9, 15, 2, 2, '#ff5a5a');
      p.r(3, 14, 2, 4, '#8d99b4'); p.r(15, 14, 2, 4, '#8d99b4');
      feet(p, f, 6, 11, 20, '#5a6480');
    }],
    ember: [22, 22, (p, f) => {
      p.r(2, f ? 9 : 7, 4, 6, '#ffb43c'); p.r(1, f ? 10 : 8, 2, 3, '#ffb43c');
      p.r(2, 17, 5, 2, '#e8533a'); p.r(1, 15, 2, 3, '#ffd84a');
      p.e(10, 15, 5, 5, '#e8533a'); p.e(11, 16, 3, 3.5, '#ffd9a0');
      p.r(7, 2, 2, 4, '#fff1c8'); p.r(13, 2, 2, 4, '#fff1c8');
      p.e(12, 9, 6.5, 5.5, '#f2663f'); p.r(15, 9, 6, 4, '#f2663f'); p.p(19, 9, INK);
      p.r(17, 12, 3, 1, INK); eyes(p, 10, 15, 6);
      feet(p, f, 7, 12, 20, '#b4392a');
    }],
    spore: [22, 22, (p, f) => {
      p.r(7, 11, 8, 8, '#f6e6c8'); p.r(5, 14, 2, 3, '#f6e6c8'); p.r(15, 14, 2, 3, '#f6e6c8');
      p.e(11, 8, 9.5, 6.5, '#9a55d6'); p.r(2, 10, 18, 2, '#7a3bb0');
      p.e(7, 6, 2, 2, '#e9d4ff'); p.e(15, 7, 2.2, 2, '#e9d4ff'); p.e(11, 3.5, 1.5, 1.2, '#e9d4ff');
      eyes(p, 8, 12, 13); p.r(10, 17, 3, 1, INK); p.p(7, 16, '#ff9bb0'); p.p(14, 16, '#ff9bb0');
      feet(p, f, 7, 12, 20, '#c9a877');
    }],
    quack: [22, 22, (p, f) => {
      p.e(10, 15, 6, 5, '#ffd84a'); p.e(8, 15, 3, 2.5, '#f0b62c'); p.r(2, 12, 3, 3, '#ffd84a');
      p.e(12, 9, 5.5, 5, '#ffe36e'); p.r(16, 10, 5, 2, '#ff8a2a'); p.r(16, 12, 4, 1, '#d96a12');
      p.r(5, 3, 13, 3, '#2b2540'); p.r(7, 1, 9, 3, '#2b2540'); p.r(10, 2, 3, 2, '#fff'); p.r(5, 5, 13, 1, '#c8394a');
      p.r(9, 7, 3, 3, INK); p.r(9, 6, 8, 1, INK); p.r(14, 7, 2, 3, '#fff'); p.r(15, 8, 1, 2, INK);
      feet(p, f, 6, 11, 20, '#ff8a2a');
    }],
    frosty: [22, 22, (p, f) => {
      p.r(5, 2, 2, 4, '#8fc7ff'); p.r(15, 2, 2, 4, '#8fc7ff');
      p.e(11, 10, 7.5, 6.5, '#eef9ff'); p.e(11, 16, 6, 4.5, '#eef9ff');
      p.e(3.5, 14, 2, 2.5, '#cfe9ff'); p.e(18.500, 14, 2, 2.500, '#cfe9ff');
      p.e(11, 11, 5, 3.8, '#a9d8ff'); eyes(p, 7, 13, 8); p.r(10, 12, 3, 2, '#3a5a99');
      p.r(5, 15, 12, 2, '#e8455c'); p.r(14, 17, 3, f ? 3 : 4, '#e8455c');
      feet(p, f, 6, 13, 20, '#8fc7ff');
    }],

    grumpcap: [18, 18, (p, f) => {
      p.r(6, 9, 6, 6, '#f2dfbd'); p.e(9, 7, 8, 5.5, '#e0473f'); p.r(2, 9, 14, 1, '#a82c33');
      p.e(5, 5, 1.6, 1.4, '#fff3e0'); p.e(12, 4, 2, 1.6, '#fff3e0');
      p.p(6, 10, INK); p.p(7, 11, INK); p.p(11, 10, INK); p.p(10, 11, INK);
      p.r(7, 12, 1, 1, INK); p.r(10, 12, 1, 1, INK); p.r(8, 14, 2, 1, INK);
      feet(p, f, 5, 10, 16, '#b98f5e');
    }],
    buzzby: [16, 16, (p, f) => {
      p.e(5, f ? 4 : 5, 3, f ? 3 : 2, '#d8f4ff'); p.e(10, f ? 4 : 5, 3, f ? 3 : 2, '#d8f4ff');
      p.e(8, 9, 6, 4.5, '#ffcf2e'); p.r(5, 5, 2, 9, '#3a2a20'); p.r(9, 5, 2, 9, '#3a2a20'); p.r(1, 9, 2, 1, '#3a2a20');
      p.r(11, 7, 3, 3, '#fff'); p.r(12, 8, 2, 2, INK); p.r(11, 6, 3, 1, INK);
    }],
    prickle: [20, 18, (p, f) => {
      for (let i = 0; i < 6; i++) p.r(2 + i * 2.5 | 0, 3 + (i % 2), 2, 5, '#7a4b2a');
      p.r(1, 8, 3, 2, '#7a4b2a'); p.r(2, 5, 2, 2, '#7a4b2a');
      p.e(9, 10, 8, 5, '#9b6335'); p.e(14, 11, 4.5, 4, '#f0cfa0');
      p.r(17, 11, 2, 2, INK); p.r(13, 9, 2, 2, '#fff'); p.p(14, 10, INK); p.r(12, 8, 3, 1, INK);
      feet(p, f, 5, 11, 15, '#5a3520');
    }],
    spitbud: [18, 20, (p, f) => {
      p.r(8, 11, 2, 7, '#3f9a45'); p.r(3, 15, 5, 3, '#55bb52'); p.r(10, 14, 5, 3, '#55bb52');
      const s = f ? 1 : 0;
      p.e(9, 3 - s + 1, 3, 3, '#ff6fb0'); p.e(4, 7, 3.2, 3, '#ff6fb0'); p.e(14, 7, 3.2, 3, '#ff6fb0');
      p.e(5.500, 11, 3, 2.800, '#ff6fb0'); p.e(12.500, 11, 3, 2.800, '#ff6fb0');
      p.e(9, 8, 4.5, 4.5, '#ffd84a'); eyes(p, 6, 10, 6, true); p.e(9, 11, 1.8, 1.4, '#6a1a3a');
    }],
    chonk: [28, 24, (p, f) => {
      p.e(13, 20, 12, 2.6, '#a8d672'); p.e(22, 16, 4.5, 6.5, '#a8d672');
      p.r(20, f ? 4 : 5, 1, 7, '#a8d672'); p.r(24, f ? 5 : 4, 1, 7, '#a8d672');
      p.r(19, f ? 3 : 4, 3, 3, '#fff'); p.r(23, f ? 4 : 3, 3, 3, '#fff'); p.p(21, f ? 4 : 5, INK); p.p(25, f ? 5 : 4, INK);
      p.e(12, 12, 10.5, 9.5, '#8a6ad0'); p.e(12, 12, 7, 6.5, '#b08ee8'); p.e(12, 12, 4, 3.5, '#8a6ad0'); p.e(12, 12, 1.5, 1.5, '#d9c4ff');
      p.r(19, 13, 2, 1, INK); p.r(23, 13, 2, 1, INK); p.r(21, 16, 3, 1, INK);
    }],
    puffball: [18, 18, (p, f) => {
      p.e(9, 10, f ? 7.5 : 7, f ? 6.5 : 7, '#ffb3c8'); p.e(6, 7, 2, 2, '#ffe0ea'); p.e(12, 14, 1.5, 1.5, '#e87d9c');
      eyes(p, 5, 11, 9, true); p.r(7, 14, 4, 1, INK);
      p.r(9, 1, 1, 3, '#5a3520'); p.r(9, 0, 2, 2, f ? '#fff59a' : '#ff8a2a');
      feet(p, f, 5, 11, 16, '#c95f80');
    }],
    queen: [40, 40, (p, f) => {
      p.e(9, f ? 11 : 14, 9, f ? 8 : 6, '#d8f4ff'); p.e(31, f ? 11 : 14, 9, f ? 8 : 6, '#d8f4ff');
      p.e(20, 25, 12, 11, '#ffcf2e'); p.r(9, 22, 22, 3, '#3a2a20'); p.r(9, 29, 22, 3, '#3a2a20'); p.r(19, 36, 3, 3, '#3a2a20');
      p.e(20, 14, 9, 8, '#ffdf66');
      p.r(14, 3, 12, 5, '#ffd23c'); for (const x of [14, 19, 24]) p.r(x, 1, 2, 2, '#ffd23c'); p.r(19, 5, 2, 2, '#e8455c');
      eyes(p, 15, 23, 12, true); p.r(18, 18, 4, 1, INK); p.p(13, 17, '#ff8aa0'); p.p(26, 17, '#ff8aa0');
      p.r(5, 25 + f, 4, 2, '#3a2a20'); p.r(31, 25 + (1 - f), 4, 2, '#3a2a20');
    }],
    baron: [56, 56, (p, f) => {
      p.r(17, 30, 22, 20, '#f2dfbd'); p.r(17, 30, 4, 20, '#d9c094');
      p.r(9, 32 + f, 8, 5, '#f2dfbd'); p.r(39, 32 + (1 - f), 8, 5, '#f2dfbd');
      p.e(8, 36 + f, 4, 4, '#fff'); p.e(48, 36 + (1 - f), 4, 4, '#fff');
      p.e(28, 21, 26, 15, '#8e2f8a'); p.e(28, 19, 24, 12, '#b443a4'); p.r(6, 29, 44, 3, '#6a1f6a');
      p.e(13, 17, 4, 3.500, '#ffe6fb'); p.e(43, 19, 4.500, 4, '#ffe6fb'); p.e(28, 12, 4, 3, '#ffe6fb'); p.e(20, 26, 2.500, 2, '#ffe6fb'); p.e(37, 27, 2, 1.500, '#ffe6fb');
      p.r(19, 2, 18, 7, '#ffd23c'); for (const x of [19, 27, 35]) p.r(x, 0, 2, 3, '#ffd23c'); p.r(27, 5, 2, 2, '#e8455c'); p.r(22, 6, 2, 2, '#4fc3ff'); p.r(32, 6, 2, 2, '#4fc3ff');
      p.r(20, 34, 5, 5, '#fff'); p.r(31, 34, 5, 5, '#fff'); p.r(22, 36, 3, 3, INK); p.r(31, 36, 3, 3, INK);
      for (let i = 0; i < 6; i++) { p.r(19 + i, 32 + Math.floor(i / 2), 1, 2, INK); p.r(36 - i, 32 + Math.floor(i / 2), 1, 2, INK); }
      p.e(23, 43, 5, 2.200, '#5a3520'); p.e(33, 43, 5, 2.200, '#5a3520'); p.r(17, 40, 2, 3, '#5a3520'); p.r(37, 40, 2, 3, '#5a3520');
      p.r(25, 46, 6, 2, '#6a1a3a');
      feet(p, f, 19, 31, 50, '#b98f5e'); p.r(19, 50 - f, 6, 3, '#b98f5e'); p.r(31, 49 + f, 6, 3, '#b98f5e');
    }],
  };

  const cache = {};
  LL.sprite = name => cache[name] || (cache[name] = make(...DEFS[name]));

  /* Small single-frame art: pickups, projectiles, upgrade icons. */
  const ICONS = {
    gem1: [7, 9, p => { p.r(2, 1, 3, 7, '#59e1ff'); p.r(1, 3, 5, 3, '#59e1ff'); p.r(2, 2, 1, 3, '#e6fdff'); }],
    gem2: [8, 10, p => { p.r(2, 1, 4, 8, '#6dff8a'); p.r(1, 3, 6, 4, '#6dff8a'); p.r(2, 2, 2, 3, '#eaffef'); }],
    gem3: [10, 12, p => { p.r(3, 1, 4, 10, '#ff6be0'); p.r(1, 3, 8, 6, '#ff6be0'); p.r(3, 3, 2, 4, '#ffe6fa'); }],
    heart: [13, 12, p => { p.e(4, 4, 3, 3, '#ff4d6d'); p.e(9, 4, 3, 3, '#ff4d6d'); for (let i = 0; i < 5; i++) p.r(2 + i, 5 + i, 9 - i * 2, 1, '#ff4d6d'); p.r(3, 3, 2, 2, '#fff'); }],
    magnet: [13, 13, p => { p.e(6.5, 6, 5, 5, '#e8455c'); p.e(6.500, 6, 2, 2.500, '#1b1430'); p.r(4, 6, 5, 6, '#1b1430'); p.r(2, 9, 3, 3, '#dfe6f3'); p.r(8, 9, 3, 3, '#dfe6f3'); }],
    bomb: [13, 14, p => { p.e(6, 8, 5, 5, '#3a3358'); p.r(5, 2, 3, 2, '#8d99b4'); p.r(8, 1, 3, 1, '#ffd84a'); p.r(3, 6, 2, 2, '#c8d2e6'); }],
    chest: [16, 13, p => { p.r(1, 2, 14, 10, '#a8612c'); p.r(1, 2, 14, 4, '#c97a38'); p.r(1, 6, 14, 1, '#ffd23c'); p.r(7, 5, 2, 4, '#ffd23c'); p.r(2, 2, 2, 10, '#ffd23c'); p.r(12, 2, 2, 10, '#ffd23c'); }],
    ball: [9, 9, p => { p.e(4.500, 4.500, 3.500, 3.500, '#4a4466'); p.r(2, 2, 2, 2, '#c8d2e6'); }],
    snow: [9, 9, p => { p.e(4.500, 4.500, 3.500, 3.500, '#eefaff'); p.r(4, 4, 2, 2, '#9ed8ff'); }],
    seed: [8, 8, p => { p.e(4, 4, 3, 3, '#ff3d7f'); p.r(2, 2, 2, 2, '#ffd0e0'); }],
    spore: [9, 9, p => { p.e(4.500, 4.500, 3.500, 3.500, '#c84fd8'); p.r(3, 3, 2, 2, '#ffd8ff'); }],
    star: [11, 11, p => { p.r(4, 1, 3, 9, '#ffe45c'); p.r(1, 4, 9, 3, '#ffe45c'); p.r(3, 3, 5, 5, '#ffe45c'); p.r(4, 4, 2, 2, '#fff'); }],

    might: [14, 14, p => { p.r(6, 1, 3, 8, '#dfe6f3'); p.r(3, 8, 9, 2, '#ffd23c'); p.r(6, 10, 3, 3, '#a8612c'); }],
    haste: [14, 14, p => { p.r(7, 1, 4, 3, '#ffe45c'); p.r(5, 4, 4, 3, '#ffe45c'); p.r(4, 6, 7, 2, '#ffe45c'); p.r(6, 8, 3, 3, '#ffe45c'); p.r(4, 11, 3, 2, '#ffe45c'); }],
    boots: [14, 14, p => { p.r(4, 2, 5, 8, '#c9542c'); p.r(4, 9, 8, 3, '#c9542c'); p.r(1, 4, 2, 1, '#fff'); p.r(1, 7, 2, 1, '#fff'); p.r(4, 2, 5, 2, '#ffd23c'); }],
    regen: [14, 14, p => { p.e(7, 7, 5.500, 4, '#c97a38'); p.e(7, 6, 5.500, 3, '#f0c070'); p.r(4, 5, 1, 1, '#fff'); p.r(8, 4, 1, 1, '#fff'); p.r(2, 9, 10, 3, '#a8612c'); }],
    crit: [14, 14, p => { p.e(4.500, 4.500, 3.500, 3.500, '#4cc95a'); p.e(9.500, 4.500, 3.500, 3.500, '#4cc95a'); p.e(4.500, 9.500, 3.500, 3.500, '#4cc95a'); p.e(9.500, 9.500, 3.500, 3.500, '#4cc95a'); p.r(6, 6, 2, 2, '#eaffef'); }],
    extra: [14, 14, p => { p.e(4, 9, 3, 3, '#8fb4ff'); p.e(10, 9, 3, 3, '#8fb4ff'); p.e(7, 4, 3, 3, '#cfe0ff'); }],
    area: [14, 14, p => { p.e(7, 7, 6, 6, '#ff9a3c'); p.e(7, 7, 4, 4, '#1b1430'); p.e(7, 7, 2, 2, '#ffd84a'); }],
    hearty: [14, 14, p => { p.e(4.500, 5, 3.500, 3.500, '#ff4d6d'); p.e(9.500, 5, 3.500, 3.500, '#ff4d6d'); for (let i = 0; i < 6; i++) p.r(2 + i, 6 + i, Math.max(1, 10 - i * 2), 1, '#ff4d6d'); }],
    shield: [14, 14, p => { p.e(7, 7, 6, 6, '#6fd3ff'); p.e(7, 7, 4, 4, '#c8f1ff'); p.r(4, 4, 3, 2, '#fff'); }],
    armor: [14, 14, p => { p.r(2, 2, 10, 6, '#aab6cc'); p.r(3, 8, 8, 2, '#aab6cc'); p.r(5, 10, 4, 2, '#aab6cc'); p.r(6, 3, 2, 8, '#ffd23c'); }],
    orbit: [14, 14, p => { p.r(5, 2, 4, 10, '#ffe45c'); p.r(2, 5, 10, 4, '#ffe45c'); p.r(6, 6, 2, 2, '#fff'); }],
    skyzap: [14, 14, p => { p.e(5, 3.500, 3.500, 2.800, '#cfd8ff'); p.e(9, 4, 4, 3, '#cfd8ff'); p.r(6, 7, 3, 3, '#ffe45c'); p.r(5, 9, 3, 2, '#ffe45c'); p.r(6, 11, 2, 2, '#ffe45c'); }],
    trail: [14, 14, p => { p.e(7, 9, 4.500, 4, '#ff6a2a'); p.r(6, 2, 2, 5, '#ff6a2a'); p.r(9, 4, 2, 4, '#ff6a2a'); p.e(7, 10, 2, 2.500, '#ffe45c'); }],
    nova: [14, 14, p => { p.r(6, 1, 2, 12, '#bdeaff'); p.r(1, 6, 12, 2, '#bdeaff'); for (let i = 2; i < 12; i++) { p.p(i, i, '#8fd4ff'); p.p(i, 13 - i, '#8fd4ff'); } }],
  };
  const icons = {};
  LL.icon = name => {
    if (icons[name]) return icons[name];
    const [w, h, draw] = ICONS[name], c = canvas(w, h);
    draw(painter(c.getContext('2d')));
    return (icons[name] = outline(c));
  };
  LL.makeCanvas = canvas;
  LL.painter = painter;
  LL.outline = outline;
  LL.art = { DEFS, ICONS, eyes, feet, INK };
})();
