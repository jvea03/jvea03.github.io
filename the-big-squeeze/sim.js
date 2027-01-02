// The rules of The Big Squeeze: the yard you build and work, and the hideouts you raid. No drawing here, so tools/check.js can play it.
const SIM = (() => {
  const hyp = Math.hypot, clamp = (n, a, b) => Math.max(a, Math.min(b, n)), pick = a => a[Math.floor(Math.random() * a.length)];
  // ---------- the yard ----------
  const YARD = { w: 1240, h: 900, walk: 735 };
  // Ten back lots for making, five front lots on the sidewalk for selling.
  const LOTS = Array.from({ length: 15 }, (_, i) => ({ x: 180 + (i % 5) * 220, y: [190, 390, 610][Math.floor(i / 5)], front: i > 9 }));
  const BUILD = {
    tree: { name: 'Lemon tree', say: 'Grows lemons to pick.', cost: 40, up: 60, grow: 2 },
    press: { name: 'Lemon press', say: 'Turns lemons into lemonade while someone works it.', cost: 120, up: 80, grow: 2.3 },
    shack: { name: 'Sugar shack', say: 'Every cup sells for 20% more per level.', cost: 400, up: 400, grow: 2.6 },
    ad: { name: 'Billboard', say: 'Customers show up 30% faster per level.', cost: 200, up: 220, grow: 2.6 },
    stand: { name: 'Lemonade stand', say: 'Sells cups while someone works the counter.', cost: 250, up: 100, grow: 2.6 },
  };
  const BONUS = new Set(['shack', 'ad']);   // help the whole yard, and nobody has to work them
  const MAXB = 12, SPEC = {
    tree: l => ({ every: 1.9 / 1.22 ** (l - 1), cap: 6 + l * 2 }),
    press: l => ({ every: .9 / 1.22 ** (l - 1), cap: 8 + l * 4 }),
    stand: l => ({ every: .9 / 1.2 ** (l - 1), cap: 10 + l * 5 }),
    shack: l => ({ plus: .2 * l }), ad: l => ({ plus: .3 * l }),
  };
  // ---------- people ----------
  const JOBS = { pick: 'Pick lemons', press: 'Work a press', carry: 'Carry cups', sell: 'Sell cups' };
  const CREW = [
    { id: 'rocco', name: 'Rocco', kind: 'Raccoon', job: 'pick', gun: 'pistol', cost: 40 },
    { id: 'gus', name: 'Gus', kind: 'Goose', job: 'press', gun: 'pump', cost: 90 },
    { id: 'paulie', name: 'Paulie', kind: 'Pigeon', job: 'carry', gun: 'pistol', cost: 180 },
    { id: 'cleo', name: 'Cleo', kind: 'Cat', job: 'sell', gun: 'hose', cost: 350 },
    { id: 'bruno', name: 'Bruno', kind: 'Bulldog', job: 'press', gun: 'pump', cost: 2500 },
    { id: 'frankie', name: 'Frankie', kind: 'Ferret', job: 'carry', gun: 'hose', cost: 12e3 },
    { id: 'olive', name: 'Olive', kind: 'Owl', job: 'sell', gun: 'balloon', cost: 4e4 },
    { id: 'al', name: 'Al', kind: 'Alligator', job: 'pick', gun: 'balloon', cost: 12e4 },
  ];
  // ---------- upgrades: `now` says what a level gives you ----------
  const pc = n => Math.round(n * 100) + '%', off = (r, l) => pc(1 - r ** l), up = (r, l) => pc(r ** l - 1);
  const GROUPS = { yard: 'For the yard', crew: 'For your crew', raid: 'For raids', special: 'For specials' };
  const GEAR = {
    recipe: { in: 'yard', name: 'Recipe', say: 'Every cup sells for 30% more.', cost: 90, grow: 1.85, max: 20 },
    bag: { in: 'yard', name: 'Bigger bag', say: 'Carry 2 more at a time.', cost: 50, grow: 2, max: 12, now: l => `You carry ${4 + 2 * l}` },
    hands: { in: 'yard', name: 'Quick hands', say: 'You pick, press and sell 20% faster.', cost: 60, grow: 2, max: 12, now: l => `${up(1.2, l)} faster` },
    shoes: { in: 'yard', name: 'Sharp shoes', say: 'You move 6% faster, in raids too.', cost: 80, grow: 2.2, max: 8, now: l => `${up(1.06, l)} faster` },
    soil: { in: 'yard', name: 'Rich soil', say: 'Every tree grows lemons 12% faster.', cost: 150, grow: 2.1, max: 10, now: l => `${up(1.12, l)} faster` },
    double: { in: 'yard', name: 'Double squeeze', say: 'A lemon sometimes makes two cups.', cost: 260, grow: 2.3, max: 8, now: l => `${pc(.07 * l)} of the time` },
    tips: { in: 'yard', name: 'Tip jar', say: 'Some customers pay triple.', cost: 300, grow: 2.3, max: 8, now: l => `${pc(.05 * l)} of customers` },
    kicks: { in: 'crew', name: 'Crew sneakers', say: 'Your whole crew walks 7% faster.', cost: 220, grow: 2.2, max: 8, now: l => `${up(1.07, l)} faster` },
    packs: { in: 'crew', name: 'Crew backpacks', say: 'Everyone carries 1 more.', cost: 260, grow: 2.3, max: 10, now: l => `${l} more each` },
    pep: { in: 'crew', name: 'Pep talks', say: 'Your whole crew works 10% faster.', cost: 320, grow: 2.2, max: 10, now: l => `${up(1.1, l)} faster` },
    night: { in: 'crew', name: 'Night shift', say: 'The crew earns more while you are away.', cost: 900, grow: 3.2, max: 5, now: l => `${pc(.5 + .1 * l)} of normal pay while you are away` },
    power: { in: 'raid', name: 'Lemon power', say: 'All your weapons hit 22% harder.', cost: 90, grow: 1.75, max: 30, now: l => `${up(1.22, l)} harder` },
    vest: { in: 'raid', name: 'Raincoat', say: 'You can take 18% more before you are soaked out.', cost: 80, grow: 1.75, max: 30, now: l => `${up(1.18, l)} more` },
    rapid: { in: 'raid', name: 'Fast trigger', say: 'You shoot 7% faster.', cost: 240, grow: 2.3, max: 8, now: l => `${up(1.07, l)} faster` },
    nozzle: { in: 'raid', name: 'Long barrel', say: 'Your shots fly 8% farther.', cost: 180, grow: 2.4, max: 6, now: l => `${up(1.08, l)} farther` },
    roll: { in: 'raid', name: 'Slick soles', say: 'You can roll again 10% sooner.', cost: 160, grow: 2.4, max: 6, now: l => `${off(.9, l)} sooner` },
    towel: { in: 'raid', name: 'Fresh towels', say: 'You and your crew dry off a little before each new wave.', cost: 200, grow: 2.4, max: 6, now: l => `${pc(.06 * l)} back each wave` },
    coats: { in: 'raid', name: 'Crew raincoats', say: 'Your crew can take 12% more on raids.', cost: 220, grow: 2, max: 12, now: l => `${up(1.12, l)} more` },
    sacks: { in: 'raid', name: 'Loot sacks', say: 'You take 10% more cash from every raid.', cost: 300, grow: 2.3, max: 10, now: l => `${pc(.1 * l)} more` },
  };
  Object.assign(GEAR, {
    bang: { in: 'special', name: 'Extra kick', say: 'Specials hit 20% harder.', cost: 200, grow: 2, max: 12, now: l => `${up(1.2, l)} harder` },
    wide: { in: 'special', name: 'Bigger splash', say: 'Specials reach 8% farther around.', cost: 240, grow: 2.3, max: 6, now: l => `${up(1.08, l)} wider` },
    quick: { in: 'special', name: 'Quick refill', say: 'Specials come back 9% sooner.', cost: 260, grow: 2.2, max: 8, now: l => `${off(.91, l)} sooner` },
    pouch: { in: 'special', name: 'Deep pockets', say: 'Hold one more special at a time.', cost: 1500, grow: 7, max: 3, now: l => `You hold ${1 + l}` },
  });
  // The second attack. Each one refills on its own, `cool` seconds apiece.
  const SPECIALS = {
    bomb: { name: 'Lemon bomb', say: 'Throw it. Everyone near it goes flying.', cost: 0, dmg: 70, r: 125, cool: 7, push: 560 },
    bat: { name: 'Slugger', say: 'Swing right round. Knocks back enemies and their shots.', cost: 900, dmg: 55, r: 130, cool: 4.5, push: 760 },
    sauce: { name: 'Hot sauce', say: 'Leaves a burning puddle for 4 seconds.', cost: 6000, dmg: 34, r: 105, cool: 9, burn: 4 },
  };
  const GUNS = {
    pistol: { name: 'Snub-nose', say: 'Small, straight and dependable.', cost: 0, dmg: 15, every: .27, n: 1, spread: .03, speed: 680, range: 620 },
    pump: { name: 'Sawed-off', say: 'Six shots at once. Get close.', cost: 600, dmg: 10, every: .72, n: 6, spread: .5, speed: 640, range: 330 },
    hose: { name: 'Tommy gun', say: 'Never stops. Barely aims.', cost: 5000, dmg: 8, every: .085, n: 1, spread: .2, speed: 640, range: 480 },
    balloon: { name: 'Violin case', say: 'Not a violin. Splashes everyone nearby.', cost: 25e3, dmg: 52, every: .8, n: 1, spread: .02, speed: 480, range: 560, blast: 95 },
  };
  const BLOCKS = ['Little Italy', 'The Boardwalk', 'Uptown', 'Soda Row'];
  const HIDEOUTS = [
    ['buns', 'Buns Malone', 'The Burrow'], ['ribbits', 'Tony Ribbits', 'The Lily Pad'], ['hamhock', 'Big Hamhock', 'The Mud Room'],
    ['salty', 'Salty Gullotti', "Gull's Nest"], ['cheeks', 'Cheeks Hamstrom', 'The Wheelhouse'], ['val', 'Foxy Valentina', 'The Fox Den'],
    ['fifi', 'Madame Fifi', 'The Grooming Parlor'], ['tux', 'Frosty Tux', 'The Ice Box'], ['panda', 'Pandora Boo', 'The Bamboo Lounge'],
    ['ratsy', 'Ratsy Squeaks', 'The Storm Drain'], ['moose', 'Bruce the Moose', 'The Hunting Lodge'], ['cola', 'The Colafather', 'Cola Nostra HQ'],
  ].map(([id, who, name], i) => ({ id, who, name, waves: 3 + Math.floor(i / 3), big: i % 3 === 2 }));

  const fresh = () => ({
    v: 2, cash: 0, all: 0, sold: 0, soaked: 0, lots: LOTS.map((_, i) => i === 1 ? bld('tree', 6) : i === 2 ? bld('press') : i === 12 ? bld('stand') : null),
    gear: Object.fromEntries(Object.keys(GEAR).map(k => [k, 0])), guns: ['pistol'], gun: 'pistol', specials: ['bomb'], special: 'bomb', crew: CREW.map(c => ({ l: 0, job: c.job })), team: [], won: HIDEOUTS.map(() => 0), again: HIDEOUTS.map(() => 0),
    auto: 0, t: 0, mute: false, quiet: false,
    me: { x: 510, y: 350, k: '', n: 0, p: 0 }, folk: [], nextFolk: 1, ev: [], clock: 0, tally: 0,
  });
  const bld = (t, a = 0) => ({ t, l: 1, a, b: 0, p: 0 });
  function pack(s) { const { me, folk, nextFolk, ev, clock, tally, ...o } = s; return { ...o, crew: s.crew.map(c => ({ l: c.l, job: c.job })), t: Date.now() }; }
  function load(o) {   // keep only what fits, in case the save is old or damaged
    const s = fresh(), num = (x, d, m = 1e300) => Number.isFinite(x) && x >= 0 ? Math.min(x, m) : d; if (!o || o.v !== 2) return s;
    for (const k of ['cash', 'all', 'sold', 'soaked', 'auto', 't']) s[k] = num(o[k], 0); s.mute = !!o.mute; s.quiet = !!o.quiet;
    if (Array.isArray(o.lots)) s.lots = LOTS.map((L, i) => { const b = o.lots[i]; return b && Object.hasOwn(BUILD, b.t) && (b.t === 'stand') === L.front ? { t: b.t, l: clamp(Math.floor(num(b.l, 1)), 1, MAXB), a: num(b.a, 0, 99), b: num(b.b, 0, 99), p: 0 } : null; });
    for (const k in GEAR) s.gear[k] = Math.floor(num(o.gear?.[k], 0, GEAR[k].max));
    if (Array.isArray(o.guns)) s.guns = Object.keys(GUNS).filter(g => g === 'pistol' || o.guns.includes(g)); if (s.guns.includes(o.gun)) s.gun = o.gun;
    if (Array.isArray(o.specials)) s.specials = Object.keys(SPECIALS).filter(g => g === 'bomb' || o.specials.includes(g)); if (s.specials.includes(o.special)) s.special = o.special;
    s.crew.forEach((c, i) => { const d = o.crew?.[i]; c.l = Math.floor(num(d?.l, 0, 40)); if (Object.hasOwn(JOBS, d?.job)) c.job = d.job; });
    if (Array.isArray(o.team)) s.team = [...new Set(o.team)].filter(i => s.crew[i]?.l > 0).slice(0, 3);
    s.won = s.won.map((_, i) => num(o.won?.[i], 0, 1)); s.again = s.again.map((_, i) => num(o.again?.[i], 0, 999)); return s;
  }

  // ---------- numbers ----------
  const count = (s, t) => s.lots.filter(b => b?.t === t).length, turfs = s => s.won.filter(Boolean).length;
  const price = s => 3 * 1.3 ** s.gear.recipe * (1 + s.lots.reduce((n, b) => n + (b?.t === 'shack' ? SPEC.shack(b.l).plus : 0), 0)) * (1 + .15 * turfs(s));
  const ads = s => 1 + s.lots.reduce((n, b) => n + (b?.t === 'ad' ? SPEC.ad(b.l).plus : 0), 0);
  const folkEvery = s => 2.6 / (1 + .28 * turfs(s) + .45 * (count(s, 'stand') - 1)) / ads(s);
  const buildCost = (s, t) => BUILD[t].cost * BUILD[t].grow ** Math.max(0, count(s, t) - (BONUS.has(t) ? 0 : 1));
  const upCost = b => BUILD[b.t].up * 1.85 ** (b.l - 1);
  const gearCost = (s, k) => GEAR[k].cost * GEAR[k].grow ** s.gear[k];
  const crewCost = (s, i) => s.crew[i].l ? (40 + CREW[i].cost * .35) * 1.6 ** (s.crew[i].l - 1) : CREW[i].cost;
  const mine = s => ({ speed: 205 * 1.06 ** s.gear.shoes, cap: 4 + 2 * s.gear.bag, work: 1.2 ** s.gear.hands, hp: 100 * 1.18 ** s.gear.vest, dmg: 1.22 ** s.gear.power, rate: 1.07 ** s.gear.rapid, reach: 1.08 ** s.gear.nozzle, roll: 1.3 * .9 ** s.gear.roll, dry: .06 * s.gear.towel, sdmg: 1.2 ** s.gear.bang, srad: 1.08 ** s.gear.wide, scool: .91 ** s.gear.quick, smax: 1 + s.gear.pouch });
  const theirs = (s, i) => { const l = s.crew[i].l, good = s.crew[i].job === CREW[i].job; return { speed: 135 * 1.05 ** (l - 1) * (good ? 1.15 : 1) * 1.07 ** s.gear.kicks, cap: 3 + Math.floor(l * .8) + (good ? 1 : 0) + s.gear.packs, work: .8 * 1.12 ** (l - 1) * (good ? 1.4 : 1) * 1.1 ** s.gear.pep, hp: 80 * 1.17 ** (l - 1) * 1.12 ** s.gear.coats, dmg: .45 * 1.2 ** (l - 1) }; };

  const pay = (s, c) => s.cash >= c && (s.cash -= c, true), earn = (s, n) => { s.cash += n; s.all += n; };
  const build = (s, i, t) => !s.lots[i] && (t === 'stand') === LOTS[i].front && pay(s, buildCost(s, t)) && (s.lots[i] = bld(t), true);
  const upgrade = (s, i) => s.lots[i]?.l < MAXB && pay(s, upCost(s.lots[i])) && (s.lots[i].l++, true);
  const last = (s, i) => !BONUS.has(s.lots[i].t) && count(s, s.lots[i].t) < 2;
  const scrap = s => i => { const b = s.lots[i]; earn(s, BUILD[b.t].cost * .5 * b.l); s.lots[i] = null; s.folk.forEach(f => { if (f.lot === i) f.off = 1; }); };
  const buyGear = (s, k) => s.gear[k] < GEAR[k].max && pay(s, gearCost(s, k)) && (s.gear[k]++, true);
  const buyGun = (s, g) => !s.guns.includes(g) && pay(s, GUNS[g].cost) && (s.guns.push(g), s.gun = g, true);
  const buySpecial = (s, g) => !s.specials.includes(g) && pay(s, SPECIALS[g].cost) && (s.specials.push(g), s.special = g, true);
  function hire(s, i) { const c = crewCost(s, i); if (s.crew[i].l >= 40 || !pay(s, c)) return false; if (!s.crew[i].l++ && s.team.length < 3) s.team.push(i); return true; }

  // ---------- work, the same for you and the crew ----------
  const spot = i => { const L = LOTS[i]; return { x: L.x, y: L.y + (L.front ? -42 : 58) }; };
  // `w` is whoever is standing there: k is what they hold, n how many, p the job's progress.
  function work(s, w, i, dt, can, job) {
    const b = s.lots[i]; if (!b) return; const sp = SPEC[b.t](b.l), any = !job;
    const each = secs => { w.p += dt * can.work / secs; if (w.p >= 1) { w.p -= 1; return true; } };
    if (b.t === 'tree' && (any || job === 'pick') && w.k !== 'cup' && b.a >= 1 && w.n < can.cap) { if (each(.42)) { b.a--; w.k = 'lemon'; w.n++; s.ev.push({ e: 'pick', x: LOTS[i].x, y: LOTS[i].y, w }); } return true; }
    if (b.t === 'press') {
      if ((any || job === 'pick') && w.k === 'lemon' && b.a < sp.cap) { if (each(.12)) { b.a++; if (!--w.n) w.k = ''; s.ev.push({ e: 'drop', w }); } return true; }
      if ((any || job === 'press') && b.a >= 1 && b.b < sp.cap && !(any && w.k === '' && b.b >= can.cap)) { b.on = .2; b.p += dt * can.work / sp.every; if (b.p >= 1) { b.p = 0; b.a--; b.b += Math.random() < .07 * s.gear.double ? 2 : 1; s.ev.push({ e: 'press', x: LOTS[i].x, y: LOTS[i].y, w }); } return true; }
      if ((any || job === 'carry') && w.k !== 'lemon' && b.b >= 1 && w.n < can.cap) { if (each(.12)) { b.b--; w.k = 'cup'; w.n++; s.ev.push({ e: 'take', w }); } return true; }
    }
    if (b.t === 'stand') {
      if ((any || job === 'carry') && w.k === 'cup' && b.a < sp.cap) { if (each(.12)) { b.a++; if (!--w.n) w.k = ''; s.ev.push({ e: 'drop', w }); } return true; }
      if (any || job === 'sell') {
        const f = b.a >= 1 && s.folk.find(f => f.lot === i && f.at && !f.off && !f.wait);
        if (f) { b.p += dt * can.work / sp.every; if (b.p >= 1) { b.p = 0; b.a--; f.off = 1; f.cup = 1; const tip = Math.random() < .05 * s.gear.tips, n = price(s) * (tip ? 3 : 1); earn(s, n); s.sold++; if (job) s.tally += n; s.ev.push({ e: 'sale', x: f.x, y: f.y, n, tip, w }); } return true; }
      }
    }
  }
  const go = (w, to, v) => { const dx = to.x - w.x, dy = to.y - w.y, d = hyp(dx, dy); if (d < 5) { w.mv = 0; return true; } const m = Math.min(v, d); w.x += dx / d * m; w.y += dy / d * m; w.mv = 1; w.d = dx < 0 ? -1 : 1; };
  const best = (s, t, score) => { let r = -1, m = -1e9; s.lots.forEach((b, i) => { if (b?.t === t) { const v = score(b, i, SPEC[t](b.l)); if (v > m) m = v, r = i; } }); return m > -1e8 ? r : -1; };
  function worker(s, i, dt) {
    const w = s.crew[i], can = theirs(s, i), job = w.job; if (w.x == null) { Object.assign(w, { x: 40, y: 480 + i * 12, k: '', n: 0, p: 0, to: -1 }); }
    if (w.was !== job) { w.was = job; w.k = ''; w.n = 0; w.to = -1; }
    const busy = (lot, n = 3) => s.crew.reduce((m, o) => m - (o !== w && o.l && o.job === job && o.to === lot ? n : 0), 0), far = lot => -hyp(w.x - LOTS[lot].x, w.y - LOTS[lot].y) / 200;
    let to = w.to; const held = to >= 0 && s.lots[to];
    if (job === 'pick') { const here = held?.t === 'tree' && held.a >= 1; if (w.k ? w.n >= can.cap || !here : false) { if (held?.t !== 'press' || held.a >= SPEC.press(held.l).cap) to = best(s, 'press', (b, j, sp) => sp.cap - b.a + far(j)); } else if (!here) to = best(s, 'tree', (b, j) => b.a + busy(j, 8) + far(j)); }
    if (job === 'press') to = best(s, 'press', (b, j, sp) => (b.a >= 1 && b.b < sp.cap ? 10 : 0) + busy(j, 20) + far(j) + (j === to ? 3 : 0));
    if (job === 'carry') { const here = held?.t === 'press' && held.b >= 1; if (w.k ? w.n >= can.cap || !here : false) { if (held?.t !== 'stand' || held.a >= SPEC.stand(held.l).cap) to = best(s, 'stand', (b, j) => -b.a + far(j) + busy(j, 2)); } else if (!here) to = best(s, 'press', (b, j) => b.b + busy(j, 6) + far(j)); }
    if (job === 'sell') to = best(s, 'stand', (b, j) => (b.a >= 1 ? 6 : 0) + busy(j, 30) + far(j) + (j === to ? 3 : 0));
    w.to = to; if (to < 0) { w.mv = 0; return; }
    const p = spot(to), side = (job === 'press' ? -26 : job === 'sell' ? 0 : 26);
    if (go(w, { x: p.x + side, y: p.y + (job === 'sell' ? 26 : (i % 3) * 4) }, can.speed * dt)) w.busy = !!work(s, w, to, dt, can, job); else w.busy = false;
  }
  const near = (s, r = 115) => { let i = -1, m = r; LOTS.forEach((L, j) => { const d = hyp(s.me.x - L.x, (s.me.y - L.y - (L.front ? -20 : 32))) + (s.lots[j] ? 0 : 35); if (d < m) m = d, i = j; }); return i; };
  // One slice of time in the yard. `away` holds the crew out on a raid, and `go` is null when you are out too.
  function yard(s, dt, move, away) {
    s.clock += dt; const me = s.me, can = mine(s);
    s.lots.forEach(b => { if (b?.t === 'tree') { const sp = SPEC.tree(b.l); if (b.a < sp.cap) b.a = Math.min(sp.cap, b.a + dt * 1.12 ** s.gear.soil / sp.every); } if (b?.on) b.on = Math.max(0, b.on - dt); });
    if (move) {
      const d = hyp(move.x, move.y); me.mv = d > .1; if (me.mv) { const v = can.speed * dt / Math.max(1, d); me.x += move.x * v; me.y += move.y * v; if (Math.abs(move.x) > .1) me.d = Math.sign(move.x); }
      s.lots.forEach((b, i) => { if (!b) return; const L = LOTS[i], dx = me.x - L.x, dy = (me.y - L.y) * 1.5, r = hyp(dx, dy) || 1; if (r < 46) { me.x = L.x + dx / r * 46; me.y = L.y + dy / r * 46 / 1.5; } });
      me.x = clamp(me.x, 40, YARD.w - 40); me.y = clamp(me.y, 110, 800); me.lot = near(s); me.busy = me.lot >= 0 && !!work(s, me, me.lot, dt, can);
    }
    s.crew.forEach((c, i) => { if (c.l && !away?.includes(i)) worker(s, i, dt); });
    if ((s.nextFolk -= dt) <= 0) {
      s.nextFolk = folkEvery(s) * (.7 + Math.random() * .6); const q = j => s.folk.filter(f => f.lot === j && !f.off).length, lot = best(s, 'stand', (b, j) => q(j) < 5 ? -q(j) + (b.a >= 1 ? 1 : 0) : -1e9);
      if (lot >= 0) { const d = Math.random() < .5 ? 1 : -1; s.folk.push({ x: d > 0 ? -50 : YARD.w + 50, y: 790, d, lot, look: Math.floor(Math.random() * 18) }); }
    }
    const line = {};
    for (const f of s.folk) {
      if (f.off) { f.mv = 1; f.y = Math.min(806, f.y + 60 * dt); f.x += f.d * 95 * dt; continue; }
      const i = line[f.lot] = (line[f.lot] ?? -1) + 1, L = LOTS[f.lot]; f.at = go(f, { x: L.x + (i % 3) * 38 - 20, y: 700 + Math.floor(i / 3) * 44 + (i % 3) * 8 }, 110 * dt) && i === 0;
      f.old = (f.old || 0) + dt; if (f.old > 75) f.off = 1;
    }
    s.folk = s.folk.filter(f => !(f.off && (f.x < -70 || f.x > YARD.w + 70)));
    s.again = s.again.map(t => Math.max(0, t - dt));
    if (s.clock >= 20) { s.auto = s.auto * .6 + s.tally / s.clock * .4; s.clock = s.tally = 0; }
  }
  function away(s, secs) { const n = s.auto * (.5 + .1 * s.gear.night) * clamp(secs, 0, 8 * 3600); earn(s, n); s.again = s.again.map(t => Math.max(0, t - secs)); return n; }
  // The most useful thing for you to do by hand right now. Drives the arrow, and the bots.
  function guide(s) {
    const jobs = new Set(s.crew.filter(c => c.l).map(c => c.job)), me = s.me, at = (i, say) => ({ ...spot(i), i, say });
    const A = (t, f) => best(s, t, f), stand = A('stand', b => b.a), press = A('press', b => b.b * 2 + b.a), full = mine(s).cap;
    const buyer = A('stand', (b, j) => b.a >= 1 && s.folk.some(f => f.lot === j && !f.off) ? b.a : -1e9);
    if (me.k === 'cup') return at(A('stand', b => -b.a), 'Stock the stand');
    if (me.k === 'lemon') { const here = s.lots[me.lot]; if (here?.t === 'tree' && here.a >= 1 && me.n < full) return at(me.lot, 'Pick lemons'); return at(A('press', b => -b.a), 'Take the lemons to the press'); }
    if (buyer >= 0 && !jobs.has('sell')) return at(buyer, 'Serve the customers');
    const P = s.lots[press]; if (P.b >= 1 && !jobs.has('carry') && (P.a < 1 || P.b >= full || jobs.has('press'))) return at(press, 'Collect the cups');
    const Q = A('press', b => b.a >= 1 && b.b < SPEC.press(b.l).cap ? b.a : -1e9); if (Q >= 0 && !jobs.has('press')) return at(Q, 'Stay and squeeze the lemons');
    if (!jobs.has('pick')) return at(A('tree', b => b.a), 'Pick lemons');
    if (P.b >= 1 && !jobs.has('carry')) return at(press, 'Collect the cups');
    return at(buyer >= 0 ? buyer : stand, 'Help out anywhere');
  }

  // ---------- raids ----------
  const ROOM = { w: 1300, h: 860, wall: 46 };
  const FOES = {
    goon: { hp: 34, dmg: 8, speed: 95, every: 1.7, keep: 300, r: 22 }, rush: { hp: 26, dmg: 11, speed: 195, every: .8, keep: 0, r: 20 },
    toss: { hp: 32, dmg: 17, speed: 80, every: 2.8, keep: 380, r: 22 }, tank: { hp: 135, dmg: 8, speed: 62, every: 2.3, keep: 230, r: 30 }, boss: { hp: 520, dmg: 11, speed: 85, every: 2, keep: 260, r: 40 },
  };
  const SETS = [
    [[380, 250, 120, 60], [800, 250, 120, 60], [380, 550, 120, 60], [800, 550, 120, 60]],
    [[560, 220, 180, 56], [300, 400, 60, 130], [940, 400, 60, 130], [560, 610, 180, 56]],
    [[330, 220, 64, 64], [620, 330, 64, 64], [910, 220, 64, 64], [330, 580, 64, 64], [620, 520, 64, 64], [910, 580, 64, 64]],
    [[250, 330, 220, 54], [830, 330, 220, 54], [540, 180, 60, 150], [700, 540, 60, 150]],
  ];
  const canRaid = (s, r) => (r === 0 || s.won[r - 1]) && !(s.again[r] > 0);
  function raid(s, r) {
    const can = mine(s), sx = r % 4 === 1 ? 430 : 650, me = { me: 1, x: sx, y: 740, r: 20, hp: can.hp, max: can.hp, speed: can.speed * 1.12, dmg: can.dmg, rate: can.rate, reach: can.reach, roll: can.roll, dry: can.dry, sdmg: can.sdmg, srad: can.srad, scool: can.scool, smax: can.smax, special: s.special, sn: can.smax, st: 0, sgap: 0, gun: s.gun, cool: 0, ang: -1.57, dash: 0, inv: 1, wait: 0 };
    const crew = s.team.map((i, n) => { const c = theirs(s, i); return { i, x: sx - 70 + n * 70, y: 780, r: 20, hp: c.hp, max: c.hp, speed: 185, dmg: c.dmg, gun: CREW[i].gun, cool: .5, ang: -1.57, inv: 1, up: 0 }; });
    return { r, me, crew, foes: [], shots: [], lobs: [], throws: [], fires: [], juice: [], boxes: SETS[r % 4].map(([x, y, w, h]) => ({ x, y, w, h })), wave: 0, gap: 2, due: [], over: null, ev: [], t: 0, n: 0 };
  }
  const hits = (q, x, y, r) => x < ROOM.wall + r || y < 90 + r || x > ROOM.w - ROOM.wall - r || y > ROOM.h - ROOM.wall - r || q.boxes.some(b => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r);
  function slide(q, u, dx, dy) { let ok = false; if (!hits(q, u.x + dx, u.y, u.r * .8)) { u.x += dx; ok = Math.abs(dx) > .2; } if (!hits(q, u.x, u.y + dy, u.r * .8)) { u.y += dy; ok ||= Math.abs(dy) > .2; } return ok; }
  function sees(q, a, b) { const d = hyp(b.x - a.x, b.y - a.y), n = Math.ceil(d / 18); for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; if (q.boxes.some(k => x > k.x && x < k.x + k.w && y > k.y && y < k.y + k.h)) return false; } return true; }
  const close = (u, list) => { let r = null, m = 1e9; for (const o of list) { const d = hyp(o.x - u.x, o.y - u.y); if (d < m) m = d, r = o; } return r; };
  function plan(q) {   // who comes in this wave
    const r = q.r, w = q.wave, H = HIDEOUTS[r], n = Math.min(16, 3 + w + Math.floor(r * .6)), out = [], mix = ['goon', 'rush', 'goon']; if (r > 0 || w > 1) mix.push('rush'); if (r > 1) mix.push('toss'); if (r > 2) mix.push('tank', 'goon'); if (r > 5) mix.push('toss', 'rush');
    for (let i = 0; i < n; i++) out.push(i === 0 ? 'goon' : pick(mix)); if (w === H.waves) { out.length = Math.ceil(n * .6); out.unshift('boss'); } return out;
  }
  function spawn(q, k) {
    const f = FOES[k], H = HIDEOUTS[q.r], up = 1.47 ** q.r, [x, y] = pick([[650, 125], [90, 300], [1210, 300], [300, 125], [1000, 125]].filter(p => hyp(p[0] - q.me.x, p[1] - q.me.y) > 260)), hp = f.hp * up * (k === 'boss' && H.big ? 1.45 : 1);
    q.foes.push({ k, x, y, r: f.r, hp, max: hp, dmg: f.dmg * 1.2 ** q.r, cool: .8 + Math.random(), ang: 1.57, side: Math.random() < .5 ? 1 : -1, turn: 0, act: 3 }); q.ev.push({ e: 'spawn', x, y, k });
  }
  const shoot = (q, u, ang, g, foe, dmg) => { q.ev.push({ e: 'fire', u, ang }); for (let i = 0; i < g.n; i++) { const a = ang + (g.n > 1 ? (i / (g.n - 1) - .5) * g.spread : (Math.random() - .5) * 2 * g.spread); q.shots.push({ x: u.x + Math.cos(a) * 26, y: u.y + Math.sin(a) * 26, vx: Math.cos(a) * g.speed, vy: Math.sin(a) * g.speed, left: g.range, dmg, foe, blast: g.blast || 0 }); } };
  function hurt(q, u, n, by) {
    if (u.hp <= 0 || u.inv > 0) return; u.hp = Math.max(0, u.hp - n); u.hit = .12; q.ev.push({ e: 'hit', u, x: u.x, y: u.y, n, mine: !!u.me, foe: !!u.k });
    if (u.hp > 0) return; q.ev.push({ e: 'out', x: u.x, y: u.y, u });
    if (u.k) { q.n++; if (Math.random() < .09) q.juice.push({ x: u.x, y: u.y, t: 12 }); }
  }
  function blast(q, x, y, r, n, foe) { q.ev.push({ e: 'splash', x, y, r, foe }); for (const u of foe ? [q.me, ...q.crew] : q.foes) { const d = hyp(u.x - x, u.y - y); if (d < r + u.r) hurt(q, u, n * (d < r * .6 ? 1 : .6)); } }
  const shove = (f, x, y, p) => { const d = hyp(f.x - x, f.y - y) || 1; p *= { boss: .2, tank: .55 }[f.k] || 1; f.kx = (f.x - x) / d * p; f.ky = (f.y - y) / d * p; };
  function special(q, dt, I) {
    const me = q.me, X = SPECIALS[me.special], power = X.dmg * me.dmg * me.sdmg, r = X.r * me.srad, full = X.cool * me.scool; me.sgap = Math.max(0, me.sgap - dt);
    if (me.sn < me.smax) { me.st += dt; if (me.st >= full) { me.st = 0; me.sn++; q.ev.push({ e: 'ready' }); } } else me.st = 0; me.sp = me.sn >= me.smax ? 1 : me.st / full;
    if (I.special && me.sn > 0 && me.sgap <= 0) {
      me.sn--; me.sgap = .4; q.ev.push({ e: 'special', k: me.special, x: me.x, y: me.y, r });
      if (me.special === 'bat') {
        me.inv = Math.max(me.inv, .4); for (const f of q.foes) if (hyp(f.x - me.x, f.y - me.y) < r + f.r) { hurt(q, f, power); shove(f, me.x, me.y, X.push); }
        for (const b of q.shots) if (b.foe && hyp(b.x - me.x, b.y - me.y) < r + 40) { const d = hyp(b.x - me.x, b.y - me.y) || 1; b.foe = false; b.vx = (b.x - me.x) / d * 620; b.vy = (b.y - me.y) / d * 620; b.left = 420; b.dmg = power * .5; }
      } else {
        let dx = (I.tx ?? me.x + Math.cos(me.ang) * 260) - me.x, dy = (I.ty ?? me.y + Math.sin(me.ang) * 260) - me.y; const d = hyp(dx, dy), m = Math.min(1, 480 / (d || 1));
        q.throws.push({ k: me.special, sx: me.x, sy: me.y, x: clamp(me.x + dx * m, ROOM.wall + 20, ROOM.w - ROOM.wall - 20), y: clamp(me.y + dy * m, 110, ROOM.h - ROOM.wall - 20), t: .5, T: .5, r, dmg: power });
      }
    }
    for (const b of q.throws) if ((b.t -= dt) <= 0) { if (b.k === 'bomb') { blast(q, b.x, b.y, b.r, b.dmg, false); for (const f of q.foes) if (hyp(f.x - b.x, f.y - b.y) < b.r + f.r) shove(f, b.x, b.y, X.push || SPECIALS.bomb.push); } else { q.fires.push({ x: b.x, y: b.y, r: b.r, dmg: b.dmg, t: SPECIALS.sauce.burn, tick: 0 }); q.ev.push({ e: 'light', x: b.x, y: b.y, r: b.r }); } } q.throws = q.throws.filter(b => b.t > 0);
    for (const b of q.fires) { b.t -= dt; if ((b.tick -= dt) <= 0) { b.tick = .25; for (const f of q.foes) if (hyp(f.x - b.x, f.y - b.y) < b.r + f.r * .5) hurt(q, f, b.dmg * .25); } } q.fires = q.fires.filter(b => b.t > 0);
  }
  function room(q, dt, I) {
    if (q.over) return; q.t += dt; const me = q.me, G = GUNS[me.gun];
    // you
    me.wait = Math.max(0, me.wait - dt); me.inv = Math.max(0, me.inv - dt); me.cool -= dt; me.hit = Math.max(0, (me.hit || 0) - dt);
    let d = hyp(I.x, I.y); if (I.dash && me.wait <= 0 && d > .1) { me.dash = .2; me.wait = me.roll; me.inv = Math.max(me.inv, .32); me.dx = I.x / d; me.dy = I.y / d; q.ev.push({ e: 'dash' }); }
    if (me.dash > 0) { me.dash -= dt; slide(q, me, me.dx * 720 * dt, me.dy * 720 * dt); } else if (d > .1) slide(q, me, I.x / Math.max(1, d) * me.speed * dt, I.y / Math.max(1, d) * me.speed * dt); me.mv = d > .1;
    if (I.ang != null) me.ang = I.ang; if (I.fire && me.cool <= 0) { me.cool = G.every / me.rate; shoot(q, me, me.ang, { ...G, range: G.range * me.reach }, false, G.dmg * me.dmg); q.ev.push({ e: 'shot', gun: me.gun }); }
    special(q, dt, I);
    // your crew: stay close, soak whoever they can see
    q.crew.forEach((c, n) => {
      c.inv = Math.max(0, c.inv - dt); c.hit = Math.max(0, (c.hit || 0) - dt); if (c.hp <= 0) { c.up = hyp(me.x - c.x, me.y - c.y) < 60 ? c.up + dt / 2 : Math.max(0, c.up - dt); if (c.up >= 1) { c.hp = c.max * .5; c.up = 0; c.inv = 1; q.ev.push({ e: 'up', x: c.x, y: c.y }); } return; }
      const g = GUNS[c.gun], f = close(c, q.foes.filter(f => sees(q, c, f))), a = n * 2.1 + 2, hx = me.x + Math.cos(a) * 95, hy = me.y + Math.sin(a) * 80, hd = hyp(hx - c.x, hy - c.y); let mx = 0, my = 0; c.cool -= dt;
      if (hd > 40) { mx = (hx - c.x) / hd; my = (hy - c.y) / hd; } if (f && hyp(f.x - c.x, f.y - c.y) < 130) { const e = hyp(f.x - c.x, f.y - c.y) || 1; mx -= (f.x - c.x) / e * 1.3; my -= (f.y - c.y) / e * 1.3; }
      const m = hyp(mx, my); c.mv = m > .2; if (c.mv && !slide(q, c, mx / m * c.speed * dt, my / m * c.speed * dt)) slide(q, c, -my / m * c.speed * dt, mx / m * c.speed * dt);
      if (f) { c.ang = Math.atan2(f.y - c.y, f.x - c.x); if (c.cool <= 0 && hyp(f.x - c.x, f.y - c.y) < g.range) { c.cool = g.every * 1.25; shoot(q, c, c.ang, { ...g, spread: g.spread + .06 }, false, g.dmg * c.dmg); } }
    });
    // them
    const us = [me, ...q.crew.filter(c => c.hp > 0)];
    for (const f of q.foes) {
      const F = FOES[f.k], to = close(f, us), dx = to.x - f.x, dy = to.y - f.y, D = hyp(dx, dy) || 1, see = sees(q, f, to); f.ang = Math.atan2(dy, dx); f.cool -= dt; f.turn -= dt; if (f.hit) f.hit = Math.max(0, f.hit - dt);
      if (f.turn <= 0) { f.turn = .8 + Math.random(); if (Math.random() < .4) f.side *= -1; }
      if (f.kx || f.ky) { slide(q, f, f.kx * dt, f.ky * dt); const k = Math.max(0, 1 - dt * 5); f.kx *= k; f.ky *= k; if (hyp(f.kx, f.ky) > 110) continue; f.kx = f.ky = 0; }
      let mx = 0, my = 0, v = F.speed;
      if (f.k === 'boss' && (f.act -= dt) <= 0 && !f.do) { f.do = pick(q.r > 1 ? ['ring', 'charge', 'lob', 'call'] : ['ring', 'charge']); f.prep = .75; q.ev.push({ e: 'boss', do: f.do }); }
      if (f.do) {
        if (f.prep > 0) { f.prep -= dt; if (f.prep <= 0) { f.dx = dx / D; f.dy = dy / D; f.run = .6; if (f.do === 'ring') for (let i = 0; i < 14; i++) shoot(q, f, i * Math.PI / 7, { n: 1, spread: 0, speed: 230, range: 700 }, true, f.dmg); if (f.do === 'lob') for (let i = 0; i < 4; i++) q.lobs.push({ x: to.x + (Math.random() - .5) * 260, y: to.y + (Math.random() - .5) * 260, sx: f.x, sy: f.y, t: 1 + i * .15, T: 1 + i * .15, r: 78, dmg: f.dmg * 1.5 }); if (f.do === 'call') { q.due.push('rush', 'rush', 'goon'); } } continue; }
        if (f.do === 'charge' && f.run > 0) { f.run -= dt; if (!slide(q, f, f.dx * 560 * dt, f.dy * 560 * dt)) f.run = 0; if (D < f.r + to.r + 6 && !f.bit) { f.bit = 1; hurt(q, to, f.dmg * 2); } continue; }
        f.do = ''; f.bit = 0; f.act = 2.6 + Math.random() * 1.2;
      }
      if (!see || D > F.keep + 40) { mx = dx / D; my = dy / D; } else if (D < F.keep - 60) { mx = -dx / D; my = -dy / D; } if (F.keep && see) { mx += -dy / D * f.side * .7; my += dx / D * f.side * .7; }
      if (f.around > 0) { f.around -= dt; mx = -dy / D * f.side; my = dx / D * f.side; }
      for (const o of q.foes) if (o !== f) { const e = hyp(f.x - o.x, f.y - o.y); if (e < f.r + o.r + 6 && e > 0) { mx += (f.x - o.x) / e * .8; my += (f.y - o.y) / e * .8; } }
      const m = hyp(mx, my); if (m > .1 && !(f.k === 'rush' && D < 34) && !slide(q, f, mx / m * v * dt, my / m * v * dt)) { if (f.around > 0) f.side *= -1; f.around = (110 + Math.random() * 130) / F.speed; }
      if (f.cool > 0) continue;
      if (f.k === 'rush') { if (D < f.r + to.r + 12) { f.cool = F.every; hurt(q, to, f.dmg); } continue; }
      if (f.k === 'toss') { f.cool = F.every; q.lobs.push({ x: to.x, y: to.y, sx: f.x, sy: f.y, t: 1.1, T: 1.1, r: 72, dmg: f.dmg }); continue; }
      if (see && D < 560) { f.cool = F.every * (.8 + Math.random() * .4); shoot(q, f, f.ang, { n: f.k === 'goon' ? 1 : 3, spread: f.k === 'goon' ? .08 : .5, speed: 270, range: 640 }, true, f.dmg); }
    }
    for (const b of q.shots) {
      const st = hyp(b.vx, b.vy) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.left -= st; let u = null;
      if (b.left > 0) u = (b.foe ? us : q.foes).find(u => u.hp > 0 && hyp(u.x - b.x, u.y - 8 - b.y) < u.r + 7);
      if (u && u.inv > 0) u = null;
      if (u || b.left <= 0 || hits(q, b.x, b.y, 0)) { b.left = 0; if (b.blast) blast(q, b.x, b.y, b.blast, b.dmg, b.foe); else if (u) hurt(q, u, b.dmg); else q.ev.push({ e: 'drip', x: b.x, y: b.y }); }
    }
    q.shots = q.shots.filter(b => b.left > 0);
    for (const l of q.lobs) if ((l.t -= dt) <= 0) blast(q, l.x, l.y, l.r, l.dmg, true); q.lobs = q.lobs.filter(l => l.t > 0);
    for (const j of q.juice) { j.t -= dt; if (hyp(me.x - j.x, me.y - j.y) < 42) { j.t = 0; for (const u of us) u.hp = Math.min(u.max, u.hp + u.max * .25); q.ev.push({ e: 'juice', x: j.x, y: j.y }); } } q.juice = q.juice.filter(j => j.t > 0);
    const bossDown = q.foes.some(f => f.k === 'boss' && f.hp <= 0); q.foes = q.foes.filter(f => f.hp > 0);
    if (me.hp <= 0) { q.over = 'lost'; return; }
    if (bossDown) { q.over = 'won'; q.due = []; return; }
    if (q.due.length) { if ((q.gap -= dt) <= 0 && q.foes.length < 15) { q.gap = .45; spawn(q, q.due.shift()); } }
    else if (!q.foes.length && (q.gap -= dt) <= 0) { q.wave++; if (q.wave > 1) for (const u of us) u.hp = Math.min(u.max, u.hp + u.max * me.dry); q.due = plan(q); q.gap = .2; if (q.wave > 1) q.juice.push({ x: 650, y: 430, t: 15 }); q.ev.push({ e: 'wave', n: q.wave }); }
    else if (q.foes.length) q.gap = 1.8;
  }
  const loot = (s, r) => Math.max(150 * 2.3 ** r, price(s) * 150) * (s.won[r] ? .5 : 1) * (1 + .1 * s.gear.sacks);
  function settle(s, q) { const won = q.over === 'won', first = won && !s.won[q.r], n = won ? loot(s, q.r) : 0; s.soaked += q.n; earn(s, n); if (won) { s.won[q.r] = 1; s.again[q.r] = 150; } return { won, first, cash: n }; }

  const RANKS = [[0, 'Small squeeze'], [1, 'Juice runner'], [3, 'Made lemon'], [5, 'Pulp captain'], [7, 'Street sweetener'], [9, 'Underboss of citrus'], [12, 'The Lemon Don']], rank = s => RANKS.filter(r => turfs(s) >= r[0]).pop()[1];
  const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
  function money(n) { if (n < 1e3) return '$' + (n < 10 && n % 1 ? n.toFixed(2) : Math.floor(n)); let e = 0; while (n >= 999.5 && e < 6) { n /= 1e3; e++; } return '$' + (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.round(n)) + UNITS[e]; }
  return { YARD, LOTS, BUILD, MAXB, SPEC, JOBS, CREW, GROUPS, GEAR, GUNS, SPECIALS, BLOCKS, HIDEOUTS, ROOM, FOES, fresh, load, pack, count, turfs, price, folkEvery, buildCost, upCost, gearCost, crewCost, mine, theirs, earn, build, upgrade, last, scrap: (s, i) => last(s, i) ? false : (scrap(s)(i), true), buyGear, buyGun, buySpecial, hire, spot, near, yard, away, guide, canRaid, raid, room, sees, close, hits, loot, settle, rank, money };
})();
if (typeof module !== 'undefined') module.exports = SIM;
