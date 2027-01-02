// All the pictures, drawn in code like old railway posters: flat shapes, a light side and a shaded side, no outlines.
const Art = (() => {
  const { TOWN, REC, RAIL } = DATA, TAU = Math.PI * 2;
  const P = (g, c, f) => { g.fillStyle = c; g.beginPath(); f(g); g.fill(); };
  const poly = (g, c, ...a) => P(g, c, () => { for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.closePath(); });
  const el = (g, c, x, y, rx, ry = rx, r = 0) => P(g, c, () => g.ellipse(x, y, rx, ry, r, 0, TAU));
  const rr = (g, c, x, y, w, h, r = 0) => P(g, c, () => g.roundRect(x, y, w, h, r));
  const ln = (g, c, w, ...a) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.stroke(); };
  const arc = (g, c, w, x, y, r, a, b) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  const at = (g, x, y, s, r, f) => { g.save(); g.translate(x, y); g.scale(s, s); g.rotate(r || 0); f(); g.restore(); };
  // Shade everything a shape covers on its right side.
  const shade = (g, f, x, a = .16) => { g.save(); g.beginPath(); f(g); g.clip(); g.fillStyle = `rgba(59,22,51,${a})`; g.fillRect(x, -400, 800, 800); g.restore(); };
  const INK = '#3b1633';

  // ---------- ingredients, in a 100 by 100 box round 0,0 ----------
  const leaf = (g, x, y, r, c = '#4f9a5b', s = 1) => at(g, x, y, s, r, () => { P(g, c, () => { g.moveTo(0, 0); g.quadraticCurveTo(12, -12, 26, 0); g.quadraticCurveTo(12, 12, 0, 0); }); });
  const fruit = (g, c, x, y, r) => { el(g, c, x, y, r); shade(g, () => g.arc(x, y, r, 0, TAU), x + r * .25); el(g, '#ffffff99', x - r * .35, y - r * .4, r * .2, r * .14, -.6); };
  const nut = (g, x, y, r, c) => at(g, x, y, 1, r, () => { el(g, c, 0, 0, 22, 15); ln(g, '#00000030', 3, -18, 0, -8, -5, 0, 2, 9, -4, 18, 0); });
  const blossom = (g, x, y, s, c = '#e0557f', d = '#b93261') => at(g, x, y, s, 0, () => { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; el(g, i % 2 ? c : '#ee7397', Math.cos(a) * 15, Math.sin(a) * 15, 16); } el(g, d, 0, 0, 14); arc(g, '#ff9db9', 4, 0, 0, 8, 0, 4.4); });
  const pepper = g => { P(g, '#e0352b', () => { g.moveTo(-22, -24); g.quadraticCurveTo(22, -34, 24, 2); g.quadraticCurveTo(24, 30, -14, 40); g.quadraticCurveTo(6, 20, -2, 2); g.quadraticCurveTo(-8, -10, -22, -24); }); ln(g, '#ff8a70', 4, 8, -14, 14, 0, 12, 12); ln(g, '#4f9a5b', 8, -14, -26, -22, -40); el(g, '#4f9a5b', -10, -24, 13, 7, .3); };
  const DRAW = {
    batter(g) { P(g, '#8ecae0', () => { g.moveTo(-40, -8); g.lineTo(40, -8); g.quadraticCurveTo(38, 34, 0, 36); g.quadraticCurveTo(-38, 34, -40, -8); }); shade(g, () => { g.moveTo(-40, -8); g.lineTo(40, -8); g.quadraticCurveTo(38, 34, 0, 36); g.quadraticCurveTo(-38, 34, -40, -8); }, 10); el(g, '#f6d68a', 0, -8, 40, 11); el(g, '#fbe7b2', -8, -10, 20, 5); ln(g, '#b9824c', 7, 10, -12, 32, -40); P(g, '#f6d68a', () => { g.moveTo(-34, -5); g.quadraticCurveTo(-30, 18, -24, 8); g.quadraticCurveTo(-20, 0, -16, 0); }); },
    butter(g) { rr(g, '#c9dfe8', -42, 16, 84, 10, 5); poly(g, '#ffe28a', -32, -8, 12, -8, 12, 18, -32, 18); poly(g, '#f2c250', 12, -8, 32, -20, 32, 6, 12, 18); poly(g, '#fff0b8', -32, -8, -12, -20, 32, -20, 12, -8); ln(g, '#e0aa3a', 2, -16, -6, -16, 16); },
    sprinkles(g) { rr(g, '#f3f7fa', -22, -20, 44, 56, 8); shade(g, () => g.roundRect(-22, -20, 44, 56, 8), 6, .12); rr(g, '#d6275b', -25, -36, 50, 18, 6); const c = ['#d6275b', '#2f9fb0', '#f4b740', '#7a4fb0', '#5d9c59']; for (let i = 0; i < 20; i++) at(g, -15 + (i * 37 % 31), -10 + (i * 23 % 41), 1, i, () => rr(g, c[i % 5], -5, -2, 10, 4, 2)); },
    straw(g) { P(g, '#e5304d', () => { g.moveTo(0, 40); g.bezierCurveTo(-50, 10, -38, -26, 0, -20); g.bezierCurveTo(38, -26, 50, 10, 0, 40); }); shade(g, () => { g.moveTo(0, 40); g.bezierCurveTo(-50, 10, -38, -26, 0, -20); g.bezierCurveTo(38, -26, 50, 10, 0, 40); }, 10); for (const [x, y] of [[-20, -4], [-4, -6], [12, -4], [-14, 10], [4, 9], [20, 8], [-4, 24]]) el(g, '#ffd98a', x, y, 2.4, 3.6); for (const r of [.3, 1.2, 2, 2.9, 4.7]) leaf(g, 0, -20, r, '#4f9a5b', r === 4.7 ? .7 : .95); },
    lemon(g) { at(g, 0, 2, 1, -.5, () => { const f = () => { g.moveTo(-44, 0); g.quadraticCurveTo(-34, -6, -28, -16); g.bezierCurveTo(-10, -34, 18, -32, 30, -14); g.quadraticCurveTo(36, -5, 44, 0); g.quadraticCurveTo(36, 6, 30, 15); g.bezierCurveTo(16, 33, -12, 33, -28, 16); g.quadraticCurveTo(-34, 7, -44, 0); }; P(g, '#ffd93b', f); g.save(); g.beginPath(); f(); g.clip(); el(g, '#eeb51e', 10, 24, 44, 18); g.restore(); el(g, '#fff3a8', -10, -14, 9, 5, -.4); }); leaf(g, 30, -24, -.3); },
    blue(g) { fruit(g, '#5a62c4', -16, 8, 22); fruit(g, '#6d76d8', 18, 12, 20); fruit(g, '#4a51ad', 2, -16, 20); for (const [x, y] of [[-16, 8], [18, 12], [2, -16]]) for (let i = 0; i < 5; i++) { const a = i * TAU / 5; ln(g, '#2c3180', 3, x + Math.cos(a) * 2, y + Math.sin(a) * 2, x + Math.cos(a) * 7, y + Math.sin(a) * 7); } },
    salt(g) { poly(g, '#3c86b8', -28, -14, 28, -14, 22, 38, -22, 38); poly(g, '#2c6b97', 6, -14, 28, -14, 22, 38, 6, 38); P(g, '#ffffff', () => { g.moveTo(-28, -14); g.quadraticCurveTo(0, -48, 28, -14); }); for (const [x, y] of [[-10, -22], [6, -28], [12, -18]]) rr(g, '#d5e6ee', x, y, 5, 5, 1); P(g, '#fff', () => { g.moveTo(-12, 12); g.quadraticCurveTo(-6, 4, 0, 12); g.quadraticCurveTo(6, 20, 12, 12); g.lineTo(12, 18); g.quadraticCurveTo(6, 26, 0, 18); g.quadraticCurveTo(-6, 10, -12, 18); }); },
    coffee(g) { const b = (x, y, r, c) => at(g, x, y, 1, r, () => { el(g, c, 0, 0, 24, 17); g.strokeStyle = '#2a1410'; g.lineWidth = 4; g.beginPath(); g.moveTo(-20, 2); g.bezierCurveTo(-6, -12, 6, 12, 20, -2); g.stroke(); }); b(-12, 16, .5, '#6b3d22'); b(16, 8, -.9, '#7d4a2b'); b(-4, -18, -.2, '#8c5632'); },
    caramel(g) { const c = (x, y, k) => { poly(g, k[0], x - 20, y - 8, x + 4, y - 2, x + 4, y + 20, x - 20, y + 14); poly(g, k[1], x + 4, y - 2, x + 22, y - 12, x + 22, y + 10, x + 4, y + 20); poly(g, k[2], x - 20, y - 8, x - 2, y - 18, x + 22, y - 12, x + 4, y - 2); }; c(-16, 12, ['#d98a34', '#b36a20', '#f0ae58']); c(20, 16, ['#d98a34', '#b36a20', '#f0ae58']); c(2, -12, ['#e39640', '#bd7326', '#f6ba66']); },
    cheese(g) { P(g, '#7fb6d9', () => { g.moveTo(-36, -6); g.lineTo(36, -6); g.lineTo(30, 32); g.quadraticCurveTo(0, 40, -30, 32); }); shade(g, () => { g.moveTo(-36, -6); g.lineTo(36, -6); g.lineTo(30, 32); g.lineTo(-30, 32); }, 10, .12); el(g, '#fffaf0', 0, -8, 36, 12); P(g, '#fff', () => { g.moveTo(-22, -10); g.bezierCurveTo(-20, -34, 4, -38, 8, -26); g.bezierCurveTo(26, -28, 28, -14, 20, -8); }); el(g, '#e9dfd0', 6, -14, 12, 4); el(g, '#fff', 0, 14, 15, 9); P(g, '#5d9c59', () => g.ellipse(0, 14, 8, 4, -.5, 0, TAU)); },
    carrot(g) { at(g, -4, 6, 1, .6, () => { P(g, '#f08a2c', () => { g.moveTo(-15, -20); g.quadraticCurveTo(0, -28, 15, -20); g.quadraticCurveTo(12, 16, 0, 42); g.quadraticCurveTo(-12, 16, -15, -20); }); poly(g, '#d66f17', 3, -23, 15, -20, 11, 8, 0, 42); ln(g, '#c9640f', 2.5, -12, -8, -4, -8); ln(g, '#c9640f', 2.5, -6, 8, 2, 8); for (const r of [-2.3, -1.9, -1.5, -1.1, -.7]) leaf(g, 0, -22, r, r === -1.5 ? '#6cb36a' : '#4f9a5b', .95); }); },
    walnut(g) { nut(g, -12, 12, -.4, '#b9824c'); nut(g, 16, 6, .6, '#a5703d'); nut(g, -2, -16, .1, '#cc9660'); },
    honey(g) { rr(g, '#f2a81d', -28, -20, 56, 56, 16); shade(g, () => g.roundRect(-28, -20, 56, 56, 16), 8, .14); rr(g, '#8a4b1f', -24, -34, 48, 14, 5); rr(g, '#fff4d2', -28, 0, 56, 22, 2); at(g, 0, 11, .5, 0, () => bee(g)); el(g, '#ffffff88', -18, -8, 4, 8); },
    cherry(g) { g.strokeStyle = '#6b8f3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-16, 12); g.quadraticCurveTo(-10, -20, 14, -36); g.quadraticCurveTo(14, -10, 20, 14); g.stroke(); fruit(g, '#b81638', -17, 18, 18); fruit(g, '#d01f45', 20, 20, 18); leaf(g, 14, -34, .5); },
    cocoa(g) { P(g, '#a04f2a', () => { g.moveTo(0, -40); g.quadraticCurveTo(34, -18, 24, 16); g.quadraticCurveTo(16, 36, 0, 40); g.quadraticCurveTo(-30, 30, -28, -2); g.quadraticCurveTo(-26, -28, 0, -40); }); el(g, '#f3dcc0', 0, 2, 15, 29); for (const [x, y] of [[-6, -14], [6, -8], [-6, 2], [6, 8], [-4, 18]]) el(g, '#5b2f1b', x, y, 7, 6, .4); },
    mint(g) { const l = (x, y, r, s, c) => at(g, x, y, s, r, () => { P(g, c, () => { g.moveTo(0, 0); g.quadraticCurveTo(20, -24, 46, 0); g.quadraticCurveTo(20, 24, 0, 0); }); ln(g, '#2c7d5f', 2.5, 4, 0, 40, 0); ln(g, '#2c7d5f', 2, 16, 0, 24, -8); ln(g, '#2c7d5f', 2, 16, 0, 24, 8); }); l(0, 30, -1.57, 1.3, '#58c39a'); l(0, 20, -2.7, 1, '#3da57f'); l(0, 20, -.45, 1, '#3da57f'); },
    mallow(g) { const m = (x, y, c, r) => at(g, x, y, 1, r, () => { rr(g, c, -18, -14, 36, 30, 9); el(g, '#fff', 0, -12, 18, 7); shade(g, () => g.roundRect(-18, -14, 36, 30, 9), 6, .1); }); m(-16, 16, '#ffe9ee', -.1); m(20, 14, '#fff6ea', .15); m(2, -14, '#ffd3df', .05); },
    coconut(g) { el(g, '#7a4a2c', -4, 0, 36); shade(g, () => g.arc(-4, 0, 36, 0, TAU), 8, .2); el(g, '#fffdf6', 4, 4, 28, 27, -.3); el(g, '#dff0ee', 6, 6, 19, 18, -.3); for (let i = 0; i < 6; i++) ln(g, '#9a6540', 2, -34 + i * 3, -14 + i * 2, -28 + i * 3, -20 + i * 2); },
    banana(g) { const b = (c, d, k) => P(g, c, () => { g.moveTo(-30, -26); g.quadraticCurveTo(-26 + d, 26, 34, 24 - k); g.quadraticCurveTo(38, 30 - k, 32, 34 - k); g.quadraticCurveTo(-40 + d, 48 - k, -36, -24); }); b('#f2bd24', 0, 0); b('#ffd84a', 8, 10); rr(g, '#8a5a24', -38, -36, 10, 14, 3); el(g, '#8a5a24', 33, 27, 4, 5); },
    vanilla(g) { ln(g, '#4a2a1c', 7, -30, 34, -12, 4, 18, -30); ln(g, '#6b4029', 7, -16, 38, 4, 8, 30, -22); at(g, -6, -10, 1, 0, () => { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; el(g, i % 2 ? '#fff6d8' : '#ffeeb4', Math.cos(a) * 14, Math.sin(a) * 14, 14, 8, a); } el(g, '#f4b740', 0, 0, 7); }); },
    ginger(g) { const c = '#d9a566'; el(g, c, -6, 8, 30, 17, -.2); el(g, c, 20, -10, 14, 20, .5); el(g, c, -22, -12, 11, 16, -.5); el(g, c, 8, 28, 10, 12, -.4); el(g, '#f4d79a', 27, -25, 8, 5, .6); ln(g, '#b67c3e', 2.5, -18, 2, -14, 16); ln(g, '#b67c3e', 2.5, -2, -2, 2, 14); ln(g, '#b67c3e', 2.5, 14, -12, 24, -6); },
    chilli: pepper,
    pist(g) { const n = (x, y, r) => at(g, x, y, 1, r, () => { el(g, '#ecd6ab', 0, 0, 23, 15); el(g, '#9cc45a', 2, -4, 17, 8); P(g, '#dcc08c', () => { g.ellipse(0, 1, 23, 14, 0, .1, Math.PI - .1); }); }); n(-14, 15, .3); n(17, 10, -.5); n(0, -17, -.1); },
    saffron(g) { for (let i = 0; i < 6; i++) { const a = i * TAU / 6 - 1.57; at(g, 0, 4, 1, a, () => el(g, i % 2 ? '#9a6bd0' : '#b48be2', 22, 0, 21, 11)); } for (const a of [-2.1, -1.57, -1]) ln(g, '#f2581e', 5, 0, 4, Math.cos(a) * 30, 4 + Math.sin(a) * 30); el(g, '#ffd25e', 0, 4, 6); },
    rose(g) { blossom(g, 0, -4, 1.15); leaf(g, 14, 22, .5); leaf(g, -14, 22, 2.6); },
  };
  function bee(g) { el(g, '#ffffffcc', -6, -16, 9, 14, -.5); el(g, '#ffffffcc', 8, -16, 9, 14, .4); el(g, '#ffc72e', 0, 0, 20, 14); g.save(); g.beginPath(); g.ellipse(0, 0, 20, 14, 0, 0, TAU); g.clip(); g.fillStyle = INK; g.fillRect(-4, -20, 7, 40); g.fillRect(9, -20, 6, 40); g.restore(); el(g, INK, -12, -2, 2.5); }

  // ---------- cupcakes, in the same box ----------
  const TOP = {
    sprinkles(g) { const c = ['#d6275b', '#2f9fb0', '#f4b740', '#7a4fb0']; [[-24, 0, .4], [-8, -6, 1.3], [10, 0, -.3], [25, 2, .8], [-15, -17, -.6], [3, -18, .9], [16, -14, 2], [-3, -30, .2], [6, -38, 1.2], [-28, 10, 1.5], [2, 7, .1]].forEach(([x, y, r], i) => at(g, x, y, 1, r, () => rr(g, c[i % 4], -5, -2, 10, 4, 2))); },
    straw(g) { at(g, 0, -36, .44, .15, () => DRAW.straw(g)); }, lemon(g) { at(g, 2, -36, .9, .2, () => { P(g, '#ffd93b', () => g.arc(0, 4, 17, Math.PI, 0)); P(g, '#fff8d0', () => g.arc(0, 4, 13.5, Math.PI, 0)); P(g, '#ffe56b', () => g.arc(0, 3, 11, Math.PI, 0)); for (const a of [-2.1, -1.57, -1.05]) ln(g, '#fff8d0', 2, 0, 3, Math.cos(a) * 11, 3 + Math.sin(a) * 11); }); },
    blue(g) { fruit(g, '#5a62c4', -9, -32, 9); fruit(g, '#6d76d8', 8, -31, 9); fruit(g, '#4a51ad', 0, -42, 9); }, bean(g) { at(g, 0, -37, .5, .5, () => { el(g, '#4a2619', 0, 0, 24, 17); ln(g, '#c99a6b', 4, -18, 2, -5, -4, 5, 4, 18, -2); }); at(g, -18, -8, .28, 0, () => el(g, '#4a2619', 0, 0, 24, 17)); at(g, 18, -4, .28, .8, () => el(g, '#4a2619', 0, 0, 24, 17)); },
    drizzle(g) { ln(g, '#b3651c', 5, -30, 6, -20, -6, -10, 4, 2, -10, 12, 2, 24, -8, 30, 4); ln(g, '#b3651c', 4, -14, -20, -4, -28, 6, -18, 14, -24); for (const [x, y] of [[-8, -36], [2, -40], [8, -33], [-2, -32]]) rr(g, '#fff', x, y, 4, 4, 1); },
    carrot(g) { at(g, 2, -36, .52, 0, () => DRAW.carrot(g)); }, bee(g) { at(g, 2, -38, .62, -.1, () => bee(g)); ln(g, '#e0951a', 4, -26, 4, -14, -4, 0, 4, 14, -4, 26, 4); },
    shavings(g) { [[-18, -4, .5], [0, -12, -.4], [16, -2, .9], [-8, -26, 1.1], [8, -28, -.2], [0, -40, .5], [-26, 8, 0], [22, 8, .3]].forEach(([x, y, r]) => at(g, x, y, 1, r, () => rr(g, '#4a2619', -8, -2.5, 16, 5, 2.5))); },
    flame(g) { rr(g, '#8a5a30', -18, -28, 36, 7, 3); P(g, '#f0592b', () => { g.moveTo(-13, -28); g.quadraticCurveTo(-16, -42, -2, -56); g.quadraticCurveTo(2, -46, 9, -48); g.quadraticCurveTo(17, -36, 11, -28); }); P(g, '#ffc72e', () => { g.moveTo(-6, -28); g.quadraticCurveTo(-7, -38, 1, -44); g.quadraticCurveTo(9, -36, 5, -28); }); },
    mint(g) { leaf(g, 0, -32, -2.4, '#3da57f', 1.1); leaf(g, 0, -32, -.7, '#3da57f', 1.1); leaf(g, 0, -32, -1.57, '#58c39a', 1); }, cherry(g) { ln(g, '#6b8f3a', 3, 2, -42, 9, -56); fruit(g, '#c2183f', 0, -37, 12); },
    coconut(g) { [[-24, 4, .4], [-10, -2, 1.3], [8, 2, -.3], [24, 4, .8], [-14, -17, -.6], [3, -16, .9], [15, -16, 2], [-3, -30, .2], [5, -37, 1.2]].forEach(([x, y, r]) => at(g, x, y, 1, r, () => rr(g, '#cfe9e4', -6, -1.8, 12, 3.600, 1.8))); at(g, 3, -44, 1, 0, () => { ln(g, '#d6275b', 2.500, 0, 12, 0, -2); P(g, '#f4b740', () => { g.moveTo(-15, 0); g.quadraticCurveTo(0, -20, 15, 0); }); P(g, '#d6275b', () => { g.moveTo(-5, 0); g.quadraticCurveTo(0, -18, 5, 0); }); }); },
    split(g) { at(g, -2, -32, .5, -.2, () => DRAW.banana(g)); fruit(g, '#c2183f', 10, -40, 9); }, bird(g) { at(g, 0, -40, 1, 0, () => { P(g, '#22a7a0', () => { g.moveTo(-20, 8); g.quadraticCurveTo(-4, -12, 10, -4); g.quadraticCurveTo(10, 10, -8, 10); }); poly(g, '#d6275b', 2, 2, 12, 0, 6, 9); P(g, '#15807a', () => { g.moveTo(-6, 0); g.lineTo(-18, -18); g.quadraticCurveTo(2, -16, 4, 0); }); ln(g, INK, 2, 11, -3, 24, -7); el(g, INK, 6, -3, 1.6); }); },
    cookie(g) { at(g, 0, -40, .8, .1, () => { const c = '#a4581f'; el(g, c, 0, -12, 11); rr(g, c, -8, -6, 16, 22, 7); ln(g, c, 9, -16, 0, 16, 0); ln(g, '#fff', 2, -5, -9, 0, -7, 5, -9); el(g, '#fff', -4, -14, 1.8); el(g, '#fff', 4, -14, 1.8); el(g, '#fff', 0, 4, 2); el(g, '#fff', 0, 10, 2); }); },
    chilli(g) { at(g, 2, -36, .5, .2, () => pepper(g)); }, pist(g) { [[-20, 0], [-4, -6], [12, 0], [26, 6], [-12, -18], [6, -20], [-2, -34]].forEach(([x, y], i) => at(g, x, y, 1, i, () => poly(g, i % 2 ? '#6f9c35' : '#8dba4c', -5, -3, 4, -5, 6, 3, -3, 5))); at(g, 1, -44, .36, 0, () => blossom(g, 0, 0, 1)); },
    rose(g) { at(g, 0, -38, .56, 0, () => { leaf(g, 14, 10, .3, '#4f9a5b', 1.1); leaf(g, -14, 10, 2.8, '#4f9a5b', 1.1); blossom(g, 0, 0, 1, '#c9285d', '#8e1741'); }); },
    crown(g) { poly(g, '#f0a92a', -18, -26, -22, -50, -10, -40, 0, -56, 10, -40, 22, -50, 18, -26); poly(g, '#d68a12', 4, -26, 4, -50, 10, -40, 22, -50, 18, -26); el(g, '#d6275b', 0, -33, 4); el(g, '#2f9fb0', -11, -32, 3); el(g, '#2f9fb0', 11, -32, 3); },
  };
  const CASE = g => { g.moveTo(-32, 10); g.lineTo(32, 10); g.lineTo(23, 46); g.quadraticCurveTo(0, 50, -23, 46); g.closePath(); };
  const FROST = g => { g.moveTo(-36, 12); g.bezierCurveTo(-46, -4, -34, -12, -28, -10); g.bezierCurveTo(-32, -24, -18, -28, -14, -24); g.bezierCurveTo(-14, -36, 2, -46, 5, -36); g.bezierCurveTo(8, -32, 16, -32, 16, -23); g.bezierCurveTo(30, -26, 32, -12, 28, -9); g.bezierCurveTo(44, -8, 44, 8, 36, 12); g.quadraticCurveTo(0, 22, -36, 12); };
  // part: 1 case, 2 cake, 4 frosting, 8 topping
  function cupcake(g, r, part = 15) {
    const [cs, ck, fr, top] = REC[r].look;
    if (part & 1) { P(g, cs, CASE); g.save(); g.beginPath(); CASE(g); g.clip(); for (let i = -3; i <= 3; i++) poly(g, '#ffffff38', i * 10 - 2, 8, i * 10 + 3, 8, i * 7.400 + 2, 50, i * 7.400 - 1, 50); g.fillStyle = '#3b163324'; g.fillRect(8, 0, 40, 60); g.restore(); }
    if (part & 2) { P(g, ck, () => { g.moveTo(-32, 12); g.quadraticCurveTo(-34, -6, 0, -6); g.quadraticCurveTo(34, -6, 32, 12); }); }
    if (part & 4) { P(g, fr, FROST); g.save(); g.beginPath(); FROST(g); g.clip(); g.fillStyle = '#3b163318'; g.beginPath(); g.moveTo(14, -50); g.bezierCurveTo(8, -20, 26, -10, 12, 20); g.lineTo(60, 20); g.lineTo(60, -50); g.fill(); g.strokeStyle = '#3b16331c'; g.lineWidth = 4; g.beginPath(); g.moveTo(-28, -9); g.quadraticCurveTo(0, 4, 28, -9); g.moveTo(-14, -24); g.quadraticCurveTo(2, -14, 16, -23); g.stroke(); el(g, '#ffffffa8', -24, -1, 6, 3, -.5); el(g, '#ffffffa8', -13, -17, 4, 2.500, -.5); g.restore(); }
    if (part & 8) TOP[top](g);
  }

  // ---------- people, head and shoulders in 200 by 200 ----------
  const FACE = {
    penny: { skin: '#e7b48d', hair: '#e9e4dc', coat: '#24507a', trim: '#f4b740', hat: 'cap', tache: '#e9e4dc', bg: '#8fd6c8' },
    plum: { skin: '#f0c6a4', hair: '#d9d3ea', coat: '#6b2d73', trim: '#ffd25e', style: 'bun', glasses: '#d6275b', bg: '#ffc9d8', pearls: 1 },
    marrow: { skin: '#a86a42', hair: '#3a2a26', coat: '#f4b740', trim: '#fff', hat: 'sou', beard: '#3a2a26', bg: '#7cc3dd' },
    olive: { skin: '#8a5536', hair: '#2b1a24', coat: '#3f6b57', trim: '#e0a92e', style: 'afro', chain: 1, bg: '#f1b48c' },
    bram: { skin: '#f2c8a2', hair: '#c9692c', coat: '#fff6dc', trim: '#8a6a3a', hat: 'bee', bg: '#cfe08a', shy: 1 },
    ingrid: { skin: '#f6d0b5', hair: '#f4d06a', coat: '#d9482b', trim: '#fff', hat: 'bobble', style: 'plaits', loud: 1, bg: '#b9dcf0' },
    wanda: { skin: '#9c5f3a', hair: '#4b2a3c', coat: '#22a7a0', trim: '#ffd25e', style: 'long', flower: 1, bg: '#ffd9a0' },
    zafira: { skin: '#b97a4a', hair: '#2b1a24', coat: '#a9431f', trim: '#ffd25e', hat: 'wrap', glasses: '#3b1633', bg: '#f6cf7d' },
    otto: { skin: '#f3d3bf', hair: '#f3eef8', coat: '#a3245c', trim: '#ffe9a8', style: 'tower', pearls: 1, haughty: 1, bg: '#cdb7ec' },
    beige: { skin: '#e9cdb0', hair: '#a58e70', coat: '#d3c1a1', trim: '#efe6d3', hat: 'bowler', tache: '#a58e70', grumpy: 1, mono: 1, bg: '#b9aa90' },
  };
  function person(g, who, talk = 0) {
    const f = FACE[who], S = f.skin;
    P(g, f.coat, () => { g.moveTo(18, 200); g.bezierCurveTo(20, 150, 60, 146, 100, 146); g.bezierCurveTo(140, 146, 180, 150, 182, 200); }); shade(g, () => { g.moveTo(18, 200); g.bezierCurveTo(20, 150, 60, 146, 100, 146); g.bezierCurveTo(140, 146, 180, 150, 182, 200); }, 112);
    if (f.style === 'long') { P(g, f.hair, () => { g.moveTo(44, 90); g.bezierCurveTo(30, 20, 170, 20, 156, 90); g.bezierCurveTo(164, 130, 168, 150, 152, 168); g.lineTo(48, 168); g.bezierCurveTo(32, 150, 36, 130, 44, 90); }); }
    if (f.style === 'afro') { el(g, f.hair, 100, 70, 62, 56); el(g, f.hair, 52, 92, 24); el(g, f.hair, 148, 92, 24); }
    if (f.style === 'tower') { P(g, f.hair, () => { g.moveTo(52, 90); g.bezierCurveTo(30, 40, 60, -6, 104, 0); g.bezierCurveTo(150, 0, 168, 44, 148, 90); }); el(g, '#dcd3ea', 128, 30, 20, 28, .3); el(g, '#fff', 78, 34, 20, 26, -.3); el(g, f.hair, 48, 108, 12, 18); el(g, f.hair, 152, 108, 12, 18); }
    if (f.style === 'bun') { el(g, f.hair, 100, 22, 24, 20); el(g, f.hair, 100, 72, 54, 46); }
    if (f.style === 'plaits') for (const x of [44, 156]) for (let i = 0; i < 4; i++) el(g, i % 2 ? '#e3b94c' : f.hair, x + (x < 100 ? -1 : 1) * i * 2, 112 + i * 16, 11, 11);
    rr(g, S, 82, 126, 36, 34, 14); P(g, '#3b163326', () => g.ellipse(100, 138, 20, 10, 0, 0, TAU));
    el(g, S, 53, 98, 9, 13); el(g, S, 147, 98, 9, 13); rr(g, S, 54, 46, 92, 98, 44); shade(g, () => g.roundRect(54, 46, 92, 98, 44), 118, .1);
    poly(g, f.trim, 78, 150, 100, 168, 122, 150, 128, 162, 100, 184, 72, 162);
    if (f.pearls) for (let i = 0; i < 7; i++) el(g, '#fff', 76 + i * 8, 152 + Math.sin(i / 6 * Math.PI) * 12, 5);
    if (f.chain) { arc(g, f.trim, 7, 100, 148, 34, .5, Math.PI - .5); el(g, f.trim, 100, 186, 13); el(g, '#fff3c4', 97, 183, 5); }
    // hair at the front
    if (['bun', 'long', 'plaits'].includes(f.style)) P(g, f.hair, () => { g.moveTo(52, 90); g.bezierCurveTo(48, 34, 152, 34, 148, 90); g.bezierCurveTo(140, 64, 116, 62, 104, 58); g.bezierCurveTo(90, 74, 62, 70, 52, 90); });
    if (f.style === 'tower' || f.style === 'afro') P(g, f.hair, () => { g.moveTo(52, 86); g.bezierCurveTo(54, 40, 146, 40, 148, 86); g.bezierCurveTo(130, 60, 70, 60, 52, 86); });
    if (f.hat) { el(g, f.hair, 56, 84, 7, 16); el(g, f.hair, 144, 84, 7, 16); }
    // face
    const lid = f.haughty ? .62 : 1, ey = 94;
    for (const x of [82, 118]) { if (f.shy) { arc(g, INK, 5, x, ey + 2, 7, Math.PI + .2, -.2); continue; } el(g, INK, x, ey, 6, 8); el(g, '#fff', x + 2, ey - 3, 2.400); if (lid < 1) { rr(g, S, x - 9, ey - 10, 18, 9, 2); ln(g, INK, 3, x - 8, ey - 1, x + 8, ey - 1); } }
    const br = f.grumpy ? 6 : f.loud ? -5 : 0, bc = f.tache || f.beard || (f.style === 'tower' ? '#b9a9c9' : f.hair); ln(g, bc, 5, 73, 78 - br, 90, 78 + br * .6); ln(g, bc, 5, 110, 78 + br * .6, 127, 78 - br);
    el(g, '#e0664e44', 70, 112, 10, 7); el(g, '#e0664e44', 130, 112, 10, 7);
    P(g, '#3b163322', () => g.ellipse(101, 109, 8, 6, 0, 0, TAU)); el(g, S, 99, 106, 8, 6);
    if (f.beard) P(g, f.beard, () => { g.moveTo(54, 100); g.bezierCurveTo(56, 124, 70, 116, 100, 116); g.bezierCurveTo(130, 116, 144, 124, 146, 100); g.bezierCurveTo(154, 150, 120, 170, 100, 168); g.bezierCurveTo(80, 170, 46, 150, 54, 100); });
    const my = f.tache ? 130 : 126, o = f.loud ? 9 : 2 + talk * 7;
    if (talk > .1 || f.loud) { P(g, '#7a1f33', () => g.ellipse(100, my, 13, o, 0, 0, TAU)); P(g, '#f08a94', () => g.ellipse(100, my + o * .5, 7, o * .4, 0, 0, TAU)); }
    else if (f.grumpy || f.haughty) arc(g, INK, 4, 100, my + 9, 11, Math.PI + .5, -.5); else arc(g, INK, 4, 100, my - 8, 13, .5, Math.PI - .5);
    if (f.tache) P(g, f.tache, () => { g.moveTo(100, 112); g.bezierCurveTo(118, 106, 128, 122, 142, 114); g.bezierCurveTo(136, 134, 112, 130, 100, 122); g.bezierCurveTo(88, 130, 64, 134, 58, 114); g.bezierCurveTo(72, 122, 82, 106, 100, 112); });
    if (f.glasses) { for (const x of [81, 119]) { P(g, '#ffffff40', () => g.arc(x, ey, 16, 0, TAU)); arc(g, f.glasses, 5, x, ey, 16, 0, TAU); } ln(g, f.glasses, 5, 97, ey, 103, ey); }
    if (f.mono) { arc(g, '#e0a92e', 4, 118, ey, 14, 0, TAU); ln(g, '#e0a92e', 2, 130, ey + 8, 138, 150); }
    // hats
    if (f.hat === 'cap') { P(g, f.coat, () => { g.moveTo(44, 60); g.bezierCurveTo(30, 6, 170, 6, 156, 60); }); rr(g, f.trim, 48, 50, 104, 12, 4); P(g, '#16324f', () => { g.moveTo(50, 62); g.quadraticCurveTo(100, 50, 150, 62); g.quadraticCurveTo(100, 86, 50, 62); }); el(g, f.trim, 100, 36, 9); }
    if (f.hat === 'sou') { P(g, f.coat, () => { g.moveTo(50, 64); g.bezierCurveTo(50, 4, 150, 4, 150, 64); }); P(g, '#dd9c1f', () => { g.moveTo(28, 76); g.quadraticCurveTo(100, 32, 172, 76); g.quadraticCurveTo(100, 62, 28, 76); }); }
    if (f.hat === 'bee') { el(g, '#e4cf9a', 100, 58, 76, 17); P(g, '#f1e0b3', () => { g.moveTo(58, 56); g.bezierCurveTo(60, 8, 140, 8, 142, 56); }); rr(g, '#8a6a3a', 58, 46, 84, 10, 3); at(g, 158, 30, .8, .2, () => bee(g)); }
    if (f.hat === 'bobble') { P(g, '#fff', () => { g.moveTo(50, 64); g.bezierCurveTo(50, 8, 150, 8, 150, 64); }); rr(g, '#24507a', 44, 52, 112, 20, 10); el(g, f.coat, 100, 14, 17); ln(g, f.coat, 7, 70, 40, 82, 28, 94, 40, 106, 28, 118, 40, 130, 28); }
    if (f.hat === 'wrap') { P(g, '#2f9fb0', () => { g.moveTo(48, 74); g.bezierCurveTo(30, 10, 170, 4, 152, 74); g.quadraticCurveTo(100, 44, 48, 74); }); P(g, '#1f7f8f', () => { g.moveTo(52, 60); g.quadraticCurveTo(110, 20, 152, 52); g.quadraticCurveTo(110, 36, 52, 70); }); el(g, f.trim, 100, 42, 8); }
    if (f.hat === 'bowler') { el(g, '#bda985', 100, 58, 66, 12); P(g, '#cdba98', () => { g.moveTo(58, 56); g.bezierCurveTo(56, 2, 144, 2, 142, 56); }); rr(g, '#9b866a', 58, 44, 84, 11, 2); }
    if (f.flower) blossom(g, 146, 62, .7, '#ffd25e', '#e0762a');
  }
  // Biscuit, the bakery cat, sitting, in 200 by 200. mouth: 0 shut to 1 wide open
  function cat(g, mouth = 0, cap = true) {
    const C = '#e8a04c', D = '#c97a2c', W = '#fff2dc';
    g.strokeStyle = D; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.moveTo(140, 180); g.bezierCurveTo(200, 180, 192, 130, 172, 126); g.stroke();
    P(g, C, () => { g.moveTo(44, 194); g.bezierCurveTo(40, 130, 62, 112, 100, 112); g.bezierCurveTo(140, 112, 158, 130, 156, 194); }); P(g, W, () => { g.moveTo(72, 194); g.bezierCurveTo(70, 140, 130, 140, 128, 194); });
    poly(g, C, 42, 74, 40, 18, 84, 46); poly(g, C, 158, 74, 160, 18, 116, 46); poly(g, '#f6b9a6', 50, 58, 49, 32, 70, 46); poly(g, '#f6b9a6', 150, 58, 151, 32, 130, 46);
    el(g, C, 100, 84, 64, 52); g.save(); g.beginPath(); g.ellipse(100, 84, 64, 52, 0, 0, TAU); g.clip(); for (const x of [84, 100, 116]) rr(g, D, x - 4, 28, 8, 24, 4); rr(g, D, 32, 78, 20, 7, 3); rr(g, D, 32, 92, 18, 7, 3); rr(g, D, 148, 78, 20, 7, 3); rr(g, D, 150, 92, 18, 7, 3); g.restore();
    el(g, W, 84, 104, 21, 16); el(g, W, 116, 104, 21, 16);
    for (const x of [72, 128]) { el(g, INK, x, 80, 9, 11); el(g, '#fff', x + 3, 76, 3.500); }
    if (mouth > .05) { P(g, '#7a1f33', () => g.ellipse(100, 112 + mouth * 8, 14 + mouth * 6, 4 + mouth * 18, 0, 0, TAU)); P(g, '#f08a94', () => g.ellipse(100, 118 + mouth * 18, 10, mouth * 8, 0, 0, TAU)); } else { arc(g, INK, 3.500, 91, 103, 9, .2, 2.600); arc(g, INK, 3.500, 109, 103, 9, .5, 2.900); }
    poly(g, '#d6275b', 92, 92, 108, 92, 100, 101);
    for (const s of [-1, 1]) for (const y of [98, 108]) ln(g, '#fff', 2.500, 100 + s * 34, y, 100 + s * 76, y + (y - 102) * 1.200);
    el(g, W, 78, 190, 17, 10); el(g, W, 122, 190, 17, 10);
    if (cap) { P(g, '#24507a', () => { g.moveTo(66, 42); g.bezierCurveTo(54, 2, 146, 2, 134, 42); }); rr(g, '#f4b740', 66, 34, 68, 9, 3); P(g, '#16324f', () => { g.moveTo(64, 43); g.quadraticCurveTo(100, 34, 136, 43); g.quadraticCurveTo(100, 60, 64, 43); }); el(g, '#f4b740', 100, 23, 6); }
  }

  // ---------- landmarks: on the map, and big behind each town. Base at 0,0, about 200 wide ----------
  const hill = (g, c, x, y, w, h) => P(g, c, () => { g.moveTo(x - w, y); g.bezierCurveTo(x - w * .5, y - h * 1.3, x + w * .5, y - h * 1.3, x + w, y); });
  const tree = (g, x, y, s, c = '#4b9a63', d = '#37804f') => at(g, x, y, s, 0, () => { rr(g, '#7a4a2c', -4, -24, 8, 24); el(g, c, 0, -46, 24, 30); P(g, d, () => { g.ellipse(0, -46, 24, 30, 0, -1.57, 1.57); g.quadraticCurveTo(10, -46, 0, -76); }); });
  const pine = (g, x, y, s, snow) => at(g, x, y, s, 0, () => { rr(g, '#6b4029', -4, -12, 8, 12); for (let i = 0; i < 3; i++) { const w = 26 - i * 6, v = -10 - i * 20; poly(g, '#2f7d68', -w, v, 0, v - 32, w, v); poly(g, '#225f52', 0, v, 0, v - 32, w, v); if (snow) poly(g, '#fff', -w * .5, v - 17, 0, v - 32, w * .5, v - 17, 0, v - 13); } });
  const palm = (g, x, y, s) => at(g, x, y, s, 0, () => { g.strokeStyle = '#a86a3a'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-4, -50, 14, -92); g.stroke(); for (const r of [-2.900, -2.300, -1.500, -.7, 0, .5, 2.700]) at(g, 14, -92, 1, r, () => P(g, Math.abs(r) > 2 ? '#37804f' : '#4fae6a', () => { g.moveTo(0, 0); g.quadraticCurveTo(28, -18, 54, 8); g.quadraticCurveTo(26, 2, 0, 0); })); el(g, '#7a4a2c', 9, -86, 6); el(g, '#7a4a2c', 20, -85, 6); });
  const LAND = {
    puddle(g) { hill(g, '#7fc06b', 0, 0, 110, 60); at(g, -18, -34, .8, 0, () => { rr(g, '#fff3df', -30, -40, 60, 40); rr(g, '#3b163322', 8, -40, 22, 40); poly(g, '#d6275b', -38, -38, 0, -72, 38, -38); rr(g, '#8a4b1f', -8, -24, 16, 24, 3); rr(g, '#e06b4f', 16, -74, 9, 24); }); tree(g, 46, -22, .8); tree(g, 66, -12, .6, '#63ad62'); el(g, '#7cc3dd', 8, -6, 34, 7); el(g, '#c5e8f2', 0, -7, 14, 2.500); },
    pip(g) { P(g, '#c9a57a', () => { g.moveTo(-90, 0); g.quadraticCurveTo(-70, -34, -20, -30); g.quadraticCurveTo(20, -30, 34, 0); }); poly(g, '#fff6ea', -52, -28, -44, -116, -16, -116, -8, -28); poly(g, '#3b163322', -24, -28, -26, -116, -16, -116, -8, -28); poly(g, '#d6275b', -50, -46, -48, -68, -12, -68, -10, -46); poly(g, '#d6275b', -46, -92, -45, -106, -15, -106, -14, -92); rr(g, '#ffd25e', -42, -134, 24, 18, 2); poly(g, '#3b1633', -48, -133, -30, -150, -12, -133); at(g, 62, -4, 1, 0, () => { poly(g, '#24507a', -30, -12, 32, -12, 22, 4, -20, 4); ln(g, '#7a4a2c', 4, 0, -12, 0, -60); poly(g, '#fff6ea', 4, -58, 4, -18, 30, -18); poly(g, '#f4b740', -4, -50, -4, -18, -22, -18); }); },
    clatter(g) { for (const [x, h, c] of [[-70, 92, '#9c5b6b'], [-34, 122, '#7d4560'], [44, 106, '#8d5066'], [76, 76, '#a5657a']]) { rr(g, c, x - 9, -h, 18, h); rr(g, '#f1b48c', x - 11, -h, 22, 8); } rr(g, '#c96f5c', -80, -52, 90, 52); for (let i = 0; i < 3; i++) poly(g, '#a9523f', -80 + i * 30, -52, -80 + i * 30, -74, -50 + i * 30, -52); rr(g, '#e08a5b', -4, -70, 92, 70); rr(g, '#3b163322', 52, -70, 36, 70); for (let i = 0; i < 10; i++) rr(g, '#ffd98a', 6 + i % 5 * 16, -58 + (i / 5 | 0) * 22, 9, 13, 1); for (let i = 0; i < 4; i++) rr(g, '#ffd98a', -72 + i * 20, -36, 12, 14, 1); at(g, 42, -84, 1, 0, () => { for (let i = 0; i < 8; i++) at(g, 0, 0, 1, i * TAU / 8, () => rr(g, '#f4b740', -5, -29, 10, 12, 2)); el(g, '#f4b740', 0, 0, 21); el(g, '#7d4560', 0, 0, 8); }); },
    honey(g) { hill(g, '#a9cf63', 0, 0, 115, 54); for (const [x, y, s] of [[-72, -18, .7], [66, -20, .85], [86, -6, .6]]) { tree(g, x, y, s, '#6fb350', '#579a42'); for (const [a, b] of [[-10, -40], [8, -52], [4, -32]]) el(g, '#d01f45', x + a * s, y + b * s, 4 * s); } at(g, -8, -28, 1, 0, () => { for (let i = 0; i < 5; i++) { const w = [38, 42, 38, 28, 15][i]; rr(g, i % 2 ? '#f6c34a' : '#eba92a', -w, -20 - i * 17, w * 2, 19, 9); } el(g, '#5a2f16', 0, -14, 10, 11); }); at(g, 48, -96, .5, .2, () => bee(g)); at(g, -62, -104, .4, -.2, () => bee(g)); },
    custard(g) { poly(g, '#7f9fc9', -110, 0, -46, -104, 20, 0); poly(g, '#6686b5', -46, -104, 20, 0, -36, 0); poly(g, '#fff', -46, -104, -66, -72, -54, -64, -44, -74, -34, -62, -25, -71); poly(g, '#9db8dc', -44, 0, 36, -150, 112, 0); poly(g, '#7594c4', 36, -150, 112, 0, 46, 0); poly(g, '#fff6d8', 36, -150, 4, -90, 18, -76, 30, -92, 42, -74, 56, -92, 67, -90); pine(g, -76, 2, .7, 1); pine(g, -50, 4, .5, 1); pine(g, 88, 3, .6, 1); },
    tumble(g) { el(g, '#f6d993', 0, -4, 104, 22); hill(g, '#5fb878', -16, -8, 58, 44); palm(g, 42, -10, 1); palm(g, -52, -8, .75); at(g, 4, -12, .7, 0, () => { rr(g, '#e0a36a', -26, -28, 52, 28); poly(g, '#a86a3a', -38, -26, 0, -58, 38, -26); rr(g, '#3b1633', -7, -18, 14, 18, 2); }); at(g, 78, -8, 1, .2, () => rr(g, '#d6275b', -5, -40, 10, 42, 5)); },
    sand(g) { hill(g, '#eab75e', 30, 0, 110, 46); hill(g, '#f3c978', -36, 0, 86, 34); at(g, 0, -14, 1, 0, () => { rr(g, '#f7e0b0', -58, -44, 116, 48); rr(g, '#3b16331c', 20, -44, 38, 48); P(g, '#2f9fb0', () => { g.moveTo(-28, -44); g.bezierCurveTo(-44, -76, -10, -84, 0, -100); g.bezierCurveTo(10, -84, 44, -76, 28, -44); }); P(g, '#1f7f8f', () => { g.moveTo(4, -44); g.bezierCurveTo(22, -70, 6, -84, 0, -100); g.bezierCurveTo(10, -84, 44, -76, 28, -44); }); ln(g, '#f4b740', 4, 0, -98, 0, -112); for (const x of [-52, 52]) { rr(g, '#fbeac4', x - 8, -82, 16, 86); P(g, '#d6275b', () => { g.moveTo(x - 10, -82); g.quadraticCurveTo(x, -106, x + 10, -82); }); } P(g, '#8a3f1c', () => { g.moveTo(-12, 4); g.lineTo(-12, -18); g.quadraticCurveTo(0, -36, 12, -18); g.lineTo(12, 4); }); }); },
    meringue(g) { rr(g, '#f3e3f3', -84, -42, 168, 42); rr(g, '#fff6fb', -58, -78, 116, 40); rr(g, '#f3e3f3', -32, -110, 64, 36); g.fillStyle = '#3b163314'; g.fillRect(40, -42, 44, 42); g.fillRect(26, -78, 32, 36); g.fillRect(14, -110, 18, 32); for (const [x0, x1, y] of [[-84, 84, -42], [-58, 58, -78], [-32, 32, -110]]) for (let x = x0 + 8; x < x1; x += 16) el(g, '#fff', x, y, 9, 8); P(g, '#f6a8c4', () => { g.moveTo(-20, -116); g.bezierCurveTo(-28, -136, -4, -142, 0, -164); g.bezierCurveTo(6, -142, 28, -136, 20, -116); }); ln(g, '#f4b740', 3, 0, -162, 0, -178); poly(g, '#d6275b', 0, -178, 18, -172, 0, -166); for (let i = 0; i < 7; i++) P(g, '#a86a9c', () => { const x = -66 + i * 22; g.moveTo(x - 5, -8); g.lineTo(x - 5, -24); g.arc(x, -24, 5, Math.PI, 0); g.lineTo(x + 5, -8); }); for (let i = 0; i < 4; i++) rr(g, '#a86a9c', -42 + i * 24, -62, 9, 16, 4); },
  };

  // ---------- buildings in town: 200 wide, base at 0,0 ----------
  const SKIN = {
    puddle: { sky: ['#63b9dc', '#cfeef0'], far: '#8fcf9a', mid: '#6bb36a', ground: '#9fd07a', path: '#f0dcae', wall: ['#fff3df', '#ffe1c9', '#e9f2dc'], roof: ['#d6275b', '#e06b4f', '#2f9fb0'], sun: '#fff3b8' },
    pip: { sky: ['#4fa9d8', '#d6f1f2'], far: '#3c90c4', mid: '#2f7fb8', ground: '#e8cf9a', path: '#c9a57a', wall: ['#fff6ea', '#cfe6ee', '#ffe28a'], roof: ['#24507a', '#d6275b', '#2f7fb8'], sun: '#fff8d0' },
    clatter: { sky: ['#e87f5f', '#fbd79a'], far: '#c9705f', mid: '#9c4f5c', ground: '#8a5a68', path: '#c69a8a', wall: ['#e08a5b', '#c96f5c', '#f1b48c'], roof: ['#5a2f4b', '#3f4f6b', '#7d4560'], sun: '#fff0b0' },
    honey: { sky: ['#f6bf52', '#fdeeb4'], far: '#c9cf63', mid: '#9cc257', ground: '#b9d56c', path: '#f3dfa0', wall: ['#fff4d2', '#f6e0a0', '#ffe9c9'], roof: ['#b5651d', '#8a4b1f', '#5d9c59'], sun: '#fffbe0' },
    custard: { sky: ['#5c8fcb', '#dcebf8'], far: '#a9c3e2', mid: '#cfdff0', ground: '#f2f7fc', path: '#d3e2f0', wall: ['#b9794a', '#a5653a', '#c98a58'], roof: ['#ffffff', '#ffffff', '#ffffff'], sun: '#ffffff', snow: 1 },
    tumble: { sky: ['#1fa6b8', '#c9f3e4'], far: '#1c93ac', mid: '#25b0b4', ground: '#f6dd9c', path: '#fff1c9', wall: ['#ffd3a0', '#fff1d6', '#ffb7a0'], roof: ['#b9823f', '#a06c30', '#d6275b'], sun: '#fff6c0', palm: 1 },
    sand: { sky: ['#e2674a', '#fcd58a'], far: '#eea65a', mid: '#e0904a', ground: '#f3c978', path: '#fbe3ad', wall: ['#f7e0b0', '#f2d095', '#fbeac4'], roof: ['#2f9fb0', '#d6275b', '#a3245c'], sun: '#fff2c0', dome: 1 },
    meringue: { sky: ['#a58be0', '#fbd3e2'], far: '#c9a9dc', mid: '#b58fd0', ground: '#d9c3ea', path: '#f8ecf6', wall: ['#fff6fb', '#f8dfee', '#efe3fb'], roof: ['#a3245c', '#6b2d73', '#e0a92e'], sun: '#fff8e0', grand: 1 },
  };
  function roof(g, K, c, x, y, w, h) {
    if (K.dome) { P(g, c, () => { g.moveTo(x + w * .12, y); g.bezierCurveTo(x, y - h, x + w * .42, y - h * 1.1, x + w / 2, y - h * 1.5); g.bezierCurveTo(x + w * .58, y - h * 1.1, x + w, y - h, x + w * .88, y); }); P(g, '#3b163322', () => { g.moveTo(x + w * .55, y); g.bezierCurveTo(x + w * .75, y - h * .8, x + w * .5, y - h * 1.1, x + w / 2, y - h * 1.5); g.bezierCurveTo(x + w * .58, y - h * 1.1, x + w, y - h, x + w * .88, y); }); rr(g, K.wall[2], x - 4, y - 6, w + 8, 10, 2); return; }
    if (K.grand) { poly(g, c, x, y, x + w * .14, y - h, x + w * .86, y - h, x + w, y); poly(g, '#3b163322', x + w * .6, y, x + w * .6, y - h, x + w * .86, y - h, x + w, y); for (let i = x + 6; i < x + w; i += 14) el(g, '#fff', i, y, 9, 7); return; }
    poly(g, c, x - 10, y + 4, x + w / 2, y - h * 1.25, x + w + 10, y + 4); poly(g, K.snow ? '#b9d0e8' : '#3b163322', x + w / 2, y - h * 1.25, x + w + 10, y + 4, x + w * .62, y + 4);
  }
  const win = (g, x, y, w, h, lit = '#ffe9a8') => { rr(g, '#fff', x - 3, y - 3, w + 6, h + 6, 3); rr(g, lit, x, y, w, h, 1); poly(g, '#ffffff90', x, y + h * .6, x, y, x + w * .6, y); rr(g, '#fff', x + w / 2 - 1.5, y, 3, h); };
  const awning = (g, x, y, w, h, a, b = '#fff') => { const n = 6; for (let i = 0; i < n; i++) { const s = w / n; rr(g, i % 2 ? b : a, x + i * s, y, s + .5, h); el(g, i % 2 ? b : a, x + (i + .5) * s, y + h, s / 2, 6); } g.fillStyle = '#3b16331c'; g.fillRect(x, y + h - 5, w, 8); };
  function building(g, kind, t, shut) {
    const K = SKIN[t];
    if (kind === 'bakery') {
      rr(g, K.wall[0], -78, -112, 156, 112); rr(g, '#3b163318', 30, -112, 48, 112); rr(g, '#a9523f', 40, -196, 20, 70); roof(g, K, K.roof[0], -78, -112, 156, 56);
      win(g, -60, -62, 58, 36, shut ? '#8b93a8' : '#ffd98a'); if (!shut) for (let i = 0; i < 3; i++) at(g, -48 + i * 18, -36, .22, 0, () => cupcake(g, ['straw', 'lemon', 'mint'][i])); awning(g, -66, -80, 70, 14, K.snow ? '#d6275b' : K.roof[0]);
      rr(g, '#6b3a2a', 22, -58, 36, 58, 4); rr(g, shut ? '#8b93a8' : '#ffe9a8', 29, -50, 22, 20, 2); el(g, '#f4b740', 51, -24, 3);
      if (shut) { rr(g, '#f4b740', -44, -106, 88, 24, 4); g.fillStyle = INK; g.font = '800 15px Jost, sans-serif'; g.textAlign = 'center'; g.fillText('FOR SALE', 0, -89); } else at(g, 0, -112 - (K.dome ? 40 : K.grand ? 62 : 46), .62, 0, () => cupcake(g, 'sprinkle'));
    } else if (kind === 'market') {
      for (const [x, c, y] of [[-96, '#d6275b', 0], [6, '#2f9fb0', 6]]) { g.fillStyle = '#8a5a30'; g.fillRect(x + 6, -96 + y, 6, 96); g.fillRect(x + 80, -96 + y, 6, 96); rr(g, '#c98a4e', x + 2, -40 + y, 88, 40, 3); rr(g, '#3b163320', x + 60, -40 + y, 30, 40, 3); rr(g, '#a5703d', x + 2, -24 + y, 88, 4); awning(g, x - 2, -108 + y, 96, 26, c, '#fff6ea');
        const i0 = TOWN[t].sells, k = x < 0 ? 0 : 3; for (let i = 0; i < 4; i++) at(g, x + 14 + i * 22, -52 + y, .27, 0, () => DRAW[i0[(k + i) % i0.length]](g)); }
    } else if (kind === 'cafe') {
      rr(g, K.wall[1], -74, -138, 148, 138); rr(g, '#3b163318', 28, -138, 46, 138); roof(g, K, K.roof[1], -74, -138, 148, 44); for (const x of [-52, -10, 32]) win(g, x, -126, 22, 28);
      awning(g, -82, -90, 164, 22, K.snow ? '#2f7fb8' : K.roof[1]); win(g, -60, -58, 50, 34); rr(g, '#4b2a3c', 8, -62, 32, 62, 4); rr(g, '#ffe9a8', 14, -54, 20, 24, 2);
      for (const x of [-78, 64]) { rr(g, '#4b2a3c', x - 2, -24, 4, 24); el(g, '#fff', x, -26, 20, 5); at(g, x, -34, .24, 0, () => cupcake(g, x < 0 ? 'cocoa' : 'rose')); }
    } else {
      rr(g, K.wall[2], -84, -92, 168, 92); rr(g, '#3b163318', 34, -92, 50, 92); rr(g, K.wall[2], -26, -146, 52, 60); rr(g, '#3b163318', 8, -146, 18, 60); roof(g, K, K.roof[2], -26, -146, 52, 26);
      el(g, '#fff', 0, -118, 18); arc(g, INK, 3, 0, -118, 17, 0, TAU); ln(g, INK, 3, 0, -118, 0, -130); ln(g, INK, 3, 0, -118, 8, -114); rr(g, K.snow ? '#24507a' : K.roof[2], -94, -98, 188, 12, 3); for (const x of [-66, 40]) win(g, x, -66, 28, 34);
      P(g, '#4b2a3c', () => { g.moveTo(-20, 0); g.lineTo(-20, -44); g.arc(0, -44, 20, Math.PI, 0); g.lineTo(20, 0); }); ln(g, '#4b2a3c', 5, 104, 0, 104, -92); el(g, '#ffe9a8', 104, -98, 10); el(g, '#fff', 104, -98, 5);
    }
  }
  function loco(g, c = '#d6275b') {   // faces right, base at 0,0, 150 wide
    for (const x of [-46, -16, 30]) { el(g, '#2b1a24', x, -13, 13); el(g, '#f4b740', x, -13, 5); } rr(g, '#3b1633', -66, -28, 128, 9, 2); rr(g, c, -62, -74, 42, 48, 4); rr(g, '#ffe9a8', -54, -66, 24, 19, 3); rr(g, '#3b1633', -68, -82, 54, 10, 4);
    rr(g, c, -24, -58, 78, 32, 6); rr(g, '#3b163326', -24, -40, 78, 14, 4); rr(g, '#f4b740', 2, -58, 6, 32); rr(g, '#f4b740', 28, -58, 6, 32); poly(g, '#3b1633', 32, -56, 35, -80, 49, -80, 46, -56); rr(g, '#f4b740', 31, -86, 22, 8, 3); el(g, '#f4b740', 14, -60, 9, 10); el(g, '#fff3b8', 56, -44, 7, 9); poly(g, '#3b1633', 56, -24, 76, 0, 50, 0);
  }
  function wagon(g, r, c = '#2f9fb0') { for (const x of [-24, 24]) { el(g, '#2b1a24', x, -9, 9); el(g, '#f4b740', x, -9, 3.500); } rr(g, '#3b1633', -46, -20, 92, 7, 2); rr(g, c, -42, -38, 84, 19, 4); if (r) for (const x of [-25, 0, 25]) at(g, x, -52, .44, 0, () => cupcake(g, r)); }

  // ---------- a town ----------
  // Where the four buildings stand: across on a wide screen, two by two on a tall one.
  function layout(W, H) {
    const k = ['market', 'cafe', 'bakery', 'station'];
    if (W > H * 1.05) { const s = Math.min(W / 4.5, H * .52, 300) / 200, gap = Math.min(W / 4.1, s * 268); return k.map((id, i) => ({ id, x: W / 2 + (i - 1.5) * gap, y: H * (i === 1 || i === 2 ? .76 : .82), s })); }
    const s = Math.min(W / 2.25, H * .25) / 200, gx = Math.min(W * .245, s * 120); return [[2, -1, .56], [1, 1, .56], [0, -1, .84], [3, 1, .84]].map(([i, d, y]) => ({ id: k[i], x: W / 2 + d * gx, y: H * y, s }));
  }
  function town(g, W, H, t, shut) {
    const K = SKIN[t], L = layout(W, H), tall = W <= H * 1.05, hz = tall ? H * .44 : H * .6, sea = t === 'pip' || t === 'tumble';
    const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, K.sky[0]); sky.addColorStop(1, K.sky[1]); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const u = Math.min(W, H) / 400, sx = W * .76, sy = hz * .5; g.globalAlpha = .22; el(g, K.sun, sx, sy, 105 * u); el(g, K.sun, sx, sy, 74 * u); g.globalAlpha = 1; el(g, K.sun, sx, sy, 46 * u);
    if (sea) { g.fillStyle = K.far; g.fillRect(0, hz * .8, W, H); g.fillStyle = '#ffffff55'; for (let i = 0; i < 26; i++) g.fillRect((i * 137.500) % W, hz * .83 + (i * 29 % 100) / 100 * hz * .2, 26 * u + i % 4 * 9, 2.500); }
    else { P(g, K.far, () => { g.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, hz * (.80 + .08 * Math.sin(x / (110 * u) + t.length) + .04 * Math.sin(x / (47 * u)))); g.lineTo(W, H); }); }
    at(g, W * (tall ? .3 : .27), hz * (sea ? 1.01 : 1.02), (tall ? 1.05 : 1.55) * u, 0, () => LAND[t](g));
    if (!sea) { P(g, K.mid, () => { g.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, hz * (.98 + .035 * Math.sin(x / (150 * u) + 2))); g.lineTo(W, H); }); }
    P(g, K.ground, () => { g.moveTo(0, H); g.lineTo(0, hz * 1.06); g.bezierCurveTo(W * .3, hz * .99, W * .7, hz * 1.1, W, hz * 1.03); g.lineTo(W, H); });
    const tr = (x, y, s) => K.palm ? palm(g, x, y, s) : K.snow ? pine(g, x, y, s * 1.2, 1) : K.dome ? palm(g, x, y, s * .9) : tree(g, x, y, s * 1.2, K.grand ? '#e79ac0' : undefined, K.grand ? '#cf7aa8' : undefined);
    for (const row of tall ? [[L[0], L[1]], [L[2], L[3]]] : [L]) { const y = Math.max(...row.map(b => b.y)), h = row[0].s * 64; P(g, K.path, () => { g.moveTo(0, y - h * .5); g.bezierCurveTo(W * .3, y - h * .8, W * .7, y - h * .25, W, y - h * .5); g.lineTo(W, y + h * .55); g.bezierCurveTo(W * .7, y + h * .75, W * .3, y + h * .35, 0, y + h * .55); });
      tr(W * .02, y - h * .45, row[0].s); tr(W * .985, y - h * .4, row[0].s * .9); if (!tall) tr(W / 2, y - h * .9, row[0].s * .8); }
    for (const b of L) { P(g, '#3b163326', () => g.ellipse(b.x + 12 * b.s, b.y + 2, 104 * b.s, 9 * b.s, 0, 0, TAU)); if (b.id === 'bakery' && shut === 'none') { at(g, b.x, b.y, b.s * 1.35, 0, () => LOT(g, K)); continue; } at(g, b.x, b.y, b.s, 0, () => building(g, b.id, t, b.id === 'bakery' && shut === 'sale')); }
    return L;
  }
  const LOT = (g, K) => { for (const x of [-46, 46]) at(g, x, 4, .7, 0, () => (K.snow ? pine(g, 0, 0, 1.2, 1) : K.palm || K.dome ? palm(g, 0, 0, .9) : tree(g, 0, 0, 1))); rr(g, '#8a5a30', -30, -24, 60, 6, 2); rr(g, '#a5703d', -30, -36, 60, 6, 2); rr(g, '#6b4029', -24, -20, 5, 20); rr(g, '#6b4029', 19, -20, 5, 20); cat50(g); };
  const cat50 = g => at(g, -14, -62, .22, 0, () => cat(g, 0, false));
  // People strolling past. i makes each one different.
  const SHIRT = ['#d6275b', '#2f9fb0', '#f4b740', '#7a4fb0', '#5d9c59', '#e06b4f'], SKINS = ['#f2c8a2', '#a86a42', '#e7b48d', '#8a5536', '#c98a5a'];
  function walker(g, i, t) { const a = Math.sin(t * 7 + i) * 6, c = SHIRT[i % 6], s = SKINS[i * 3 % 5]; el(g, '#3b163330', 0, 0, 13, 3); ln(g, '#3b3a5a', 6, -2, -16, -2 + a, -1); ln(g, '#3b3a5a', 6, 2, -16, 2 - a, -1); rr(g, c, -9, -38, 18, 26, 7); el(g, s, 0, -46, 9); P(g, ['#3a2a26', '#c9692c', '#e9e4dc', '#2b1a24', '#f4d06a'][i % 5], () => g.arc(0, -47, 9.500, Math.PI, 0)); if (i % 2) at(g, 12, -28, .2, 0, () => cupcake(g, ['straw', 'mint', 'lemon'][i % 3])); ln(g, s, 4.500, 5, -32, 12, -25); }
  const cloud = (g, x, y, s, c = '#ffffffd0') => { el(g, c, x, y, 34 * s, 10 * s); el(g, c, x - 12 * s, y - 8 * s, 16 * s, 12 * s); el(g, c, x + 10 * s, y - 10 * s, 20 * s, 15 * s); };

  // ---------- the map ----------
  const tallMap = (W, H) => W < H * 1.05;
  // Room is left for the bar on top and the card below.
  function spot(W, H, t) { const p = TOWN[t].pos, v = tallMap(W, H); const top = 104, bot = 26; return [W * p[v ? 2 : 0], top + (H - top - bot) * p[v ? 3 : 1]]; }
  const bend = (a, b, k) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return [(a[0] + b[0]) / 2 - dy * k, (a[1] + b[1]) / 2 + dx * k]; };
  const BEND = { 'puddle-pip': -.1, 'puddle-clatter': .1, 'pip-clatter': -.1, 'clatter-honey': .08, 'puddle-honey': .12, 'honey-custard': .12, 'clatter-custard': -.08, 'pip-tumble': -.1, 'clatter-sand': -.12, 'tumble-sand': -.1, 'sand-meringue': -.12, 'custard-meringue': .1 };
  function along(W, H, a, b, f) { let k = BEND[a + '-' + b], A = a, B = b; if (k === undefined) { k = BEND[b + '-' + a]; A = b; B = a; f = 1 - f; } const p = spot(W, H, A), q = spot(W, H, B), c = bend(p, q, k), m = 1 - f; return [m * m * p[0] + 2 * m * f * c[0] + f * f * q[0], m * m * p[1] + 2 * m * f * c[1] + f * f * q[1]]; }
  function map(g, W, H, open) {
    const v = tallMap(W, H), u = Math.min(W, H) / 560, sp = t => spot(W, H, t);
    g.fillStyle = '#a5d184'; g.fillRect(0, 0, W, H);
    const blob = (c, t, r, rx = 1) => { const [x, y] = sp(t); g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, d = r * u * (1 + .09 * Math.sin(a * 3 + x) + .05 * Math.sin(a * 5 + y)); g.lineTo(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * .8); } g.fill(); };
    blob('#dfe9f4', 'custard', 190, 1.15); blob('#f2f7fc', 'custard', 140, 1.15); blob('#cddf7a', 'honey', 165, 1.1); blob('#d8a98e', 'clatter', 120, 1.1); blob('#f4d084', 'sand', 200, 1.2); blob('#f8dda0', 'sand', 145, 1.2); blob('#e0c8ee', 'meringue', 165, 1.2); blob('#92c776', 'puddle', 150, 1.1);
    const sea = d => P(g, d ? '#6cc0dc' : '#9fdbe6', () => { const o = d ? 14 * u : 0; if (v) { g.moveTo(W * .80 + o, H + 9); g.bezierCurveTo(W * .96 + o, H * .86, W * .60 + o, H * .80, W * .60 + o, H * .68); g.bezierCurveTo(W * .60 + o, H * .56, W * .76 + o, H * .50 + o, W + 9, H * .47 + o); g.lineTo(W + 9, H + 9); } else { g.moveTo(W * .30 + o, H + 9); g.bezierCurveTo(W * .40 + o, H * .84, W * .46, H * .74 + o, W * .58, H * .74 + o); g.bezierCurveTo(W * .74, H * .74 + o, W * .84, H * .62 + o, W + 9, H * .66 + o); g.lineTo(W + 9, H + 9); } });
    g.save(); sea(0); sea(1); g.restore();
    g.fillStyle = '#ffffff80'; for (let i = 0; i < 60; i++) { const x = (i * 97.300) % W, y = (i * 61.700) % H, wet = v ? x > W * .80 && y > H * .56 : x > W * .48 && y > H * .82; if (wet) rr(g, '#ffffff80', x, y, 22 * u, 3, 2); }
    blob('#fbeec0', 'tumble', 84, 1.25);
    for (let i = 0; i < 90; i++) { const x = (i * 173.300 + 40) % W, y = 100 + (i * 97.100) % (H - 90), near = Math.min(...Object.keys(TOWN).map(t => { const [a, b] = sp(t); return Math.hypot(a - x, (b - y) * 1.2); })); if (near < 70 * u + 24) continue; const d = t => { const [a, b] = sp(t); return Math.hypot((a - x) / 1.2, (b - y) / .8); }; if (v ? x > W * .56 && y > H * .46 : y > H * (x > W * .8 ? .6 : .7) && x > W * .26) continue; if (d('sand') < 205 * u) { if (i % 3 === 0) hill(g, '#eab75e', x, y, 24 * u, 11 * u); } else if (d('custard') < 195 * u) pine(g, x, y, .5 * u, 1); else if (d('meringue') < 170 * u) tree(g, x, y, .42 * u, '#e79ac0', '#cf7aa8'); else if (i % 2) tree(g, x, y, .45 * u); }
    for (const [a, b] of RAIL) { const on = open.includes(a) && open.includes(b), und = a === 'pip' && b === 'tumble' || a === 'tumble'; const pts = []; for (let i = 0; i <= 40; i++) pts.push(...along(W, H, a, b, i / 40)); g.globalAlpha = on ? 1 : .32; if (on) { ln(g, '#fff8ec', 11 * Math.max(u, .7), ...pts); } g.setLineDash(und ? [10, 10] : []); ln(g, '#3b1633', 3.500, ...pts); g.setLineDash([]); if (on && !und) { let d = 0; for (let i = 2; i < pts.length; i += 2) { d += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); if (d > 12) { d = 0; const r = Math.atan2(pts[i + 1] - pts[i - 1], pts[i] - pts[i - 2]) + 1.57; ln(g, '#3b1633', 2.500, pts[i] - Math.cos(r) * 5, pts[i + 1] - Math.sin(r) * 5, pts[i] + Math.cos(r) * 5, pts[i + 1] + Math.sin(r) * 5); } } } g.globalAlpha = 1; }
    for (const t in TOWN) { const [x, y] = sp(t), on = open.includes(t); g.globalAlpha = on ? 1 : .4; at(g, x, y - 6, (v ? .6 : .62) * Math.max(u, .72), 0, () => LAND[t](g)); g.globalAlpha = 1; el(g, '#fff8ec', x, y + 2, 10); el(g, on ? '#d6275b' : '#a79aa4', x, y + 2, 6.500); }
  }

  // ---------- pictures for the page ----------
  const cache = {};
  function url(kind, id, px = 64, part) {
    const k = [kind, id, px, part].join(); if (cache[k]) return cache[k];
    const c = document.createElement('canvas'), d = Math.min(3, Math.max(2, window.devicePixelRatio || 1)); c.width = c.height = px * d; const g = c.getContext('2d');
    if (kind === 'ing' || kind === 'cake') { g.scale(px * d / 116, px * d / 116); g.translate(58, kind === 'cake' ? 63 : 58); if (kind === 'ing') DRAW[id](g); else { cupcake(g, id); if (part) { g.globalCompositeOperation = 'source-in'; g.fillStyle = part; g.fillRect(-60, -70, 130, 130); } } }
    else { g.scale(px * d / 200, px * d / 200); if (kind === 'who') { el(g, FACE[id].bg, 100, 100, 100); g.beginPath(); g.arc(100, 100, 100, 0, TAU); g.clip(); person(g, id); } else cat(g, 0); }
    return cache[k] = c.toDataURL();
  }
  const img = (kind, id, px, part) => `<img src="${url(kind, id, px, part)}" alt="" width="${px}" height="${px}">`;
  return { DRAW, FACE, SKIN, LAND, P, poly, el, rr, ln, arc, at, INK, cupcake, person, cat, loco, wagon, town, layout, walker, cloud, map, spot, along, img, url, TAU, tree, hill, mouse(g) { el(g, '#f4b740', 0, 30, 34, 16); rr(g, '#e0a92e', -34, 30, 68, 12, 5); for (const x of [-18, 6, 20]) el(g, '#c98a1a', x, 32, 4, 3); el(g, '#a79ab0', 0, 4, 24, 22); el(g, '#a79ab0', -20, -20, 13); el(g, '#a79ab0', 20, -20, 13); el(g, '#f6b9c6', -20, -20, 8); el(g, '#f6b9c6', 20, -20, 8); el(g, INK, -8, -2, 3.500); el(g, INK, 8, -2, 3.500); el(g, '#d6275b', 0, 7, 4, 3); ln(g, '#fff', 2, 8, 9, 26, 6); ln(g, '#fff', 2, -8, 9, -26, 6); } };
})();
