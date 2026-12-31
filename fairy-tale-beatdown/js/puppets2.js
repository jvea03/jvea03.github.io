// Puppets for the second half of the cast. Each rig here brings its own painter (paint), its own way of picking a pose
// for unusual moves (choose), its own fidgets (aim), and where its swoosh comes from (tip). Poses work as in puppets.js.
(function (root) {
  const B = root.FTB, art = B.art, INK = art.INK, RIG = B.RIG, { lerp, borrow } = B.kit, sin = Math.sin, cos = Math.cos, PI = Math.PI, R = PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const LOOKS = { bite: 'yell', blow: 'yell', inhale: 'guard' };
  // Jack's poses are the starting point: raise the hands for taller people, lose the beanpole, then change whatever makes them different.
  const from = (up, react, over) => { const o = {}; for (const k in RIG.jack.pose) { const q = o[k] = Object.assign({}, RIG.jack.pose[k]); if ('ny' in q) q.ny -= up; if ('fy' in q) q.fy -= up; delete q.w; delete q.bs; delete q.prop; } if (react) Object.assign(o, borrow(...react)); return Object.assign(o, over); };
  const base = o => Object.assign({}, RIG.jack.base, { w: 0 }, o);
  // Shorthand for painters.
  const leg = (P, x, pass, name, jx, jy, fx, fy, fr, up, w, c, bend, dash, s) => { const a = fr * R; P.limb(x, pass, jx, jy, fx + sin(a) * up, fy - cos(a) * up, bend, w, c, dash); P.bit(x, pass, name, fx, fy, fr, s); };
  const arm = (P, x, pass, S, hx, hy, b, w, skin, sleeve, q) => { P.limb(x, pass, S[0], S[1], hx, hy, b, w * .78, skin); const dx = hx - S[0], dy = hy - S[1], l = Math.hypot(dx, dy) || 1; P.limb(x, pass, S[0], S[1], S[0] + dx * q - dy / l * b * .5, S[1] + dy * q + dx / l * b * .5, b * .4, w, sleeve); };
  const wing = (P, x, pass, name, S, hx, hy, k) => { const dx = hx - S[0], dy = hy - S[1], l = Math.hypot(dx, dy) || 1; P.bit(x, pass, name, S[0], S[1], Math.atan2(dy, dx) / R, clamp(l / 98, .62, 2.2) * k, clamp(l / 98, .72, 1.25) * k); };
  const head = (P, x, at, fn, k) => { const p = P.p; x.save(); x.translate(at[0] + p.hx, at[1] + p.hy); x.rotate((p.hr - p.lean * (k === undefined ? .45 : k)) * R); fn(); x.restore(); };
  const lookOf = P => LOOKS[P.look] || P.look;

  // ---------- Rumpelstiltskin ----------
  RIG.rumpel = {
    scale: 1.14 * B.SIZE, mid: -120, hip: -62, stride: 30, breath: .13,
    slam: [[50, 'slama'], [999, 'slamb']], ult: [[24, 'ulta'], [999, 'ultb']],
    base: base({ lean: 4, nx: -62, ny: -92, nb: 14, fx: 64, fy: -122, fb: 22, w: -16, ax: -28, bx: 32, k: .34 }),
    pose: from(-20, null, {
      walkF: { lean: 10, hy: 3 }, walkB: { lean: -6 }, graba: { lean: 8, nx: -10, ny: -150, fx: 40, fy: -140, k: .5 }, grabb: { lean: 20, nx: 104, ny: -150, nb: -12, fx: 126, fy: -128, ax: -58, bx: 54, prop: 'none', face: 'happy', top: 1, k: .7 },
      L1a: { lean: -6, fx: 20, fy: -150, fb: 30, k: .6 }, L1b: { lean: 14, fx: 146, fy: -156, fb: 2, nx: -74, ny: -80, w: -50, face: 'happy', k: .78 },
      L2a: { lean: -4, bx: 34, by: -50, k: .55 }, L2b: { lean: -20, bx: 138, by: -96, br: -58, fx: 58, fy: -130, nx: -84, ny: -100, face: 'yell', k: .76 },
      Ha: { lean: -16, fx: 14, fy: -186, fb: 30, nx: -40, ny: -170, prop: 'wheel', top: 1, face: 'guard', k: .4 }, Hb: { y: 8, lean: 20, fx: 128, fy: -122, fb: -8, nx: 66, ny: -110, nb: -14, ax: -66, bx: 58, prop: 'wheel', top: 1, face: 'yell', k: .62 },
      cLa: { y: 32, sq: .86, lean: -4, k: .6 }, cLb: { y: 36, sq: .84, lean: -12, bx: 140, by: -10, br: -10, ax: -32, face: 'happy', k: .76 },
      cHa: { y: 32, sq: .82, lean: 14, nx: -20, ny: -56, w: 120, face: 'guard', top: 1, k: .5 }, cHb: { oy: -18, y: -8, sq: 1.08, lean: -8, nx: 60, ny: -240, nb: -22, w: 4, fx: -30, fy: -120, hr: -12, ax: -22, ay: 6, bx: 30, by: -30, face: 'yell', top: 1, k: .62 },
      aHa: { lean: -8, nx: -50, ny: -230, fx: 50, fy: -230, by: -30, ay: -30, prop: 'none', face: 'yell', k: .5 }, aHb: { lean: 6, nx: -70, ny: -200, fx: 74, fy: -200, ax: -30, ay: -20, bx: 34, by: -20, prop: 'none', face: 'yell', k: .7 },
      spNa: { lean: -14, nx: -56, ny: -190, nb: 20, w: -20, fx: 30, fy: -180, fb: 24, face: 'happy', k: .42 }, spNb: { y: 6, lean: 18, fx: 142, fy: -140, fb: 0, nx: -80, ny: -110, w: -60, ax: -56, bx: 54, face: 'yell', k: .7 },
      spFa: { y: 30, sq: .78, lean: 10, nx: 30, ny: -150, nb: -16, fx: 44, fy: -140, prop: 'none', face: 'blink', top: 1, k: .5 }, spFb: { lean: -4, nx: -70, ny: -210, fx: 72, fy: -214, fb: -14, face: 'happy', k: .6 },
      slama: { lean: -4, fx: 110, fy: -150, fb: -6, nx: -60, ny: -120, w: -20, face: 'happy', k: .5 }, slamb: { lean: -26, fx: -30, fy: -190, fb: 26, nx: -96, ny: -150, w: -70, ax: -56, bx: 60, by: -20, br: -20, face: 'yell', k: .7 },
      ulta: { oy: -10, lean: -14, nx: -40, ny: -230, nb: 22, fx: 60, fy: -236, prop: 'none', face: 'yell', k: .3 }, ultb: { y: 12, lean: 24, nx: -80, ny: -150, fx: 136, fy: -116, fb: 0, ax: -60, bx: 56, prop: 'none', face: 'happy', k: .6 },
      point: { lean: -10, hr: -8, nx: -30, ny: -96, nb: 26, fx: 118, fy: -176, fb: 6, prop: 'none', face: 'happy', k: .3 }, stamp: { y: 10, lean: 14, nx: -70, ny: -220, fx: 80, fy: -220, bx: 44, by: 0, prop: 'none', face: 'yell', k: .5 },
      block: { y: 8, lean: -7, nx: 58, ny: -128, nb: -20, w: 4, fx: 50, fy: -160, hx: -8, hy: 4, bx: 44, ax: -38, face: 'guard', top: 1, k: .55 }, guard: { y: 12, lean: -15, nx: 52, ny: -128, nb: -20, w: 0, fx: 46, fy: -160, hx: -12, hy: 4, bx: 48, ax: -46, face: 'guard', top: 1, k: .7 },
      win: { lean: -4, nx: -56, ny: -210, w: 10, fx: 58, fy: -214, fb: -14, face: 'happy', k: .3 }, lose: { y: 12, lean: 20, hr: 14, hy: 8, nx: -40, ny: -60, w: 80, fx: 34, fy: -60, face: 'hurt', k: .15 }
    }),
    choose(f, m, T) { if (f.move === 'spF') return T < m.vanish.to ? 'spFa' : T < 38 ? 'spFb' : ''; if (f.move === 'guess') return T < m.s - 14 ? 'point' : T < m.s + 14 ? 'stamp' : 'win'; if (f.move === 'slam' && T >= 14 && T < 50) return 'slama'; },
    aim(f, clock, o, p) { const s = f.state;
      if (s === 'idle') { o.w = -16 + sin(clock * .3) * 14; o.fy = -122 + sin(clock * .13) * 7; }
      if (s === 'win' || p === 'point') { const a = clock * .2; Object.assign(o, { oy: -Math.abs(sin(a)) * (s === 'win' ? 34 : 10), lean: sin(a) * 9 - 6 }); if (s === 'win') Object.assign(o, { bx: 32 + Math.max(0, sin(a)) * 34, by: -Math.max(0, sin(a)) * 36, ax: -28 - Math.max(0, -sin(a)) * 30, ay: -Math.max(0, -sin(a)) * 36 }); }
      if (p === 'slama') { const a = f.t * .5; o.fx = 104 + cos(a) * 26; o.fy = -150 + sin(a) * 22; }
      if (p === 'aHb') { const a = clock * .9; Object.assign(o, { nx: -60 + sin(a) * 30, ny: -190 - cos(a) * 30, fx: 66 - sin(a) * 30, fy: -190 + cos(a) * 30, ay: -24 + cos(a) * 24, by: -24 - cos(a) * 24 }); } },
    tip(p, f) { return f.move === 'H' ? [p.fx + 60, p.fy] : f.move === 'cH' ? [p.nx, p.ny - 60] : [p.fx + 20, p.fy]; },
    paint(P, x, pass, C) {
      const p = P.p, hip = -62, hold = P.prop || 'spindle', sleeve = C('#3f7d5a'), skin = '#efb489';
      P.body(x, hip, () => { arm(P, x, pass, [22, -124], p.fx, p.fy, p.fb, 17, skin, C('#235038'), .7); if (hold !== 'wheel') P.bit(x, pass, 'rumpel.hand', p.fx, p.fy, p.fr); });
      leg(P, x, pass, 'rumpel.shoe', -16, hip + p.y, p.ax, p.ay, p.ar, 18, 12, '#fff1dc', -5, C('#a03f5c')); leg(P, x, pass, 'rumpel.shoe', 18, hip + p.y, p.bx, p.by, p.br, 18, 12, '#fff1dc', -5, C('#a03f5c'));
      const near = () => { if (hold === 'wheel') { P.bit(x, pass, 'rumpel.wheel', p.fx + 22, p.fy, P.beat * 24 % 360, .86); P.bit(x, pass, 'rumpel.hand', p.fx - 14, p.fy + 20, 0); } if (hold === 'spindle') P.bit(x, pass, 'rumpel.spindle', p.nx, p.ny, p.w, .9); arm(P, x, pass, [-24, -124], p.nx, p.ny, p.nb, 18, skin, sleeve, .7); P.bit(x, pass, 'rumpel.hand', p.nx, p.ny, p.nr); };
      P.body(x, hip, () => { P.bit(x, pass, 'rumpel.body', 0, 0); if (!P.top) near(); head(P, x, [0, -146], () => P.bit(x, pass, 'rumpel.head.' + lookOf(P), 0, -48, P.cl * -5)); if (P.top) near(); });
    }
  };

  // ---------- The Ugly Duckling, and Mother Goose ---------- (two birds, one painter)
  const bird = (P, x, pass, C, k) => {
    const p = P.p, hip = k.hip, far = [k.sh[1][0], k.sh[1][1]], near = [k.sh[0][0], k.sh[0][1]], H = [k.head[0] + p.hx, k.head[1] + p.hy];
    P.body(x, hip, () => { wing(P, x, pass, k.wing, far, p.fx, p.fy, k.wk); });
    for (const [jx, fx, fy, fr] of [[-k.legs, p.ax, p.ay, p.ar], [k.legs, p.bx, p.by, p.br]]) leg(P, x, pass, k.foot, jx, hip + p.y, fx, fy, fr, 16, 10, k.shin, -4, '', k.fk);
    const wn = () => { if (k.quill && P.prop !== 'none') P.bit(x, pass, 'goose.quill', p.nx, p.ny, p.w, p.bs); wing(P, x, pass, k.wing, near, p.nx, p.ny, k.wk); };
    P.body(x, hip, () => {
      if (k.neck) { P.limb(x, pass, k.neck[0], k.neck[1], H[0] - 6, H[1] + 16, -10 - p.hx * .3, k.neck[2], C(k.white)); }
      P.bit(x, pass, k.body, 0, 0); if (k.neck && pass === 'top') { x.save(); x.lineCap = 'round'; x.strokeStyle = C(k.white); x.lineWidth = k.neck[2]; x.beginPath(); x.moveTo(k.neck[0], k.neck[1] - 12); x.lineTo(k.neck[0] + 1, k.neck[1] - 22); if (!k.under) x.stroke(); x.restore(); }
      if (!P.top) wn(); x.save(); x.translate(...H); x.rotate((p.hr - p.lean * .5) * R); x.translate(0, k.up); art.stamp(x, k.face + lookOf(P), pass, P.alt); x.restore(); if (P.top) wn();
    });
  };
  const UGLY = { hip: -52, sh: [[-40, -128], [36, -126]], head: [8, -158], up: -36, wing: 'duck.wing', wk: 1, legs: 20, foot: 'duck.foot', shin: '#f0953a', body: 'duck.body', face: 'duck.head.' };
  const SWAN = { hip: -52, sh: [[-44, -136], [34, -134]], head: [22, -236], up: -30, neck: [16, -158, 32], white: '#fffdf6', wing: 'duck.swanwing', wk: 1.18, legs: 20, foot: 'duck.foot', shin: '#f0953a', body: 'duck.swanbody', face: 'duck.swan.' };
  const GOOSE = { hip: -66, sh: [[-52, -158], [44, -156]], head: [20, -238], up: -36, neck: [12, -196, 40], white: '#fffdf6', wing: 'goose.wing', wk: 1.06, legs: 26, foot: 'goose.foot', shin: '#ef7f3a', body: 'goose.body', face: 'goose.head.', quill: 1, under: 1, fk: 1.15 };
  const flap = { rise: { sq: 1.04, lean: 2, ax: -24, ay: -20, ar: 26, bx: 26, by: -28, br: 14, nx: -130, ny: -190, fx: 130, fy: -200 }, fall: { ax: -28, ay: -10, bx: 32, by: -16, nx: -120, ny: -220, fx: 124, fy: -230, cl: .8 } };
  RIG.duck = {
    scale: 1.14 * B.SIZE, mid: -115, hip: -52, stride: 26, breath: .11,
    slam: [[24, 'slama'], [36, 'slamb'], [66, 'slamc'], [999, 'slamd']], ult: [[14, 'ulta'], [999, 'ultb']],
    base: base({ nx: -96, ny: -92, fx: 104, fy: -124, ax: -24, bx: 28, k: .3 }),
    pose: from(-10, null, Object.assign({}, flap, {
      walkF: { lean: 7, nx: -100, ny: -80 }, walkB: { lean: -5 }, crouch: { y: 28, sq: .82, lean: 6, hy: 8, nx: -92, ny: -70, fx: 96, fy: -96, k: .4 }, squat: { y: 24, sq: .8, nx: -90, ny: -60, k: .55 }, land: { y: 18, sq: .84, k: .6 },
      stepF: { y: 8, lean: 18, ax: -56, ay: -6, ar: 20, bx: 52, by: -8, nx: -126, ny: -140, k: .55 }, stepB: { y: 8, lean: -14, ax: -52, bx: 48, by: -8, fx: 120, fy: -170, face: 'guard', k: .55 },
      graba: { lean: -4, nx: -110, ny: -170, fx: 100, fy: -190, k: .5 }, grabb: { lean: 18, nx: 96, ny: -120, fx: 134, fy: -150, ax: -48, bx: 48, face: 'yell', top: 1, k: .7 },
      block: { y: 6, lean: -8, nx: 66, ny: -138, fx: 74, fy: -170, hx: -8, hy: 6, face: 'guard', top: 1, k: .55 }, guard: { y: 10, lean: -16, nx: 60, ny: -138, fx: 68, fy: -170, hx: -12, hy: 6, bx: 44, ax: -42, face: 'guard', top: 1, k: .7 }, guardA: { y: 16, sq: .9, lean: -24, nx: 62, ny: -140, fx: 68, fy: -172, hx: -14, hy: 8, bx: 54, ax: -54, face: 'guard', top: 1, k: .8 },
      L1a: { lean: -10, hx: -14, hr: -14, k: .6 }, L1b: { lean: 22, hx: 40, hy: 16, hr: 8, nx: -120, ny: -130, fx: 60, fy: -90, bx: 44, face: 'yell', k: .78 }, L2a: { lean: -6, bx: 30, by: -44, k: .55 }, L2b: { lean: -20, bx: 138, by: -88, br: -48, fx: 90, fy: -180, face: 'yell', k: .76 },
      Ha: { lean: -20, sq: 1.08, hx: -16, hr: -26, nx: -120, ny: -170, fx: 80, fy: -200, face: 'inhale', k: .32 }, Hb: { lean: 20, hx: 38, hy: 12, hr: 4, nx: -140, ny: -170, fx: 30, fy: -90, ax: -52, bx: 50, face: 'yell', k: .64 },
      cLa: { y: 28, sq: .84, lean: 4, hy: 10, k: .6 }, cLb: { y: 34, sq: .8, lean: 38, hx: 44, hy: 46, hr: 20, nx: -110, ny: -110, fx: 60, fy: -70, face: 'yell', k: .76 }, cHa: { y: 30, sq: .78, lean: 6, nx: -80, ny: -50, fx: 90, fy: -60, face: 'guard', k: .5 }, cHb: { oy: -20, y: -6, sq: 1.1, lean: -10, nx: -96, ny: -240, fx: 96, fy: -262, hr: -18, ax: -18, ay: 10, bx: 26, by: -20, face: 'yell', top: 1, k: .62 },
      aLa: { by: -36, bx: 26, k: .6 }, aLb: { lean: -10, bx: 108, by: -30, br: -10, ax: 40, ay: -14, nx: -110, ny: -190, fx: 110, fy: -200, face: 'happy', k: .7 }, aHa: { sq: .92, nx: -60, ny: -80, fx: 70, fy: -90, ay: -26, by: -26, face: 'inhale', k: .5 }, aHb: { sq: .86, nx: -50, ny: -70, fx: 60, fy: -80, ax: -14, ay: -34, bx: 20, by: -34, hy: 10, face: 'guard', k: .6 },
      spNa: { lean: -8, nx: -120, ny: -180, fx: 90, fy: -200, face: 'yell', k: .5 }, slapA: { lean: 16, fx: 150, fy: -156, nx: -100, ny: -190, face: 'yell', top: 1, k: .8 }, slapB: { lean: 18, nx: 126, ny: -110, fx: 40, fy: -200, face: 'yell', top: 1, k: .8 }, spFa: { lean: -16, fx: 20, fy: -210, nx: -110, ny: -150, face: 'guard', k: .45 }, spFb: { lean: 18, fx: 146, fy: -130, nx: -120, ny: -170, ax: -46, bx: 46, face: 'yell', k: .68 },
      dive: { spin: 34, lean: 14, nx: -160, ny: -200, fx: 120, fy: -230, ax: -50, ay: -20, ar: 60, bx: -10, by: -16, br: 60, hx: 14, face: 'yell', k: .4 },
      slama: { y: 20, sq: .86, lean: 6, nx: -110, ny: -60, fx: 110, fy: -70, face: 'happy', k: .45 }, slamb: { nx: -130, ny: -190, fx: 130, fy: -200, ax: -16, ay: -20, bx: 22, by: -20, face: 'happy', k: .5 }, slamc: { y: 34, sq: .92, nx: -74, ny: -70, fx: 80, fy: -76, ax: -40, ay: -8, bx: 44, by: -8, face: 'blink', k: .4 }, slamd: { nx: -130, ny: -210, fx: 130, fy: -220, face: 'yell', k: .5 },
      ulta: { y: 18, sq: .84, lean: -12, nx: -130, ny: -130, fx: 90, fy: -190, face: 'guard', k: .35 }, ultb: { lean: 32, hx: 20, hy: 10, nx: -160, ny: -170, fx: -90, fy: -190, ax: -60, ay: -14, ar: 40, bx: 30, by: -20, br: 30, face: 'yell', k: .6 }, soar: { lean: 4, nx: -160, ny: -190, fx: 160, fy: -200, ax: -30, ay: 6, ar: 60, bx: -4, by: 10, br: 60, face: 'happy', k: .5 },
      dizzy: { nx: -80, ny: -60, fx: 84, fy: -66, face: 'ko', k: .2 }, win: { lean: -4, nx: -110, ny: -200, fx: 116, fy: -210, face: 'happy', k: .3 }, lose: { y: 12, lean: 16, hr: 18, hy: 14, nx: -70, ny: -56, fx: 74, fy: -60, face: 'hurt', k: .15 }
    })),
    choose(f, m, T) { if (f.move === 'spN' || f.move === 'swN') return T < m.s - 1 ? 'spNa' : T < m.s + m.a ? (f.beat % 2 ? 'slapB' : 'slapA') : ''; if (f.move === 'soar') return 'soar'; if (f.move === 'swF') return T < m.leap[0] ? 'aHa' : f.y < 0 ? 'dive' : T < m.s + 22 ? 'squat' : ''; if (f.move === 'swL1') return T < m.s - 2 ? 'L1a' : T < 13 ? 'L1b' : ''; if (f.move === 'swH') return T < m.s - 2 ? 'spFa' : T < m.s + m.a + 9 ? 'spFb' : ''; },
    aim(f, clock, o, p) { const s = f.state, sw = f.tier === 1; if (s === 'walk') o.lean = (sw ? 3 : 6) + sin(clock * .27) * (sw ? 2 : 7); if (s === 'idle') { o.ny = -92 + sin(clock * .1) * 5; o.hr = sin(clock * .05) * 4; }
      if (p === 'soar' || s === 'jump' && f.vy > 0) { const a = clock * .7; o.ny = -190 + sin(a) * 70; o.fy = -200 + sin(a) * 70; if (p === 'soar') o.spin = f.climbed || 0; } if (p === 'dive') o.spin = 20 + Math.max(0, f.vy) * 1.6; if (p === 'slamc') { o.y = 34 + sin(f.t * .5) * 3; o.lean = sin(f.t * .25) * 4; }
      if (s === 'win') { const a = clock * (sw ? .1 : .2); Object.assign(o, { oy: -Math.abs(sin(a)) * (sw ? 10 : 30), lean: sin(a) * (sw ? 4 : 12), ny: -190 + sin(a * 2) * 40, fy: -200 + sin(a * 2) * 40 }); } },
    tip(p, f) { return f.move === 'H' ? [p.hx + 110, -190 + p.hy] : f.move === 'cH' ? [p.fx * .4, -300] : [p.fx + 20, p.fy]; },
    paint(P, x, pass, C) { bird(P, x, pass, C, P.tier ? SWAN : UGLY); }
  };
  RIG.goose = {
    scale: 1.2 * B.SIZE, mid: -150, hip: -66, stride: 26, breath: .075,
    slam: [[30, 'slama'], [52, 'slamb'], [999, 'slamc']], ult: [[28, 'ulta'], [999, 'ultb']],
    base: base({ nx: -96, ny: -118, fx: 112, fy: -144, w: -22, ax: -32, bx: 36, k: .27 }),
    pose: from(14, null, Object.assign({}, RIG.duck.pose, {
      rise: { sq: 1.04, lean: 2, ax: -30, ay: -20, ar: 26, bx: 32, by: -28, br: 14, nx: -140, ny: -210, w: -50, fx: 144, fy: -220 }, fall: { ax: -34, ay: -10, bx: 40, by: -16, nx: -130, ny: -240, w: -40, fx: 138, fy: -250, cl: .8 }, crouch: { y: 34, sq: .8, lean: 6, hy: 10, nx: -100, ny: -86, fx: 106, fy: -112, k: .38 },
      stepF: { y: 8, lean: 16, ax: -60, ay: -6, ar: 20, bx: 56, by: -8, nx: -130, ny: -160, w: -60, k: .52 }, stepB: { y: 8, lean: -14, ax: -58, bx: 54, by: -8, fx: 124, fy: -190, face: 'guard', k: .52 },
      graba: { lean: -4, nx: -110, ny: -190, fx: 106, fy: -210, k: .45 }, grabb: { lean: 18, nx: 96, ny: -150, fx: 140, fy: -170, ax: -54, bx: 52, prop: 'none', face: 'yell', top: 1, k: .68 },
      block: { y: 6, lean: -8, nx: 72, ny: -160, w: 6, fx: 80, fy: -200, hx: -8, hy: 6, face: 'guard', top: 1, k: .55 }, guard: { y: 10, lean: -16, nx: 66, ny: -160, w: 2, fx: 74, fy: -200, hx: -12, hy: 6, bx: 50, ax: -48, face: 'guard', top: 1, k: .7 }, guardA: { y: 16, sq: .9, lean: -23, nx: 68, ny: -162, w: -6, fx: 74, fy: -202, hx: -14, hy: 8, bx: 60, ax: -62, face: 'guard', top: 1, k: .8 },
      L1b: { lean: 20, hx: 44, hy: 18, hr: 8, nx: -120, ny: -150, w: -60, fx: 70, fy: -110, bx: 50, face: 'yell', k: .76 }, L2a: { lean: -6, nx: -120, ny: -150, w: 50, k: .55 }, L2b: { lean: 14, nx: 70, ny: -120, w: 84, fx: 60, fy: -190, ax: -52, bx: 52, face: 'guard', top: 1, k: .74 },
      Ha: { lean: -18, nx: -90, ny: -230, w: -64, fx: 90, fy: -190, hr: -10, face: 'yell', k: .38 }, Hb: { y: 6, lean: 20, nx: 92, ny: -160, w: 92, bs: 1.12, fx: 50, fy: -120, ax: -60, bx: 56, hx: 8, face: 'yell', top: 1, k: .62 },
      cLb: { y: 36, sq: .8, lean: 16, nx: 74, ny: -56, w: 100, fx: 70, fy: -100, bx: 48, face: 'guard', top: 1, k: .74 }, cHb: { oy: -22, y: -6, sq: 1.09, lean: -10, nx: -106, ny: -260, w: -20, fx: 106, fy: -286, hr: -18, ax: -24, ay: 10, bx: 32, by: -20, face: 'yell', top: 1, k: .6 },
      aHa: { sq: .94, nx: -80, ny: -120, fx: 86, fy: -130, ay: -26, by: -26, face: 'guard', k: .5 }, aHb: { sq: .84, nx: -70, ny: -110, fx: 76, fy: -120, ax: -20, ay: -34, bx: 26, by: -34, hy: 12, face: 'guard', k: .6 },
      spNa: { lean: -16, fx: 24, fy: -240, nx: -110, ny: -150, w: -40, face: 'guard', k: .42 }, spNb: { lean: 18, fx: 156, fy: -170, nx: -120, ny: -180, w: -60, ax: -54, bx: 52, face: 'yell', k: .66 },
      spFa: { lean: -10, sq: 1.05, nx: -40, ny: -250, w: 20, fx: 118, fy: -230, hr: -8, face: 'yell', top: 1, k: .35 }, spFb: { lean: 10, nx: 60, ny: -200, w: 60, fx: 140, fy: -210, face: 'yell', top: 1, k: .6 },
      slama: { lean: -6, nx: -80, ny: -220, w: -10, fx: 130, fy: -220, face: 'happy', k: .4 }, slamb: { lean: -12, nx: -70, ny: -240, w: 0, fx: 90, fy: -270, face: 'happy', k: .35 }, slamc: { y: 12, lean: 24, nx: 70, ny: -120, fx: 140, fy: -110, ax: -60, bx: 56, prop: 'none', face: 'yell', top: 1, k: .7 },
      ulta: { lean: -14, oy: -10, nx: -60, ny: -270, w: 10, bs: 1.15, fx: 70, fy: -280, face: 'yell', top: 1, k: .3 }, ultb: { y: 8, lean: 22, nx: -100, ny: -190, w: -50, fx: 150, fy: -150, ax: -58, bx: 56, face: 'yell', k: .6 }, write: { lean: 8, nx: 76, ny: -170, nb: 0, w: -6, fx: 60, fy: -120, face: 'happy', top: 1, k: .4 },
      dizzy: { nx: -90, ny: -80, w: 60, fx: 94, fy: -90, face: 'ko', k: .2 }, win: { lean: -4, nx: -70, ny: -240, w: 10, fx: 120, fy: -200, face: 'happy', k: .3 }, lose: { y: 12, lean: 16, hr: 18, hy: 14, nx: -80, ny: -76, w: 70, fx: 84, fy: -80, face: 'hurt', k: .15 }
    })),
    choose(f, m, T) { if (f.move === 'finis') return T < m.s - 8 ? 'write' : T < m.s + 16 ? 'slamc' : 'win'; },
    aim(f, clock, o, p) { const s = f.state; if (s === 'walk') o.lean = 4 + sin(clock * .24) * 5; if (s === 'idle') { o.w = -22 + sin(clock * .05) * 6; o.hr = sin(clock * .04) * 3; } if (p === 'write') { const a = f.t * .6; o.nx = 76 + sin(a) * 22; o.ny = -170 + sin(a * 1.7) * 14; o.w = -6 + sin(a) * 12; } if (s === 'win') { o.w = 10 + sin(clock * .2) * 16; o.hy = -Math.abs(sin(clock * .16)) * 6; } if (s === 'jump' && f.vy > 0) { const a = clock * .6; o.ny = -220 + sin(a) * 60; o.fy = -230 + sin(a) * 60; } },
    tip(p, f) { const a = p.w * R; return f.move === 'cH' ? [20, -350] : [p.nx + sin(a) * 170 * p.bs, p.ny - cos(a) * 170 * p.bs]; },
    paint(P, x, pass, C) { bird(P, x, pass, C, GOOSE); }
  };

  // ---------- Hansel and Gretel ---------- (f is Hansel's front hand, n is Gretel's; w slides Gretel forward, bs is the lollipop)
  RIG.hansel = {
    scale: 1.08 * B.SIZE, mid: -125, hip: -70, stride: 30, breath: .13,
    slam: [[26, 'slama'], [36, 'slamb'], [47, 'slama'], [58, 'slamb'], [999, 'slamc']], ult: [[26, 'ulta'], [999, 'ultb']],
    base: base({ nx: 92, ny: -110, nb: 16, fx: 30, fy: -164, fb: 20, ax: -52, bx: 46, k: .32 }),
    pose: from(0, null, {
      walkF: { lean: 6 }, walkB: { lean: -5 }, crouch: { y: 42, sq: .84, lean: 4, hy: 6, nx: 90, ny: -84, fx: 34, fy: -130, k: .4 }, squat: { y: 32, sq: .84, nx: 86, ny: -80, fx: 26, fy: -120, k: .55 }, land: { y: 24, sq: .88, k: .6 },
      rise: { lean: 3, ax: -50, ay: -26, bx: 44, by: -40, nx: 96, ny: -180, fx: 34, fy: -230 }, fall: { ax: -56, ay: -14, bx: 50, by: -22, nx: 100, ny: -200, fx: 40, fy: -240, cl: .9 }, stepF: { y: 12, lean: 16, ax: -80, ay: -6, bx: 66, by: -12, nx: 110, ny: -140, k: .55 }, stepB: { y: 12, lean: -14, ax: -78, bx: 58, by: -8, face: 'guard', k: .55 },
      graba: { lean: 4, nx: 60, ny: -160, fx: 20, fy: -190, k: .5 }, grabb: { lean: 18, w: 14, nx: 142, ny: -118, nb: -8, fx: 128, fy: -176, fb: -6, ax: -70, bx: 60, face: 'happy', top: 1, k: .7 },
      block: { y: 8, lean: -7, nx: 86, ny: -150, nb: -16, fx: 64, fy: -190, hy: 4, face: 'guard', top: 1, k: .55 }, guard: { y: 12, lean: -15, nx: 80, ny: -150, nb: -16, fx: 58, fy: -190, hx: -8, hy: 4, bx: 54, ax: -64, face: 'guard', top: 1, k: .7 }, guardA: { y: 22, sq: .92, lean: -24, nx: 82, ny: -150, fx: 60, fy: -194, hx: -12, hy: 8, bx: 66, ax: -76, face: 'guard', top: 1, k: .8 },
      L1a: { lean: -4, w: -6, nx: 60, ny: -140, k: .6 }, L1b: { lean: 12, w: 18, nx: 158, ny: -138, nb: 0, fx: 10, fy: -150, face: 'yell', k: .78 }, L2a: { lean: -4, fx: -20, fy: -180, k: .55 }, L2b: { lean: 18, w: -12, fx: 146, fy: -170, fb: -6, nx: 60, ny: -100, face: 'yell', top: 1, k: .76 },
      Ha: { lean: -16, fx: -50, fy: -240, fb: 16, fr: -46, nx: 80, ny: -170, prop: 'lolly', face: 'yell', top: 1, k: .4 }, Hb: { y: 6, lean: 18, fx: 90, fy: -170, fb: -10, fr: 84, w: -14, nx: 70, ny: -90, ax: -76, bx: 58, prop: 'lolly', face: 'yell', top: 1, k: .62 },
      cLa: { y: 40, sq: .84, k: .6 }, cLb: { y: 44, sq: .84, lean: -8, w: 14, bx: 150, by: -8, br: -8, nx: 70, ny: -110, face: 'yell', k: .76 }, cHa: { y: 40, sq: .8, lean: 6, nx: 40, ny: -60, fx: 10, fy: -80, face: 'guard', k: .5 }, cHb: { y: 4, lean: -4, nx: 60, ny: -300, nb: -10, fx: 0, fy: -210, hr: -6, face: 'yell', prop: 'boost', top: 1, k: .6 },
      aLb: { lean: -14, bx: 128, by: -36, br: -20, ax: 40, ay: -26, ar: -20, nx: 70, ny: -170, face: 'happy', k: .7 }, aHa: { lean: -8, nx: 80, ny: -200, fx: 20, fy: -240, ay: -30, by: -30, face: 'yell', k: .5 }, aHb: { lean: 20, nx: 130, ny: -100, fx: 100, fy: -120, ax: -60, ay: -40, bx: 10, by: -30, face: 'yell', top: 1, k: .62 },
      spNa: { lean: -6, w: -8, nx: 40, ny: -170, fx: 10, fy: -140, face: 'happy', k: .45 }, spNb: { y: 10, lean: 16, w: 10, nx: 144, ny: -76, nb: 0, fx: 60, fy: -200, face: 'happy', k: .64 },
      spFa: { y: 20, sq: .86, lean: 10, w: 0, nx: 70, ny: -90, fx: 10, fy: -130, face: 'guard', k: .45 }, dashA: { y: 12, lean: 14, w: 96, nx: 150, ny: -84, nb: -10, fx: 30, fy: -190, ax: -70, bx: 70, face: 'yell', k: .6 }, dashB: { y: 0, lean: 20, w: 80, nx: 120, ny: -80, fx: 160, fy: -230, fb: -6, prop: 'over', face: 'yell', top: 1, k: .66 },
      slama: { lean: 10, nx: 130, ny: -120, nb: -8, fx: 120, fy: -170, face: 'happy', top: 1, k: .5 }, slamb: { lean: -12, nx: 100, ny: -150, nb: -8, fx: 96, fy: -200, face: 'happy', top: 1, k: .5 }, slamc: { lean: 14, nx: 140, ny: -200, nb: 0, fx: 126, fy: -240, face: 'yell', top: 1, k: .7 },
      ulta: { lean: -10, nx: 100, ny: -230, nb: 8, fx: 20, fy: -260, fb: 10, face: 'yell', k: .3 }, ultb: { lean: 4, nx: 110, ny: -240, fx: 36, fy: -270, face: 'happy', k: .4 },
      dizzy: { nx: 80, ny: -70, fx: 20, fy: -90, face: 'ko', k: .2 }, win: { lean: 0, nx: 100, ny: -230, nb: 4, fx: 10, fy: -270, face: 'happy', k: .3 }, lose: { y: 10, lean: 12, hr: 14, hy: 8, nx: 70, ny: -70, fx: 10, fy: -80, face: 'hurt', k: .15 }
    }),
    choose(f, m, T) { if (f.move === 'spF') return T < m.s - 3 ? 'spFa' : T < m.s + 11 ? 'dashA' : T < m.s + m.a + 6 ? 'dashB' : ''; },
    aim(f, clock, o, p) { const s = f.state; if (s === 'win' || p === 'ultb') { const a = clock * .22; o.oy = -Math.abs(sin(a)) * 26; o.lean = sin(a) * 4; o.ny = -230 + sin(a * 2) * 20; o.fy = -270 - sin(a * 2) * 20; } if (s === 'idle') { o.w = sin(clock * .05) * 3; o.ny = -110 + sin(clock * .15) * 7; } },
    tip(p, f) { const a = p.fr * R; return f.move === 'H' ? [p.fx + sin(a) * 130, p.fy - cos(a) * 130] : f.move === 'cH' ? [40, -330] : [p.nx, p.ny]; },
    paint(P, x, pass, C) {
      const p = P.p, hip = -70, skin = '#f6c4a0', look = lookOf(P), g = 42 + p.w, up = P.prop === 'boost', over = P.prop === 'over', hx = over ? 76 : -50, hy = over ? -74 : -4, gy = up ? -74 : 0, gx = up ? 14 : g, J = up ? [gx - 10, -92] : [(hx + g) / 2 - 2, -86 + hy * .4];
      const bp = P.beat * .4, ha = over ? [[hx - 50, -96, 40], [hx - 10, -84, 60]] : [[p.ax - 18, p.ay, p.ar], [p.ax + 22 + p.w * .1, p.by * .55 + p.ay * .3, p.br * .5]], ga = up ? [[gx - 16, gy + 6, 10], [gx + 20, gy + 2, -6]] : [[p.bx - 34 + p.w * .8, p.ay * .55 + p.by * .3, p.ar * .5], [p.bx + 8 + p.w * .8 * (Math.abs(p.bx) < 100 ? 1 : 0), p.by, p.br]];
      const lolly = () => { if (P.prop === 'lolly') P.bit(x, pass, 'hansel.lolly', p.fx, p.fy, p.fr, 1.02); };
      for (const [i, q] of ha.entries()) leg(P, x, pass, 'hansel.boot', hx - 12 + i * 24, hip + p.y + hy, q[0], q[1], q[2], 20, 16, '#fff6e4', -5, C('#4f8f5c'));
      P.body(x, hip, () => {
        P.bit(x, pass, 'hansel.body', hx, hy + 2); if (!P.top) { lolly(); arm(P, x, pass, [hx + 24, -146 + hy], p.fx, p.fy, p.fb, 16, skin, '#fff6e4', .6); P.bit(x, pass, 'hansel.hand', p.fx, p.fy, 0, .95); }
        x.save(); x.translate(hx + p.hx * .7, -176 + hy + p.hy); x.rotate((p.hr - p.lean * .45 + sin(bp * .3) * 1.5) * R); x.translate(0, -52); art.stamp(x, 'hansel.head.' + look, pass, P.alt); x.restore();
      });
      if (!up) for (const [i, q] of ga.entries()) leg(P, x, pass, 'hansel.shoe', g - 12 + i * 22, hip + p.y + 14, q[0], q[1], q[2], 14, 13, '#fffdf3', -4, C('#d6476a')); else for (const [i, q] of ga.entries()) leg(P, x, pass, 'hansel.shoe', gx - 12 + i * 22, hip + p.y + 14 + gy, q[0] - 20 * i, q[1] - 16, q[2], 14, 13, '#fffdf3', -4, C('#d6476a'));
      P.body(x, hip, () => {
        arm(P, x, pass, [hx - 20, -146 + hy], J[0], J[1], over ? 10 : 22, 16, skin, '#fff6e4', .6); arm(P, x, pass, [gx - 20, -128 + gy], J[0], J[1], -14, 14, skin, C('#d6476a'), .5); P.bit(x, pass, 'hansel.hand', J[0], J[1], 0, .92);
        x.save(); x.translate(gx, gy + 6); x.scale(.96, .96); art.stamp(x, 'hansel.sisbody', pass, P.alt); x.restore();
        arm(P, x, pass, [gx + 22, -128 + gy], p.nx, p.ny, p.nb, 14, skin, C('#d6476a'), .5); P.bit(x, pass, 'hansel.hand', p.nx, p.ny, p.nr, .9);
        x.save(); x.translate(gx + p.hx * 1.1, -146 + gy + p.hy); x.rotate((p.hr * 1.1 - p.lean * .45 - P.cl * 6) * R); x.scale(.93, .93); x.translate(0, -50); art.stamp(x, 'hansel.sis.' + look, pass, P.alt); x.restore();
        if (P.top) { lolly(); arm(P, x, pass, [hx + 24, -146 + hy], p.fx, p.fy, p.fb, 16, skin, '#fff6e4', .6); P.bit(x, pass, 'hansel.hand', p.fx, p.fy, 0, .95); }
      });
    }
  };

  // ---------- The Mad Hatter ---------- (hat: worn unless a pose takes it off, then it goes where w and fx say)
  RIG.hatter = {
    scale: 1.06 * B.SIZE, mid: -160, hip: -88, stride: 36, breath: .1,
    slam: [[22, 'slama'], [48, 'slamb'], [999, 'slamc']], ult: [[24, 'ulta'], [999, 'ultb']],
    base: base({ nx: -80, ny: -140, nb: 24, fx: 84, fy: -178, fb: 24, w: 14, ax: -36, bx: 42, k: .28 }),
    pose: from(36, [40, 18, 1.2], {
      walkF: { lean: 6, w: 20 }, walkB: { lean: -6 }, crouch: { y: 54, sq: .84, lean: 6, hy: 6, ax: -48, bx: 54, nx: -80, ny: -128, fx: 84, fy: -160, k: .38 }, squat: { y: 40, sq: .84, nx: -84, ny: -110, k: .55 },
      L1a: { lean: -6, fx: 30, fy: -210, fb: 30, k: .6 }, L1b: { lean: 14, fx: 132, fy: -218, fb: 2, fr: 80, prop: 'spoon', bx: 56, face: 'happy', k: .76 }, L2a: { lean: -6, bx: 40, by: -60, k: .55 }, L2b: { lean: -18, bx: 156, by: -124, br: -66, fx: 70, fy: -190, nx: -100, ny: -160, face: 'yell', k: .75 },
      Ha: { lean: -18, fx: -20, fy: -300, fb: 28, fr: -70, prop: 'hat', nx: -90, ny: -170, face: 'yell', top: 1, k: .4 }, Hb: { y: 6, lean: 20, fx: 122, fy: -206, fb: -8, fr: 96, prop: 'hat', nx: -90, ny: -150, ax: -76, bx: 62, face: 'yell', top: 1, k: .62 },
      cLa: { y: 54, sq: .84, fx: 40, fy: -120, k: .6 }, cLb: { y: 58, sq: .84, lean: 14, fx: 146, fy: -66, fb: 0, fr: 96, prop: 'spoon', bx: 52, face: 'happy', k: .74 }, cHa: { y: 50, sq: .8, lean: 10, fx: 50, fy: -120, face: 'guard', k: .5 }, cHb: { oy: -20, y: -8, sq: 1.07, lean: -8, fx: 40, fy: -330, fb: -16, fr: 6, prop: 'hat', nx: -90, ny: -130, ax: -26, bx: 36, by: -30, face: 'happy', top: 1, k: .62 },
      aHa: { lean: -14, fx: 0, fy: -310, fr: -60, prop: 'pot', by: -30, ay: -36, face: 'yell', k: .5 }, aHb: { lean: 26, fx: 110, fy: -160, fr: 80, prop: 'pot', ax: -56, ay: -40, ar: 50, bx: 14, by: -30, face: 'yell', top: 1, k: .62 },
      spNa: { lean: -16, fx: -10, fy: -280, fb: 26, fr: -30, prop: 'pot', nx: -90, ny: -160, face: 'happy', k: .45 }, spNb: { y: 6, lean: 22, fx: 136, fy: -200, fb: 0, nx: -96, ny: -190, ax: -66, bx: 60, face: 'yell', k: .7 },
      spFa: { lean: 8, fx: 74, fy: -170, fr: 180, prop: 'hatup', nx: 60, ny: -190, nb: -10, hr: 12, hy: 6, face: 'idle', top: 1, k: .45 },
      malletb: { y: 8, lean: 22, nx: 74, ny: -150, nb: -14, w: 100, fx: 90, fy: -130, prop: 'flamingo', ax: -78, bx: 64, face: 'yell', top: 1, k: .62 }, malleta: { lean: -20, nx: -60, ny: -230, nb: 20, w: -70, fx: 10, fy: -240, prop: 'flamingo', face: 'yell', top: 1, k: .5 },
      gloveb: { y: 6, lean: 16, fx: 96, fy: -190, fr: 0, prop: 'glove', nx: 40, ny: -180, ax: -66, bx: 58, face: 'yell', top: 1, k: .66 }, cakeb: { lean: -8, hr: -10, fx: 58, fy: -234, fb: 30, prop: 'slice', nx: -60, ny: -120, face: 'happy', top: 1, k: .5 }, mouseb: { y: 34, lean: 30, fx: 128, fy: -66, fb: 0, prop: 'hatlow', nx: -90, ny: -170, ax: -64, bx: 58, face: 'happy', top: 1, k: .6 },
      slama: { lean: -8, nx: -80, ny: -190, fx: 124, fy: -250, fb: 8, face: 'happy', k: .4 }, slamb: { lean: 14, hr: 10, fx: 74, fy: -170, fb: 20, nx: -40, ny: -120, face: 'idle', k: .4 }, slamc: { lean: -14, hr: -18, nx: -96, ny: -230, fx: 60, fy: -270, prop: 'hatup2', face: 'happy', k: .4 },
      ulta: { oy: -10, lean: -14, nx: -60, ny: -280, fx: 70, fy: -290, face: 'yell', k: .3 }, ultb: { y: 10, lean: 24, nx: -100, ny: -210, fx: 144, fy: -170, fb: 0, ax: -70, bx: 62, face: 'happy', k: .6 }, pour: { lean: 12, fx: 116, fy: -230, fr: 40, fb: -4, prop: 'pot', nx: -80, ny: -200, face: 'happy', top: 1, k: .3 }, cheer: { nx: -90, ny: -290, fx: 90, fy: -300, face: 'yell', k: .4 },
      win: { lean: -8, hr: -6, fx: 60, fy: -330, fb: -10, fr: 14, prop: 'hat', nx: -84, ny: -150, face: 'happy', top: 1, k: .3 }
    }),
    choose(f, m, T) { const k = f.move; if (/^pot[abc]$/.test(k)) return T < m.s - 1 ? 'spNa' : T < m.s + 13 ? 'spNb' : ''; if (k === 'mallet') return T < 7 ? 'malleta' : T < m.s + m.a + 12 ? 'malletb' : ''; if (k === 'mouse') return T < 5 ? 'spFa' : T < 20 ? 'mouseb' : ''; if (k === 'glove') return T < 5 ? 'spFa' : T < 28 ? 'gloveb' : ''; if (k === 'cake') return 'cakeb'; if (k === 'party') return T < 30 ? 'cheer' : T < m.s - 12 ? 'pour' : 'cheer'; },
    aim(f, clock, o, p) { const s = f.state; if (s === 'idle') { o.hr = sin(clock * .07) * 6; o.lean = sin(clock * .05 + 1) * 3; o.fy = -178 + sin(clock * .16) * 10; } if (s === 'walk') o.hr = sin(clock * .25) * 6; if (s === 'win') { const a = clock * .15; o.lean = sin(a) * 9; o.oy = -Math.abs(sin(a)) * 14; } if (p === 'cakeb') o.hy = sin(clock * .9) * 4; if (p === 'pour' || p === 'cheer') o.oy = -Math.abs(sin(clock * .25)) * 14; },
    tip(p, f) { const a = p.w * R; return f.move === 'mallet' ? [p.nx + sin(a) * 190, p.ny - cos(a) * 190] : f.move === 'cH' ? [p.fx, p.fy - 60] : f.move === 'aH' ? [p.fx + 30, p.fy + 20] : [p.fx + 70, p.fy]; },
    paint(P, x, pass, C) {
      const p = P.p, hip = -88, skin = '#f4cda8', hold = P.prop || '', bare = /^hat/.test(hold), hat = (px, py, r, s) => P.bit(x, pass, 'hatter.hat', px, py, r, s || 1);
      const farArm = () => { arm(P, x, pass, [32, -178], p.fx, p.fy, p.fb, 19, skin, C('#a35f18'), .74); };
      const farHand = () => { if (hold === 'spoon') P.bit(x, pass, 'hatter.spoon', p.fx, p.fy, p.fr, .95); if (hold === 'hat') { const a = p.fr * R; hat(p.fx + sin(a) * 8, p.fy - cos(a) * 8, p.fr, 1); } if (hold === 'hatup' || hold === 'hatlow') hat(p.fx + 8, p.fy - (hold === 'hatup' ? 8 : 0), hold === 'hatup' ? 180 : 96, 1); if (hold === 'hatup2') hat(p.fx, p.fy, 24); if (hold === 'pot') P.bit(x, pass, 'hatter.teapot', p.fx + 26, p.fy - 6, p.fr, .92); if (hold === 'slice') P.bit(x, pass, 'hatter.slice', p.fx + 10, p.fy - 10, 0); P.bit(x, pass, 'hatter.hand', p.fx, p.fy, p.fr * .3); };
      const spring = () => { if (hold !== 'glove') return; const out = clamp((P.beat - (P.sprung || P.beat)) / 4, 0, 1), L0 = 60 + out * 250, y0 = p.fy; hat(p.fx + 4, y0, 90); x.beginPath(); for (let i = 0; i <= 26; i++) x[i ? 'lineTo' : 'moveTo'](p.fx + 20 + L0 * i / 26, y0 + (i % 2 ? 15 : -15)); x.lineJoin = 'round'; if (pass === 'edge') { x.strokeStyle = art.PAPER; x.lineWidth = 22; x.stroke(); } else { x.strokeStyle = INK; x.lineWidth = 12; x.stroke(); x.strokeStyle = '#cdd6e2'; x.lineWidth = 5; x.stroke(); } P.bit(x, pass, 'hatter.glove', p.fx + 40 + L0, y0, 0, 1.15); };
      P.body(x, hip, () => { if (!P.top) { farArm(); farHand(); } else farArm(); });
      leg(P, x, pass, 'hatter.boot', -18, hip + 4 + p.y, p.ax, p.ay, p.ar, 24, 17, C('#2f8088'), 4 + p.y * .2, '#e4f0ec'); leg(P, x, pass, 'hatter.boot', 20, hip + 4 + p.y, p.bx, p.by, p.br, 24, 17, C('#2f8088'), -4 - p.y * .2, '#e4f0ec');
      const near = () => { if (hold === 'flamingo') P.bit(x, pass, 'hatter.flamingo', p.nx, p.ny, p.w, .94); arm(P, x, pass, [-32, -178], p.nx, p.ny, p.nb, 20, skin, C('#e39a34'), .74); P.bit(x, pass, 'hatter.hand', p.nx, p.ny, p.nr); };
      P.body(x, hip, () => { P.bit(x, pass, 'hatter.body', 0, 12); if (!P.top) near(); head(P, x, [2, -194], () => { P.bit(x, pass, 'hatter.head.' + lookOf(P), 0, -48); if (!bare && hold !== 'glove') hat(8 - P.cl * 5, -82 - Math.max(0, P.cl) * 26, p.w * .5 + 2 - P.cl * 9); }); if (P.top) { spring(); farHand(); near(); } });
    }
  };

  // ---------- Pinocchio and the Cricket ---------- (w is how far his nose has got)
  RIG.pinocchio = {
    scale: 1.17 * B.SIZE, mid: -130, hip: -72, stride: 34, breath: .1,
    slam: [[24, 'slama'], [56, 'slamb'], [999, 'slamc']], ult: [[22, 'ulta'], [999, 'ultb']],
    base: base({ w: 24, nx: -72, ny: -104, fx: 72, fy: -136, k: .3 }),
    pose: from(0, null, {
      walkF: { lean: 5, w: 24 }, walkB: { lean: -5, w: 24 },
      L1a: { lean: -6, fx: 20, fy: -164, fb: 34, k: .6 }, L1b: { lean: 14, fx: 162, fy: -172, fb: 2, bx: 54, face: 'happy', k: .78 }, L2a: { lean: -6, bx: 38, by: -54, k: .55 }, L2b: { lean: -20, bx: 168, by: -104, br: -64, fx: 60, fy: -150, nx: -84, ny: -110, face: 'yell', k: .76 },
      Ha: { lean: -18, fx: -40, fy: -170, fb: 30, nx: 40, ny: -160, face: 'guard', k: .4 }, Hb: { y: 8, lean: 14, fx: 232, fy: -166, fb: -4, nx: -90, ny: -140, ax: -72, bx: 60, face: 'yell', top: 1, k: .62 },
      cLb: { y: 52, sq: .84, lean: -14, bx: 166, by: -10, br: -12, ax: -34, face: 'yell', k: .76 }, cHa: { y: 48, sq: .74, lean: 6, nx: -50, ny: -60, fx: 50, fy: -70, face: 'guard', k: .5 }, cHb: { oy: -30, y: -20, sq: 1.2, lean: -4, nx: -60, ny: -200, fx: 60, fy: -290, fb: -8, hr: -8, ax: -20, ay: 10, bx: 30, by: 0, face: 'yell', top: 1, k: .6 },
      aHb: { spin: 40, lean: 30, nx: -40, ny: -230, fx: 60, fy: -240, ax: -40, ay: -10, ar: 20, bx: 20, by: -6, face: 'guard', k: .5 },
      spNa: { lean: -8, hr: -4, nx: -20, ny: -90, nb: 28, fx: 60, fy: -96, fb: 28, face: 'idle', k: .4 }, noseb: { y: 4, lean: 8, hr: 0, nx: -90, ny: -120, fx: -20, fy: -90, ax: -60, bx: 54, face: 'guard', k: .8 },
      spFa: { lean: -10, fx: 10, fy: -270, fb: 20, nx: -70, ny: -110, face: 'happy', k: .45 }, spFb: { lean: 16, fx: 144, fy: -190, fb: 0, nx: -80, ny: -120, ax: -54, bx: 54, face: 'yell', k: .66 },
      slama: { lean: -8, nx: 60, ny: -250, nb: -8, fx: 120, fy: -260, fb: 4, face: 'happy', top: 1, k: .4 }, slamb: { lean: -10, nx: 70, ny: -270, nb: -8, fx: 130, fy: -280, fb: 4, face: 'happy', top: 1, k: .5 }, slamc: { y: 16, lean: 26, nx: 90, ny: -110, fx: 140, fy: -90, ax: -66, bx: 58, face: 'yell', top: 1, k: .7 },
      ulta: { lean: -18, nx: -90, ny: -200, fx: -50, fy: -210, fb: 20, face: 'yell', k: .35 }, ultb: { y: 8, lean: 12, fx: 330, fy: -150, fb: 0, nx: -80, ny: -130, ax: -70, bx: 58, face: 'yell', top: 1, k: .72 }, flurA: { y: 8, lean: 12, fx: 322, fy: -178, fb: -6, nx: 60, ny: -150, nb: 10, ax: -70, bx: 60, face: 'yell', top: 1, k: .8 }, flurB: { y: 8, lean: 12, nx: 318, ny: -120, nb: -6, fx: 70, fy: -160, fb: 10, ax: -70, bx: 60, face: 'yell', top: 1, k: .8 }, flurC: { y: 4, lean: -16, bx: 316, by: -140, br: -50, nx: -80, ny: -150, fx: 60, fy: -190, face: 'yell', k: .7 },
      win: { lean: -4, nx: -70, ny: -220, fx: 72, fy: -240, fb: -14, w: 24, face: 'happy', k: .3 }
    }),
    choose(f, m, T) { const k = f.move; if (/^nose/.test(k)) return T < m.s + m.a + m.r * .5 ? 'noseb' : ''; if (k === 'wonder') return T > m.s - 10 ? 'flurC' : T < 8 ? 'ultb' : Math.floor((T - 8) / 7) % 2 ? 'flurB' : 'flurA'; if (k === 'spN') return 'spNa'; },
    aim(f, clock, o, p) { const s = f.state, k = f.move; let n = 24; if (k === 'spN' && f.mv) n = 24 + Math.max(0, f.t - 6) * 2.1; if (/^nose/.test(k) && f.mv) { const reach = { nose1: 185, nose2: 290, nose3: 440 }[k], T = f.t, out = T < f.mv.s - 1 ? .25 : T < f.mv.s + f.mv.a + 2 ? 1 : Math.max(0, 1 - (T - f.mv.s - f.mv.a - 2) / (f.mv.r * .6)); n = 24 + reach * out; o.k = .85; } o.w = n;
      if (s === 'idle') { const a = Math.floor(clock * .06) % 4; o.fy = -136 + [0, -8, 0, -4][a]; o.hr = [0, 4, 0, -4][a]; } if (p === 'slamb') { const a = f.t * .42; o.nx = 70 + sin(a) * 16; o.ny = -270 + cos(a) * 26; o.fx = 130 + sin(a) * 16; o.fy = -280 - cos(a) * 26; } if (s === 'win') { const a = clock * .2; Object.assign(o, { oy: -Math.abs(sin(a)) * 30, lean: sin(a) * 8, ny: -220 + sin(a * 2) * 24, fy: -240 - sin(a * 2) * 24 }); } },
    tip(p, f) { return f.move === 'cH' ? [20, -330] : f.move === 'aH' ? [40, -240] : /^nose/.test(f.move) ? [60 + p.w, -214] : [p.fx + 20, p.fy]; },
    nose(P, x, pass, w, alt) { const c = art.colour('pinocchio', alt, '#e2ac68'), n = Math.max(16, w), far = 34 + n; const go = (lw, col) => { x.lineCap = 'round'; x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(26, 12); x.lineTo(far, 10 - n * .03); x.stroke(); }; if (pass === 'edge') { go(37, art.PAPER); return; } go(25, INK); go(15, c); x.strokeStyle = '#fbe0ac'; x.lineWidth = 4; x.beginPath(); x.moveTo(30, 8); x.lineTo(far - 4, 6 - n * .03); x.stroke(); if (n > 90) { x.strokeStyle = '#a86f36'; x.lineWidth = 3; for (let i = 70; i < n; i += 46) { x.beginPath(); x.moveTo(26 + i, 14); x.lineTo(40 + i, 12); x.stroke(); } for (const q of [.55, .85]) { const X = 34 + n * q; x.fillStyle = '#74ad62'; x.strokeStyle = INK; x.lineWidth = 3.5; x.beginPath(); x.ellipse(X, -8, 13, 7, -.7, 0, 7); x.fill(); x.stroke(); } } },
    paint(P, x, pass, C) {
      const p = P.p, hip = -72, wood = C('#e2ac68'), dot = (a, b) => P.bit(x, pass, 'pinocchio.joint', a, b, 0, .9), look = lookOf(P), nose = this.nose;
      const mid = (A, bx, by, b) => { const dx = bx - A[0], dy = by - A[1], l = Math.hypot(dx, dy) || 1; return [(A[0] + bx) / 2 - dy / l * b * .5, (A[1] + by) / 2 + dx / l * b * .5]; };
      const limb = (A, hx, hy, b, w) => { P.limb(x, pass, A[0], A[1], hx, hy, b, w, wood); const q = mid(A, hx, hy, b); dot(...q); if (Math.hypot(hx - A[0], hy - A[1]) > 190) for (const t of [.27, .73]) dot(A[0] + (hx - A[0]) * t, A[1] + (hy - A[1]) * t); };
      const hand = (hx, hy, A) => P.bit(x, pass, 'pinocchio.hand', hx, hy, Math.atan2(hy - A[1], hx - A[0]) / R, .95), F0 = [26, -146], N0 = [-26, -146];
      P.body(x, hip, () => { if (!P.top) { limb(F0, p.fx, p.fy, p.fb, 14); hand(p.fx, p.fy, F0); } });
      for (const [jx, fx, fy, fr] of [[-18, p.ax, p.ay, p.ar], [20, p.bx, p.by, p.br]]) { const a = fr * R, ex = fx + sin(a) * 18, ey = fy - cos(a) * 18; limb([jx, hip + 14 + p.y], ex, ey, -8, 15); P.bit(x, pass, 'pinocchio.shoe', fx, fy, fr); }
      const near = () => { limb(N0, p.nx, p.ny, p.nb, 15); hand(p.nx, p.ny, N0); };
      P.body(x, hip, () => { P.bit(x, pass, 'pinocchio.body', 0, 0); if (!P.top) near(); head(P, x, [0, -166], () => { x.translate(0, -52); if (!P.away) P.bit(x, pass, 'pinocchio.cricket', -14 - P.cl * 5, -104 - Math.max(0, P.cl) * 20, 0, .74); if (pass === 'edge') nose(P, x, pass, p.w, P.alt); art.stamp(x, 'pinocchio.head.' + look, pass, P.alt); if (pass === 'top') nose(P, x, pass, p.w, P.alt); }); if (P.top) { limb(F0, p.fx, p.fy, p.fb, 14); hand(p.fx, p.fy, F0); near(); } });
    }
  };

  // ---------- Medusa ---------- (no feet: a and b say where the coils rest; prop 'tail' sends the tip out to b)
  RIG.medusa = {
    scale: 1.12 * B.SIZE, mid: -160, hip: -100, stride: 20, breath: .07,
    slam: [[20, 'slama'], [46, 'slamb'], [999, 'slamc']], ult: [[26, 'ulta'], [999, 'ultb']],
    base: base({ nx: -78, ny: -146, nb: 22, fx: 82, fy: -178, fb: 22, ax: -46, bx: 46, k: .27 }),
    pose: from(40, [44, 26, 1.3], {
      walkF: { lean: 6 }, walkB: { lean: -6 }, crouch: { y: 58, sq: .86, lean: 6, hy: 6, nx: -84, ny: -130, fx: 86, fy: -160, k: .36 }, squat: { y: 44, sq: .86, nx: -84, ny: -120, k: .5 }, rise: { sq: 1.05, lean: 2, ax: -20, ay: -10, bx: 20, by: -30, nx: -96, ny: -220, fx: 96, fy: -250 }, fall: { ax: -30, ay: -4, bx: 30, by: -20, nx: -104, ny: -250, fx: 106, fy: -260, cl: .9 },
      L1a: { lean: -6, fx: 30, fy: -260, fb: 30, k: .58 }, L1b: { lean: 14, fx: 148, fy: -206, fb: 0, face: 'yell', k: .74 }, L2a: { lean: -10, hr: -14, fx: 40, fy: -280, prop: 'hair', k: .55 }, L2b: { lean: 12, hr: 10, fx: 170, fy: -236, prop: 'hair', face: 'yell', k: .74 },
      Ha: { lean: -10, bx: -130, by: -90, prop: 'tail', nx: -60, ny: -190, fx: 70, fy: -230, face: 'guard', k: .38 }, Hb: { lean: -18, bx: 232, by: -112, prop: 'tail', nx: -100, ny: -200, fx: 50, fy: -240, face: 'yell', k: .56 },
      cLa: { y: 54, sq: .86, bx: -60, by: -20, prop: 'tail', k: .6 }, cLb: { y: 58, sq: .85, lean: -8, bx: 178, by: -14, prop: 'tail', fx: 70, fy: -190, face: 'happy', k: .7 }, cHa: { y: 58, sq: .8, nx: -60, ny: -90, fx: 60, fy: -100, face: 'guard', k: .5 }, cHb: { oy: -10, y: -46, sq: 1.08, lean: -6, nx: 40, ny: -320, nb: -16, fx: 70, fy: -350, fb: -8, hr: -12, face: 'yell', top: 1, k: .58 },
      aLb: { lean: 12, fx: 130, fy: -170, prop: 'hair', ay: -20, by: -40, face: 'yell', k: .7 }, aHa: { sq: .92, nx: -70, ny: -210, fx: 74, fy: -220, ay: -30, by: -40, face: 'guard', k: .5 }, aHb: { sq: .9, nx: -80, ny: -230, fx: 84, fy: -240, ax: -40, ay: -10, bx: 40, by: -14, face: 'yell', k: .5 },
      spNa: { lean: -8, fx: 30, fy: -230, fb: 30, nx: -80, ny: -140, face: 'happy', k: .4 }, spNb: { y: 26, lean: 24, fx: 138, fy: -110, fb: 0, nx: -90, ny: -180, face: 'happy', k: .6 },
      spFa: { lean: -10, hr: 4, fx: 44, fy: -258, fb: 34, nx: -76, ny: -140, face: 'guard', top: 1, k: .35 }, spFb: { lean: 14, hx: 10, hr: 4, fx: 84, fy: -206, fb: 26, nx: -96, ny: -190, face: 'gaze', top: 1, k: .6 },
      slama: { lean: 14, hx: 12, hr: 6, nx: 90, ny: -190, fx: 120, fy: -210, face: 'gaze', top: 1, k: .45 }, slamb: { lean: -10, hr: -8, nx: -50, ny: -150, nb: 30, fx: 60, fy: -250, fb: 30, face: 'happy', k: .35 }, slamc: { lean: 14, fx: 150, fy: -220, fb: 0, nx: -80, ny: -160, face: 'happy', k: .6 },
      ulta: { lean: -12, y: -14, nx: -90, ny: -280, fx: 40, fy: -270, fb: 30, face: 'guard', top: 1, k: .3 }, ultb: { lean: 16, y: -10, hx: 10, nx: -110, ny: -230, fx: 50, fy: -230, fb: 24, face: 'gaze', top: 1, k: .6 }, admire: { lean: -6, hr: -8, nx: -50, ny: -150, nb: 30, fx: 60, fy: -240, fb: 34, face: 'happy', k: .3 },
      win: { lean: -6, hr: -6, nx: -60, ny: -150, nb: 34, fx: 70, fy: -270, fb: 20, face: 'happy', k: .3 }
    }),
    choose(f, m, T) { if (f.move === 'statue') return T < 30 ? 'ultb' : T < m.s - 14 ? 'admire' : T < m.s - 4 ? 'Ha' : T < m.s + 10 ? 'Hb' : 'win'; if (f.move === 'spF' && T > 14 && T < m.s - 2) return 'spFa'; },
    aim(f, clock, o, p) { const s = f.state; if (s === 'idle') { o.lean = sin(clock * .05) * 4; o.hx = -sin(clock * .05 - .6) * 6; } if (s === 'walk') { const a = clock * .2; o.ax = -46 + sin(a) * 16; o.bx = 46 + sin(a + 1.6) * 16; o.ay = o.by = 0; o.lean = (f.vx * f.face > 0 ? 6 : -6) + sin(a) * 4; o.y = sin(a) * 5; } if (s === 'win' || p === 'admire') { o.lean = -4 + sin(clock * .09) * 8; } },
    tip(p, f) { return f.move === 'H' ? [p.bx, p.by] : f.move === 'cH' ? [50, -370] : [p.fx + 20, p.fy]; },
    snakes(P, x, pass, beat, alt, wild) { const g = art.colour('medusa', alt, '#4f9a78'); for (const [i, a, l] of [[0, -168, 62], [1, -142, 70], [2, -120, 78], [3, -98, 84], [4, -76, 80], [5, -54, 72], [6, -30, 60], [7, 172, 54]]) { const w = sin(beat * (wild ? .5 : .1) + i * 1.9), b = (a + w * 9) * R, sx = 10 + cos(a * R) * 44, sy = -20 + sin(a * R) * 34, ex = sx + cos(b) * l, ey = sy + sin(b) * l, dx = ex - sx, dy = ey - sy, m = Math.hypot(dx, dy) || 1, mx = (sx + ex) / 2 - dy / m * w * 20, my = (sy + ey) / 2 + dx / m * w * 20; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(mx, my, ex, ey); x.lineCap = 'round'; if (pass === 'edge') { x.strokeStyle = art.PAPER; x.lineWidth = 32; x.stroke(); } else { x.strokeStyle = INK; x.lineWidth = 21; x.stroke(); x.strokeStyle = g; x.lineWidth = 12; x.stroke(); } x.save(); x.translate(ex, ey); const left = ex < 12; x.rotate(Math.atan2(ey - my, ex - mx) * .5 + (left ? PI * .5 * (a > 0 ? 1 : -1) * -.2 : 0)); if (left) x.scale(-1, 1); if (left) x.rotate(PI * (a < 0 ? .5 : -.5) * .2); art.stamp(x, 'medusa.' + (wild ? 'snap' : 'snake'), pass, alt); x.restore(); } },
    paint(P, x, pass, C) {
      const p = P.p, hip = -100, skin = C('#a8cf98'), g = C('#4f9a78'), belly = C('#cfe6a8'), out = P.prop === 'tail', look = P.look === 'gaze' ? 'gaze' : lookOf(P), sway = -P.cl * 30 + sin(P.beat * .06) * 8;
      // the tail: a fat line that gets thinner, outlined first and filled after, like the gingerbread
      const a = p.lean * R, H = [sin(a) * -10, hip + p.y + 6], pts = out ? [H, [30, (H[1] - 20) * .62], [p.ax * .5, -24], [(p.ax * .5 + p.bx) / 2 + 20, Math.min(-18, p.by * .3 - 12)], [p.bx, p.by - 12]] : [H, [p.bx * .72 + 14, (H[1] + p.by - 20) * .54], [p.bx * .5, p.by - 24], [p.ax * .9, p.ay - 20], [p.ax - 62, p.ay - 18 + sway * .2], [p.ax - 104, p.ay - 48 + sway]], W = out ? [66, 58, 50, 34, 16] : [66, 62, 54, 44, 28, 13];
      const line = [], N = 7; for (let i = 0; i < pts.length - 1; i++) { const q0 = pts[Math.max(0, i - 1)], q1 = pts[i], q2 = pts[i + 1], q3 = pts[Math.min(pts.length - 1, i + 2)]; for (let j = 0; j < N; j++) { const t = j / N, t2 = t * t, t3 = t2 * t, c = k => .5 * (2 * q1[k] + (q2[k] - q0[k]) * t + (2 * q0[k] - 5 * q1[k] + 4 * q2[k] - q3[k]) * t2 + (3 * q1[k] - q0[k] - 3 * q2[k] + q3[k]) * t3); line.push([c(0), c(1), lerp(W[i], W[i + 1], t)]); } } line.push([...pts[pts.length - 1], W[W.length - 1]]);
      const run = (grow, col, dx, dy, k) => { x.strokeStyle = col; x.lineCap = 'round'; for (let i = 0; i < line.length - 1; i++) { x.lineWidth = Math.max(2, line[i][2] * (k || 1) + grow); x.beginPath(); x.moveTo(line[i][0] + dx, line[i][1] + dy); x.lineTo(line[i + 1][0] + dx, line[i + 1][1] + dy); x.stroke(); } };
      P.body(x, hip, () => { arm(P, x, pass, [28, -182], P.prop === 'hair' ? 74 : p.fx, P.prop === 'hair' ? -130 : p.fy, p.fb, 17, skin, skin, .3); if (!P.top) P.bit(x, pass, 'medusa.hand', P.prop === 'hair' ? 74 : p.fx, P.prop === 'hair' ? -130 : p.fy, 0); });
      if (pass === 'edge') run(23, art.PAPER, 0, 0); else { run(11, INK, 0, 0); run(0, g, 0, 0); run(0, belly, 5, 4, .52); x.strokeStyle = C('#2b6650'); x.lineWidth = 3.5; for (let i = 4; i < line.length - 5; i += 3) { const q = line[i], n = line[i + 1], d = Math.atan2(n[1] - q[1], n[0] - q[0]) + PI / 2, r = q[2] * .22; x.beginPath(); x.moveTo(q[0] + 5 - cos(d) * r, q[1] + 4 - sin(d) * r); x.lineTo(q[0] + 5 + cos(d) * r, q[1] + 4 + sin(d) * r); x.stroke(); } }
      { const e = line[line.length - 1], q = line[line.length - 4]; P.bit(x, pass, 'medusa.tip', e[0], e[1], Math.atan2(e[1] - q[1], e[0] - q[0]) / R, .8); }
      const near = () => { arm(P, x, pass, [-28, -182], p.nx, p.ny, p.nb, 18, skin, skin, .3); P.bit(x, pass, 'medusa.hand', p.nx, p.ny, p.nr); };
      P.body(x, hip, () => { P.bit(x, pass, 'medusa.body', 0, 8); if (!P.top) near();
        if (P.prop === 'hair') { P.limb(x, pass, 20 + p.hx, -276 + p.hy, p.fx, p.fy, -26, 16, g); P.bit(x, pass, 'medusa.snap', p.fx, p.fy, 10, 1.5); }
        head(P, x, [2, -192], () => { x.translate(0, -48); this.snakes(P, x, pass, P.beat || 0, P.alt, look === 'gaze' || look === 'yell'); art.stamp(x, 'medusa.head.' + look, pass, P.alt); art.stamp(x, 'medusa.scalp', pass, P.alt); });
        if (P.top) { P.bit(x, pass, 'medusa.hand', p.fx, p.fy, 0); near(); } });
    }
  };

  Object.assign(B.HEADS, { rumpel: [4, -6, .74], duck: [6, -6, .8], hansel: [10, -4, .82], hatter: [10, -10, .74], pinocchio: [12, -20, .72], medusa: [14, 0, .8], goose: [6, -10, .78] });
  // A whole head, with whatever belongs on it: used by the health-bar portraits, the picker and anything that hides the rest of someone.
  B.mug = (x, id, mood, form, alt, pass, beat, tier) => {
    pass = pass || 'top'; const go = p => { if (id === 'humpty') art.stamp(x, 'humpty.shell.' + (tier || 0), p, alt); if (id === 'ginger') art.stamp(x, 'ginger.disc', p, alt); if (id === 'medusa') RIG.medusa.snakes(null, x, p, beat || 0, alt, false); art.stamp(x, B.headName(id, mood, form), p, alt);
      if (id === 'medusa') art.stamp(x, 'medusa.scalp', p, alt); if (id === 'pinocchio') { RIG.pinocchio.nose(null, x, p, 24, alt); x.save(); x.translate(-14, -104); x.scale(.74, .74); art.stamp(x, 'pinocchio.cricket', p, alt); x.restore(); } if (id === 'hatter') { x.save(); x.translate(8, -34); x.rotate(.12); art.stamp(x, 'hatter.hat', p, alt); x.restore(); } if (id === 'jack') { x.save(); x.translate(6, -50); art.stamp(x, 'jack.hen.calm', p, alt); x.restore(); }
      if (id === 'hansel') { x.save(); x.translate(76, 34); x.scale(.88, .88); art.stamp(x, 'hansel.sis.' + mood, p, alt); x.restore(); } }; if (pass === 'both') { go('edge'); go('top'); } else go(pass);
  };
})(window);
