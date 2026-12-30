/* The cast, as paper puppets. Each entry builds one animation frame: draw(p, s, c, t) where p is a Paper, t runs 0 to 1,
   s = sin and c = cos of the whole turn. Enemies look left, Jot looks right. */
(function (root) {
  const LW = root.LW = root.LW || {};
  const A = LW.ART = {}, INK = '#1c1420';
  const add = (id, w, h, draw, o) => { A[id] = Object.assign({ w, h, draw, frames: 8 }, o); };

  // ramps, dark to light
  const R = {
    moss: ['#1f3a24', '#2f5a2c', '#4c8038', '#7cab4c', '#b4d472'], slime: ['#1c5a4c', '#2a8a62', '#4cc07c', '#8ce8a0', '#dcffd8'], bark: ['#2c1c1c', '#4a2f28', '#6e4a34', '#966c48', '#c29a68'],
    red: ['#4a1428', '#7c2030', '#b8383a', '#e06850', '#f8a880'], cream: ['#8a6a5a', '#b8947a', '#dcc0a0', '#f2e2c6', '#fffaf0'], ghost: ['#3a6a7a', '#6aa4a8', '#a4d8cc', '#d8f6e6', '#ffffff'],
    crystal: ['#2c2468', '#4c48a8', '#6c80dc', '#98c4f8', '#e4fbff'], pink: ['#5a1c58', '#8c3078', '#c8549c', '#f08cc0', '#ffd4e8'], rock: ['#2c2a3c', '#474558', '#686878', '#91919a', '#c0c0c0'], violet: ['#241a40', '#3c2c68', '#5c4696', '#8468c4', '#b8a0ec'],
    leather: ['#3a1620', '#662430', '#943a38', '#c05c48', '#e08c64'], paper: ['#8c7450', '#b89c70', '#dcc698', '#f4e8c4', '#fffbec'], ink: ['#0c0a1c', '#181634', '#28285a', '#40488c', '#6c80c8'], blue: ['#182448', '#28407c', '#3c68b0', '#64a0d8', '#acdcf4'],
    steel: ['#22283a', '#3c465e', '#606e86', '#92a4b4', '#d4e2e4'], rust: ['#381c1c', '#643024', '#94502e', '#c47c40', '#e8b06c'], gold: ['#5c3414', '#96601c', '#d09830', '#f4cc54', '#fff2a8'], cloth: ['#241c40', '#3a2c68', '#543e94', '#7a5cbc', '#a888dc'],
    shade: ['#0c0814', '#181024', '#281a3c', '#40285a', '#644084'], void: ['#0a0716', '#1a1432', '#2f2454', '#49377c', '#6a54a8'], skin: ['#7a4230', '#a8644a', '#d49070', '#f0b890', '#ffdcb8'], hair: ['#3a1c14', '#642c18', '#94481e', '#c46c2c', '#ec9c4c'],
    teal: ['#103040', '#1a5058', '#2a7c78', '#4cac98', '#90dcc0'], bone: ['#6a5a58', '#94847a', '#beb09c', '#e2d8c2', '#fbf6e8'], leaf: ['#4a2418', '#7c3c1c', '#b46424', '#dc9834', '#f8d068'],
  };
  A.R = R;
  const eye = (p, x, y, r, o) => { // a white disc with a pupil; o: px, py (look), lid (0 to 1), lidc (lid color)
    o = o || {}; p.ell(x, y, r + .4, r + .4, '#ffffff', { lift: 1, rim: 0, up: .5 }); p.ell(x + (o.px === undefined ? -r * .35 : o.px), y + (o.py || 0), Math.max(.9, r * .5), Math.max(.9, r * .55), o.c || INK); p.set(x - r * .3 - .5 + (o.px || 0) * .3, y - r * .3 - .5, '#ffffff');
    if (o.lid) { p.ell(x, y, r + .7, r + .7, o.lidc || '#4a3038', { bottom: Math.min(1, -1 + o.lid * 2), lift: 1, rim: 0, up: .4 }); }
  };
  const blink = t => t > .86 ? 1 : 0;

  /* ===== Whisperwood ===== */
  add('mumblecap', 46, 44, (p, s, c, t) => p.at(1, 1 + s * .5, .19, 0, p => {
    const F = R.cream; p.ell(82, 212, 26, 12, F, { l: -.25 }); p.ell(158, 212, 26, 12, F, { l: -.25 }); p.d('M76 126Q74 178 60 204Q120 224 180 204Q166 178 164 126Z', F, { l: .1 });
    p.at(0, s * 3, 1, 0, p => { p.d('M10 128C50 150 190 150 230 128C230 148 188 164 120 164C52 164 10 148 10 128Z', ['#8a4a40', '#d09070']); p.d('M8 130C-2 50 66 4 122 4C182 4 242 54 232 130C190 152 50 152 8 130Z', R.red); [[68, 58, 21, 16], [134, 34, 24, 15], [192, 78, 17, 20], [116, 98, 19, 13], [36, 104, 12, 12]].forEach(q => p.ell(q[0], q[1], q[2], q[3], ['#f0d8b8', '#fff6e2'])); });
    [102, 140].forEach(x => { p.ell(x, 182, 10, 10, '#ffffff', { lift: 1, rim: 0, up: .5 }); p.ell(x - 3, 183, 5, blink(t) ? .8 : 5, INK); }); p.poly([[87, 164], [115, 173], [113, 180], [85, 171]], ['#4a2820', '#5a3426']); p.poly([[155, 164], [127, 173], [129, 180], [157, 171]], ['#4a2820', '#5a3426']);
    p.line(108, 202, 115, 198, '#7a3a30', 4); p.line(115, 198, 122, 202, '#7a3a30', 4); p.line(122, 202, 129, 198, '#7a3a30', 4); p.line(129, 198, 136, 202, '#7a3a30', 4);
  }));
  add('glubb', 44, 36, (p, s, c, t) => {
    const q = s * 1.6;
    p.ell(22, 24 + q * .5, 18 + q, 13 - q, R.slime); p.ell(22, 32, 19 + q, 3.4, R.slime, { l: -.15 });
    p.ell(14, 15 + q, 4, 2, '#dcffd8'); p.set(19, 13 + q, '#ffffff');
    [[31, 27, 2], [34, 22, 1.3], [27, 30, 1.2]].forEach(d => p.ell(d[0], d[1], d[2], d[2], ['#8ce8a0', '#dcffd8']));
    eye(p, 13, 22 + q * .6, 3.4, { lid: blink(t) }); eye(p, 23, 22 + q * .6, 3.4, { lid: blink(t) });
    p.ell(18, 29 + q * .3, 4, 2, '#134438'); p.line(16, 30, 20, 30, '#e0607c');
    p.ell(29, 14 + q, 2.6, 2.6, '#1c5a4c'); p.path([[30.5, 14 + q], [30.5, 18 + q], [27.5, 20.5 + q]], 1.4, .4, '#1c5a4c'); // the comma it ate
  });
  add('rootle', 48, 44, (p, s, c, t) => {
    p.path([[14, 42], [17, 36], [21, 31]], 2.4, 3.6, R.bark); p.path([[34, 42], [30, 36], [27, 31]], 2.4, 3.6, R.bark); p.path([[24, 43], [24, 36]], 2, 3.4, R.bark);
    p.limb(24, 32, 23 + s, 16, 8, 6.5, R.bark);
    p.path([[17, 25], [10, 23 - s * 2], [5, 16 - s * 3], [7, 10 - s * 3]], 3, 1.2, R.bark); p.path([[29, 24], [37, 26 + s], [42, 20 + s * 2], [41, 14 + s * 2]], 3, 1.2, R.bark);
    p.path([[20, 12], [16, 6], [17, 2 + s]], 2, .8, R.bark); p.path([[26, 11], [30, 5 + s]], 2, .8, R.bark);
    [[17, 3 + s, 3, 2], [31, 5 + s, 3.4, 2.2], [13, 7, 2.2, 1.6]].forEach(d => p.ell(d[0], d[1], d[2], d[3], R.moss));
    p.line(19, 26, 21, 33, R.bark[0]); p.line(28, 24, 27, 34, R.bark[0]);
    eye(p, 19 + s, 19, 2.8, { lid: blink(t) }); eye(p, 27 + s, 19, 2.2, { lid: blink(t) }); p.line(16 + s, 15, 21 + s, 16, INK); p.line(25 + s, 16, 29 + s, 14, INK);
    p.poly([[18 + s, 25], [20 + s, 26.5], [21.5 + s, 25], [23 + s, 26.5], [24.5 + s, 25], [23.5 + s, 28.5], [19 + s, 28.5]], INK);
  });
  add('rootling', 28, 30, (p, s, c, t) => {
    p.path([[7, 28], [10, 23]], 1.6, 2.4, R.bark); p.path([[21, 28], [18, 23]], 1.6, 2.4, R.bark); p.limb(14, 23, 14, 14, 6, 5, R.bark);
    p.path([[14, 10], [13, 5 + s]], 1.6, .8, R.bark); p.ell(10, 4 + s, 3.4, 2, R.moss); p.ell(17, 4 + s, 3, 1.8, R.moss);
    p.path([[8, 18], [3, 14 - s * 2]], 1.8, .8, R.bark); p.path([[20, 18], [25, 14 + s * 2]], 1.8, .8, R.bark);
    eye(p, 11, 15, 2, { lid: blink(t) }); eye(p, 17, 15, 2, { lid: blink(t) }); p.line(11, 21, 16, 20, INK);
  });
  add('hushling', 42, 46, (p, s, c, t) => {
    const y = s * 1.5;
    for (let i = 0; i < 5; i++) p.path([[12 + i * 4.5, 28 + y], [13 + i * 4.5 + Math.sin(t * 6.28 + i) * 1.6, 37 + y + (i % 2) * 3]], 3, .8, R.ghost);
    p.ell(21, 20 + y, 13, 14, R.ghost); p.ell(21, 27 + y, 12, 8, R.ghost, { l: -.05 });
    p.path([[12, 8 + y], [7, 3 + y], [3, 4 + y]], 1.5, .8, R.bark); p.path([[7, 3 + y], [7, 0 + y]], .9, .6, R.bark); p.path([[30, 8 + y], [35, 3 + y], [39, 4 + y]], 1.5, .8, R.bark); p.path([[35, 3 + y], [35, 0 + y]], .9, .6, R.bark);
    p.ell(16, 18 + y, 2.6, 3.4 * (1 - blink(t) * .7), '#1c4454'); p.ell(26, 18 + y, 2.6, 3.4 * (1 - blink(t) * .7), '#1c4454'); p.set(15, 16 + y, '#ffffff'); p.set(25, 16 + y, '#ffffff');
    p.limb(5, 27 + y, 14, 25 + y, 1.6, 2.4, R.ghost); p.line(17, 26 + y, 24, 26 + y, '#3a6a7a'); [17, 19, 21, 23].forEach(x => { p.set(x, 25 + y, '#3a6a7a'); p.set(x, 27 + y, '#3a6a7a'); }); // stitched mouth
    p.ell(12, 23 + y, 1.8, 1, '#f0b0b0'); p.ell(30, 23 + y, 1.8, 1, '#f0b0b0');
  });

  /* ===== Echo Caverns ===== */
  const shard = (p, x, y, h, w, lean, ramp) => { p.poly([[x - w, y], [x - w * .7 + lean * .6, y - h * .7], [x + lean, y - h], [x + w * .8 + lean * .6, y - h * .65], [x + w, y]], ramp); p.poly([[x - w, y], [x - w * .7 + lean * .6, y - h * .7], [x + lean, y - h], [x - w * .1, y]], ramp[3]); }; // two folded sides
  add('shardlegs', 50, 40, (p, s, c, t) => {
    [[-1, 0], [-1, 1], [-1, 2], [1, 0], [1, 1], [1, 2]].forEach(([d, i]) => { const w = Math.sin(t * 6.28 + i * 2 + d) * 1.2, x = 26 + d * (7 + i * 2); p.path([[x, 25], [x + d * (7 + i * 1.5), 13 + i * 5 + w], [x + d * (10 + i * 2.5 - (i === 0 ? 1 : 0)), 37]], 1.7, .7, R.violet); });
    p.ell(31, 23, 11, 9, R.violet); shard(p, 27, 17, 12, 3, -2, R.crystal); shard(p, 33, 16, 15, 3.6, 1, R.crystal); shard(p, 39, 20, 10, 3, 4, R.crystal);
    p.ell(17, 26 + s * .5, 7, 6, R.violet);
    [[13, 24, 1.7], [18, 23, 1.9], [11, 27.5, 1], [15.5, 28, 1.1]].forEach(e => p.ell(e[0], e[1] + s * .5, e[2], e[2], blink(t) ? '#3c2c68' : ['#f8a8d0', '#ffffff']));
    p.line(13, 32, 12, 35, '#e4fbff'); p.line(17, 32, 17, 35, '#e4fbff');
  });
  add('echobat', 54, 40, (p, s, c, t) => {
    const f = s * 9, y = -c * 2;
    [-1, 1].forEach(d => { p.poly([[27, 17 + y], [27 + d * 14, 8 - f * .6 + y], [27 + d * 25, 14 - f + y], [27 + d * 21, 21 - f * .4 + y], [27 + d * 16, 20 - f * .1 + y], [27 + d * 12, 26 + y], [27 + d * 6, 24 + y]], R.pink, { l: .3 }); p.line(27 + d * 4, 17 + y, 27 + d * 14, 8 - f * .6 + y, R.pink[3]); p.line(27 + d * 14, 8 - f * .6 + y, 27 + d * 21, 21 - f * .4 + y, R.pink[0]); p.line(27 + d * 14, 8 - f * .6 + y, 27 + d * 12, 26 + y, R.pink[0]); });
    p.poly([[20, 14 + y], [18, 2 + y], [26, 10 + y]], R.pink); p.poly([[34, 14 + y], [36, 2 + y], [28, 10 + y]], R.pink); p.poly([[21, 11 + y], [20, 6 + y], [24, 10 + y]], '#ffd4e8'); p.poly([[33, 11 + y], [34, 6 + y], [30, 10 + y]], '#ffd4e8');
    p.ell(27, 19 + y, 9, 9, R.pink); eye(p, 23, 17 + y, 2.6, { lid: blink(t) }); eye(p, 31, 17 + y, 2.6, { lid: blink(t) });
    p.ell(27, 24 + y, 3.6, 2.6, '#3a1034'); p.set(25, 22 + y, '#ffffff'); p.set(29, 22 + y, '#ffffff'); p.line(26, 26 + y, 28, 26 + y, '#f08cc0');
  });
  add('gravelgob', 46, 44, (p, s, c, t) => {
    p.ell(15, 40, 6, 3.6, R.rock); p.ell(31, 40, 6, 3.6, R.rock); p.ell(23, 25 + s * .5, 16, 15, R.rock);
    p.ell(5, 28 + s * 1.5, 5, 6, R.rock); p.ell(41, 28 - s * 1.5, 5, 6, R.rock); p.ell(20, 9 + s * .5, 7, 4, R.moss); p.ell(28, 11 + s * .5, 5, 3, R.moss);
    p.line(32, 18, 35, 24, R.rock[0]); p.line(35, 24, 33, 29, R.rock[0]); p.line(10, 30, 13, 34, R.rock[0]); shard(p, 35, 15, 8, 2.4, 3, R.crystal);
    p.ell(16, 21 + s * .5, 3.8, 3, '#1c1a28'); p.ell(27, 21 + s * .5, 3.8, 3, '#1c1a28'); if (!blink(t)) { p.ell(15.5, 21 + s * .5, 1.6, 1.6, ['#ffb040', '#fff0a0']); p.ell(26.5, 21 + s * .5, 1.6, 1.6, ['#ffb040', '#fff0a0']); }
    p.poly([[13, 30], [30, 30], [27, 34], [16, 34]], '#1c1a28'); [15, 20, 25].forEach(x => p.rect(x, 30, 3, 2, R.bone)); p.line(12, 16, 19, 18, R.rock[0]); p.line(24, 18, 31, 16, R.rock[0]);
  });
  add('geode', 58, 56, (p, s, c, t) => {
    p.limb(20, 44, 18, 52, 5, 6, R.rock); p.limb(38, 44, 40, 52, 5, 6, R.rock); p.ell(29, 29 + s * .5, 19, 19, R.rock);
    p.limb(12, 22 + s, 6, 38 + s, 5, 7.5, R.rock); p.limb(46, 22 - s, 52, 38 - s, 5, 7.5, R.rock);
    p.ell(28, 33 + s * .5, 11, 10, R.pink[0]); [[22, 40, 11, 2.6, -2], [28, 42, 16, 3.2, 0], [34, 40, 12, 2.8, 2], [25, 42, 7, 2, -1], [31.5, 42, 8, 2, 2]].forEach(q => shard(p, q[0], q[1] + s * .5, q[2], q[3], q[4], R.pink));
    shard(p, 20, 13, 8, 3, -3, R.pink); shard(p, 38, 13, 9, 3, 3, R.pink);
    p.rect(18, 17 + s * .5, 8, 4, '#1c1a28'); p.rect(30, 17 + s * .5, 8, 4, '#1c1a28'); if (!blink(t)) { p.rect(20, 18 + s * .5, 3, 2, '#ffd4e8'); p.rect(32, 18 + s * .5, 3, 2, '#ffd4e8'); }
    p.line(43, 28, 46, 36, R.rock[0]); p.line(9, 30, 12, 34, R.rock[0]);
  });

  /* ===== Forgotten Library ===== */
  add('flapjacket', 54, 42, (p, s, c, t) => {
    const f = s * 6, y = -c * 2;
    [-1, 1].forEach(d => { p.poly([[27, 14 + y], [27 + d * 24, 7 - f + y], [27 + d * 24, 25 - f + y], [27, 32 + y]], R.leather); p.poly([[27, 13 + y], [27 + d * 22, 6 - f + y], [27 + d * 22, 21 - f + y], [27, 29 + y]], R.paper); for (let i = 0; i < 4; i++) p.line(27 + d * 7, 15 + i * 4 + y - f * .3, 27 + d * 18, 12 + i * 4 - f * .75 + y, R.paper[1]); });
    p.line(27, 13 + y, 27, 31 + y, R.paper[0]); eye(p, 21, 18 + y - f * .2, 3, { lid: blink(t) }); eye(p, 33, 18 + y - f * .2, 3, { lid: blink(t) }); p.line(17, 13 + y - f * .2, 23, 15 + y, INK); p.line(31, 15 + y, 37, 13 + y - f * .2, INK);
    p.poly([[19, 26 + y], [27, 28 + y], [35, 26 + y], [27, 36 + y]], '#4a1428'); for (let i = 0; i < 5; i++) { p.set(20 + i * 3.5, 27 + y, '#ffffff'); p.set(20 + i * 3.5, 28 + y, '#ffffff'); } p.path([[28, 33 + y], [30, 38 + y], [28 + s, 41 + y]], 1.6, 1, R.red);
  });
  add('blotch', 46, 42, (p, s, c, t) => {
    p.ell(23, 38, 20, 3.4, R.ink); p.poly([[8, 39], [10, 27], [15, 19], [31, 19], [36, 27], [38, 39], [30, 41], [15, 41]], R.ink, { soft: 1 }); p.ell(23 + s * 2, 15, 10, 10, R.ink);
    p.path([[10, 28], [4, 22 + s * 2], [3, 27 + s * 3]], 3, 1.6, R.ink); p.path([[35, 28], [41, 22 - s * 2], [43, 28 - s * 2]], 3, 1.6, R.ink); p.path([[24 + s * 2, 7], [28 + s * 3, 2]], 2.4, .8, R.ink);
    p.ell(3, 32 + ((t * 8) % 5), 1.4, 1.8, R.ink[3]); eye(p, 18 + s * 2, 14, 3.4, { lid: blink(t), c: '#28285a' }); eye(p, 28 + s * 2, 15, 2.4, { lid: blink(t), c: '#28285a' });
    p.path([[17 + s * 2, 19.5], [21 + s * 2, 22], [26 + s * 2, 21.6], [30 + s * 2, 18.8]], .9, .7, '#acdcf4'); p.ell(14, 31, 3, 1.6, R.ink[3]);
  });
  add('scritch', 40, 52, (p, s, c, t) => {
    const l = s * 2;
    p.path([[12, 47], [18, 34], [24 + l * .3, 18], [31 + l, 4]], 1.6, 1.2, R.bone);
    p.poly([[17, 35], [10, 26], [13, 24], [12, 16], [17, 17], [19 + l * .5, 7], [24 + l, 9], [32 + l, 1], [36 + l, 8], [34 + l, 16], [37 + l * .5, 20], [30, 25], [31, 31], [24, 32]], R.blue); p.path([[18, 34], [24 + l * .3, 18], [31 + l, 5]], .8, .5, '#e4fbff');
    [[14, 24, 20, 27], [16, 17, 23, 20], [30, 24, 23, 24], [34, 16, 26, 17]].forEach(q => p.line(...q, R.blue[0]));
    p.poly([[9, 51], [11, 42], [18, 38], [19, 43]], R.gold); p.line(10, 50, 15, 42, INK); p.ell(8, 50, 2, 1, R.ink[2]);
    eye(p, 20 + l * .3, 21, 3.2, { lid: .25 + blink(t) }); eye(p, 28 + l * .4, 20, 2.8, { lid: .25 + blink(t) }); p.line(16, 16, 23, 18, INK); p.line(26, 17, 31, 14, INK);
  });
  add('overdue', 50, 58, (p, s, c, t) => {
    const y = s * .7;
    p.poly([[12, 57], [17, 30 + y], [34, 30 + y], [41, 57]], R.violet); for (let i = 0; i < 4; i++) p.line(17 + i * 6, 40, 15 + i * 7.4, 56, R.violet[0]);
    p.ell(25, 31 + y, 10, 6, R.violet); p.rect(21, 27 + y, 8, 6, R.bone); p.ell(25, 27 + y, 4, 1.4, R.red);
    p.ell(25, 16 + y, 11, 11, ['#4c7080', '#7ca4a4', '#b0d0c4', '#dcf0e0']); p.ell(26, 8 + y, 11, 6, R.rock); p.ell(30, 2.5 + y, 5, 3.6, R.rock); p.line(24, 0 + y, 36, 5 + y, R.gold[3]);
    [[19, 17], [29, 17]].forEach(e => { p.ell(e[0], e[1] + y, 4.4, 4.4, R.gold[2]); p.ell(e[0], e[1] + y, 3.4, 3.4, '#e8fff4'); if (blink(t)) p.line(e[0] - 3, e[1] + y, e[0] + 3, e[1] + y, INK); else p.ell(e[0] - 1, e[1] + y + 1, 1.3, 1.6, INK); }); p.line(14, 11 + y, 21, 13 + y, INK); p.line(27, 13 + y, 34, 11 + y, INK);
    p.line(21, 24 + y, 27, 23 + y, INK); p.limb(16, 33 + y, 8, 26 + y + s, 2.6, 2, R.violet); p.limb(8, 25 + y + s, 8, 17 + y + s, 1.6, 1, ['#7ca4a4', '#dcf0e0']);
    p.limb(34, 34 + y, 40, 40 + y, 3, 2.4, R.violet); p.rect(34, 38 + y, 11, 3, R.leather); p.rect(35, 41 + y, 11, 3, R.teal); p.rect(33, 44 + y, 12, 3, R.gold);
  });

  /* ===== Shattered Kingdom ===== */
  const helm = (p, x, y, ramp) => { p.ell(x, y, 8, 9, ramp); p.rect(x - 8, y, 16, 6, ramp, { side: 1 }); p.rect(x - 7, y - 1, 12, 3, '#0c0a14'); p.line(x - 1, y + 2, x - 1, y + 6, '#0c0a14'); };
  add('vacant', 50, 54, (p, s, c, t) => {
    const y = s * .6;
    p.limb(19, 40, 18, 50, 3.4, 3.6, R.steel); p.limb(30, 40, 32, 50, 3.4, 3.6, R.steel); p.poly([[30, 24], [44, 48 + s], [38, 50], [28, 44]], R.cloth);
    p.ell(24, 31 + y, 11, 11, R.steel); p.rect(16, 38 + y, 17, 3, R.leather); p.ell(14, 24 + y, 5, 4.6, R.steel); p.ell(34, 24 + y, 5, 4.6, R.steel);
    helm(p, 24, 13 + y, R.steel); p.path([[25, 5 + y], [32, 2 + y], [38, 7 + y + s]], 2.4, 1.4, R.red); if (!blink(t)) { p.set(20, 13 + y, '#9ce8ff'); p.set(21, 13 + y, '#9ce8ff'); p.set(26, 13 + y, '#9ce8ff'); p.set(27, 13 + y, '#9ce8ff'); }
    p.limb(13, 27 + y, 8, 34 + y, 2.6, 2.4, R.steel); p.limb(8, 34 + y, 3, 8 + y, 1.6, .7, ['#606e86', '#d4e2e4', '#ffffff']); p.line(3, 31 + y, 13, 33 + y, R.gold[3]);
  });
  add('fletch', 50, 52, (p, s, c, t) => {
    const y = s * .6;
    p.limb(22, 38, 20, 49, 2.6, 2.8, R.leather); p.limb(30, 38, 33, 49, 2.6, 2.8, R.leather); p.poly([[17, 24 + y], [35, 24 + y], [38, 43], [27, 40], [16, 43]], R.moss); p.rect(18, 34 + y, 17, 2, R.leather[1]);
    p.ell(26, 15 + y, 10, 11, R.moss); p.poly([[30, 8 + y], [44, 12 + y + s], [33, 19 + y]], R.moss); p.ell(23, 17 + y, 6.4, 7, '#0c140e'); if (!blink(t)) { p.ell(20, 16 + y, 1.4, 1.4, '#c0ff78'); p.ell(26, 16 + y, 1.4, 1.4, '#c0ff78'); }
    p.path([[12, 6 + y], [5, 14 + y], [3, 25 + y], [5, 36 + y], [12, 44 + y]], 1.4, 1.4, R.bark); const d = 4 + c * 2; p.line(12, 6 + y, 12 + d, 25 + y, '#f2e2c6'); p.line(12, 44 + y, 12 + d, 25 + y, '#f2e2c6');
    p.line(1, 25 + y, 14 + d, 25 + y, R.bark[4]); p.poly([[0, 25 + y], [4, 22 + y], [4, 28 + y]], '#d4e2e4'); p.limb(19, 27 + y, 5, 26 + y, 2.2, 1.8, R.moss); p.limb(33, 28 + y, 14 + d, 25 + y, 2.2, 1.8, R.moss);
    p.rect(36, 18 + y, 5, 14, R.leather, { side: 1 }); [36, 38, 40].forEach((x, i) => p.line(x, 12 + y + i, x, 18 + y, i === 1 ? '#f8a880' : '#fffaf0'));
  });
  add('clanker', 50, 52, (p, s, c, t) => {
    const g = 1 + s; // the pieces float apart
    p.ell(18, 48, 5, 3, R.rust); p.ell(33, 48, 5, 3, R.rust); p.limb(19, 38 + g, 18, 44, 3, 3.4, R.rust); p.limb(31, 38 + g, 33, 44, 3, 3.4, R.rust);
    p.poly([[13, 19], [37, 19], [35, 31], [31, 38], [19, 38], [15, 31]], R.steel); p.poly([[17, 36], [33, 36], [36, 43], [14, 43]], R.rust); p.line(25, 20, 25, 36, R.steel[0]); [[19, 25], [19, 31], [31, 25], [31, 31]].forEach(q => p.set(q[0], q[1], R.rust[4])); p.ell(9, 22 - g, 5, 5, R.rust); p.ell(41, 22 - g, 5, 5, R.rust);
    p.ell(6, 34 + g * 2, 4.4, 4.4, R.rust); p.ell(44, 34 - g, 4.4, 4.4, R.rust); p.limb(44, 34 - g, 47, 14 - g, 1.2, 1.2, R.bark); p.ell(46, 11 - g, 5, 4, R.steel);
    const y = -g; p.ell(25, 11 + y, 8, 8, R.steel); p.rect(17, 11 + y, 16, 5, R.steel); p.poly([[14, 13 + y], [25, 10 + y], [25, 18 + y]], R.steel, { l: .95 }); p.line(16, 13 + y, 22, 13 + y, '#140808'); p.rect(18, 9 + y, 11, 2, '#140808'); if (!blink(t)) { p.set(20, 9 + y, '#ffc04a'); p.set(20, 10 + y, '#ffc04a'); p.set(26, 9 + y, '#ffc04a'); p.set(26, 10 + y, '#ffc04a'); } p.limb(25, 3 + y, 25, 0, 1.2, .8, R.rust);
  });
  add('whatsit', 56, 62, (p, s, c, t) => {
    const y = s * .7;
    p.limb(23, 46, 21, 58, 4, 4.2, R.steel); p.limb(35, 46, 37, 58, 4, 4.2, R.steel); p.poly([[36, 26 + y], [51, 54 + s], [42, 58], [32, 48]], R.red); p.ell(29, 35 + y, 13, 13, R.steel);
    p.poly([[23, 26 + y], [35, 26 + y], [34, 52], [29, 56], [24, 52]], R.red); p.letter('?', 28.5, 37 + y, 9, R.gold[4], 0, { lift: .4 }); // a crest nobody remembers
    p.ell(16, 27 + y, 6, 5.4, R.gold); p.ell(41, 27 + y, 6, 5.4, R.gold); p.ell(29, 15 + y, 9, 10, R.steel); p.rect(20, 15 + y, 18, 6, R.steel, { side: 1 }); p.rect(21, 14 + y, 14, 3, '#0c0a14'); if (!blink(t)) { p.rect(23, 14 + y, 2, 2, '#f0c0ff'); p.rect(30, 14 + y, 2, 2, '#f0c0ff'); }
    for (let i = 0; i < 5; i++) p.poly([[20 + i * 4, 7 + y], [22 + i * 4, 2 + y - (i === 2 ? 2 : 0)], [24 + i * 4, 7 + y]], R.gold); p.rect(20, 7 + y, 18, 2, R.gold);
    p.poly([[24, 21 + y], [34, 21 + y], [32, 28 + y], [29, 31 + y], [26, 28 + y]], R.bone); p.limb(14, 30 + y, 8, 36 + y, 3, 3, R.steel); p.limb(8, 58, 8, 6 + y, 1.2, 1.2, R.bark); p.poly([[8, 0 + y], [12, 9 + y], [8, 12 + y], [4, 9 + y]], R.steel); p.poly([[1, 10 + y], [8, 12 + y], [8, 19 + y], [2, 18 + y]], R.steel);
  });

  /* ===== Silent Realm ===== */
  add('umbrel', 44, 62, (p, s, c, t) => { // a shadow stretched by a light that is not there
    const S = ['#0c1024', '#161c3c', '#222c58', '#34447c'];
    p.path([[22, 34], [17 + s, 46], [12 - s, 60]], 3.4, 1.6, S); p.path([[25, 34], [29 - s, 46], [35 + s, 60]], 3.4, 1.6, S); p.ell(24, 60, 16, 1.6, S[1]);
    p.path([[23, 36], [22 + s, 20]], 5, 6.4, S); p.path([[18 + s, 18], [8, 28 + s], [6 - s, 44], [3, 50 + s]], 2.4, 1, S); p.path([[27 + s, 18], [36, 28 - s], [38 + s, 44], [41, 50 - s]], 2.4, 1, S);
    p.ell(22 + s * 1.5, 10, 6, 6.4, S); p.rect(12 + s * 1.5, 5, 20, 2, S[2]); p.rect(16 + s * 1.5, 0, 12, 5, S); // hat
    if (blink(t)) { p.line(18 + s * 1.5, 11, 20 + s * 1.5, 11, '#d4e8ff'); p.line(24 + s * 1.5, 11, 26 + s * 1.5, 11, '#d4e8ff'); } else { p.ell(19 + s * 1.5, 11, 1.6, 1.6, '#f4faff'); p.ell(25 + s * 1.5, 11, 1.6, 1.6, '#f4faff'); }
  });
  add('garble', 46, 48, (p, s, c, t) => { // cut into strips that never line up
    const g = p.g; for (let k = 0; k < 6; k++) { const o = Math.sin(t * 6.28 + k * 2.1) * 2.4; g.save(); g.beginPath(); g.rect(-9, 3.4 + k * 6.6 - (k ? 0 : 9), 70, k === 5 ? 22 : k ? 6.3 : 15.3); g.clip(); g.translate(o, 0); p.n = 5; p.poly([[10, 22], [36, 22], [34, 43], [27.5, 37], [22, 45], [17, 37], [11, 43]], R.teal); p.ell(23, 19, 14, 15, R.teal, { l: .12 }); g.restore(); }
    p.ell(16 + s, 16, 4, 4.4, '#04141c'); p.ell(29 - s, 20, 4, 4.4, '#04141c'); if (!blink(t)) { p.ell(15.5 + s, 16, 1.6, 2, '#ff6a8c'); p.ell(28.5 - s, 20, 1.6, 2, '#7cf0ff'); }
    p.letter('E', 18, 30, 5, '#04141c', 1.6); p.letter('M', 26, 30, 5, '#04141c', 3.1); p.g.save(); p.g.scale(-1, 1); p.letter('R', -41, 8, 8, '#ff6a8c', .2, { lift: .5 }); p.g.restore();
  });
  add('shush', 50, 60, (p, s, c, t) => {
    const y = s * .6;
    p.poly([[10, 59], [15, 28 + y], [36, 28 + y], [42, 59]], R.rock); for (let i = 0; i < 4; i++) p.line(17 + i * 6, 34 + y, 14 + i * 8, 58, R.rock[1]); p.ell(25, 27 + y, 13, 6, R.rock);
    p.ell(25, 15 + y, 12, 14, R.bone); p.ell(25, 13 + y, 14, 15, R.rock, { bottom: -.35 }); p.ell(14, 14 + y, 3, 12, R.rock); p.ell(37, 14 + y, 3, 12, R.rock);
    p.rect(18, 14 + y, 5, 2, blink(t) ? R.bone[1] : INK); p.rect(28, 14 + y, 5, 2, blink(t) ? R.bone[1] : INK); p.line(20, 17 + y, 19, 23 + y, '#8468c4'); p.line(30, 17 + y, 31, 22 + y, '#8468c4'); // no mouth
    p.path([[36, 34 + y], [38, 40 + y], [28, 32 + y]], 4, 3, R.rock); p.limb(27, 31 + y, 25, 21 + y, 2.4, 1.4, R.bone, { l: .4 }); p.limb(12, 32 + y, 7, 44 + y, 4, 3, R.rock); p.ell(6, 46 + y, 3, 3, R.bone);
  });
  add('nullmaw', 52, 48, (p, s, c, t) => {
    const o = 8 + s * 2.4;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + t * .78; p.path([[26, 24], [26 + Math.cos(a) * 17, 24 + Math.sin(a) * 15], [26 + Math.cos(a + .4) * 24, 24 + Math.sin(a + .4) * 22]], 5, .7, R.void); }
    p.ell(26, 24, 18, 17, R.void); p.ell(26, 24, 13.5, o + 2, R.pink); p.ell(26, 24, 12, o, '#000000');
    for (let i = 0; i < 6; i++) { const x = 17 + i * 3.6, k = Math.sqrt(1 - Math.pow((x - 26) / 12.5, 2)) * o; p.poly([[x - 1.6, 24 - k], [x + 1.8, 24 - k], [x, 24 - k + 4]], '#fffaf0'); p.poly([[x - 1.6, 24 + k], [x + 1.8, 24 + k], [x, 24 + k - 4]], '#fffaf0'); }
    p.set(24, 24, '#4a2c74'); p.set(28, 22, '#8468c4'); p.set(26, 27, '#4a2c74');
  });

  /* ===== Bosses ===== */
  const teapot = (p, x, y, a, ramp) => p.at(x, y, 1, a, p => { p.line(0, -12, 0, -6, R.bark[1], 1); p.path([[6, -2], [11, -3], [10, 3], [5, 4]], 1.2, 1.2, ramp); p.path([[-5, 2], [-9, 0], [-11, -4]], 2.6, 1.4, ramp); p.ell(0, 0, 7.4, 6, ramp); p.ell(0, -5, 4.4, 1.6, ramp); p.ell(0, -7, 1.4, 1.4, R.gold); p.ell(-1, 1, 1.6, 1.6, '#fff7e4', { flat: 1 }); });
  add('oak', 124, 122, (p, s, c, t) => {
    const y = s * .8;
    [[34, 116, 14, 121], [48, 112, 36, 121], [78, 112, 90, 121], [92, 116, 112, 121]].forEach(q => p.path([[q[0] + (q[0] < 62 ? 14 : -14), 98], [q[0], q[1] - 4], [q[2], q[3] - 1]], 8, 2, R.bark));
    p.poly([[44, 34 + y], [80, 34 + y], [82, 64], [85, 92], [95, 118], [82, 116], [72, 121], [60, 117], [48, 121], [40, 116], [28, 118], [38, 92], [41, 64]], R.bark);
    p.path([[46, 66], [26, 60 + y], [13, 68 + s * 2], [6, 82 + s * 3]], 7, 2.4, R.bark); p.path([[13, 68 + s * 2], [4, 66 + s * 2]], 2.6, 1, R.bark); p.path([[6, 82 + s * 3], [2, 90 + s * 3]], 1.6, .8, R.bark); p.path([[7, 82 + s * 3], [11, 91 + s * 3]], 1.6, .8, R.bark);
    p.path([[80, 64], [98, 58 + y], [111, 66 - s * 2], [117, 80 - s * 3]], 7, 2.4, R.bark); p.path([[117, 80 - s * 3], [121, 88 - s * 3]], 1.6, .8, R.bark); p.path([[116, 80 - s * 3], [111, 89 - s * 3]], 1.6, .8, R.bark);
    p.path([[50, 40], [34, 26]], 6, 3, R.bark); p.path([[74, 40], [90, 26]], 6, 3, R.bark);
    [[62, 18, 26, 17], [32, 26, 21, 14], [92, 26, 21, 14], [18, 38, 14, 10], [106, 38, 14, 10], [46, 11, 16, 10], [80, 11, 16, 10], [62, 32, 24, 9]].forEach((q, i) => p.ell(q[0], q[1] + Math.sin(t * 6.28 + i) * 1.2, q[2], q[3], R.moss));
    const rr = LW.paper.rng(5); for (let i = 0; i < 26; i++) { const a = rr() * 6.28, d = Math.sqrt(rr()), x = 62 + Math.cos(a) * d * 48, yy = 24 + Math.sin(a) * d * 13; p.at(x, yy, 1, a, p => p.d('M-3 0Q0 -2.6 3 0Q0 2.6 -3 0Z', i % 4 ? [R.moss[4]] : [R.leaf[3]], { up: .5 })); }
    for (let i = 0; i < 9; i++) { const x = 40 + i * 5.4; p.path([[x, 104 - (i % 3) * 4], [x + Math.sin(i) * 2, 88], [x + 1, 74 + (i % 2) * 5]], .6, .6, R.bark[1], { on: 1 }); }
    [[49, 62], [75, 62]].forEach(([x, yy], i) => { p.ell(x, yy + y, 8.6, 7.4, R.bark[0]); if (blink(t)) p.line(x - 6, yy + y, x + 6, yy + y, R.gold[2]); else { p.ell(x, yy + y, 5.4, 5, ['#d07820', '#ffc04a', '#fff2a8']); p.ell(x - 1.6, yy + y + .6, 1.8, 3, INK); } p.path([[x - 10, yy - (i ? 5 : 11) + y], [x + 10, yy - (i ? 11 : 5) + y]], 3, 2.6, R.bark); });
    p.path([[60, 66 + y], [57, 77 + y], [64, 78 + y]], 3.4, 2.4, R.bark); p.path([[46, 91], [55, 87 + y], [68, 87 + y], [78, 91]], 2, 2, R.bark[0]); [50, 57, 64, 71].forEach(x => { p.line(x, 84 + y, x + 1, 93 + y, R.bark[0]); }); // a mouth grown shut
    p.ell(36, 98, 6, 3, R.moss); p.ell(84, 104, 7, 3, R.moss);
    teapot(p, 21, 52, s * .1, R.red); teapot(p, 104, 51, -s * .1, R.teal); teapot(p, 80, 22, s * .06, R.pink); // what happens to a tree without ALPHABET
  }, { boss: 1, face: 36 });
  add('serpent', 128, 112, (p, s, c, t) => {
    const pts = []; for (let i = 0; i <= 26; i++) { const k = i / 26; pts.push([118 - k * 74 + Math.sin(k * 9 + t * 6.28) * 5, 96 - Math.sin(k * 3.1) * 8 + Math.cos(k * 8.6) * 11]); }
    p.path(pts, 5, 14, R.crystal);
    p.path([[46, 92], [70, 80], [82, 60 + s], [70, 40 + s * 2], [50, 32 + s * 2]], 14, 12, R.crystal);
    const back = [[86, 82, 9, 7], [94, 62, 13, 10], [88, 46, 14, 8], [74, 29, 15, 2], [106, 92, 8, 6]]; back.forEach(q => shard(p, q[0], q[1] + s, q[2], 4, q[3], R.pink));
    for (let i = 0; i < 6; i++) { const k = i / 5; p.ell(66 + Math.sin(k * 3.1) * 8, 84 - k * 42 + s * 1.4 * k, 5 - k, 2.4, ['#98c4f8', '#e4fbff', '#ffffff']); }
    p.ell(40, 29 + s * 2, 21, 14, R.crystal); p.ell(26, 34 + s * 2, 15, 9, R.crystal); const j = 2 + c * 2; p.poly([[13, 40 + s * 2], [46, 40 + s * 2], [40, 48 + s * 2 + j], [20, 46 + s * 2 + j]], '#1a0c38'); p.path([[18, 46 + s * 2 + j], [38, 49 + s * 2 + j], [48, 42 + s * 2]], 3, 4, R.crystal);
    [[17, 40, 7], [24, 41, 5], [32, 41, 5]].forEach(q => p.poly([[q[0] - 1.6, q[1] + s * 2 - 1], [q[0] + 2, q[1] + s * 2 - 1], [q[0], q[1] + s * 2 + q[2]]], '#ffffff')); p.path([[22, 45 + s * 2 + j], [10, 48 + s * 2 + j], [4, 45 + s * 4 + j]], 1.2, .8, R.pink);
    shard(p, 46, 18 + s * 2, 17, 4.4, 9, R.pink); shard(p, 37, 16 + s * 2, 14, 4, 4, R.pink); shard(p, 55, 24 + s * 2, 13, 4, 10, R.pink);
    p.poly([[26, 23 + s * 2], [42, 26 + s * 2], [38, 32 + s * 2], [28, 30 + s * 2]], '#1a0c38'); if (blink(t)) p.line(29, 28 + s * 2, 38, 29 + s * 2, '#ffd4e8'); else { p.ell(34, 27.6 + s * 2, 4, 2.8, ['#ffb040', '#fff2a8']); p.line(33, 25.5 + s * 2, 33, 30 + s * 2, INK); } p.set(16, 31 + s * 2, INK); p.set(17, 31 + s * 2, INK);
  }, { boss: 1, face: 26 });
  add('ink', 124, 116, (p, s, c, t) => {
    p.ell(62, 110, 56, 6, R.ink); for (let i = 0; i < 6; i++) p.path([[62, 92], [18 + i * 18, 104], [6 + i * 22 + s * 2, 112]], 9, 2, R.ink);
    p.poly([[40 + s * 2, 44], [84 + s * 2, 44], [91 + s, 72], [97, 98], [102, 113], [86, 110], [74, 115], [62, 111], [49, 115], [38, 110], [22, 113], [27, 98], [33 + s, 72]], R.ink);
    [-1, 1].forEach(d => { p.path([[62 + d * 24, 62], [62 + d * 44, 52 - s * 3 * d], [62 + d * 50, 74 - s * 4 * d]], 9, 6, R.ink); for (let i = -1; i < 2; i++) p.path([[62 + d * 50, 76 - s * 4 * d], [62 + d * (50 + i * 6), 90 - s * 4 * d]], 3, .8, i ? R.ink : R.gold); });
    // the open book it wears as a crown and shoulders
    p.poly([[62, 40], [22, 27 - s], [14, 46 - s], [62, 58]], R.leather); p.poly([[62, 40], [102, 27 + s], [110, 46 + s], [62, 58]], R.leather); p.poly([[62, 38], [25, 25 - s], [18, 42 - s], [62, 54]], R.paper); p.poly([[62, 38], [99, 25 + s], [106, 42 + s], [62, 54]], R.paper);
    for (let i = 0; i < 4; i++) { p.line(28 + i, 30 + i * 4 - s, 54, 39 + i * 4, R.paper[0]); p.line(96 - i, 30 + i * 4 + s, 70, 39 + i * 4, R.paper[0]); }
    p.ell(62 + s, 28, 21, 21, R.ink); p.path([[50, 14], [42, 2 + s * 2]], 5, 1, R.ink); p.path([[62, 10], [64 + s, 0]], 4, 1, R.ink); p.path([[74, 14], [83, 2 - s * 2]], 5, 1, R.ink);
    [[50, 25, 6], [71, 25, 6], [61, 14, 4]].forEach(e => { p.ell(e[0] + s, e[1], e[2] + 1, e[2] + 1, '#04040c'); if (blink(t)) p.line(e[0] - 3, e[1], e[0] + 3, e[1], '#acdcf4'); else { p.ell(e[0] + s, e[1], e[2], e[2], ['#e0c060', '#fff8d0', '#ffffff']); p.ell(e[0] + s - 1.6, e[1] + 1, e[2] * .36, e[2] * .6, '#a01c30'); } });
    p.path([[46, 38], [54, 43], [68, 43], [78, 37]], 2.4, 2, '#04040c'); for (let i = 0; i < 7; i++) p.poly([[48 + i * 4, 40], [51 + i * 4, 40], [49.5 + i * 4, 45]], '#fffbec');
    p.letter('N', 54, 79 + s, 15, '#8ca0e4', -.1, { lift: .6 }); p.letter('O', 69, 80 + s, 15, '#8ca0e4', .1, { lift: .6 });
    p.ell(30, 88 + (t * 14) % 14, 1.6, 2.4, R.ink[3]); p.ell(94, 84 + (t * 14 + 7) % 14, 1.6, 2.4, R.ink[3]);
  }, { boss: 1 , face: 6 });
  add('king', 116, 126, (p, s, c, t) => {
    const y = s;
    p.poly([[40, 50], [84, 50], [112, 120 + s], [92, 125], [76, 118], [58, 125], [40, 118], [14, 124]], R.red); for (let i = 0; i < 5; i++) p.path([[46 + i * 8, 60], [24 + i * 18, 118]], 1, 1, R.red[0], { on: 1 }); for (let i = 0; i < 15; i++) p.ell(14 + i * 7, 122 - (i % 2) * 2 + (i > 5 && i < 12 ? 0 : 1), 4, 3, ['#94847a', '#e2d8c2', '#ffffff']);
    p.limb(50, 92, 46, 116, 8, 8, R.steel); p.limb(72, 92, 76, 116, 8, 8, R.steel); p.ell(61, 72 + y, 25, 26, R.steel); p.poly([[50, 52 + y], [72, 52 + y], [70, 96 + y], [61, 102 + y], [52, 96 + y]], R.cloth); p.rect(40, 88 + y, 43, 5, R.gold); p.ell(61, 90 + y, 5, 5, R.gold);
    p.ell(33, 54 + y, 13, 11, R.gold); p.ell(89, 54 + y, 13, 11, R.gold); for (let i = 0; i < 3; i++) { p.poly([[24 + i * 7, 47 + y], [27 + i * 7, 36 + y], [31 + i * 7, 46 + y]], R.gold); p.poly([[80 + i * 7, 46 + y], [84 + i * 7, 36 + y], [87 + i * 7, 47 + y]], R.gold); }
    p.ell(61, 31 + y, 17, 19, R.bone); p.ell(61, 33 + y, 14, 14, '#0a0614'); [[53, 31], [68, 31]].forEach(e => { if (blink(t)) p.line(e[0] - 3, e[1] + y, e[0] + 3, e[1] + y, '#c070d8'); else { p.ell(e[0], e[1] + y, 3.6, 3, ['#8c30c0', '#e090ff', '#ffffff']); } });
    p.path([[48, 46 + y], [46, 60 + y], [54, 72 + y + s]], 6, 3, R.bone); p.path([[74, 46 + y], [76, 60 + y], [68, 72 + y + s]], 6, 3, R.bone); p.path([[61, 48 + y], [61, 76 + y + s]], 8, 2, R.bone); p.path([[52, 43 + y], [61, 46 + y], [70, 43 + y]], 2.6, 2.6, R.bone);
    p.rect(43, 13 + y, 37, 7, R.gold); [43, 52, 61, 70, 79].forEach((x, i) => { p.poly([[x - 4, 14 + y], [x, (i % 2 ? 5 : 0) + y], [x + 4, 14 + y]], R.gold); p.ell(x, (i % 2 ? 5 : 1) + y, 1.6, 1.6, R.red); }); p.rect(55, 14 + y, 13, 5, '#3a2010'); // the blank plate where the name was
    p.limb(28, 60 + y, 18, 78 + y, 7, 6, R.steel); p.limb(18, 84 + y, 8, 18 + y + s, 4, 2, ['#3c465e', '#92a4b4', '#d4e2e4', '#ffffff']); p.path([[6, 78 + y], [30, 82 + y]], 2.6, 2.6, R.gold); p.limb(19, 84 + y, 20, 92 + y, 2, 2, R.leather); p.ell(20, 95 + y, 3, 3, R.gold);
    p.limb(94, 60 + y, 102, 78 + y, 7, 6, R.steel); p.ell(102, 82 + y, 6, 6, R.steel);
  }, { boss: 1, face: 14 });
  add('voidkeeper', 124, 120, (p, s, c, t) => {
    for (let i = 0; i < 7; i++) p.path([[62, 76], [26 + i * 12, 96], [10 + i * 17.4 + Math.sin(t * 6.28 + i) * 4, 114 - (i % 2) * 5]], 14, 1, R.void);
    p.poly([[44, 40 + s], [80, 40 + s], [88, 66 + s], [92, 90], [98, 113], [88, 107], [80, 118], [71, 109], [62, 119], [53, 109], [44, 118], [36, 107], [26, 113], [32, 90], [36, 66 + s]], R.void);
    // ring of locked books / keyholes
    [-1, 1].forEach(d => { p.path([[62 + d * 20, 54], [62 + d * 42, 42 + s * 2 * d], [62 + d * 52, 60 + s * 3 * d]], 8, 5, R.void); p.path([[62 + d * 52, 60 + s * 3 * d], [62 + d * 46, 74 + s * 3 * d]], 4, 1, R.violet); p.path([[62 + d * 53, 60 + s * 3 * d], [62 + d * 54, 76 + s * 3 * d]], 4, 1, R.violet); p.path([[62 + d * 54, 60 + s * 3 * d], [62 + d * 61, 72 + s * 3 * d]], 4, 1, R.violet); });
    p.poly([[36, 22 + s], [16, 2 + s], [20, 28 + s], [40, 40 + s]], R.void); p.poly([[88, 22 + s], [108, 2 + s], [104, 28 + s], [84, 40 + s]], R.void);
    p.ell(62, 32 + s, 28, 27, R.void); p.ell(62, 34 + s, 20, 20, R.violet); p.ell(62, 34 + s, 17, 17, '#04020a');
    // one great eye, shaped like a keyhole
    if (blink(t)) p.path([[48, 34 + s], [62, 37 + s], [76, 34 + s]], 1.4, 1.4, '#7cf0ff'); else { p.ell(62, 34 + s, 13, 12, ['#1a6a90', '#48c0e0', '#b0f8ff', '#ffffff']); p.ell(61, 31 + s, 4.4, 4.4, '#04020a'); p.poly([[60, 32 + s], [63, 32 + s], [66, 43 + s], [57, 43 + s]], '#04020a'); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + t * 1.257, x = 62 + Math.cos(a) * 44, y = 50 + Math.sin(a) * 14; if (Math.sin(a) > -.2) { p.rect(x - 5, y - 4 + 20, 10, 9, R.gold); p.path([[x - 3, y + 16], [x - 3, y + 12], [x + 3, y + 12], [x + 3, y + 16]], 1, 1, R.steel); p.rect(x - 1, y + 19, 2, 3, INK); } }
    [[44, 80], [80, 84], [62, 96], [52, 104]].forEach((q, i) => p.set(q[0], q[1] + s * 2, i % 2 ? '#7cf0ff' : '#ffffff'));
  }, { boss: 1, face: 12 });

  /* ===== The Scrambler =====  (hollow0 to hollow3 are his four forms: 'hollow' is his id in saves) */
  const SC = { coat: ['#5a2f86', '#7c46ac'], dark: ['#3d1f60', '#4d2a78'], vest: ['#e08a2c', '#f2a63c'], hat: ['#1f7a78', '#2f9c94'], band: ['#d23c4a', '#e4525c'], hair: ['#d8642a', '#ee8238'], shoe: ['#b52f3e', '#d23c4a'], nose: ['#e27a64', '#f09a80'] };
  const scrambler = (p, s, c, t, o) => {
    o = o || {}; const y = s * 1.5, dizzy = o.dizzy, sad = o.sad;
    [[47, 41, -1], [65, 71, 1]].forEach(([a, b, d]) => { p.path([[a, 90], [(a + b) / 2 + d * 2, 102], [b, 113]], 5.4, 4.4, R.paper); for (let i = 0; i < 4; i++) p.rect((a + (b - a) * (i + .6) / 4.6) + d * (i === 1 || i === 2 ? 1.4 : .6) - 2.9, 92 + i * 5.4, 5.8, 2.3, SC.band, { flat: 1 }); p.path([[b - d, 114], [b + d * 8, 115], [b + d * 14, 109]], 7, 2, SC.shoe); p.ell(b + d * 14, 108, 2.4, 2.4, R.gold); }); // stripy legs, curly shoes
    p.poly([[36, 60 + y], [30, 84], [16, 106 + s * 2], [33, 100], [42, 109], [52, 99], [60, 99], [70, 109], [79, 100], [96, 106 - s * 2], [82, 84], [76, 60 + y]], SC.dark);
    p.poly([[42, 50 + y], [70, 50 + y], [78, 72 + y], [80, 94], [66, 99], [58, 84], [54, 84], [46, 99], [32, 94], [34, 72 + y]], SC.coat);
    p.poly([[49, 52 + y], [63, 52 + y], [62, 84 + y], [56, 90 + y], [50, 84 + y]], SC.vest); [63, 71, 79].forEach(b => p.ell(56, b + y, 1.7, 1.7, R.gold));
    p.at(41, 84 + y, 1, -.14, p => { p.rect(-5, -5, 10, 10, R.teal); p.letter('W', 0, 0, 7, '#fff7e4', 0, { lift: .4 }); }); p.at(71, 79 + y, 1, .2, p => { p.rect(-4.5, -4.5, 9, 9, SC.band); p.letter('Z', 0, 0, 6.5, '#fff7e4', 0, { lift: .4 }); });
    // arms: one hand on a stolen tile, the other on a very large quill
    const hl = sad ? [27, 84 + y] : [13, 44 + y + s * 2.4], hr = sad ? [85, 84 + y] : [99, 56 + y - s * 2.4];
    if (!sad) { p.path([[hr[0] - 5, hr[1] + 25], [hr[0], hr[1]], [hr[0] + 3, hr[1] - 18]], 1.8, 1.4, R.gold); p.poly([[hr[0] + 1, hr[1] - 9], [hr[0] - 5, hr[1] - 24], [hr[0] + 2, hr[1] - 42], [hr[0] + 10, hr[1] - 48], [hr[0] + 11, hr[1] - 30], [hr[0] + 7, hr[1] - 14]], ['#e46a94', '#f493b4']); p.line(hr[0] + 2, hr[1] - 8, hr[0] + 8, hr[1] - 42, '#fff0f4', .9); }
    p.path([[43, 56 + y], [sad ? 31 : 27, sad ? 68 + y : 65 + y], hl], 10, 7, SC.coat); p.path([[69, 56 + y], [sad ? 81 : 86, sad ? 68 + y : 68 + y], hr], 10, 7, SC.coat); [hl, hr].forEach(q => { p.ell(q[0], q[1], 6, 4.6, R.paper); p.ell(q[0], q[1] - (sad ? -4 : 3), 4.6, 4.6, R.skin); });
    if (!sad) p.at(hl[0], hl[1] - 13, 1, -.24 + s * .1, p => { p.rect(-8.5, -8.5, 17, 17, R.paper); p.letter('B', 0, 0, 13, '#c93a35', 3.1416, { lift: .6 }); });
    for (let i = 0; i < 7; i++) p.ell(43 + i * 4.4, 50 + y + Math.abs(i - 3) * -.7 + 2, 4, 4.4, i % 2 ? R.paper : ['#f0dcc0', '#fbeeda']); // ruff
    // head
    [-1, 1].forEach(d => { p.poly([[56 + d * 14, 24 + y], [56 + d * 25, 21 + y], [56 + d * 20, 28 + y], [56 + d * 28, 31 + y], [56 + d * 20, 35 + y], [56 + d * 24, 42 + y], [56 + d * 13, 41 + y]], SC.hair); });
    p.ell(56, 33 + y, 16.5, 16, R.skin); [44.5, 67.5].forEach(x => p.ell(x, 39 + y, 3.4, 2.4, '#f0927e', { flat: 1 }));
    if (dizzy) [[49, 30], [63, 30]].forEach(([x, e], k) => { p.ell(x, e + y, 5.4, 5.8, '#ffffff'); const q = []; for (let i = 0; i < 15; i++) { const g = i * .8 + t * 6.283 * (k ? 1 : -1), r = .3 + i * .28; q.push([x + Math.cos(g) * r, e + y + Math.sin(g) * r]); } for (let i = 1; i < q.length; i++) p.line(q[i - 1][0], q[i - 1][1], q[i][0], q[i][1], INK, .9); });
    else if (blink(t)) { p.curve(44.5, 30 + y, 49, 33 + y, 53, 30 + y, INK, 1.5); p.curve(59, 30 + y, 63, 33 + y, 67.5, 30 + y, INK, 1.5); }
    else { p.ell(49, 29.5 + y, 5.6, 6.2, '#ffffff'); p.ell(63.4, 30 + y, 4.8, 5.2, '#ffffff'); const k = sad ? 1.6 : 0; p.ell(49 + s, 30 + y + k, 2.3, 2.9, INK); p.ell(63.4 + s, 30.4 + y + k, 2.1, 2.6, INK); p.ell(49.8 + s, 28.8 + y + k, .8, .8, '#ffffff'); p.ell(64.1 + s, 29.4 + y + k, .7, .7, '#ffffff'); }
    if (sad || dizzy) { p.line(43, 23 + y, 52, 20 + y, SC.hair[0], 2.6); p.line(60, 20 + y, 69, 23 + y, SC.hair[0], 2.6); } else { p.line(43, 18.5 + y, 53, 23 + y, SC.hair[0], 2.8); p.line(59.6, 21.5 + y, 69, 16 + y, SC.hair[0], 2.8); } // one eyebrow is always up to something
    if (sad) p.curve(51, 46.5 + y, 56, 43 + y, 61, 46.5 + y, INK, 1.4); else { p.d('M46 ' + (41 + y) + 'Q56 ' + (45 + y) + ' 67 ' + (40 + y) + 'Q65 ' + (50 + y) + ' 56 ' + (50 + y) + 'Q48 ' + (50 + y) + ' 46 ' + (41 + y) + 'Z', '#5a1428'); p.d('M48 ' + (42 + y) + 'Q56 ' + (45.4 + y) + ' 65 ' + (41.4 + y) + 'L64 ' + (44 + y) + 'Q56 ' + (47.4 + y) + ' 49 ' + (44.4 + y) + 'Z', '#ffffff'); }
    [-1, 1].forEach(d => { const u = sad ? 7 : -8 - s * 1.5; p.path([[56 + d * 1.5, 39 + y], [56 + d * 11, 41 + y], [56 + d * 20, 39 + y + (sad ? 6 : 0)], [56 + d * 23, 39 + y + u]], 4.6, 1.6, SC.hair); }); p.ell(56, 35.5 + y, 4.8, 4.2, SC.nose);
    if (o.crown) { p.at(56, 17 + y, 1, -.16, p => { p.rect(-16, -5, 32, 7, R.gold); [-14, -7, 0, 7, 14].forEach((x, i) => { p.poly([[x - 4, -4], [x, i % 2 ? -10 : -15], [x + 4, -4]], R.gold); p.ell(x, i % 2 ? -10 : -15, 1.7, 1.7, SC.band); }); }); }
    else if (!sad) { p.poly([[41, 19 + y], [71, 19 + y], [70, 8 + y], [79, 3 + y + s], [91, 9 + y + s * 2], [83, -3 + y], [70, -4 + y], [54, -1 + y]], SC.hat); p.poly([[41.5, 18 + y], [71, 18 + y], [70.6, 12 + y], [46, 12 + y]], SC.band); p.ell(56, 19 + y, 25, 4.4, SC.hat); p.line(91, 9 + y + s * 2, 92, 14 + y + s * 2, '#fff0c0', .8); p.at(92, 19 + y + s * 2, 1, s * .3, p => { p.rect(-5, -5, 10, 10, R.paper); p.letter('?', 0, 0, 8, '#5b4a93', 0, { lift: .4 }); }); }
    else for (let i = 0; i < 5; i++) p.poly([[44 + i * 5, 21 + y], [43 + i * 6.5, 10 + y - (i % 2) * 3], [50 + i * 5, 20 + y]], SC.hair); // hat hair
  };
  const letters = (p, t, set, rad, cy) => { const n = set.length; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * 6.283 / n, x = 56 + Math.cos(a) * rad, y = cy + Math.sin(a) * rad * .5; p.at(x, y, 1, Math.sin(i * 7) * .5, p => { p.rect(-6, -6, 12, 12, i % 3 ? R.paper : ['#f4d488', '#fbe4a8']); p.letter(set[i], 0, 0, 9, ['#c93a35', '#2b7a78', '#cf8a1f', '#5b4a93', '#3f7d4c'][i % 5], 0, { lift: .4 }); }); } };
  add('hollow0', 112, 120, (p, s, c, t) => scrambler(p, s, c, t), { boss: 1, face: 14 });
  add('hollow1', 112, 120, (p, s, c, t) => { scrambler(p, s, c, t); letters(p, t, 'QXJZKVW', 47, 74); }, { boss: 1, face: 14 });
  add('hollow2', 112, 126, (p, s, c, t) => { // a bit of every boss, worn badly
    p.path([[36, 30], [20, 16], [15, 0 + s]], 4.4, 1.6, R.bark); p.path([[21, 17], [9, 13]], 2.6, 1.2, R.bark); p.path([[76, 30], [90, 16], [94, 0 - s]], 4.4, 1.6, R.bark); p.path([[90, 17], [102, 13]], 2.6, 1.2, R.bark); [[15, 0], [94, 0], [8, 13], [103, 13]].forEach(q => p.ell(q[0], q[1], 5, 3.6, R.moss));
    shard(p, 34, 58 + s, 20, 4.4, -9, R.crystal); shard(p, 78, 58 + s, 20, 4.4, 9, R.crystal); scrambler(p, s, c, t, { crown: 1 }); [[60, 73], [48, 95], [66, 92]].forEach(q => p.ell(q[0], q[1] + s, 3.4, 2.6, '#2c4a8c')); // ink stains
  }, { boss: 1, face: 14 });
  add('hollow3', 112, 120, (p, s, c, t) => { // his own spell has caught him
    const W = [['#4a86b8', '#6ca6d2'], ['#8a5ab4', '#a87cd0'], ['#d86a94', '#ec90b0']], band = (y, w, i) => p.ell(56 + Math.sin(t * 6.283 + i * 1.1) * 4, y, w, w * .2, W[i % 3]); band(20, 50, 0); band(33, 46, 1); band(46, 41, 2); band(112, 13, 1);
    p.at(56 + Math.sin(t * 6.283) * 2, 12, .72, Math.sin(t * 6.283) * .16, p => p.at(-56, 0, 1, 0, p => scrambler(p, s, c, t, { dizzy: 1 }))); band(76, 34, 0); band(88, 27, 1); band(100, 20, 2); letters(p, t, 'AEIOU', 49, 62);
  }, { boss: 1, face: 32 });
  A.hollow = A.hollow0;
  /* ===== The Swordsmiths ===== (Wordsmiths with one S too many) */
  const smith = (p, s, c, t, o) => {
    const y = s * .8, hit = Math.sin(t * 6.283) * 4; [[25, 72], [39, 72]].forEach(([a, b]) => { p.rect(a - 4, b - 12, 8, 13, R.leather); p.ell(a + (a < 32 ? -1 : 1), b + 2, 6, 3.4, R.bark); });
    p.poly([[20, 36 + y], [44, 36 + y], [48, 64], [16, 64]], o.robe); p.poly([[23, 42 + y], [41, 42 + y], [44, 68], [20, 68]], R.leather); p.line(24, 42 + y, 26, 34 + y, R.leather[0], 2); p.line(40, 42 + y, 38, 34 + y, R.leather[0], 2); p.rect(27, 52, 10, 8, R.bark);
    p.path([[44, 40 + y], [53, 46 + y], [55, 38 + y + hit]], 8, 6, o.robe); p.path([[20, 40 + y], [11, 47 + y], [12, 53 + y]], 8, 6, o.robe); p.ell(12, 55 + y, 4.4, 4.4, R.skin);
    if (o.sword) { p.poly([[9.4, 49 + y], [8.6, 20 + y], [12, 13 + y], [15.4, 20 + y], [14.6, 49 + y]], ['#aebccb', '#dfe8ef']); p.line(12, 17 + y, 12, 47 + y, '#8fa0b2', .8); p.rect(5, 48 + y, 14, 3.6, R.gold); }
    p.rect(54, 14 + y + hit, 3.6, 28, R.bark); p.rect(47, 7 + y + hit, 18, 11, ['#6f7d8e', '#93a2b2']); p.ell(55.6, 38 + y + hit, 4.4, 4.4, R.skin);
    p.ell(32, 24 + y, 12.5, 12.5, R.skin); [[25, 30], [39, 30]].forEach(q => p.ell(q[0], q[1] + y, 2.6, 1.8, '#f0927e', { flat: 1 }));
    if (o.beard) { p.poly([[20, 26 + y], [26, 29 + y], [32, 28 + y], [38, 29 + y], [44, 26 + y], [42, 38 + y], [32, 46 + y], [22, 38 + y]], o.hair); p.poly([[19, 21 + y], [21, 12 + y], [32, 8 + y], [43, 12 + y], [45, 21 + y], [38, 15 + y], [26, 15 + y]], o.hair); }
    else { p.ell(32, 9 + y, 6, 5.4, o.hair); p.poly([[18, 26 + y], [18, 15 + y], [32, 9 + y], [46, 15 + y], [46, 26 + y], [41, 17 + y], [23, 17 + y]], o.hair); }
    if (blink(t)) { p.line(25, 23 + y, 29, 23 + y, INK, 1.3); p.line(35, 23 + y, 39, 23 + y, INK, 1.3); } else [27, 37].forEach(x => { p.ell(x, 23 + y, 2, 2.5, INK); p.ell(x + .6, 22 + y, .7, .7, '#ffffff'); });
    p.curve(27, o.beard ? 32 + y : 30 + y, 32, o.beard ? 36 + y : 34.5 + y, 37, o.beard ? 32 + y : 30 + y, INK, 1.5); p.ell(22, 27 + y, 2, 1.2, 'rgba(60,44,50,.4)', { flat: 1 });
    if (!o.cured) p.at(32, 47 + y, 1, -.08, p => { p.rect(-5, -5, 10, 10, R.paper); p.letter('S', 0, 0, 8, '#c93a35', 0, { lift: .4 }); }); // the extra S
  };
  add('smith', 68, 78, (p, s, c, t) => smith(p, s, c, t, { robe: R.violet, hair: ['#7a7480', '#a49eaa'], beard: 1, sword: 1 }));
  add('smith0', 68, 78, (p, s, c, t) => smith(p, s, c, t, { robe: R.violet, hair: ['#7a7480', '#a49eaa'], beard: 1, cured: 1 })); // a Wordsmith again, still holding the hammer
  add('smith2', 68, 78, (p, s, c, t) => smith(p, s, c, t, { robe: R.teal, hair: ['#4a2c22', '#6a4232'], sword: 1 }));
  add('scrambler', 72, 74, (p, s, c, t) => p.at(-1, 3, .62, 0, p => scrambler(p, s, c, t, { sad: 1 }))); // hatless and sorry, for the ending

  /* ===== Friends ===== */
  /* Jot. pose: idle, cast, hurt, cheer */
  const JOT = { cape: '#2b7a78', wood: '#9a6b45', feather: '#bfe5d6', boot: '#6d3b32', tunic: '#5b4a93', belt: '#8a5636', gold: '#e8b23c', sleeve: '#7564ad', skin: '#f0c3a0', book: '#b23a3a', paper: '#fff8e6', scarf: '#d1473f', hair: '#cf6f2c' };
  const jot = pose => (p, s, c, t) => {
    const up = pose === 'cheer' ? -Math.abs(s) * 9 : 0, y = pose === 'cheer' ? up : s * 3, C = k => [JOT[k]], cast = pose === 'cast', high = cast || pose === 'cheer';
    p.at(5 + (cast ? 2 : pose === 'hurt' ? -1 : 0), 5, .2, cast ? .06 : pose === 'hurt' ? -.12 : 0, p => {
      const staff = p => { p.d('M43 298L49 70L56 70L51 298Z', C('wood')); p.d('M52 92C16 66 18 18 56 -16C84 18 84 66 52 92Z', C('feather')); p.d('M53 90C48 60 50 30 56 0L58 1C54 32 55 60 56 90Z', '#5c9c90'); [[40, 34], [38, 52], [70, 30], [71, 50]].forEach(q => p.line(54, q[1] + 10, q[0], q[1], '#8cc4b4', 1.6)); };
      p.d(`M72 ${152 + y}C38 ${186 + y} ${24 - s * 6} 236 ${30 - s * 8} ${274 + up}Q58 ${284 + up} 92 ${268 + up}L112 ${166 + y}Z`, C('cape')); if (!high) staff(p);
      p.at(0, up, 1, 0, p => { p.d('M72 246L97 246L97 288Q97 298 87 298L64 298Q62 286 74 282Z', C('boot')); p.d('M105 246L129 246L129 282Q146 285 144 298L108 298Z', C('boot')); });
      p.at(0, y, 1, 0, p => {
        p.d('M72 160Q100 146 130 160L147 256Q102 276 56 256Z', C('tunic')); p.d('M63 221Q101 235 139 221L142 236Q101 250 60 236Z', C('belt')); p.d('M93 224h17v18h-17Z', C('gold'));
        if (!high) { p.d('M80 162Q48 178 38 208Q40 222 56 219L88 194Z', C('sleeve')); p.ell(48, 213, 11, 11, C('skin')); }
        p.d('M134 180L176 172L184 220L142 228Z', C('book')); p.d('M139 184L172 178L178 215L146 221Z', C('paper')); p.d('M164 180L172 178L174 188Z', C('gold')); [[152.5, 194.5], [167, 192]].forEach(q => { p.ell(q[0], q[1], 6.4, 6.8, C('gold')); p.ell(q[0], q[1], 4.4, 4.8, '#ffffff'); p.ell(q[0] + .6, q[1] + .4, 2, 2.6, INK); }); p.curve(153, 206, 161, 201, 170, 203, '#9c4a3c', 3); p.d('M122 164Q148 178 156 204L142 216Q122 204 114 188Z', C('sleeve')); p.ell(149, 212, 10, 10, C('skin'));
        p.ell(62, 110, 10, 10, C('skin')); p.ell(103, 106, 45, 43, C('skin')); p.d('M66 148Q101 172 137 148Q145 164 134 174Q101 190 68 174Q58 162 66 148Z', C('scarf')); p.d(`M72 166Q50 184 28 ${172 - s * 6}Q38 ${196 - s * 6} 74 184Z`, C('scarf')); [82, 124].forEach(x => p.ell(x, 173, 4, 4, C('gold')));
        p.d('M55 122C36 70 62 36 106 36C152 36 168 74 150 108C146 88 132 80 118 78C104 94 84 88 77 98C76 112 66 122 55 122Z', C('hair')); p.d(`M98 42C88 18 ${108 + s * 3} -2 ${130 + s * 4} 8C114 14 116 28 122 42Z`, C('hair')); p.curve(70, 72, 88, 52, 112, 52, '#a9551c', 2.4); p.curve(67, 88, 80, 68, 100, 64, '#a9551c', 2.4); p.curve(124, 52, 142, 62, 146, 82, '#a9551c', 2.4);
        p.ell(94, 126, 7.5, 6, '#e88a74'); p.ell(141, 126, 6, 6, '#e88a74');
        if (pose === 'hurt') { [[101, 114], [128, 139]].forEach(q => { p.line(q[0], 104, q[1], 116, INK, 4); p.line(q[1], 104, q[0], 116, INK, 4); }); p.ell(121, 134, 7, 6, '#7a2030'); }
        else if (pose === 'cheer' || (pose === 'idle' && blink(t))) { p.curve(99, 113, 107, pose === 'cheer' ? 102 : 116, 115, 113, INK, 4); p.curve(127, 113, 134, pose === 'cheer' ? 102 : 116, 141, 113, INK, 4); }
        else { p.ell(107, 109, 8, 8.5, '#ffffff', { lift: 1, rim: 0, up: .5 }); p.ell(134, 109, 7.5, 8.5, '#ffffff', { lift: 1, rim: 0, up: .5 }); p.ell(109.5, 109.5, 4.2, 5, INK); p.ell(136.5, 109.5, 4, 5, INK); p.ell(111, 107.5, 1.4, 1.4, '#ffffff'); p.ell(138, 107.5, 1.4, 1.4, '#ffffff'); if (cast) { p.line(97, 95, 115, 99, '#8c4a1c', 4.4); p.line(128, 99, 144, 94, '#8c4a1c', 4.4); } }
        if (high) p.d('M110 126Q121 131 133 125Q131 142 120 141Q111 140 110 126Z', '#8c2438'); else if (pose === 'idle') p.curve(112, 128, 120, 135, 129, 128, '#8c3d34', 3.4);
      });
      if (high) { const a = cast ? .5 : -.12; p.at(cast ? 48 : 40, y + (cast ? 172 : 128), 1, a, p => p.at(-50, cast ? -213 : -125, 1, 0, staff)); p.at(0, y, 1, 0, p => { p.d(cast ? 'M84 160Q58 158 36 166Q36 182 52 184L92 190Z' : 'M84 158Q50 152 32 124Q22 134 30 146Q52 182 90 190Z', C('sleeve')); p.ell(cast ? 45 : 34, cast ? 173 : 126, 11, 11, C('skin')); }); }
    });
  };
  for (const pose of ['idle', 'cast', 'hurt', 'cheer']) add(pose === 'idle' ? 'jot' : 'jot_' + pose, 54, 66, jot(pose));
  add('webster', 52, 46, (p, s, c, t) => {
    const y = s, o = .5 + c * .5;
    p.poly([[5, 9 + y], [25, 13 + y], [25, 43 + y], [5, 38 + y]], R.leather); p.poly([[47, 9 + y], [27, 13 + y], [27, 43 + y], [47, 38 + y]], R.leather); p.rect(24, 12 + y, 4, 32, R.leather[0]); p.poly([[7, 6 + y], [26, 11 + y], [26, 40 + y], [7, 35 + y]], R.paper); p.poly([[45, 6 + y], [26, 11 + y], [26, 40 + y], [45, 35 + y]], R.paper); p.line(26, 12 + y, 26, 39 + y, R.paper[0]);
    p.poly([[36, 6 + y], [45, 4 + y], [46, 16 + y]], R.gold); p.line(36, 8 + y, 45, 16 + y, R.gold[0]); // the famous ear
    p.ell(17, 18 + y, 6.3, 6.7, R.gold); p.ell(34, 18 + y, 6.3, 6.7, R.gold); p.line(22.5, 17 + y, 28.5, 17 + y, R.gold[0], 1.4); // reading glasses
    p.ell(17, 18 + y, 4.8, 5.2, '#ffffff'); p.ell(34, 18 + y, 4.8, 5.2, '#ffffff'); if (blink(t)) { p.ell(17, 18 + y, 4.6, 5, R.paper[2]); p.ell(34, 18 + y, 4.6, 5, R.paper[2]); p.line(13, 19 + y, 21, 19 + y, INK); p.line(30, 19 + y, 38, 19 + y, INK); } else { p.ell(17.6, 18.6 + y, 2, 2.6, INK); p.ell(33.4, 18.6 + y, 2, 2.6, INK); p.set(17, 17 + y, '#ffffff'); p.set(33, 17 + y, '#ffffff'); }
    p.path([[12, 9 + y], [21, 10 + y]], 1.4, 1, R.leather[1]); p.path([[30, 10 + y], [39, 8 + y]], 1, 1.4, R.leather[1]); p.path([[19, 27 + y], [25, 25.6 + y], [32, 27 + y]], 1.6, 1.6, R.leather[2]); p.ell(26, 30.5 + y, 5, 1 + o * 2.4, '#4a1428'); p.path([[31, 40 + y], [33, 45 + y]], 1.4, 1, R.red);
  });
  add('amp', 62, 52, (p, s, c, t) => {
    p.path([[8, 47], [30, 48], [56, 47]], 4, 2.4, R.leaf); p.path([[16, 46], [13, 34], [12, 26 + s]], 6, 5, R.leaf); p.ell(12, 23 + s, 7, 6.4, R.leaf);
    p.path([[9, 18 + s], [6, 9 + s]], 1.3, 1, R.leaf); p.path([[15, 18 + s], [18, 9 + s]], 1.3, 1, R.leaf); eye(p, 6, 8 + s, 2.6, { lid: blink(t) }); eye(p, 18, 8 + s, 2.6, { lid: blink(t) });
    p.path([[8, 26 + s], [12, 28 + s], [16, 26 + s]], .8, .8, INK); p.poly([[5.5, 29 + s], [12, 32 + s], [5.5, 35.5 + s]], R.red); p.poly([[18.5, 29 + s], [12, 32 + s], [18.5, 35.5 + s]], R.red); p.ell(12, 32 + s, 1.9, 1.9, R.red, { l: .2 });
    p.ell(38, 30, 18, 17, R.pink); [[14, 13], [10, 9], [6, 5]].forEach((q, i) => { p.ell(38, 30, q[0], q[1], i % 2 ? R.pink : R.violet); });
    p.letter('&', 38, 30, 13, R.gold[4], 0, { lift: .6 });
    p.poly([[24, 12], [52, 12], [57, 19], [19, 19]], R.paper); for (let i = 0; i < 4; i++) p.poly([[25 + i * 7.4, 12], [28.6 + i * 7.4, 12], [27 + i * 8.6, 19], [22 + i * 8.6, 19]], R.red); p.limb(54, 19, 57, 32, .8, .8, R.bark); p.ell(57, 35, 3, 3.6, ['#d07820', '#ffc04a', '#fff2a8']);
  });

  /* ---- frames ----  Sprites carry w and h: their size in units, with a margin of PAD for the shadows. */
  const cache = {}, PAD = LW.PAD = 5, K = LW.SPRITE_K = 5;
  LW.sprite = function (id, frame, tint) {
    const a = A[id], f = ((frame % a.frames) + a.frames) % a.frames, key = id + '|' + f + '|' + (tint || '');
    if (cache[key]) return cache[key];
    if (tint) {
      const base = LW.sprite(id, f), k = LW.paper.mk(base.width, base.height), g = k.getContext('2d'); g.drawImage(base, 0, 0); k.w = base.w; k.h = base.h;
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, k.width, k.height); return cache[key] = k;
    }
    const p = new LW.Paper(a.w + PAD * 2, a.h + PAD * 2, K, a.boss ? 1.3 : .9), t = f / a.frames; p.g.translate(PAD, PAD);
    a.draw(p, Math.sin(t * 6.2832), Math.cos(t * 6.2832), t); return cache[key] = p.canvas();
  };
  LW.boldSprite = function (id, frame) { // elites are mounted on gold card
    const key = 'bold|' + id + '|' + (frame % 8); if (cache[key]) return cache[key];
    const b = LW.sprite(id, frame), k = LW.paper.mk(b.width, b.height), g = k.getContext('2d'), s = LW.sprite(id, frame, '#f4c23c'); k.w = b.w; k.h = b.h;
    for (let i = 0; i < 16; i++) g.drawImage(s, Math.cos(i * .3927) * 7, Math.sin(i * .3927) * 7); g.drawImage(b, 0, 0); return cache[key] = k;
  };
  /* Stand a sprite on the ground at x, y. */
  LW.stand = (g, s, x, y, k) => { k = k || 1; g.drawImage(s, x - s.w * k / 2, y - (s.h - PAD) * k + 1, s.w * k, s.h * k); };
})(typeof window === 'undefined' ? globalThis : window);
