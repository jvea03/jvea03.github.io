// Bearhelm: the rules. Fighters, blows, bots, maps and the four kinds of battle. No drawing here, so it also runs in Node.
const Sim = {};
{
  const S = Sim, TAU = Math.PI * 2;
  const clamp = S.clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = S.lerp = (a, b, t) => a + (b - a) * t;
  const wrap = S.wrap = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
  const hyp = Math.hypot, rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  S.rng = rng;
  const G = 15;

  // --- fighters. w, h, r: seconds to wind up, strike and recover. arc: half the angle the blow covers.
  // len: hand to tip of the weapon. seq: the shape of each blow in a quick run of three.
  S.CLASSES = {
    thresher: { name: 'Ser Bruno Oakpaw', role: 'Longsword', about: 'Quick, wide cuts that catch two or three at once. A good place to start.', hp: 115, sp: 5.5, st: 100, block: 1, skill: 'whirl', open: 0, len: 1.5,
      L: { w: .24, h: .19, r: .24, dmg: 26, seq: ['side', 'side', 'diag'], lunge: 4 }, H: { w: .5, h: .18, r: .42, dmg: 50, kind: 'over', lunge: 6 } },
    barndoor: { name: 'Barnaby Boulder', role: 'Tower shield and mace', about: 'A wall with legs. Blocking costs him very little.', hp: 145, sp: 4.8, st: 120, block: .42, skill: 'rush', open: 0, len: .95,
      L: { w: .28, h: .17, r: .28, dmg: 23, seq: ['diag', 'side', 'over'], lunge: 5 }, H: { w: .42, h: .18, r: .42, dmg: 30, kind: 'bash', lunge: 10, stun: .8 } },
    forker: { name: 'Hettie Thornclaw', role: 'Winged spear', about: 'Longest reach on the field. Keep them at the pointy end.', hp: 100, sp: 5.3, st: 100, block: 1.15, skill: 'vault', open: 0, len: 2.05,
      L: { w: .27, h: .16, r: .26, dmg: 25, seq: ['thrust', 'thrust', 'side'], lunge: 4 }, H: { w: .48, h: .18, r: .44, dmg: 47, kind: 'thrust', lunge: 11 } },
    stumper: { name: 'Old Grumbold', role: 'War hammer', about: 'Slow, stubborn and very heavy. His big blows go straight through a guard.', hp: 135, sp: 4.7, st: 110, block: .9, skill: 'pound', open: 1, tough: true, len: 1.5,
      L: { w: .42, h: .22, r: .36, dmg: 38, seq: ['side', 'side', 'over'], lunge: 4 }, H: { w: .68, h: .18, r: .55, dmg: 70, kind: 'over', lunge: 6, crush: true } },
    slinger: { name: 'Wren Honeydew', role: 'Longbow', about: 'Hold to draw, let go to loose. Hits to the head hurt more.', hp: 82, sp: 5.4, st: 100, block: 1.4, skill: 'jar', open: 2, ranged: true, len: .4,
      L: { w: .2, h: .12, r: .3, dmg: 14, kind: 'kick', lunge: 5 }, H: { w: .3, h: .12, r: .3, dmg: 14, kind: 'kick', lunge: 5 } },
    mender: { name: 'Nan Snowmantle', role: 'Dawn staff', about: 'Allies near her light slowly mend. She rallies the fallen twice as fast.', hp: 95, sp: 5.5, st: 100, block: 1.1, skill: 'stitch', open: 3, aura: 4, len: 1.25,
      L: { w: .26, h: .17, r: .26, dmg: 19, seq: ['side', 'thrust', 'side'], lunge: 5 }, H: { w: .5, h: .2, r: .4, dmg: 36, kind: 'diag', lunge: 7 } },
  };
  S.CHAMPS = {
    bonfire: { name: 'The Cinderclaw', role: 'Burns the front line', about: 'A black bear in burning iron with a greatsword to match. Breathes a wave of flame.', hp: 430, sp: 5.4, st: 200, block: .5, skill: 'flame', open: 0, size: 1.5, len: 1.85,
      L: { w: .28, h: .22, r: .24, dmg: 46, seq: ['side', 'side', 'diag'], lunge: 4 }, H: { w: .48, h: .2, r: .4, dmg: 82, kind: 'over', lunge: 7, crush: true } },
    gale: { name: 'Lady Tempest', role: 'Fast and slippery', about: 'A winged white bear wrapped in a storm. Blows straight through a whole crowd.', hp: 310, sp: 7.4, st: 200, block: .8, skill: 'gust', open: 4, size: 1.3, len: 1.75,
      L: { w: .18, h: .16, r: .16, dmg: 36, seq: ['side', 'side', 'thrust'], lunge: 5 }, H: { w: .34, h: .18, r: .3, dmg: 62, kind: 'thrust', lunge: 11 } },
    orchard: { name: 'Elder Mossback', role: 'Shelters the team', about: 'A bear grown from ancient oak, woken up angry. Roots trip the enemy while its light mends friends.', hp: 580, sp: 4.6, st: 240, block: .35, skill: 'roots', open: 6, size: 1.65, len: 1.6,
      L: { w: .36, h: .24, r: .3, dmg: 40, seq: ['side', 'side', 'over'], lunge: 3 }, H: { w: .56, h: .2, r: .46, dmg: 72, kind: 'over', lunge: 4, crush: true } },
  };
  S.BOSSES = {
    moulder: { name: 'Lord Hollowmaw', role: 'Boss', hp: 2650, sp: 3.9, st: 400, block: .5, skill: 'bpound', size: 2.4, len: 1.9, boss: true, tough: true,
      L: { w: .66, h: .32, r: .6, dmg: 40, seq: ['side', 'side', 'side'] }, H: { w: .95, h: .22, r: .85, dmg: 66, kind: 'over', crush: true } },
    chaff: { name: 'King Grimmaw', role: 'Boss', hp: 3150, sp: 4.5, st: 400, block: .5, skill: 'bwhirl', size: 2.6, len: 1.9, boss: true, tough: true,
      L: { w: .58, h: .3, r: .5, dmg: 44, seq: ['side', 'side', 'diag'] }, H: { w: .85, h: .22, r: .75, dmg: 72, kind: 'over', crush: true } },
  };
  S.KICK = { w: .2, h: .14, r: .34, dmg: 8, kind: 'kick', lunge: 7, reach: 1.2 };
  for (const t of [S.CLASSES, S.CHAMPS, S.BOSSES]) for (const c of Object.values(t)) for (const a of [c.L, c.H]) { const k = a.kind || a.seq[0]; a.reach = (k === 'kick' ? 1.2 : k === 'bash' ? 1.15 : k === 'thrust' ? .72 + c.len : .62 + c.len) * (c.size || 1); }

  // --- where the weapon is. The drawing uses this too, so what you see is what hits.
  // f runs from 0, drawn back, to 1, followed through. Returned in the fighter's own space: x left, y up, z ahead.
  const swift = f => f < .5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f);
  S.blade = (u, f, o = {}) => {
    const e = swift(clamp(f, 0, 1)), k = u.kind, fl = u.flip || 1, pit = u.pit || 0, len = S.stats(u).len, low = 1 - .17 * ((u.size || 1) - 1); o.a = -1; let az = 0, el = 0;
    if (k === 'kick') { o.x = -.12; o.y = lerp(.75, .95, e); o.z = lerp(.1, .3, e); o.dx = 0; o.dy = lerp(-.5, .12, e); o.dz = 1; o.len = lerp(.3, .85, e); o.a = lerp(-1, 1, e); }
    else if (k === 'bash') { const z = lerp(.3, .95, e); o.x = .42; o.y = 1.15 * low; o.z = z; o.dx = -1; o.dy = 0; o.dz = 0; o.len = .84; }
    else if (k === 'thrust') { o.x = lerp(-.26, -.05, e); o.y = lerp(1.16, 1.22, e) * low; o.z = lerp(-.3, .7, e); o.dx = lerp(.06, .02, e); o.dy = Math.sin(pit); o.dz = Math.cos(pit); o.len = len; }
    else {
      if (k === 'over') { el = lerp(2.4, -.5, e) + pit * e; az = fl * .1; o.x = -.06; o.y = (1.18 + .52 * Math.sin(clamp(el, 0, 1.75))) * low; o.z = .16 + .46 * Math.cos(el * .8); }
      else { const d = k === 'diag'; az = fl * lerp(d ? -1.5 : -1.8, d ? 1.25 : 1.65, e); el = (d ? lerp(1.15, -.55, e) : lerp(.3, -.14, e)) + pit * (1 - Math.abs(e - .5)); const h = az * .62; o.x = Math.sin(h) * .46; o.y = (d ? lerp(1.62, .95, e) : lerp(1.3, 1.14, e)) * low; o.z = .16 + Math.cos(h) * .46; }
      o.dx = Math.sin(az) * Math.cos(el); o.dy = Math.sin(el); o.dz = Math.cos(az) * Math.cos(el); o.len = len;
    }
    o.az = az; o.el = el; o.a = lerp(-1, 1, e); return o;
  };
  S.SKILLS = {
    whirl: ['Whirlwind', 'Spin and cut everyone around you', 13], rush: ['Shield charge', 'Run behind the shield and flatten people', 13], vault: ['Skyfall', 'Leap forward and land spear first', 12], pound: ['Earthshaker', 'Knock down everyone nearby', 15], jar: ['Fire flask', 'Throw a flask that bursts', 13], stitch: ['Dawnlight', 'Mend allies nearby and stand the fallen up', 17],
    flame: ['Fire breath', 'A wave of flame ahead', 5], gust: ['Stormstep', 'Blow through the crowd', 3.6], roots: ['Deep roots', 'Trip enemies and mend allies', 7], bpound: ['', '', 8], bwhirl: ['', '', 9],
  };
  S.UPS = { hp: ['Thicker fur', '+8% health'], dmg: ['Sharper steel', '+6% damage'], st: ['Better straps', '+10% stamina, faster special'] };
  S.TOP = 5; S.upCost = l => 60 + l * 50;
  S.HERO_TIME = 24; S.DOWN_TIME = 9;

  // --- battles. foe: how sharp the other side is, from 0 to 1. n: fighters on each side.
  S.BATTLES = [
    { name: 'King’s Acre', map: 'farm', mode: 'fields', n: 6, foe: .05, need: 110, falls: 4, goal: ['kills', 4], tip: 'Stand by a banner to raise your flag on it.' },
    { name: 'The Pilgrim Road', map: 'river', mode: 'cart', n: 7, foe: .16, falls: 4, goal: ['kills', 6], tip: 'The wagon rolls for the side with more fighters beside it.' },
    { name: 'Amberwood', map: 'orchard', mode: 'fields', n: 8, foe: .26, need: 140, falls: 5, goal: ['caps', 2], tip: 'Allies who fall can be rallied. Stand close and hold the button.' },
    { name: 'Storm the Keep', map: 'keep', mode: 'siege', attack: 0, n: 9, foe: .34, falls: 6, goal: ['kills', 8], tip: 'Take the yard, break the gate, then take the keep.' },
    { name: 'Lord Hollowmaw', map: 'moor', mode: 'boss', boss: 'moulder', n: 8, foe: .36, lives: 30, falls: 6, goal: ['bossdmg', 350], tip: 'He is slow to swing. Roll through it, then hit him while he recovers.' },
    { name: 'Two Bridges', map: 'river', mode: 'fields', n: 10, foe: .48, need: 180, falls: 7, goal: ['champ', 3], tip: 'Save your champion for a crowd.' },
    { name: 'The Moonstone', map: 'moor', mode: 'cart', n: 10, foe: .56, falls: 7, goal: ['revives', 2], tip: 'A rallied friend can push right away.' },
    { name: 'Hold the Keep', map: 'keep', mode: 'siege', attack: 1, n: 11, foe: .62, falls: 8, goal: ['kills', 12], tip: 'Every minute you hold them outside the gate counts.' },
    { name: 'The Last Stand', map: 'farm', mode: 'fields', n: 12, foe: .74, need: 210, falls: 8, goal: ['kills', 14], tip: 'They guard well now. Kick them, then strike.' },
    { name: 'King Grimmaw', map: 'orchard', mode: 'boss', boss: 'chaff', n: 12, foe: .72, lives: 48, falls: 7, goal: ['bossdmg', 600], tip: 'When the greatsword spins, get out of reach.' },
  ];
  const NAMES = ['Bramble', 'Tuft', 'Mabs', 'Honeycomb', 'Dill', 'Bruin', 'Burr', 'Nettie', 'Figgis', 'Scruff', 'Barley', 'Twill', 'Moss', 'Peg', 'Turnip', 'Wick', 'Sorrel', 'Snuffle', 'Hob', 'Fennel', 'Grizzle', 'Clover', 'Thistle', 'Umber', 'Growler', 'Tumble', 'Beet', 'Tansy', 'Cubby', 'Sedge'];

  // --- maps. Everything solid is a circle or a turned box.
  S.map = (id, seed = 7) => {
    const r = rng(seed * 31 + id.length * 977), L = 56, W = 32, things = [], M = { id, L, W, things, solids: [], bridges: [], river: null, gate: null };
    const hills = { farm: [[-16, 20, 9, 2], [16, -20, 9, 2]], river: [[-34, 18, 12, 2.2], [34, -18, 12, 2.2]], orchard: [[0, 0, 12, 1.6], [-30, -20, 9, 2], [30, 20, 9, 2]], keep: [[38, 0, 15, 2], [-20, 22, 10, 2.2], [-14, -24, 9, 2]], moor: [[-20, -16, 10, 2.4], [20, 16, 10, 2.4], [0, 0, 8, .8]] }[id];
    if (id === 'river') { M.river = z => Math.sin(z * .09) * 4; M.bridges = [[0, 0, 7.5, 3], [M.river(21), 21, 7.5, 2.4], [M.river(-21), -21, 7.5, 2.4]]; }
    const land = (x, z) => { let y = Math.sin(x * .11 + 1) * Math.cos(z * .13) * .28; for (const [a, b, s, h] of hills) y += h * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (s * s)); if (M.river) { const d = Math.abs(x - M.river(z)); if (d < 8) { const t = clamp((d - 2.6) / 5, 0, 1); y = lerp(-1.15, y, t * t * (3 - 2 * t)); } } return y; };
    M.land = land;
    M.ground = (x, z) => { const y = land(x, z); for (const [bx, bz, hx, hz] of M.bridges) { const d = Math.abs(x - bx); if (d < hx && Math.abs(z - bz) < hz) return Math.max(y, .15 + .55 * (1 - (d / hx) ** 2)); } return y; };
    M.wet = (x, z) => M.river && M.ground(x, z) < -.45 && Math.abs(x - M.river(z)) < 7;
    const circ = (x, z, rad, h) => M.solids.push({ x, z, r: rad, h, c: 1, s: 0, rot: 0 }), box = (x, z, hw, hd, rot, h, gate) => { const b = { x, z, hw, hd, rot, h, c: Math.cos(rot), s: Math.sin(rot), gate }; M.solids.push(b); return b; };
    const put = (k, x, z, rot = 0, size = 1) => { const o = { k, x, z, rot, size, v: r() }; things.push(o); if (k === 'bale') circ(x, z, .95 * size, 1.5 * size); else if (k === 'stack') box(x, z, 1.7, 1.1, rot, 2.1); else if (k === 'tree') circ(x, z, .5 * size, 5); else if (k === 'stone') circ(x, z, .85 * size, 2.6 * size); else if (k === 'fence') box(x, z, 2.1, .16, rot, 1.05); else if (k === 'mill') circ(x, z, 3.1, 9); else if (k === 'barn') box(x, z, 5, 3.6, rot, 6.5); else if (k === 'hut') box(x, z, 2.7, 2.2, rot, 4.2); else if (k === 'gourd') circ(x, z, .8 * size, 1.2 * size); else if (k === 'tower') circ(x, z, 2.1, 8); else if (k === 'wall') box(x, z, size, .7, rot, 4.4); return o; };
    const pair = (k, x, z, rot = 0, size = 1) => { put(k, x, z, rot, size); put(k, -x, -z, rot + Math.PI, size); };
    M.spots = [[-25, 9], [0, 0], [25, -9]];
    M.path = x => 0;
    if (id === 'farm') {
      pair('mill', -13, -21); pair('barn', -40, 20, .25); pair('hut', -44, -20, -.4); pair('stack', -9, 8, .4); pair('stack', -17, -5, 1.3);
      for (const [x, z] of [[-5, -9], [-21, 17], [-31, -4], [-33, 3], [-8, 19], [-27, -13], [-36, -11]]) pair('bale', x, z, r() * 3);
      for (const [x, z, a] of [[-19, 1.5, 1.57], [-19, 22, 1.57], [-14, 13, 0], [-32, 15, .2], [-24, -20, .1], [-6, -14, 1.2]]) pair('fence', x, z, a);
    } else if (id === 'river') {
      M.path = x => Math.sin(x * .07) * Math.min(1, Math.max(0, (Math.abs(x) - 9) / 12)) * 5; M.spots = [[-22, -12], [0, 0], [22, 12]];
      pair('hut', -30, 20, .3); pair('barn', -42, -21, -.2); pair('stack', -13, 9, .5); pair('stack', -14, -11, 1.1);
      for (const [x, z] of [[-10, 16], [-20, 18], [-28, -20], [-36, 12], [-34, -10], [-23, 7]]) pair('tree', x, z, r() * 6, .9 + r() * .4);
      for (const [x, z] of [[-11, -7], [-30, 9], [-18, -20], [-10.5, 7]]) pair('bale', x, z, r() * 3);
      for (const [x, z, a] of [[-20, 11, .2], [-26, 13, 1.4], [-32, -15, 0]]) pair('fence', x, z, a);
    } else if (id === 'orchard') {
      M.spots = [[-24, -11], [0, 0], [24, 11]];
      for (let x = -40; x < 0; x += 8) for (let z = -26; z <= 26; z += 7.5) { if (hyp(x + 24, z + 11) < 6 || hyp(x, z) < 8 || (Math.abs(z) < 4 && r() < .75) || r() < .2) continue; pair('tree', x + r() * 1.6, z + r() * 1.6, r() * 6, .85 + r() * .35); }
      pair('hut', -46, 21, .2); pair('stack', -8, -10, .2); pair('bale', -10, 6); pair('bale', -17, -3); pair('fence', -12, 13, .1); pair('fence', -30, -4, 1.5); pair('gourd', -20, 9, 0, 1.1);
    } else if (id === 'moor') {
      M.path = x => Math.sin(x * .1) * 5; M.spots = [[-24, 12], [0, 0], [24, -12]];
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI + .3; pair('stone', Math.cos(a) * 12, Math.sin(a) * 12, a, .9 + r() * .3); }
      for (const [x, z, s] of [[-19, 3, 1.3], [-30, -8, 1], [-22, -22, 1.6], [-9, 22, 1.2], [-35, 9, 1.1], [-14, -12, .9], [-40, -20, 1.8]]) pair('gourd', x, z, r() * 6, s);
      for (const [x, z] of [[-32, 22], [-44, 15], [-28, -17], [-15, 25]]) pair('tree', x, z, r() * 6, 1);
      pair('fence', -27, 2, 1.4); pair('fence', -18, 17, .3); pair('hut', -46, -14, .5);
    } else {
      M.spots = [[-8, 3], [17, 0], [38, 0]];
      for (const s of [-1, 1]) { put('wall', 17, s * 10.6, Math.PI / 2, 5.4); put('wall', 17, s * 25.5, Math.PI / 2, 7.5); put('tower', 17, s * 4.9); put('tower', 17, s * 17.2); put('barn', 47, s * 17, 1.57); put('stack', 26, s * 8, .4 * s); put('bale', 30, s * 14); put('bale', 23, s * 17); put('hut', -34, s * 20, .3 * s); put('fence', 2, s * 11, 1.4 * s); put('stack', -1, s * 6 - 2, 1.2); }
      for (const [x, z] of [[-14, -9], [-22, 6], [-27, -5], [8, 14], [9, -9], [-17, 14], [-6, -16]]) put('bale', x, z, r() * 3); for (const [x, z] of [[-40, 10], [-41, -9], [-26, 25], [-5, 25], [3, -25], [-30, -24]]) put('tree', x, z, r() * 6, 1); put('fence', -13, 7, .2); put('fence', -20, -13, 1.2);
      M.gate = box(17, 0, .6, 3.3, 0, 4.2, true);
    }
    return M;
  };

  // Is there a solid thing at this spot? Returns how far to push out.
  const push = (o, x, z, rad) => { const dx = x - o.x, dz = z - o.z; if (o.r) { const d = hyp(dx, dz), k = o.r + rad - d; return k > 0 ? d > .001 ? [dx / d * k, dz / d * k] : [k, 0] : null; } const a = dx * o.c - dz * o.s, b = dx * o.s + dz * o.c, pa = o.hw + rad - Math.abs(a), pb = o.hd + rad - Math.abs(b); if (pa <= 0 || pb <= 0) return null; let ma = 0, mb = 0; if (pa < pb) ma = a < 0 ? -pa : pa; else mb = b < 0 ? -pb : pb; return [ma * o.c + mb * o.s, -ma * o.s + mb * o.c]; };
  S.blocked = (M, x, y, z, rad, gateOpen) => { for (const o of M.solids) { if (o.gate && gateOpen) continue; if (y < M.ground(o.x, o.z) + o.h && push(o, x, z, rad)) return o; } return null; };

  // --- finding the way: a grid of steps to each goal
  const CELL = 1.25;
  const grid = M => { const nx = Math.ceil(M.L * 2 / CELL), nz = Math.ceil(M.W * 2 / CELL), solid = new Uint8Array(nx * nz), cost = new Float32Array(nx * nz); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -M.L + (i + .5) * CELL, z = -M.W + (j + .5) * CELL; for (const o of M.solids) if (push(o, x, z, .5)) { if (o.gate) solid[j * nx + i] |= 2; else solid[j * nx + i] |= 1; } cost[j * nx + i] = M.wet(x, z) ? 2.2 : 1; } return { nx, nz, solid, cost }; };
  const at = (N, M, x, z) => clamp(Math.floor((z + M.W) / CELL), 0, N.nz - 1) * N.nx + clamp(Math.floor((x + M.L) / CELL), 0, N.nx - 1);
  const flow = (N, M, x, z, mask) => {
    const d = new Float32Array(N.nx * N.nz).fill(1e9), q = [], s = at(N, M, x, z); d[s] = 0; q.push(s); let head = 0;
    while (head < q.length) { const c = q[head++], cx = c % N.nx, cz = c / N.nx | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const i = cx + a, j = cz + b; if (i < 0 || j < 0 || i >= N.nx || j >= N.nz) continue; const n = j * N.nx + i; if (N.solid[n] & mask) continue; if (a && b && ((N.solid[cz * N.nx + i] | N.solid[j * N.nx + cx]) & mask)) continue; const v = d[c] + (a && b ? 1.414 : 1) * N.cost[n]; if (v < d[n] - .01) { d[n] = v; q.push(n); } } }
    return d;
  };
  const sight = (B, a, b, team) => { const M = B.M, N = B.N, mask = maskOf(B, team), n = Math.ceil(hyp(b.x - a.x, b.z - a.z) / .9); for (let i = 1; i < n; i++) if (N.solid[at(N, M, lerp(a.x, b.x, i / n), lerp(a.z, b.z, i / n))] & mask) return false; return true; };
  const maskOf = (B, team) => B.gate && !B.gate.open && team === B.P.attack ? 3 : 1;
  const steer = (B, u, key, x, z) => {
    const m = maskOf(B, u.team), id = key + m; let f = B.flows.get(id); if (!f || hyp(f.x - x, f.z - z) > 2.5) { f = { x, z, d: flow(B.N, B.M, x, z, m) }; B.flows.set(id, f); }
    const N = B.N, c = at(N, B.M, u.x, u.z), cx = c % N.nx, cz = c / N.nx | 0; let best = 1e9, bx = x, bz = z;
    if (hyp(x - u.x, z - u.z) < 2.5) return [x - u.x, z - u.z];
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const i = cx + a, j = cz + b; if (i < 0 || j < 0 || i >= N.nx || j >= N.nz) continue; if (a && b && ((N.solid[cz * N.nx + i] | N.solid[j * N.nx + cx]) & m)) continue; const v = f.d[j * N.nx + i] + (a || b ? 0 : .6); if (v < best) { best = v; bx = -B.M.L + (i + .5) * CELL; bz = -B.M.W + (j + .5) * CELL; } }
    return [bx - u.x, bz - u.z];
  };

  // --- setting up
  S.tune = (id, ups = {}) => { const c = S.CLASSES[id]; return { hp: Math.round(c.hp * (1 + .08 * (ups.hp | 0))), dmg: 1 + .06 * (ups.dmg | 0), st: Math.round(c.st * (1 + .1 * (ups.st | 0))), cool: 1 - .05 * (ups.st | 0) }; };
  const dress = (B, u, id) => { u.cls = id; u.c = S.CLASSES[id] || S.BOSSES[id]; const t = u.me ? S.tune(id, B.ups[id]) : { hp: u.c.hp, dmg: 1, st: u.c.st, cool: 1 }; u.max = t.hp; u.mul = t.dmg; u.stMax = t.st; u.coolMul = t.cool; u.r = .45 * (u.c.size || 1) ** .8; u.size = u.c.size || 1; };
  S.start = (index, cls, champ, ups, seed = 1) => {
    const P = S.BATTLES[index], M = S.map(P.map), R = rng(seed), B = { P, index, M, N: grid(M), R, ups: ups || {}, mode: P.mode, t: 0, ev: [], units: [], shots: [], flows: new Map(), over: 0, side: P.attack === 1 ? [1, -1] : [-1, 1], tally: { kills: 0, dmg: 0, revives: 0, caps: 0, falls: 0, blocks: 0, parries: 0, champ: 0, bossdmg: 0 }, nextClass: cls, nextChamp: champ, score: [0, 0], lives: P.lives || 0, swing: 0 };
    const names = NAMES.slice().sort(() => R() - .5), kinds = ['thresher', 'forker', 'barndoor', 'stumper', 'slinger', 'thresher', 'mender', 'forker', 'barndoor', 'stumper', 'slinger', 'thresher'];
    for (let team = 0; team < 2; team++) for (let i = 0; i < P.n; i++) {
      const me = !team && !i, u = { id: B.units.length, team, me, name: me ? 'You' : names[B.units.length % names.length], champ: me ? champ : ['bonfire', 'gale', 'orchard'][(i + team) % 3], ai: me ? null : { t: R(), cd: 1, side: R() < .5 ? 1 : -1, goal: 0, gt: R() * 3, guard: 0, hold: 0, nerve: .8 + R() * .4 }, sk: 0, meter: me ? 20 : R() * 20, kills: 0, slot: i, hero: null };
      B.units.push(u); dress(B, u, me ? cls : kinds[(i + team * 2) % (index < 1 ? 4 : 12)]); u.inp = { mx: 0, mz: 0, yaw: 0, atk: false, guard: false, kick: false, dodge: false, skill: false, hero: false, use: false, run: false, ax: 0, ay: 0, az: 0 }; spawn(B, u, true);
    }
    B.me = B.units[0];
    if (P.mode === 'fields') { B.banners = M.spots.map(([x, z], i) => ({ i, x, z, r: 5.5, own: -1, p: 0, n: [0, 0] })); B.limit = 420; }
    if (P.mode === 'cart') { B.cart = { x: 0, z: M.path(0), v: 0, yaw: Math.PI / 2, n: [0, 0], end: 43 }; B.limit = 330; }
    if (P.mode === 'siege') { const D = 1 - P.attack; B.banners = [0, 2].map((k, i) => ({ i, x: M.spots[k][0], z: M.spots[k][1], r: 6, own: D, p: D ? -1 : 1, n: [0, 0] })); B.gate = { x: 17, z: 0, hp: 2800, max: 2800, open: true, hit: 0 }; B.stage = 0; B.limit = 170; }
    if (P.mode === 'boss') { const u = { id: B.units.length, team: 1, me: false, name: S.BOSSES[P.boss].name, champ: null, ai: { t: 0, cd: 3, side: 1, goal: 0, gt: 0, guard: 0, hold: 0, nerve: 1 }, sk: 7, meter: 0, kills: 0, slot: 0, hero: null, boss: true }; B.units.push(u); dress(B, u, P.boss); u.inp = { ...B.me.inp }; spawn(B, u, true); u.x = 14; u.z = 3; B.boss = u; B.limit = 420; }
    B.left = B.limit; return B;
  };
  const spawn = (B, u, first) => { const s = B.side[u.team], M = B.M; if (u.me) { u.champ = B.nextChamp; if (!first) dress(B, u, B.nextClass); } const k = u.slot; u.x = s * (M.L - 5 - (k % 3) * 2); u.z = (Math.floor(k / 3) - 1.5) * 2.4 + (B.R() - .5); u.y = M.ground(u.x, u.z); u.yaw = u.inp.yaw = s < 0 ? Math.PI / 2 : -Math.PI / 2; u.vx = u.vz = u.px = u.pz = 0; u.hp = u.max; u.stam = u.stMax; u.stWait = 0; u.state = 'free'; u.t = 0; u.atk = null; u.combo = 0; u.comboT = 0; u.guard = false; u.guardT = 0; u.safe = first ? 0 : 1.5; u.tough = 0; u.buf = 0; u.draw = 0; u.hop = 0; u.hero = null; u.heroT = 0; u.fix = 0; u.by = null; u.walk = 0; u.burn = 0; if (!first) B.ev.push({ k: 'spawn', u }); };
  S.up = u => u.state !== 'down' && u.state !== 'dead';
  const stats = u => u.hero ? S.CHAMPS[u.hero] : u.c; S.stats = stats;

  // --- touch: how close a weapon passes to a body
  const near = (a, b, c, d) => { // shortest gap between two lines, and where along the first it is
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2], wx = a[0] - c[0], wy = a[1] - c[1], wz = a[2] - c[2], A = ux * ux + uy * uy + uz * uz, E = vx * vx + vy * vy + vz * vz, F = vx * wx + vy * wy + vz * wz; let s = 0, t = 0; if (A < 1e-9) t = clamp(F / E, 0, 1); else { const c2 = ux * wx + uy * wy + uz * wz, b2 = ux * vx + uy * vy + uz * vz, den = A * E - b2 * b2; s = den > 1e-9 ? clamp((b2 * F - c2 * E) / den, 0, 1) : 0; t = (b2 * s + F) / E; if (t < 0) { t = 0; s = clamp(-c2 / A, 0, 1); } else if (t > 1) { t = 1; s = clamp((b2 - c2) / A, 0, 1); } }
    return [hyp(wx + ux * s - vx * t, wy + uy * s - vy * t, wz + uz * s - vz * t), s];
  };
  S.near = near;
  const body = t => { const q = t.size, top = t.state === 'dodge' ? .8 : t.state === 'stun' ? 1.5 : 1.62; return [[t.x, t.y + .28 * q, t.z], [t.x, t.y + top * q, t.z]]; }, girth = t => .33 * t.size ** .9;
  const place = (u, x, y, z) => { const c = Math.cos(u.yaw), s = Math.sin(u.yaw), q = u.size; return [u.x + (x * c + z * s) * q, u.y + y * q, u.z + (-x * s + z * c) * q]; };
  const line = (u, o, from = .12) => [place(u, o.x + o.dx * o.len * from, o.y + o.dy * o.len * from, o.z + o.dz * o.len * from), place(u, o.x + o.dx * o.len, o.y + o.dy * o.len, o.z + o.dz * o.len)];
  // Nothing solid between here and there.
  const openAir = (B, a, x, y, z) => { const n = Math.ceil(hyp(x - a.x, z - a.z) / .3); for (let i = 1; i < n; i++) if (S.blocked(B.M, lerp(a.x, x, i / n), y, lerp(a.z, z, i / n), 0, !B.gate || B.gate.open)) return false; return true; };

  // --- blows
  const stun = (B, u, s) => { if (u.boss && s < .9) return; if (u.state === 'grow' || !S.up(u)) return; u.state = 'stun'; u.t = 0; u.stun = s; u.guard = false; u.atk = null; u.draw = 0; };
  const gain = (B, u, v) => { if (u.boss || u.hero) return; u.meter = Math.min(100, u.meter + v * (u.me ? 1 : .6)); };
  const heal = (B, u, v) => { if (!S.up(u) || u.boss) return; const m = u.hero ? S.CHAMPS[u.hero].hp : u.max, a = Math.min(v, m - u.hp); if (a > 0) { u.hp += a; } };
  const hurt = (B, t, by, dmg, o) => {
    if (!S.up(t) || t.safe > 0 || t.state === 'grow' || B.over) return null; if (t.state === 'dodge' && t.t < .36) { B.ev.push({ k: 'dodged', u: t, by }); return null; }
    if (t.state === 'skill' && (t.skill === 'gust')) return null;
    const sx = o.x ?? by.x, sz = o.z ?? by.z, front = Math.abs(wrap(Math.atan2(sx - t.x, sz - t.z) - t.yaw)) < (t.cls === 'barndoor' && !t.hero ? 1.5 : 1.25), T = stats(t), hy = o.at ? o.at[1] : t.y + 1.2 * t.size, d = hyp(sx - t.x, sz - t.z) || 1, nx = (t.x - sx) / d, nz = (t.z - sz) / d;
    if ((t.guard || (t.state === 'skill' && t.skill === 'rush')) && front && !o.through) {
      const rush = t.state === 'skill';
      if (!rush && o.melee && t.guardT < .2) { stun(B, by, by.boss ? 1.3 : 1); t.stam = Math.min(t.stMax, t.stam + 20); gain(B, t, 6); if (t.me) { B.tally.parries++; B.tally.blocks++; } B.ev.push({ k: 'parry', u: t, by, x: o.at ? o.at[0] : (t.x + sx) / 2, y: hy, z: o.at ? o.at[2] : (t.z + sz) / 2 }); return 'parry'; }
      if (!rush) { t.stam -= dmg * (o.crush ? 3 : 1) * T.block * .95; t.stWait = .9; } t.px += nx * 2; t.pz += nz * 2; if (t.me) B.tally.blocks++;
      if (t.stam <= 0 && !rush) { t.stam = 0; stun(B, t, 1.25); B.ev.push({ k: 'break', u: t, by, x: t.x, y: hy, z: t.z }); if (!o.crush) return 'break'; } else { gain(B, t, 1.5); B.ev.push({ k: 'block', u: t, by, x: o.at ? o.at[0] : (t.x * 2 + sx) / 3, y: hy, z: o.at ? o.at[2] : (t.z * 2 + sz) / 3 }); return 'block'; }
    }
    let v = dmg * by.mul * (by.team ? lerp(.66, 1.04, B.P.foe) : 1) * (B.R() * .1 + .95); if (by.hero) v *= 1; if (t.state === 'stun') v *= 1.2; if (!front && o.melee) v *= 1.15; if (t.me && !by.boss) v *= .85; if (t.boss) v *= by.me ? 1 : .55; v = Math.min(v, t.hp); t.hp -= v; t.last = by; t.hitT = B.t; t.hurtA = wrap(Math.atan2(sx - t.x, sz - t.z) - t.yaw);
    gain(B, by, v * .2); gain(B, t, v * .07); if (by.me) { B.tally.dmg += v; if (t.boss) B.tally.bossdmg += v; }
    const heavy = o.heavy, big = t.hero || t.boss; if (!big) { const p = (o.push ?? (heavy ? 7 : 3)); t.px += nx * p; t.pz += nz * p; }
    B.ev.push({ k: 'hit', u: t, by, dmg: v, heavy, head: o.head, fire: o.fire, x: o.at ? o.at[0] : t.x, y: o.y ?? hy, z: o.at ? o.at[2] : t.z, nx, nz });
    if (t.hp <= .01) { fell(B, t, by); return 'kill'; }
    if (o.stun) { if (!t.hero) stun(B, t, o.stun); } else if (!big && t.tough <= B.t && !(t.c.tough && t.state === 'wind') && t.state !== 'skill') { t.tough = B.t + (t.me ? 1.1 : .75); stun(B, t, heavy ? .5 : .28); }
    return 'hit';
  };
  const fell = (B, t, by) => {
    if (t.hero) { t.hero = null; t.r = .45; t.size = 1; t.hp = t.max * .5; t.meter = 0; t.safe = .8; t.state = 'stun'; t.t = 0; t.stun = .7; t.hurtA = 0; B.ev.push({ k: 'shrink', u: t }); if (by.me) B.tally.champ++; gain(B, by, 20); return; }
    t.hp = 0; t.state = t.boss ? 'dead' : 'down'; t.t = 0; t.fix = 0; t.guard = false; t.atk = null; t.draw = 0; t.wait = t.me ? 4.5 : 5 + B.R() * 2.5; by.kills++; gain(B, by, 8); if (by.me) { B.tally.kills++; if (by.hero) B.tally.champ++; } if (t.me) B.tally.falls++; B.ev.push({ k: 'fell', u: t, by, x: t.x, y: t.y, z: t.z });
  };
  const revive = (B, u, by) => { u.state = 'free'; u.t = 0; u.hp = u.max * .55; u.safe = 1; u.stam = u.stMax * .7; u.fix = 0; gain(B, by, 12); if (by.me) B.tally.revives++; B.ev.push({ k: 'revive', u, by, x: u.x, y: u.y + 1, z: u.z }); };
  const foes = (B, u, f) => { for (const t of B.units) if (t.team !== u.team && S.up(t)) f(t); };
  const burst = (B, u, x, z, rad, dmg, o) => { let n = 0; foes(B, u, t => { if (hyp(t.x - x, t.z - z) < rad + t.r && Math.abs(t.y - B.M.ground(x, z)) < 3 && openAir(B, { x, z }, t.x, t.y + 1, t.z) && hurt(B, t, u, dmg, { x, z, ...o })) n++; }); const g = B.gate; if (g && !g.open && u.team === B.P.attack && hyp(g.x - x, clamp(z, -3.3, 3.3) - z) < rad + .6) smash(B, u, dmg); return n; };
  const smash = (B, u, dmg) => { const g = B.gate; g.hp -= dmg * u.mul * (u.team ? .8 : 1); g.hit = B.t; if (u.me) gain(B, u, dmg * .08); B.ev.push({ k: 'gate', x: g.x - .7, y: B.M.ground(g.x, 0) + 1.5, z: clamp(u.z, -3, 3) }); };
  const tilt = u => { const o = S.blade(u, .5, {}), hy = u.y + o.y * u.size, t = u.aimAt, d = t ? Math.max(.8, hyp(t.x - u.x, t.z - u.z) - .5 * u.size) : u.atk.reach, y = t ? t.y + (u.move === 'heavy' ? 1.25 : 1.1) * t.size : u.y + 1.1; u.pit = clamp(Math.atan2(y - hy, d), -.75, .6); };
  const begin = (B, u, a, name) => { u.state = 'wind'; u.t = 0; u.atk = a; u.move = name; u.hits = new Set(); u.guard = false; u.swing = ++B.swing; u.kind = a.kind || a.seq[u.combo % 3]; u.flip = u.combo % 2 ? -1 : 1; u.pit = 0; u.clang = false; let best = 9, to = null; foes(B, u, t => { const d = hyp(t.x - u.x, t.z - u.z), o = Math.abs(wrap(Math.atan2(t.x - u.x, t.z - u.z) - u.inp.yaw)); if (d < a.reach + 1.4 + t.r && o < .7 && d + o * 4 < best) { best = d + o * 4; to = t; } }); u.aimAt = to; tilt(u); };
  // The weapon's path is cut into small slices, so a fast blow cannot skip past anyone.
  const sweep = (B, u, slices, thick, hit) => { let was = null; for (const o of slices) { const now = line(u, o), mid = was && [[(was[0][0] + now[0][0]) / 2, (was[0][1] + now[0][1]) / 2, (was[0][2] + now[0][2]) / 2], [(was[1][0] + now[1][0]) / 2, (was[1][1] + now[1][1]) / 2, (was[1][2] + now[1][2]) / 2]]; for (const L of mid ? [mid, now] : [now]) foes(B, u, t => { if (hyp(t.x - u.x, t.z - u.z) > 9) return; const b = body(t), [d, k] = near(L[0], L[1], b[0], b[1]); if (d > girth(t) + thick + (u.me ? .1 : t.me ? -.05 : 0)) return; const x = lerp(L[0][0], L[1][0], k), y = lerp(L[0][1], L[1][1], k), z = lerp(L[0][2], L[1][2], k); if (!openAir(B, u, t.x, Math.max(y, t.y + .8), t.z)) return; hit(t, [lerp(x, t.x, .35), y, lerp(z, t.z, .35)]); }); was = now; } return was; };
  const zone = (t, y) => (y - t.y) / t.size > 1.5 ? 1.25 : (y - t.y) / t.size < .7 ? .85 : 1;
  const strike = (B, u) => {
    const a = u.atk, k = u.kind, f = clamp(u.t / a.h, 0, 1), f0 = clamp((u.t - S.DT) / a.h, 0, 1), cuts = []; for (let i = 0; i <= 3; i++) cuts.push(S.blade(u, lerp(f0, f, i / 3), {}));
    const last = sweep(B, u, cuts, (k === 'kick' ? .2 : k === 'bash' ? .3 : a.crush ? .3 : .12) * u.size ** .7, (t, c) => {
      if (u.hits.has(t.id) || u.state !== 'strike') return; u.hits.add(t.id);
      if (k === 'kick') { if (t.guard && !t.boss) { t.stam *= .5; stun(B, t, 1.15); B.ev.push({ k: 'break', u: t, by: u, x: c[0], y: c[1], z: c[2] }); } hurt(B, t, u, a.dmg, { melee: true, through: true, push: 9, at: c }); return; }
      const q = zone(t, c[1]), res = hurt(B, t, u, a.dmg * q * (u.move === 'light' && u.combo === 2 ? 1.25 : 1), { melee: true, heavy: u.move === 'heavy', crush: a.crush, stun: a.stun, at: c, head: q > 1 }); if (res === 'block' && u.move === 'light' && !u.hero && !u.boss) u.slowed = .18; });
    const g = B.gate, tip = last[1]; if (g && !g.open && u.team === B.P.attack && !u.hits.has('g') && u.x < g.x && Math.abs(tip[2]) < 3.8 && (tip[0] > g.x - .75 || last[0][0] > g.x - .75)) { u.hits.add('g'); smash(B, u, a.dmg); }
    else if (u.me && !u.clang && !u.hits.size && f > .25 && k !== 'kick' && S.blocked(B.M, tip[0], tip[1], tip[2], 0, !g || g.open)) { u.clang = true; B.ev.push({ k: 'clang', u, x: tip[0], y: tip[1], z: tip[2] }); }
  };
  const shoot = (B, u, k) => {
    const x = u.x + Math.sin(u.yaw) * .6, z = u.z + Math.cos(u.yaw) * .6, y = u.y + 1.45, v = k.v, dx = u.inp.ax - x, dz = u.inp.az - z, dy = u.inp.ay - y, d = Math.max(.5, hyp(dx, dz)), g = k.jar ? G : 9, q = v ** 4 - g * (g * d * d + 2 * dy * v * v), a = q > 0 ? Math.atan((v * v - Math.sqrt(q)) / (g * d)) : .7, h = Math.cos(a) * v; B.shots.push({ x, y, z, vx: dx / d * h, vy: Math.sin(a) * v, vz: dz / d * h, g, u, dmg: k.dmg, jar: k.jar, t: 0, id: ++B.swing }); B.ev.push({ k: k.jar ? 'throw' : 'shoot', u, x, y, z, pow: k.pow });
  };
  const useSkill = (B, u) => { const id = stats(u).skill; u.skill = id; u.sk = S.SKILLS[id][2] * (u.hero ? 1 : u.coolMul); u.state = 'skill'; u.t = 0; u.tick = 0; u.hits = new Set(); u.guard = false; u.draw = 0; u.did = false; u.dir = u.inp.yaw; B.ev.push({ k: 'skill', u, id }); };
  // the spinning attacks: where the weapon is at time t, or nothing before it starts
  S.whirl = (u, t, o = {}) => { const big = u.skill === 'bwhirl', q = big ? t - .8 : t - .12; if (q < 0 || (big && t > 2.7)) return null; const a = -q * (big ? 9 : 15.5); o.az = a; o.x = Math.sin(a) * .5; o.z = Math.cos(a) * .5; o.y = big ? .86 : 1.12; o.dy = big ? -.2 : -.04; o.dx = Math.sin(a); o.dz = Math.cos(a); o.len = S.stats(u).len; return o; };
  const spinCut = (B, u, gap, dmg, opt) => { if (!u.tick || !u.seen) { u.seen = new Map(); u.tick = 1; } const cuts = []; for (let i = 0; i <= 3; i++) { const o = S.whirl(u, u.t - S.DT * (1 - i / 3)); if (o) cuts.push(o); } if (cuts.length) sweep(B, u, cuts, .14 * u.size, (t, c) => { if (B.t - (u.seen.get(t.id) ?? -9) < gap) return; u.seen.set(t.id, B.t); hurt(B, t, u, dmg, { ...opt, at: c }); }); };
  const SK = {
    whirl: [1.15, (B, u) => spinCut(B, u, .3, 20, { push: 2 })],
    rush: [.75, (B, u) => { u.vx = Math.sin(u.dir) * 13; u.vz = Math.cos(u.dir) * 13; foes(B, u, t => { if (!u.hits.has(t.id) && hyp(t.x - u.x, t.z - u.z) < 1.5 + t.r) { u.hits.add(t.id); hurt(B, t, u, 24, { through: true, push: 12, stun: t.boss ? 0 : 1.1, heavy: true }); } }); }],
    vault: [.75, (B, u) => { const f = u.t / .55; u.hop = f < 1 ? Math.sin(f * Math.PI) * 2.4 : 0; if (f < 1) { u.vx = Math.sin(u.dir) * 13; u.vz = Math.cos(u.dir) * 13; } else { u.vx = u.vz = 0; if (!u.did) { u.did = true; B.ev.push({ k: 'slam', u, x: u.x, z: u.z, r: 3 }); burst(B, u, u.x, u.z, 3, 42, { heavy: true, push: 8 }); } } }],
    pound: [.95, (B, u) => { u.vx *= .8; u.vz *= .8; if (u.t > .5 && !u.did) { u.did = true; B.ev.push({ k: 'slam', u, x: u.x, z: u.z, r: 4.6 }); burst(B, u, u.x, u.z, 4.4, 38, { through: true, stun: 1.1, push: 6, heavy: true }); } }],
    jar: [.5, (B, u) => { if (u.t > .22 && !u.did) { u.did = true; shoot(B, u, { v: 19, dmg: 46, jar: true }); } }],
    stitch: [.8, (B, u) => { u.vx *= .8; u.vz *= .8; if (u.t > .35 && !u.did) { u.did = true; B.ev.push({ k: 'mend', u, x: u.x, z: u.z, r: 7 }); for (const t of B.units) if (t.team === u.team && hyp(t.x - u.x, t.z - u.z) < 7) { if (t.state === 'down') revive(B, t, u); else if (S.up(t)) heal(B, t, 50); } } }],
    flame: [.8, (B, u) => { u.vx *= .85; u.vz *= .85; if (u.t > .25 && u.t < .65) foes(B, u, t => { const d = hyp(t.x - u.x, t.z - u.z); if (!u.hits.has(t.id) && d < 9.5 * (u.t - .1) / .5 + t.r && Math.abs(wrap(Math.atan2(t.x - u.x, t.z - u.z) - u.yaw)) < .55 && openAir(B, u, t.x, t.y + 1, t.z)) { u.hits.add(t.id); hurt(B, t, u, 58, { through: true, fire: true, heavy: true }); } }); const g = B.gate; if (g && !g.open && !u.did && u.t > .4 && u.team === B.P.attack && g.x - u.x < 8 && g.x > u.x && Math.abs(u.z) < 5) { u.did = true; smash(B, u, 90); } }],
    gust: [.42, (B, u) => { u.vx = Math.sin(u.dir) * 25; u.vz = Math.cos(u.dir) * 25; foes(B, u, t => { if (!u.hits.has(t.id) && hyp(t.x - u.x, t.z - u.z) < 1.9 + t.r) { u.hits.add(t.id); hurt(B, t, u, 44, { through: true, push: 2 }); } }); }],
    roots: [.95, (B, u) => { u.vx *= .8; u.vz *= .8; if (u.t > .4 && !u.did) { u.did = true; B.ev.push({ k: 'roots', u, x: u.x, z: u.z, r: 6.5 }); burst(B, u, u.x, u.z, 6.5, 30, { through: true, stun: 1.4, push: 0 }); for (const t of B.units) if (t !== u && t.team === u.team && hyp(t.x - u.x, t.z - u.z) < 8) { if (t.state === 'down') revive(B, t, u); else heal(B, t, 40); } } }],
    bpound: [1.9, (B, u) => { u.vx = u.vz = 0; if (u.t > 1.05 && !u.did) { u.did = true; B.ev.push({ k: 'slam', u, x: u.x, z: u.z, r: 7.5 }); burst(B, u, u.x, u.z, 7, 46, { crush: true, push: 11, heavy: true }); } }],
    bwhirl: [3, (B, u) => { const on = u.t > .8 && u.t < 2.7; const s = on ? 4.6 : 0; u.vx = Math.sin(u.inp.yaw) * s; u.vz = Math.cos(u.inp.yaw) * s; if (on) spinCut(B, u, .45, 25, { crush: true, push: 6 }); }],
  };
  S.DT = 1 / 60;
  S.canHero = u => u.meter >= 100 && !u.hero && u.state !== 'grow' && S.up(u);

  // --- one fighter, one step
  const act = (B, u) => {
    const D = S.DT, i = u.inp, M = B.M, C = stats(u); u.t += D; u.sk = Math.max(0, u.sk - D); u.safe = Math.max(0, u.safe - D); u.hop = 0;
    if (u.state === 'dead' || u.state === 'down') {
      if (u.boss) return; u.vx = u.vz = 0;
      if (u.state === 'down') { if (u.fix > 0) u.fix = Math.max(0, u.fix - D * .3); const wait = u.me && B.quit; if (u.t > S.DOWN_TIME || wait || (B.mode === 'boss' && !u.team && B.lives <= 0 && u.t > S.DOWN_TIME)) { u.state = 'dead'; u.t = 0; if (u.me) B.quit = false; B.ev.push({ k: 'gone', u }); } }
      else if (u.t > u.wait) { if (B.mode === 'boss' && !u.team) { if (B.lives <= 0) return; B.lives--; } spawn(B, u); }
      return;
    }
    if (u.hero) { u.heroT -= D; if (u.heroT <= 0 && u.state !== 'skill') { u.hero = null; u.size = 1; u.r = .45; u.hp = Math.max(u.max * .6, 1); u.meter = 0; u.state = 'free'; u.atk = null; u.safe = .6; B.ev.push({ k: 'shrink', u }); } } else if (!u.boss) gain(B, u, D * .55);
    if (u.c.aura && !u.hero) for (const t of B.units) if (t.team === u.team && S.up(t) && hyp(t.x - u.x, t.z - u.z) < 6) heal(B, t, u.c.aura * D);
    if (i.atk && !u.pAtk) u.buf = .28; else u.buf = Math.max(0, u.buf - D); u.pAtk = i.atk; u.comboT = Math.max(0, u.comboT - D); if (!u.comboT && u.state === 'free') u.combo = 0;
    u.stWait = Math.max(0, u.stWait - D); if (!u.stWait) u.stam = Math.min(u.stMax, u.stam + (u.guard ? 9 : 26) * D);
    // a button pressed a moment too early still counts
    if (u.me) { const q = u.q || (u.q = {}); for (const k of ['kick', 'dodge', 'skill', 'hero']) { if (i[k]) q[k] = .32; else if (q[k] > 0) q[k] -= D; i[k] = q[k] > 0; } }
    const free = u.state === 'free', slinger = u.c.ranged && !u.hero;
    if (free) {
      if (i.hero && S.canHero(u)) { u.state = 'grow'; u.t = 0; u.hero = u.champ; u.heroT = S.HERO_TIME; u.hp = S.CHAMPS[u.champ].hp; u.size = S.CHAMPS[u.champ].size; u.r = .45 * u.size ** .8; u.meter = 0; u.sk = 0; u.guard = false; u.draw = 0; u.combo = 0; B.ev.push({ k: 'hero', u, x: u.x, z: u.z }); burst(B, u, u.x, u.z, 4, 12, { through: true, push: 14 }); }
      else if (i.skill && u.sk <= 0) useSkill(B, u);
      else if (i.dodge && u.stam >= 22) { u.stam -= 24; u.stWait = .6; u.state = 'dodge'; u.t = 0; u.guard = false; u.draw = 0; const l = hyp(i.mx, i.mz); u.dir = l > .2 ? u.inp.yaw + Math.atan2(-i.mx, i.mz) : u.inp.yaw + Math.PI; B.ev.push({ k: 'dodge', u }); }
      else if (i.kick) { u.combo = 0; begin(B, u, S.KICK, 'kick'); }
      else if (slinger && i.atk && !i.guard) { u.draw = Math.min(1, u.draw + D / .75); u.guard = false; }
      else if (slinger && u.draw > 0) { if (u.draw > .15) { shoot(B, u, { v: lerp(24, 46, u.draw), dmg: lerp(11, 36, u.draw ** 1.4), pow: u.draw }); u.state = 'recover'; u.atk = { r: .3, reach: 0 }; u.kind = 'shoot'; u.t = 0; } u.draw = 0; }
      else if (!slinger && u.buf > 0) { u.buf = 0; begin(B, u, C.L, 'light'); }
      else { const g = i.guard && u.stam > 4; if (g && !u.guard) u.guardT = u.regrip > B.t ? .3 : 0; if (!g && u.guard) u.regrip = B.t + .35; u.guard = g; if (g) u.guardT += D; }
      if (u.me && u.state !== 'free') u.q = {};
    } else if (u.state === 'wind') { if (i.guard && u.move !== 'kick' && u.t < u.atk.w * .5 && !i.atk) { u.state = 'free'; u.atk = null; } else if (u.t >= u.atk.w) { if (u.move === 'light' && i.atk && !u.boss) { u.atk = C.H; u.move = 'heavy'; u.kind = C.H.kind; u.flip = 1; tilt(u); u.t = .1; } else { u.state = 'strike'; u.t = 0; if (u.atk.lunge) { const l = u.atk.lunge; u.px += Math.sin(u.yaw) * l; u.pz += Math.cos(u.yaw) * l; } B.ev.push({ k: 'swing', u, heavy: u.move === 'heavy', kind: u.kind }); } } }
    else if (u.state === 'strike') { strike(B, u); if (u.state === 'strike' && u.t >= u.atk.h) { u.state = 'recover'; u.t = -(u.slowed || 0); u.slowed = 0; } }
    else if (u.state === 'recover') { const chain = u.move === 'light' && u.buf > 0 && u.combo < 2 && !slinger; if (u.t >= u.atk.r * (chain ? .45 : 1)) { u.state = 'free'; u.t = 0; u.atk = null; if (u.move === 'light') { u.combo = (u.combo + 1) % 3; u.comboT = .5; } } }
    else if (u.state === 'stun') { if (u.t >= u.stun) { u.state = 'free'; u.t = 0; } }
    else if (u.state === 'dodge') { if (u.t > .5) { u.state = 'free'; u.t = 0; } }
    else if (u.state === 'grow') { if (u.t > 1.1) { u.state = 'free'; u.t = 0; } }
    else if (u.state === 'skill') { const k = SK[u.skill]; k[1](B, u); if (u.state === 'skill' && u.t >= k[0]) { u.state = 'free'; u.t = 0; } }
    // helping a fallen friend
    if (i.use && u.state === 'free') { let f = null, bd = 2.3; for (const t of B.units) if (t.team === u.team && t.state === 'down') { const d = hyp(t.x - u.x, t.z - u.z); if (d < bd) { bd = d; f = t; } } u.fixing = f; if (f) { f.fix += D * (u.c.aura ? 1.1 : .6) + D * .3; if (f.fix >= 1) revive(B, f, u); } } else u.fixing = null;
    // turning and moving
    let want = i.yaw, rate = 13; if (u.state === 'wind' || u.state === 'strike') { if (u.aimAt && S.up(u.aimAt)) want = Math.atan2(u.aimAt.x - u.x, u.aimAt.z - u.z); if (u.state === 'wind' && u.aimAt) tilt(u); rate = u.boss ? (u.state === 'wind' ? 1.6 : 0) : u.state === 'wind' ? 8 : 2.5; } else if (u.state === 'stun' || u.state === 'grow') rate = 0; else if (u.state === 'dodge') rate = 4; else if (u.boss) rate = 2.4; else if (!u.me) rate = 8;
    u.yaw = wrap(u.yaw + clamp(wrap(want - u.yaw), -rate * D, rate * D));
    const scripted = u.state === 'skill' && u.skill !== 'whirl' && u.skill !== 'jar';
    if (!scripted) {
      let sp = C.sp * (B.M.wet(u.x, u.z) ? .6 : 1); const l = hyp(i.mx, i.mz), run = i.run && i.mz > .3 && u.stam > 1 && free && !u.guard && !u.draw; if (run && l > .3) { sp *= 1.38; u.stam -= D * 7; u.stWait = Math.max(u.stWait, .25); } u.running = run && l > .3;
      if (u.guard) sp *= .52; if (u.draw) sp *= .55; if (u.fixing) sp *= .15; if (u.state === 'wind') sp *= .6; if (u.state === 'strike' || u.state === 'recover') sp *= .4; if (u.state === 'stun' || u.state === 'grow') sp = 0; if (i.mz < 0 && free) sp *= .8;
      let mx = 0, mz = 0; if (l > .08) { const k = sp * Math.min(1, l) / l, s = Math.sin(i.yaw), c = Math.cos(i.yaw); mx = (-c * i.mx + s * i.mz) * k; mz = (s * i.mx + c * i.mz) * k; } if (u.state === 'dodge') { const k = u.t < .38 ? 10.5 : 3; mx = Math.sin(u.dir) * k; mz = Math.cos(u.dir) * k; }
      const e = 1 - Math.exp(-D * (u.state === 'dodge' ? 30 : 13)); u.vx += (mx - u.vx) * e; u.vz += (mz - u.vz) * e;
    }
    u.px *= .88; u.pz *= .88; u.x += (u.vx + u.px) * D; u.z += (u.vz + u.pz) * D; u.speed = hyp(u.vx, u.vz);
    if (!Number.isFinite(u.x + u.z)) { u.x = u.z = u.px = u.pz = u.vx = u.vz = 0; }
    fit(B, u); u.y = M.ground(u.x, u.z) + u.hop;
  };
  const fit = (B, u) => { const M = B.M; for (const o of M.solids) { if (o.gate && (B.gate.open || u.team !== B.P.attack)) continue; const p = push(o, u.x, u.z, u.r * .85); if (p) { u.x += p[0]; u.z += p[1]; } } if (B.cart) { const c = B.cart, p = push({ x: c.x, z: c.z, r: 1.5 }, u.x, u.z, u.r); if (p) { u.x += p[0]; u.z += p[1]; } } u.x = clamp(u.x, -M.L + .6, M.L - .6); u.z = clamp(u.z, -M.W + .6, M.W - .6); };

  // --- bots
  const brain = (B, u) => {
    const D = S.DT, a = u.ai, i = u.inp, C = stats(u), sharp = u.team ? B.P.foe : clamp(.28 + B.P.foe * .38, .28, .6); i.kick = i.dodge = i.skill = i.hero = i.use = i.run = false; if (!S.up(u)) { i.mx = i.mz = 0; i.atk = i.guard = false; a.tg = null; return; }
    a.t -= D; a.cd -= D; a.gt -= D; a.guard -= D; a.hold -= D; if (a.react > 0) a.react -= D;
    const ranged = u.c.ranged && !u.hero, reach = C.L.reach;
    if (a.t <= 0) {
      a.t = .16 + B.R() * .12; let best = 1e9, tg = null; const far = ranged ? 27 : u.boss ? 60 : 12;
      foes(B, u, t => { const d = hyp(t.x - u.x, t.z - u.z); if (d > far) return; let v = d + (t === a.tg ? -2 : 0) + (t.crowd || 0) * (t.boss ? .2 : 1.8) + (t.safe > 0 ? 6 : 0) + (t.hero ? 1 : 0) + (t.boss && d < 18 ? -5 : 0); if (v < best && (d < 2.5 || sight(B, u, t, u.team))) { best = v; tg = t; } }); a.tg = tg;
      a.fix = null; if (!u.boss && !u.hero) { let fd = u.c.aura ? 14 : 7; for (const t of B.units) if (t.team === u.team && t.state === 'down' && t.t < 7) { const d = hyp(t.x - u.x, t.z - u.z); if (d < fd && (!t.helper || t.helper === u || !S.up(t.helper) || t.helper.ai?.fix !== t)) { fd = d; a.fix = t; } } if (a.fix) { a.fix.helper = u; if (tg && hyp(tg.x - u.x, tg.z - u.z) < 4.5) a.fix = null; } }
      if (B.R() < .12) a.side = -a.side;
    }
    if (a.gt <= 0) { a.gt = 3.5 + B.R() * 3; a.goal = pick(B, u); }
    let mx = 0, mz = 0, yaw = i.yaw; const go = (dx, dz, s = 1) => { const l = hyp(dx, dz) || 1; mx = dx / l * s; mz = dz / l * s; }; i.guard = false; let atk = false; const tg = a.tg;
    if (a.fix && a.fix.state === 'down') { const d = hyp(a.fix.x - u.x, a.fix.z - u.z); yaw = Math.atan2(a.fix.x - u.x, a.fix.z - u.z); if (d > 1.7) { if (sight(B, u, a.fix, u.team)) go(a.fix.x - u.x, a.fix.z - u.z); else go(...steer(B, u, 'f' + a.fix.id, a.fix.x, a.fix.z)); i.run = d > 5; } else i.use = true; }
    else if (tg && S.up(tg)) {
      const dx = tg.x - u.x, dz = tg.z - u.z, d = hyp(dx, dz) - tg.r, dir = Math.atan2(dx, dz); yaw = dir; const pace = tg.me && !u.boss ? lerp(1.7, 1, B.P.foe) * ((tg.crowd || 0) > 2 ? 2 : 1) : 1;
      if (ranged) {
        if (d < 6) go(-dx, -dz); else if (d > 20) go(...steer(B, u, 'g' + a.goal, ...goalAt(B, u, a.goal))); else go(-dz * a.side, dx * a.side, .4);
        const lead = d / 36, err = (1 - sharp) * .9 + .25; if (!a.err || B.R() < .03) a.err = [(B.R() - .5) * err * 2, (B.R() - .5) * err, (B.R() - .5) * err * 2]; i.ax = tg.x + tg.vx * lead + a.err[0]; i.ay = tg.y + 1.15 * tg.size + a.err[1]; i.az = tg.z + tg.vz * lead + a.err[2];
        if (a.cd <= 0 && u.state === 'free') { atk = u.draw < a.pull; if (!atk) { a.cd = lerp(1.7, .7, sharp) * pace * (.8 + B.R() * .5); a.pull = .7 + B.R() * .3; } } a.pull = a.pull || .8; if (d < 2 && a.cd < .8 && B.R() < .04) i.kick = true; if (u.sk <= 0 && d > 6 && d < 18 && B.R() < .02) i.skill = true;
      } else {
        const near = reach * .82; if (d > near + (a.cd > .5 ? .5 : 0)) { const crowded = (tg.crowd || 0) > 3 && !tg.boss && d < near + 2.5; go(dx, dz, crowded ? .2 : 1); i.run = d > 6; } else if (d < near * .55) go(-dx, -dz, .7); if (d < near + 2) { mx += -dz / (d + .5) * a.side * .38; mz += dx / (d + .5) * a.side * .38; }
        // see a blow coming
        if ((tg.state === 'wind' || (tg.state === 'skill' && tg.boss)) && d < (tg.atk ? tg.atk.reach : 7) + 1.2 && a.seen !== tg.swing + (tg.state === 'skill' ? .5 : 0) && Math.abs(wrap(Math.atan2(-dx, -dz) - tg.yaw)) < 1) { a.seen = tg.swing + (tg.state === 'skill' ? .5 : 0); const q = B.R() / a.nerve; a.plan = tg.boss ? (q < .55 ? 'dodge' : null) : tg.move === 'heavy' && q < sharp * .55 ? 'dodge' : q < .12 + sharp * .62 ? 'guard' : null; a.react = tg.boss ? .35 + B.R() * .2 : lerp(.24, .1, sharp) + B.R() * .1; }
        if (a.plan && a.react <= 0) { if (a.plan === 'dodge') { i.dodge = true; const s = a.side; mx = -dz * s; mz = dx * s; } else a.guard = .4 + B.R() * .5; a.plan = null; }
        if (a.guard > 0 && !u.boss) i.guard = true;
        if (a.hold > 0) atk = true; else if (a.cd <= 0 && d < reach * .96 && u.state === 'free' && !i.guard && tg.safe <= 0) {
          a.cd = lerp(1.55, .55, sharp) * pace * (.7 + B.R() * .7); if (u.boss) a.cd = lerp(1.5, .9, B.P.foe);
          if (tg.guard && tg.guardT > .35 && d < 1.15 && B.R() < .25 + sharp * .4 && !u.boss) i.kick = true; else if (u.boss) { if (B.R() < .4) { begin(B, u, C.H, 'heavy'); } else atk = true; } else { atk = true; if (B.R() < (tg.guard || tg.state === 'stun' ? .5 : .2)) a.hold = .5; else if (B.R() < .3 + sharp * .4) a.more = 2; }
        } else if (a.more && u.state === 'recover' && d < reach) { a.more--; atk = !u.pAtk; }
        if (u.sk <= 0 && !i.guard && d < (u.boss ? 6 : { rush: 7, vault: 7.5, flame: 7, gust: 9 }[C.skill] || 2.8)) { if (C.skill === 'stitch') { let n = 0; for (const t of B.units) if (t.team === u.team && hyp(t.x - u.x, t.z - u.z) < 7 && (t.state === 'down' || (S.up(t) && t.hp < t.max * .6))) n++; i.skill = n > 1; } else i.skill = B.R() < (u.boss ? .02 : .012 + sharp * .02); }
      }
      if (u.meter >= 100 && d < 9 && !B.units.some(t => t.team === u.team && t !== u && t.hero && !t.me)) i.hero = B.R() < .02;
    } else {
      const [x, z] = goalAt(B, u, a.goal), d = hyp(x - u.x, z - u.z), stay = B.gate && B.stage === 1 && u.team === B.P.attack ? 1.4 : 3.2 + u.id % 3 * .6; if (d > stay) { const [sx, sz] = steer(B, u, 'g' + a.goal, x, z); go(sx, sz); yaw = Math.atan2(sx, sz); i.run = u.stam > 30 && d > 8; } else { yaw = i.yaw + Math.sin(B.t * .6 + u.id) * .012; if (B.gate && B.stage === 1 && u.team === B.P.attack) { yaw = Math.PI / 2; if (ranged) { i.kick = a.cd <= 0; if (i.kick) a.cd = 1; } else if (a.cd <= 0) { atk = true; a.cd = .8 + B.R() * .5; } } }
    }
    // keep a little space between friends
    for (const t of B.units) if (t !== u && t.team === u.team && S.up(t)) { const dx = u.x - t.x, dz = u.z - t.z, d = hyp(dx, dz); if (d < 1.5 && d > .01) { mx += dx / d * (1.5 - d) * .6; mz += dz / d * (1.5 - d) * .6; } }
    i.yaw = wrap(yaw); const s = Math.sin(i.yaw), c = Math.cos(i.yaw), l = Math.max(1, hyp(mx, mz)); i.mx = (-c * mx + s * mz) / l; i.mz = (s * mx + c * mz) / l; i.atk = atk;
  };
  const pick = (B, u) => { if (B.mode !== 'fields') return 0; let best = 1e9, g = 0; for (const b of B.banners) { let v = hyp(b.x - u.x, b.z - u.z) * .7 + B.R() * 14 + (b.own === u.team ? (b.n[1 - u.team] ? 2 : 34) : 0); for (const t of B.units) if (t.team === u.team && t !== u && t.ai && t.ai.goal === b.i && S.up(t)) v += 50 / B.P.n; if (v < best) { best = v; g = b.i; } } return g; };
  const goalAt = (B, u, g) => { if (B.mode === 'fields') return [B.banners[g].x, B.banners[g].z]; if (B.cart) return [B.cart.x, B.cart.z]; if (B.mode === 'boss') return u.team ? (u.boss ? [B.me.x, B.me.z] : [B.boss.x - 3, B.boss.z]) : [B.boss.x, B.boss.z]; if (B.stage === 1) { const at = u.team === B.P.attack; return [at ? B.gate.x - 2.1 : B.gate.x + 5, clamp(u.z * .5, -2.4, 2.4)]; } const b = B.banners[B.stage ? 1 : 0]; return [b.x, b.z]; };

  // --- the goal of each kind of battle
  const banner = (B, b, only) => {
    b.n = [0, 0]; for (const u of B.units) if (S.up(u) && hyp(u.x - b.x, u.z - b.z) < b.r) b.n[u.team]++; const net = clamp(b.n[0] - b.n[1], -3, 3); if (!net) return; const old = b.p, D = S.DT; let v = Math.sign(net) * (.055 + .035 * Math.abs(net)) * D * (B.mode === 'siege' ? .62 : 1.2); b.p = clamp(b.p + v, -1, 1);
    const to = b.p >= 1 ? 0 : b.p <= -1 ? 1 : -1; if (b.own >= 0 && !only && Math.sign(b.p) !== (b.own ? -1 : 1)) { B.ev.push({ k: 'lost', b, team: b.own }); b.own = -1; }
    if (to >= 0 && b.own !== to) { b.own = to; for (const u of B.units) if (u.team === to && S.up(u) && hyp(u.x - b.x, u.z - b.z) < b.r) { gain(B, u, 10); if (u.me) B.tally.caps++; } B.ev.push({ k: 'took', b, team: to }); }
  };
  const end = (B, team, why) => { if (B.over) return; B.over = 1; B.win = team === 0; B.why = why; B.ev.push({ k: 'end' }); };
  const rules = B => {
    const D = S.DT; B.left = Math.max(0, B.left - D);
    if (B.mode === 'fields') { for (const b of B.banners) { banner(B, b); if (b.own >= 0) B.score[b.own] += D * .55; } for (const t of [0, 1]) if (B.score[t] >= B.P.need) end(B, t); if (!B.left) end(B, B.score[0] >= B.score[1] ? 0 : 1, 'time'); }
    if (B.cart) { const c = B.cart; c.n = [0, 0]; for (const u of B.units) if (S.up(u) && hyp(u.x - c.x, u.z - c.z) < 5) c.n[u.team]++; const net = clamp(c.n[0] - c.n[1], -4, 4), v = net ? Math.sign(net) * (.3 + .15 * Math.abs(net)) : 0; c.v += (v - c.v) * D * 2; const nx = clamp(c.x + c.v * D, -c.end, c.end), nz = B.M.path(nx); if (Math.abs(nx - c.x) > 1e-5) c.yaw = Math.atan2(Math.abs(nx - c.x), (nz - c.z) * Math.sign(nx - c.x)); c.x = nx; c.z = nz; if (c.x >= c.end - .01) end(B, 0); if (c.x <= -c.end + .01) end(B, 1); if (!B.left && !(net && Math.sign(net) !== Math.sign(c.x))) end(B, c.x >= 0 ? 0 : 1, 'time'); }
    if (B.mode === 'siege') {
      const A = B.P.attack, D1 = 1 - A;
      if (B.stage === 0) { banner(B, B.banners[0], true); if (B.banners[0].own === A) { B.stage = 1; B.gate.open = false; B.left += 110; B.flows.clear(); B.ev.push({ k: 'stage', n: 1 }); for (const u of B.units) if (u.ai) u.ai.tg = null; } }
      else if (B.stage === 1) { if (B.gate.hp <= 0) { B.gate.open = true; B.stage = 2; B.left += 110; B.flows.clear(); B.ev.push({ k: 'stage', n: 2 }); } }
      else { banner(B, B.banners[1], true); if (B.banners[1].own === A) end(B, A); }
      const b = B.banners[B.stage ? 1 : 0]; if (!B.left && !(B.stage !== 1 && b.n[A] > 0)) end(B, D1, 'time');
    }
    if (B.mode === 'boss') { if (!S.up(B.boss)) end(B, 0); else if (!B.left) end(B, 1, 'time'); else if (B.lives <= 0 && !B.units.some(u => !u.team && S.up(u))) end(B, 1, 'lives'); }
  };
  S.step = B => {
    const D = S.DT; B.t += D; for (const u of B.units) u.crowd = 0; for (const u of B.units) if (u.ai && u.ai.tg && S.up(u) && hyp(u.ai.tg.x - u.x, u.ai.tg.z - u.z) < 7) u.ai.tg.crowd++;
    for (const u of B.units) { if (u.ai) brain(B, u); act(B, u); }
    for (let a = 0; a < B.units.length; a++) { const u = B.units[a]; if (!S.up(u)) continue; for (let b = a + 1; b < B.units.length; b++) { const t = B.units[b]; if (!S.up(t) || u.state === 'dodge' || t.state === 'dodge' || (u.state === 'skill' && u.skill === 'gust') || (t.state === 'skill' && t.skill === 'gust')) continue; const dx = t.x - u.x, dz = t.z - u.z, d = hyp(dx, dz), r = (u.r + t.r) * .95; if (d < r && d > .001) { const k = (r - d) * .5, w = u.size / (u.size + t.size) * 2; u.x -= dx / d * k * (2 - w); u.z -= dz / d * k * (2 - w); t.x += dx / d * k * w; t.z += dz / d * k * w; } } }
    B.shots = B.shots.filter(s => {
      s.t += D; const n = 2; for (let j = 0; j < n; j++) { const a = [s.x, s.y, s.z]; s.vy -= s.g * D / n; s.x += s.vx * D / n; s.y += s.vy * D / n; s.z += s.vz * D / n; let hit = null, first = 2; const b = [s.x, s.y, s.z]; for (const t of B.units) if (t.team !== s.u.team && S.up(t) && hyp(t.x - s.x, t.z - s.z) < 4) { const q = body(t), [d, k] = near(a, b, q[0], [q[1][0], q[1][1] + .1 * t.size, q[1][2]]); if (d < girth(t) + (s.jar ? .2 : .05) + (s.u.me ? .08 : 0) && k < first) { first = k; hit = t; } } if (hit) { s.x = lerp(a[0], b[0], first); s.y = lerp(a[1], b[1], first); s.z = lerp(a[2], b[2], first); } const wall = !hit && S.blocked(B.M, s.x, s.y, s.z, .05, !B.gate || B.gate.open), low = s.y < B.M.ground(s.x, s.z);
        if (hit && !s.jar) { const head = s.y > hit.y + 1.5 * hit.size; hurt(B, hit, s.u, s.dmg * (head ? 1.5 : 1), { x: s.x - s.vx, z: s.z - s.vz, y: s.y, at: [s.x, s.y, s.z], head, push: 2 }); return false; }
        if (hit || wall || low) { if (s.jar) { B.ev.push({ k: 'burst', x: s.x, y: Math.max(s.y, B.M.ground(s.x, s.z)), z: s.z, u: s.u }); burst(B, s.u, s.x, s.z, 3.6, s.dmg, { push: 8, heavy: true, fire: false }); } else B.ev.push({ k: 'thud', x: s.x, y: s.y, z: s.z }); return false; } }
      return s.t < 5;
    });
    if (!B.over) rules(B); else B.over += D;
  };
  S.goalNow = B => { const [k, n] = B.P.goal; return [Math.min(n, Math.floor(B.tally[k])), n]; };
  S.stars = B => { const [v, n] = S.goalNow(B); return (B.win ? 1 : 0) | (B.tally.falls <= B.P.falls && B.win ? 2 : 0) | (v >= n ? 4 : 0); };
  if (typeof module !== 'undefined') module.exports = Sim;
}
