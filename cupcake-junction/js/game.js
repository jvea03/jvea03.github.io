// The screens: title, town, map, market, cafe, bakery, test kitchen, recipe book and the story.
(() => {
  const { ING, REC, TOWN, WHO, CH, QUEST } = DATA, $ = s => document.querySelector(s), KEY = 'cupcake-junction-1';
  const fmt = n => '$' + Math.round(n).toLocaleString('en-US'), boxes = n => n.toLocaleString('en-US') + (n === 1 ? ' box' : ' boxes'), days = n => n === 1 ? '1 day' : n + ' days';
  let save = { v: 1, b: {}, c: 0, g: null }; try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) save = { ...save, ...o }; } catch {}
  let s = save.g, mode = 'home', sheet = null, qty = 10, sellQty = 10, picked = null, mixing = [], moving = null, talking = null, dial = null, again = null;
  // b: recipes ever baked, c: chapters finished. They outlast a new game, because the arcade's stars come from them.
  function keep() { if (s) { Object.assign(save.b, s.baked); save.c = Math.max(save.c, Sim.chapters(s)); } save.g = s; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }

  // ---------- picture behind everything ----------
  const cv = $('#view'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)'); let W = 0, H = 0, bg = null, L = [], raf = 0;
  function size() {
    const r = $('#game').getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; paint(); place(); Bake.size();
  }
  const sceneTop = 50, sceneH = () => H - sceneTop - $('#plate').offsetHeight;
  function paint() {   // the part that does not move, drawn once
    if (!W) return; const d = cv.width / W; bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.scale(d, d);
    if (mode === 'map') Art.map(b, W, H, s.towns);
    else if (mode === 'town') { const c = TOWN[s.at].bakery; b.save(); b.translate(0, sceneTop); b.beginPath(); b.rect(0, 0, W, sceneH()); b.clip(); L = Art.town(b, W, sceneH(), s.at, s.bak[s.at] ? 'open' : c ? 'sale' : 'none'); b.restore(); }
    else home(b);
  }
  function home(b) {
    b.fillStyle = '#f9b27a'; b.fillRect(0, 0, W, H); const cx = W / 2, cy = H * .62, R = Math.hypot(W, H);
    for (let i = 0; i < 28; i += 2) Art.poly(b, '#fbc994', cx, cy, cx + Math.cos(i / 28 * 6.283) * R, cy + Math.sin(i / 28 * 6.283) * R, cx + Math.cos((i + 1) / 28 * 6.283) * R, cy + Math.sin((i + 1) / 28 * 6.283) * R);
    const u = Math.min(W / 900, H / 700, 1.3); Art.el(b, '#fff0c0', cx, cy, 190 * Math.max(u, .6));
    const H2 = (c, x, y, w, h) => Art.hill(b, c, x, y, w, h); H2('#c9705f', W * .2, H, W * .5, H * .36); H2('#b85a63', W * .85, H, W * .5, H * .40);
    const e = Math.max(u, .62); Art.at(b, W * .1, H * .78, e * 1.05, 0, () => Art.LAND.pip(b)); Art.at(b, W * .88, H * .76, e, 0, () => Art.LAND.meringue(b));
    H2('#7fa860', W * .15, H * 1.02, W * .55, H * .28); H2('#6b9a55', W * .8, H * 1.02, W * .6, H * .28); for (let i = 0; i < 9; i++) Art.tree(b, W * (.04 + i * .117), H * (.845 + (i * 7 % 5) * .008), e * (.5 + i % 3 * .12));
    b.fillStyle = '#8fbf63'; b.fillRect(0, H * .86, W, H); Art.rr(b, '#6b3a4a', 0, H * .925, W, 7); for (let x = 0; x < W; x += 26) Art.rr(b, '#8a5a30', x, H * .925 + 6, 12, 9, 2);
  }
  const PATH = [0, 1, 2, 3, 4, 5, 6];
  function frame(t) {
    raf = requestAnimationFrame(frame); if (!bg || Bake.on && !$('#line').hidden) return; t = calm.matches ? 0 : t / 1000; const d = cv.width / W; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(d, 0, 0, d, 0, 0);
    if (mode === 'town') {
      const h = sceneH(), K = Art.SKIN[s.at]; for (let i = 0; i < 4; i++) { const w = W + 200; Art.cloud(g, (i * w / 3.3 + t * (7 + i * 2)) % w - 100, sceneTop + 62 + h * (.06 + i % 3 * .05), .7 + i % 2 * .35, K.snow ? '#ffffff' : '#ffffffb8'); }
      const own = s.bak[s.at], bk = L.find(b => b.id === 'bakery'); if (own && own.r) for (let i = 0; i < 4; i++) { const p = (t * .28 + i / 4) % 1; g.globalAlpha = (1 - p) * .7; Art.el(g, '#fff', bk.x + (50 + p * 34) * bk.s, sceneTop + bk.y - (200 + p * 90) * bk.s, (9 + p * 20) * bk.s); g.globalAlpha = 1; }
      for (const i of PATH) { const row = L[i % 2 ? 0 : 3], k = row.s, sp = 24 + i * 5, w = W + 80, dir = i % 2 ? 1 : -1, p = ((t * sp + i * 211) % w + w) % w, x = dir > 0 ? p - 40 : W + 40 - p; g.save(); g.translate(x, sceneTop + row.y + (15 + i % 3 * 7) * k); g.scale(dir * k * 1.15, k * 1.15); Art.walker(g, i + s.at.length * 3, t); g.restore(); }
    } else if (mode === 'map') {
      const at = moving ? moving.pos(t) : Art.spot(W, H, s.at), f = moving && moving.left ? -1 : 1, k = Math.max(.46, Math.min(W, H) / 1100); g.save(); g.translate(at[0], at[1] - 2); g.scale(f * k, k); Art.loco(g); for (let i = 0; i < 3 && !calm.matches; i++) { const p = (t * .8 + i / 3) % 1; g.globalAlpha = (1 - p) * .8; Art.el(g, '#fff', 40 - p * 40, -92 - p * 34, 6 + p * 12); } g.globalAlpha = 1; g.restore();
    } else {
      const k = Math.max(.72, Math.min(W / 760, H / 620, 1.5)), y = H * .925, len = 620 * k, x = calm.matches ? W * .5 + 250 * k : (t * 62 * k) % (W + len + 260 * k) - 100 * k;
      g.save(); g.translate(x, y); g.scale(k, k); ['rose', 'lemon', 'mint', 'sprinkle'].forEach((r, i) => Art.at(g, -116 - i * 98, 0, 1, 0, () => Art.wagon(g, r, ['#2f9fb0', '#f4b740', '#7a4fb0', '#5d9c59'][i]))); Art.loco(g); for (let i = 0; i < 5; i++) { const p = (t * .7 + i / 5) % 1; g.globalAlpha = (1 - p) * .85; Art.el(g, '#fff8ec', 40 - p * 110, -94 - p * 60, 8 + p * 24); } g.globalAlpha = 1; Art.at(g, -58, -101, .2, 0, () => 0); g.restore();
    }
  }

  // ---------- screens ----------
  const show = (sel, on) => { $(sel).hidden = !on; };
  function go(m) { mode = m; show('#home', m === 'home'); show('#play', m !== 'home'); if (m !== 'home') hud(); paint(); place(); }
  function hud() {
    if (!s) return; $('#money').textContent = fmt(s.money); $('#day').textContent = 'Day ' + s.day; $('#sheet .purse').textContent = fmt(s.money);
    const map = mode === 'map'; $('#bMap').textContent = map ? 'Town' : 'Map'; $('#bMap').setAttribute('aria-current', map); show('#signs', !map); show('#plate', !map); show('#stops', map);
    $('#tname').textContent = TOWN[s.at].name; $('#tline').textContent = TOWN[s.at].line;
    const q = Sim.quest(s), G = $('#goal'); G.hidden = !q || map; if (q) { const [a, n] = Sim.progress(s), rdy = Sim.ready(s), go = q.type === 'deliver' && a >= n && !rdy; G.className = rdy ? 'ready' : ''; G.innerHTML = `${Art.img('who', q.who || q.say[0][0], 46)}<div><b>${rdy ? 'Hand them over to ' + WHO[q.who] : go ? `Take them to ${TOWN[q.at].name}` : q.goal}</b><span class="bar"><i style="transform:scaleX(${a / n})"></i></span></div>${n > 1 && !rdy ? `<span class="num">${a.toLocaleString('en-US')}/${n.toLocaleString('en-US')}</span>` : ''}`; }
    show('#news', map && s.news && !moving); if (s.news) $('#news').textContent = headline();
  }
  const headline = () => { const n = s.news; return n.k === 'craze' ? `${TOWN[n.t].name} has gone wild for ${REC[n.r].name}! Cafe pays 60% more until day ${n.until}.` : n.k === 'glut' ? `Too many ${ING[n.i][0].toLowerCase()}! Nearly half price everywhere until day ${n.until}.` : `${ING[n.i][0]} running short. Prices are up 60% until day ${n.until}.`; };
  function place() {
    if (!s || !W || mode === 'home') return;
    if (mode === 'town') {
      const own = s.bak[s.at], c = TOWN[s.at].bakery, o = s.orders.find(o => o.t === s.at);
      const st = { market: ['Market', Sim.forSale(s).length ? 'Recipe for sale' : ''], cafe: [TOWN[s.at].cafe, s.offers[s.at] ? 'Order waiting' : o ? 'Expecting an order' : ''], bakery: own ? ['Bakery', own.r ? Sim.canMake(s, own.r) ? `${Sim.perDay(own)} a day` : 'Out of ingredients' : 'Not baking yet', !own.r || !Sim.canMake(s, own.r)] : ['Bakery', fmt(c || 0)], station: ['Station', ''] };
      $('#signs').innerHTML = L.filter(b => b.id !== 'bakery' || own || c).map(b => `<button data-go="${b.id}" style="left:${b.x}px;top:${sceneTop + b.y + 4 * b.s}px;--w:${170 * b.s}px;--h:${150 * b.s}px">${st[b.id][0]}${st[b.id][1] ? `<small class="${st[b.id][2] ? 'warn' : ''}">${st[b.id][1]}</small>` : ''}</button>`).join('');
      // a long name must not leave the screen on a phone
      for (const b of $('#signs').children) { const r = b.offsetWidth / 2 + 6, x = parseFloat(b.style.left); b.style.left = Math.max(r, Math.min(W - r, x)) + 'px'; }
    } else {
      const q = Sim.quest(s); $('#stops').innerHTML = Object.keys(TOWN).map(t => { const [x, y] = Art.spot(W, H, t), on = s.towns.includes(t), want = q && q.at === t || s.orders.some(o => o.t === t); return `<button data-stop="${t}" class="${t === s.at ? 'here' : ''} ${on ? '' : 'shut'} ${want ? 'want' : ''}" style="left:${x}px;top:${y}px">${TOWN[t].name}</button>`; }).join('');
      for (const b of $('#stops').children) { const r = b.offsetWidth / 2 + 6, x = parseFloat(b.style.left); b.style.left = Math.max(r, Math.min(W - r, x)) + 'px'; }
    }
  }
  function toast(html, ms = 5200) { const e = document.createElement('div'); e.innerHTML = html; $('#toasts').append(e); while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove(); setTimeout(() => e.remove(), ms); }
  function report(log) {
    for (const r in log.made) toast(`${Art.img('cake', r, 34)}Baked ${boxes(log.made[r])} of ${REC[r].name}`);
    for (const t in log.out) { const b = s.bak[t], m = log.out[t]; if (b && m.length) toast(`${Art.img('ing', m[0], 30)}The ${TOWN[t].name} bakery is out of ${ING[m[0]][0].toLowerCase()}`, 7000); }
    for (const o of log.late) toast(`The order for ${TOWN[o.t].name} ran out of time`, 7000);
  }

  // ---------- sheets ----------
  let back = null;
  function open(name, title, big = true) { if (!sheet) back = document.activeElement; const fresh = sheet !== name; sheet = name; if (fresh) $('#toasts').innerHTML = ''; $('#sheet .card').classList.toggle('big', big); $('#sh').textContent = title; $('#sheet .foot').hidden = true; show('#sheet', true); hud(); if (fresh) { $('#sheet .body').scrollTop = 0; requestAnimationFrame(() => $('#sh').focus({ preventScroll: true })); } return $('#sheet .body'); }
  function close() { sheet = null; show('#sheet', false); again = null; hud(); place(); if (back && back.isConnected) back.focus({ preventScroll: true }); story(); }
  // Redraw a sheet without losing the keyboard's place.
  function redraw(f) { const a = document.activeElement, k = a && a.closest('#sheet') && [...a.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${x.value}"]`).join(''); const y = $('#sheet .body').scrollTop; f(); $('#sheet .body').scrollTop = y; if (k) { const e = $('#sheet').querySelector(k); if (e && !e.disabled) e.focus({ preventScroll: true }); else $('#sh').focus({ preventScroll: true }); } hud(); keep(); }
  const chips = (v, list, a) => `<div class="chips" role="group" aria-label="How many at a time">${list.map(n => `<button data-${a}="${n}" aria-pressed="${v === n}">${n === 1e9 ? 'All' : n}</button>`).join('')}</div>`;
  const hagBtn = k => { const m = Sim.haggled(s, k); return m === null ? `<button class="plain" data-hag="${k}">Haggle</button>` : `<b class="${(k === 'market') === (m < 1) ? 'dn' : 'up'}">${k === 'market' ? m < 1 ? `${Math.round((1 - m) * 100)}% off today` : `${Math.round((m - 1) * 100)}% dearer today` : m > 1 ? `Paying ${Math.round((m - 1) * 100)}% more today` : `Paying ${Math.round((1 - m) * 100)}% less today`}</b>`; };

  function market() {
    const b = open('market', TOWN[s.at].name + ' Market'), sale = Sim.forSale(s);
    b.innerHTML = (sale.length ? sale.map(r => `<div class="note">${Art.img('cake', r, 70)}<div><b>Recipe: ${REC[r].name}</b><br>${REC[r].need.map(i => ING[i][0]).join(', ')}. Sells for about ${fmt(REC[r].v)} a box.</div><button class="cta" data-learn="${r}" ${s.money < REC[r].cost ? 'disabled' : ''}>Buy for ${fmt(REC[r].cost)}</button></div>`).join('') : '')
      + `<div class="row spread">${chips(qty, [10, 25, 50, 100], 'qty')}${hagBtn('market')}</div><ul class="goods">` + TOWN[s.at].sells.map(i => {
        const p = Sim.ingPrice(s, i), rel = p / ING[i][1], c = Sim.ingCost(s, i, qty), have = s.ing[i] || 0, use = Sim.usePerDay(s, i);
        return `<li>${Art.img('ing', i, 58)}<div><b>${ING[i][0]}</b><span class="${rel > 1.12 ? 'up' : rel < .9 ? 'dn' : ''}">${'$' + p.toFixed(2)} each${rel > 1.12 ? ', dear today' : rel < .9 ? ', cheap today' : ''}</span><span>You have ${have}${use ? `, using ${use} a day` : ''}</span></div><button class="cta" data-buy="${i}" ${c > s.money ? 'disabled' : ''}>Buy ${qty}<small>${fmt(c)}</small></button></li>`; }).join('') + '</ul>';
    again = market;
  }
  const wanted = r => { const q = Sim.quest(s), n = q && q.want && q.want[r]; const o = s.orders.filter(o => o.r === r).reduce((a, o) => a + o.n, 0); return (n || 0) + o; };
  function cafe() {
    const T = TOWN[s.at], b = open('cafe', T.cafe), of = s.offers[s.at], mine = s.orders.filter(o => o.t === s.at), have = Object.keys(s.cup).sort((a, c) => Sim.boxPrice(s, c) - Sim.boxPrice(s, a));
    const tags = { sweet: 'sweet', fruity: 'fruity', rich: 'rich and chocolatey', earthy: 'nutty, earthy', fresh: 'light, fresh', spicy: 'spicy', fancy: 'fancy' };
    b.innerHTML = `<div class="row spread"><p>They love ${tags[T.likes]} cakes here. They are not keen on ${tags[T.dislikes]} ones.</p></div>`
      + (of ? `<div class="note">${Art.img('cake', of.r, 64)}<div><b>Special order: ${boxes(of.n)} of ${REC[of.r].name}</b><br>Pays ${fmt(of.pay)} if you bring them within ${days(of.days)}.</div>${s.orders.length < Sim.MAXORD ? '<button class="cta" data-take="1">Take the order</button>' : '<span>You have 3 orders already</span>'}</div>` : '')
      + mine.map(o => `<div class="note">${Art.img('cake', o.r, 64)}<div><b>Your order: ${boxes(o.n)} of ${REC[o.r].name}</b><br>Pays ${fmt(o.pay)}. Due by day ${o.due}. You have ${s.cup[o.r] || 0}.</div><button class="cta" data-fill="${s.orders.indexOf(o)}" ${(s.cup[o.r] || 0) < o.n ? 'disabled' : ''}>Hand over</button></div>`).join('')
      + (have.length ? `<div class="row spread">${chips(sellQty, [10, 25, 50, 1e9], 'sq')}${hagBtn('cafe')}</div><ul class="goods">` + have.map(r => {
        const n = Math.min(sellQty, s.cup[r]), sat = Math.exp(-(s.sat[s.at][r] || 0) / T.size), tag = REC[r].tag, mood = sat < .6 ? ['They have had plenty', 'up'] : T.likes === tag ? ['A favorite here', 'dn'] : T.dislikes === tag ? ['Not their thing', 'up'] : sat < .85 ? ['Getting used to it', ''] : ['They like it', ''], w = wanted(r);
        return `<li>${Art.img('cake', r, 58)}<div><b>${REC[r].name}</b><span>${boxes(s.cup[r])}, ${fmt(Sim.boxPrice(s, r))} each now</span><span class="${mood[1]}">${mood[0]}</span>${w ? `<span class="tag">${w} promised</span>` : ''}</div><button class="cta" data-sell="${r}">Sell ${n}<small>${fmt(Sim.sellValue(s, r, n))}</small></button></li>`; }).join('') + '</ul>' : '<p>You have no cupcakes with you. Bake some first. Everything your bakeries make is sent to your train.</p>');
    again = cafe;
  }
  const listed = a => a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const mixRow = (r, px = 26) => `<span class="mix">${REC[r].need.map(i => `<em class="${s.ing[i] ? '' : 'none'}" title="${ING[i][0]}">${Art.img('ing', i, px)}</em>`).join('')}</span>`;
  function bakeryView() {
    const k = s.bak[s.at], T = TOWN[s.at];
    if (!k) { const b = open('bakery', 'Bakery for sale', false); b.innerHTML = `<p>An empty bakery in ${T.name}. It bakes its own cake every day, next to what your other bakeries make.</p><p class="total">${fmt(T.bakery)}</p><button class="cta" data-own="1" ${s.money < T.bakery ? 'disabled' : ''}>${s.money < T.bakery ? 'You need more money' : 'Buy this bakery'}</button>`; again = bakeryView; return; }
    const b = open('bakery', T.name + ' Bakery'), up = Sim.OVENCOST[k.lv + 1]; if (!picked || !s.rec.includes(picked)) picked = k.r || s.rec[0];
    const left = k.r ? Math.floor(Sim.canMake(s, k.r) / Sim.perDay(k)) : 0, short = k.r ? REC[k.r].need.filter(i => (s.ing[i] || 0) < Sim.perDay(k)) : [], list = [...s.rec].sort((a, c) => (Sim.canMake(s, c) > 0) - (Sim.canMake(s, a) > 0) || REC[c].v - REC[a].v);
    b.innerHTML = `<div class="oven">${k.r ? Art.img('cake', k.r, 78) : Art.img('cat', '', 78)}<div><strong>${k.r ? `${Sim.perDay(k)} boxes of ${REC[k.r].name} a day` : 'The oven is cold'}</strong>${k.r ? short.length ? `<span class="up">Needs more ${listed(short.map(i => ING[i][0].toLowerCase()))}</span>` : `Ingredients for ${days(left)}` : 'Pick a recipe below and work a shift.'}</div></div>
      <div class="row"><button class="plain" data-kit="1">Test kitchen</button>${up ? `<button class="plain" data-up="1" ${s.money < up ? 'disabled' : ''}>Bigger oven: ${Math.round((Sim.OVEN[k.lv + 1] / Sim.OVEN[k.lv] - 1) * 100)}% more, ${fmt(up)}</button>` : '<b>Biggest oven fitted</b>'}</div>
      <h3>Choose a recipe</h3><ul class="recs">${list.map(r => `<li><button data-pick="${r}" aria-pressed="${picked === r}">${Art.img('cake', r, 64)}<span><b>${REC[r].name}</b>${mixRow(r)}<span>Enough for ${boxes(Sim.canMake(s, r))}</span></span></button></li>`).join('')}</ul>`;
    const can = Sim.canMake(s, picked), best = k.best[picked], miss = REC[picked].need.filter(i => !s.ing[i]), F = $('#sheet .foot'); F.hidden = false;
    F.innerHTML = `<p>${miss.length ? `<b>${REC[picked].name}</b> needs ${miss.map(i => `${ING[i][0].toLowerCase()} (${where(i)})`).join(' and ')}.` : `<b>${REC[picked].name}.</b> ${best ? `Your best shift here: ${best} boxes.` : 'You have not worked a shift on this one yet.'}`}</p>${s.q > 0 ? `<button class="plain" data-staff="1" ${can ? '' : 'disabled'}>${best ? `Bake ${best} a day` : `Staff only, ${Sim.STAFF} a day`}</button>` : ''}<button class="cta" data-shift="1" ${can ? '' : 'disabled'}>Work a shift</button>`;
    again = bakeryView;
  }
  const where = i => { const t = Object.keys(TOWN).filter(t => TOWN[t].sells.includes(i)), on = t.filter(x => s.towns.includes(x)); return on.length ? on.slice(0, 2).map(x => TOWN[x].name).join(' or ') : 'not sold yet'; };
  let verdict = '';
  function kitchen() {
    const b = open('kitchen', 'Test Kitchen'), own = Object.keys(ING).filter(i => s.ing[i] && i !== 'batter'); mixing = mixing.filter(i => s.ing[i]);
    b.innerHTML = `<p>Every cake starts with batter. Add two to four more ingredients and see what happens. Each try uses one of everything in the bowl. The recipe book has clues.</p>
      <div class="bowl">${['batter', ...mixing].map(i => Art.img('ing', i, 60)).join('')}</div><p class="say" role="status">${verdict || (s.ing.batter ? '' : 'You are out of cake batter.')}</p>
      <div class="shelf">${own.map(i => `<button data-mix="${i}" aria-pressed="${mixing.includes(i)}" ${!mixing.includes(i) && mixing.length >= 4 ? 'disabled' : ''}>${Art.img('ing', i, 52)}${ING[i][0]}</button>`).join('')}</div>`;
    const F = $('#sheet .foot'); F.hidden = false; F.innerHTML = `<p></p><button class="plain" data-go="bakery">Back to the bakery</button><button class="cta" data-try="1" ${mixing.length < 2 || !s.ing.batter ? 'disabled' : ''}>Mix and bake</button>`; again = kitchen;
  }
  const FLOP = ['It tastes like a good idea that got lost.', 'It is technically a cake.', 'Biscuit sniffed it and left the room.', 'It bounced. Cakes should not bounce.', 'It hums a little.', 'Edible, if you are brave and very late for lunch.'];
  function tryMix() {
    const r = Sim.experiment(s, mixing); if (!r) return;
    if (r.r && r.isNew) { Snd.fx('win'); verdict = ''; mixing = []; picked = r.r; popup('A new recipe!', `<div class="mid">${Art.img('cake', r.r, 170)}<h3>${REC[r.r].name}</h3><p>It is in your recipe book now. It sells for about ${fmt(REC[r.r].v)} a box.</p></div>`, [['Lovely', () => { redraw(kitchen); story(); }]]); return; }
    Snd.fx(r.r ? 'tap' : 'splat'); verdict = r.r ? `That is ${REC[r.r].name}. You know that one already.` : FLOP[Math.floor(Math.random() * FLOP.length)] + (r.near >= 2 ? ` But ${r.near === r.odd && r.odd > 1 ? 'all' : r.near} of those flavors belong together in something.` : r.near === 1 && r.odd === 1 ? ' That flavor is wanted somewhere. Try it with something else.' : ''); redraw(kitchen);
  }
  function book() {
    const b = open('book', `Recipe book: ${s.rec.length} of ${Object.keys(REC).length}`), from = r => REC[r].from === 'buy' ? s.towns.includes(REC[r].at) ? `For sale at ${TOWN[REC[r].at].name} Market for ${fmt(REC[r].cost)}.` : 'Sold at a market further down the line.' : REC[r].from === 'secret' ? REC[r].clue : 'Somebody on the line will teach you this one.';
    b.innerHTML = `<ul class="book">${Object.keys(REC).sort((a, c) => s.rec.includes(c) - s.rec.includes(a)).map(r => s.rec.includes(r) ? `<li>${Art.img('cake', r, 76)}<div><b>${REC[r].name}</b><br>${REC[r].need.map(i => ING[i][0]).join(', ')}<br>About ${fmt(REC[r].v)} a box${save.b[r] || s.baked[r] ? '' : '. <span class="tag">Not baked yet</span>'}</div></li>` : `<li>${Art.img('cake', r, 76, '#c9b3a6')}<div><b>${REC[r].from === 'secret' ? 'Secret recipe' : 'Unknown recipe'}</b><br>${from(r)}</div></li>`).join('')}</ul>`; again = null;
  }
  function stock() {
    const b = open('stock', 'Stock'), li = (k, o, nm) => Object.keys(o).length ? `<ul class="place">${Object.keys(o).map(i => `<li>${Art.img(k, i, 42)}${nm(i)}: ${o[i]}</li>`).join('')}</ul>` : '<p>None.</p>';
    b.innerHTML = `<h3 style="margin-top:0">Cupcakes, in boxes</h3>${li('cake', s.cup, i => REC[i].name)}<h3>Ingredients</h3>${li('ing', s.ing, i => ING[i][0])}<h3>Bakeries</h3>${Object.entries(s.bak).map(([t, k]) => `<p><b>${TOWN[t].name}:</b> ${k.r ? `${Sim.perDay(k)} ${REC[k.r].name} a day, ingredients for ${days(Math.floor(Sim.canMake(s, k.r) / Sim.perDay(k)))}` : 'not baking'}</p>`).join('')}${s.orders.length ? `<h3>Orders</h3>${s.orders.map(o => `<p><b>${TOWN[o.t].name}:</b> ${boxes(o.n)} of ${REC[o.r].name} by day ${o.due}, pays ${fmt(o.pay)}</p>`).join('')}` : ''}<p>${s.sold.toLocaleString('en-US')} boxes sold and ${fmt(s.earned)} earned so far.</p>`; again = null;
  }
  function stop(t) {
    const T = TOWN[t], on = s.towns.includes(t); if (t === s.at) return go('town');
    const b = open('stop', T.name, false); if (!on) { b.innerHTML = `<p>${T.line}</p><p>The line is closed for now. Carry on with your goals and it will open.</p>`; return; }
    const r = Sim.route(s, t), k = s.bak[t], q = Sim.quest(s), tags = { sweet: 'sweet', fruity: 'fruity', rich: 'rich', earthy: 'nutty, earthy', fresh: 'light, fresh', spicy: 'spicy', fancy: 'fancy' };
    b.innerHTML = `<p>${T.line}</p>${q && q.at === t && q.want ? `<p class="tag">${WHO[q.who]} is waiting here.</p>` : ''}<p><b>Cafe:</b> loves ${tags[T.likes]} cakes, not ${tags[T.dislikes]} ones.</p>${k || T.bakery ? `<p><b>Bakery:</b> ${k ? k.r ? `yours, making ${REC[k.r].name}` : 'yours, not baking' : `for sale at ${fmt(T.bakery)}`}.</p>` : ''}<p><b>Market:</b></p><ul class="place">${T.sells.map(i => `<li>${Art.img('ing', i, 34)}${ING[i][0]}</li>`).join('')}</ul>`;
    const F = $('#sheet .foot'); F.hidden = false; F.innerHTML = `<p><b>${days(r.days)}</b> by train. Ticket ${fmt(r.fare)}.</p><button class="cta" data-ride="${t}">Take the train</button>`;
  }
  function ride(t) {
    sheet = null; show('#sheet', false); const r = Sim.route(s, t); if (!r) return; if (mode !== 'map') go('map');
    const len = calm.matches ? .05 : Math.min(3, .9 + r.days * .5), t0 = performance.now() / 1000, n = r.path.length - 1, done = () => { moving = null; const log = Sim.travel(s, t); keep(); go('town'); report(log); if (s.offers[t]) toast(`${TOWN[t].cafe} has a special order`); if (s.news && s.news.k === 'craze' && s.news.t === t) toast(headline(), 7000); $('#tname').tabIndex = -1; $('#tname').focus({ preventScroll: true }); story(); };
    Snd.fx('train'); moving = { pos() { const f = Math.min(.9999, (performance.now() / 1000 - t0) / len), k = f * n | 0, a = Art.along(W, H, r.path[k], r.path[k + 1], f * n - k), b = Art.along(W, H, r.path[k], r.path[k + 1], Math.min(1, f * n - k + .03)); this.left = b[0] < a[0]; return a; } }; $('#stops').inert = $('#hud').inert = true; hud();
    setTimeout(() => { $('#stops').inert = $('#hud').inert = false; done(); }, len * 1000);
  }
  function shift() {
    const r = picked, tutorial = s.q === 0; show('#sheet', false);
    Bake.start(r, tutorial || !Object.keys(s.baked).length, L => {
      if (!L) { show('#sheet', true); redraw(bakeryView); return; }
      const k = s.bak[s.at], old = k.best[r] || 0, now = Sim.shift(s, r, L.made); Snd.fx('win'); keep();
      const line = L.made < Sim.STAFF ? `The staff tidied up after you and will make ${Sim.STAFF}.` : old > L.made ? `Your best is still ${old}, so the staff will stick to that.` : old && L.made > old ? `A new best! It was ${old}.` : 'The staff took notes.';
      popup('Shift over', `<div class="mid">${Art.img('cake', r, 110)}<p class="total">${L.made}</p><p><b>boxes finished</b>, with ${L.perfect} perfect ${L.perfect === 1 ? "drop" : "drops"} and a best run of ${L.top}${L.lost ? `. Biscuit ate ${L.lost}` : ''}.</p><p>${line} ${TOWN[s.at].name} now bakes ${boxes(Sim.perDay(k))} a day.${now ? ` ${boxes(now)} just went on your train.` : ''}</p></div>`, [['Done', () => { close(); }], ['Try again', () => shift()]]);
    });
  }

  // ---------- small cards ----------
  function popup(title, html, acts) { $('#ph').textContent = title; $('#pop .body').innerHTML = html + `<div class="row" style="justify-content:center">${acts.map((a, i) => `<button class="${i ? 'plain' : 'cta'}" data-act="${i}">${a[0]}</button>`).join('')}</div>`; show('#pop', true); $('#pop').acts = acts; $('#pop .body').scrollTop = 0; requestAnimationFrame(() => $('#pop .cta').focus({ preventScroll: true })); }
  function haggle(k) {
    popup(k === 'market' ? 'Haggle for a discount' : 'Haggle for a better price', `<p>Stop the marker in the green. Dead center is best. The red ends cost you.</p><div class="dial"><i></i></div>`, [['Shake on it', () => {
      const off = Math.abs(dial.v - .5), m = k === 'market' ? off < .03 ? .8 : off < .1 ? .88 : off < .28 ? .96 : 1.08 : off < .03 ? 1.2 : off < .1 ? 1.12 : off < .28 ? 1.04 : .94; cancelAnimationFrame(dial.raf); dial = null; Sim.haggle(s, k, m); Snd.fx(off < .1 ? 'win' : off < .28 ? 'coin' : 'no'); redraw(k === 'market' ? market : cafe); }]]);
    const t0 = performance.now(); dial = { v: 0 }; const spin = t => { if (!dial) return; dial.raf = requestAnimationFrame(spin); dial.v = .5 + .5 * Math.sin((t - t0) / 1000 * 3.400 - 1.570); const i = $('#pop .dial i'); if (i) i.style.left = dial.v * 100 + '%'; }; dial.raf = requestAnimationFrame(spin);
  }

  // ---------- story ----------
  function talk(lines, done) { talking = { lines, i: 0, done }; show('#talk', true); say(); }
  function say() { const [w, t] = talking.lines[talking.i], first = talking.i === 0; $('#who').textContent = WHO[w]; $('#words').textContent = t; talking.who = w; talking.t0 = performance.now(); show('#bSkip', talking.i < talking.lines.length - 1); $('#bNext').textContent = talking.i < talking.lines.length - 1 ? 'Next' : 'Right you are'; Snd.fx(first ? 'bell' : 'page'); requestAnimationFrame(() => $('#bNext').focus({ preventScroll: true })); mouth(); }
  const fc = $('#face').getContext('2d');
  function mouth() { if (!talking) return; const t = (performance.now() - talking.t0) / 1000, n = $('#words').textContent.length / 28; fc.setTransform(2.040, 0, 0, 2.040, 0, 0); fc.clearRect(0, 0, 200, 200); const on = t < n && !calm.matches; fc.save(); fc.translate(0, on ? Math.sin(t * 7) * 1.500 + 2 : 2); Art.person(fc, talking.who, on ? Math.max(0, Math.sin(t * 15)) : 0); fc.restore(); if (on) requestAnimationFrame(mouth); }
  function next(skip) { if (!talking) return; if (!skip && talking.i < talking.lines.length - 1) { talking.i++; say(); return; } const d = talking.done; talking = null; show('#talk', false); d(); }
  function story(hand) {
    if (!s || talking || mode === 'home' || moving) return;
    const q = Sim.quest(s);
    if (q && Sim.ready(s) && (q.type !== 'deliver' || hand)) { const f = Sim.finish(s); keep(); hud(); place(); talk(f.q.done, () => reward(f)); return; }
    const b = Sim.begin(s); if (b) { keep(); hud(); talk(b.q.say, () => { if (b.got) { Snd.fx('win'); popup('New recipe', `<div class="mid">${Art.img('cake', b.got, 150)}<h3>${REC[b.got].name}</h3><p>${REC[b.got].need.map(i => ING[i][0]).join(', ')}</p></div>`, [['Thank you', () => { hud(); if (again) redraw(again); }]]); } hud(); place(); }); }
  }
  function reward(f) {
    Snd.fx('win'); if (f.town) paint();
    popup(f.end ? 'The Golden Whisk is yours!' : f.chapter >= 0 ? `Chapter finished: ${CH[f.chapter]}` : 'Goal done', `<div class="mid">${f.rec ? Art.img('cake', f.rec, 130) : f.end ? Art.img('cake', 'gold', 150) : Art.img('cat', '', 120)}<p class="total" style="font-size:54px">+${fmt(f.money)}</p>${f.rec ? `<p><b>New recipe:</b> ${REC[f.rec].name}</p>` : ''}${f.town ? `<p><b>New stop on the line:</b> ${TOWN[f.town].name}</p>` : ''}${f.end ? `<p>Finished on day ${s.day}, with ${s.sold.toLocaleString('en-US')} boxes sold and ${s.rec.length} of 20 recipes known. The bakeries stay open as long as you like.</p>` : ''}</div>`, [[f.end ? 'Keep baking' : 'Onward', () => { if (again) redraw(again); hud(); place(); story(); }]]);
  }

  // ---------- pause and buttons ----------
  function pause(on) { if (on && mode === 'home') return; if (Bake.on) Bake.hold(on); show('#pause', on); show('#bQuit', Bake.on); $('#bSfx').textContent = 'Sounds: ' + (Snd.set.sfx ? 'on' : 'off'); $('#bMus').textContent = 'Music: ' + (Snd.set.mus ? 'on' : 'off'); if (on) $('#bBack').focus({ preventScroll: true }); }
  const top = () => ['#how', '#pause', '#talk', '#pop', '#line', '#sheet'].find(x => !$(x).hidden);
  const labels = () => { $('#bPlay').textContent = s ? 'Continue' : 'Play'; show('#bNew', !!s); };
  function begin(n) { if (n) { s = Sim.fresh(Math.random() * 1e9 | 0); picked = null; keep(); } sheet = again = null; go('town'); story(); }
  const on = (id, f) => $(id).addEventListener('click', f);
  on('#bPlay', () => { begin(!s); Snd.fx('train'); }); on('#bNew', () => popup('Start again?', '<p>This replaces your bakery and everything in it. Stars you have earned in the arcade stay.</p>', [['Keep my bakery', () => {}], ['Start again', () => begin(true)]]));
  on('#bHow', () => { show('#how', true); $('#hh').focus(); }); on('#bHow2', () => { show('#how', true); $('#hh').focus(); }); on('#bHowOk', () => show('#how', false));
  on('#bMap', () => { go(mode === 'map' ? 'town' : 'map'); Snd.fx('page'); }); on('#bStock', () => { stock(); Snd.fx('page'); }); on('#bBook', () => { book(); Snd.fx('page'); }); on('#bPause', () => pause(true)); on('#bHold', () => pause(true));
  on('#bBack', () => pause(false)); on('#bQuit', () => { pause(false); Bake.stop(false); }); on('#bSfx', () => { Snd.flip('sfx'); pause(true); }); on('#bMus', () => { Snd.flip('mus'); pause(true); }); on('#bHome', () => { pause(false); if (Bake.on) Bake.stop(false); sheet = again = null; show('#sheet', false); $('#toasts').innerHTML = ''; keep(); labels(); go('home'); $('#bPlay').focus({ preventScroll: true }); });
  on('#bClose', () => { close(); Snd.fx('tap'); }); on('#bNext', () => next()); on('#bSkip', () => next(true)); on('#bRest', () => { const l = Sim.rest(s); keep(); hud(); place(); Snd.fx('bell'); report(l); if (!Object.keys(l.made).length) toast('A quiet day. Nothing was baked.'); story(); });
  on('#goal', () => { const q = Sim.quest(s); if (Sim.ready(s)) return story(true); popup(q.title, `<div class="mid">${Art.img('who', q.who || q.say[0][0], 110)}<h3>${q.goal}</h3>${q.want ? Object.entries(q.want).map(([r, n]) => `<p>${REC[r].name}: you have ${s.cup[r] || 0} of ${n}</p><p>Needs ${REC[r].need.map(i => `${ING[i][0].toLowerCase()} (${where(i)})`).join(', ')}.</p>`).join('') : ''}<p>Chapter ${q.ch + 1} of ${CH.length}: ${CH[q.ch]}</p></div>`, [['Got it', () => {}]]); });
  $('#game').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !b.dataset) return; const d = b.dataset;
    if (d.act !== undefined) { const a = $('#pop').acts[+d.act]; show('#pop', false); Snd.fx('tap'); a[1](); return; }
    if (d.go) { Snd.fx('tap'); if (d.go === 'station') return go('map'); if (d.go === 'bakery') { const k = s.bak[s.at]; if (sheet !== 'kitchen') picked = k && k.r; verdict = ''; return bakeryView(); } if (Sim.crate(s)) { keep(); popup('A crate from the railway', `<div class="mid">${Art.img('who', 'penny', 110)}<p>"Out of money and out of flour? It happens to the best of us. Here is enough for 25 boxes of Sprinkle Classic. Pop them in the oven at home."</p></div>`, [['Thank you', () => hud()]]); return; } return d.go === 'market' ? market() : cafe(); }
    if (d.stop) { Snd.fx('tap'); return stop(d.stop); } if (d.ride) return ride(d.ride);
    if (d.qty) { qty = +d.qty; Snd.fx('tap'); return redraw(market); } if (d.sq) { sellQty = +d.sq; Snd.fx('tap'); return redraw(cafe); }
    if (d.buy) { Snd.fx(Sim.buy(s, d.buy, qty) ? 'buy' : 'no'); return redraw(market); } if (d.learn) { if (Sim.buyRecipe(s, d.learn)) { Snd.fx('win'); toast(`${Art.img('cake', d.learn, 34)}You can bake ${REC[d.learn].name} now`); redraw(market); } return; }
    if (d.sell) { const n = Math.min(sellQty, s.cup[d.sell]), w = wanted(d.sell), sellIt = () => { Sim.sell(s, d.sell, n); Snd.fx('coin'); redraw(cafe); }; const q = Sim.quest(s), left = s.cup[d.sell] - n; if (w && left < w && !(q && q.type === 'sell') && !sellOk[d.sell]) return popup('Those are promised', `<p>You need ${w} boxes of ${REC[d.sell].name} for a goal or an order. Selling now leaves you with ${left}.</p>`, [['Keep them', () => {}], ['Sell anyway', () => { sellOk[d.sell] = 1; sellIt(); }]]); return sellIt(); }
    if (d.hag) { Snd.fx('tap'); return haggle(d.hag); } if (d.take) { Sim.takeOrder(s); Snd.fx('bell'); return redraw(cafe); } if (d.fill) { if (Sim.fillOrder(s, s.orders[+d.fill])) { Snd.fx('win'); toast('Order delivered'); redraw(cafe); } return; }
    if (d.own) { if (Sim.buyBakery(s)) { Snd.fx('win'); keep(); paint(); place(); picked = null; redraw(bakeryView); story(); } return; } if (d.up) { if (Sim.upgrade(s)) { Snd.fx('win'); redraw(bakeryView); } return; }
    if (d.pick) { picked = d.pick; Snd.fx('tap'); return redraw(bakeryView); } if (d.kit) { verdict = ''; mixing = []; Snd.fx('tap'); return kitchen(); } if (d.shift) return shift();
    if (d.staff) { const n = Sim.setLine(s, picked); Snd.fx('coin'); if (n) toast(`${Art.img('cake', picked, 34)}Baked ${boxes(n)} of ${REC[picked].name}`); redraw(bakeryView); return story(); }
    if (d.mix) { const i = d.mix; mixing = mixing.includes(i) ? mixing.filter(x => x !== i) : [...mixing, i]; verdict = ''; Snd.fx('tap'); return redraw(kitchen); } if (d.try) return tryMix();
  });
  const sellOk = {};
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), t = top();
    if (t === '#line' && /^[1-5]$/.test(k)) { if (!e.repeat) Bake.press(+k - 1); e.preventDefault(); return; }
    if (k === 'm' && !e.repeat) { const quiet = Snd.mute(); toast(quiet ? 'Sound off' : 'Sound on', 1800); if (t === '#pause') pause(true); return; }
    if (k === 'p' && mode !== 'home' && !e.repeat) { if (t === '#pause') pause(false); else if (t !== '#how' && t !== '#talk' && t !== '#pop') pause(true); return; }
    if (k === 'escape') { if (t === '#how') show('#how', false); else if (t === '#pause') pause(false); else if (t === '#line') pause(true); else if (t === '#sheet') close(); else if (!t && mode === 'map' && !moving) go('town'); else if (!t) pause(true); return; }
    if (k === 'tab' && t) { const f = [...$(t).querySelectorAll('button:not(:disabled),a[href]')].filter(x => x.offsetParent); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i < 0 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); } }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (s) keep(); if (Bake.on && $('#pause').hidden) pause(true); } });
  new ResizeObserver(size).observe($('#game')); labels(); go('home'); raf = requestAnimationFrame(frame); if (document.fonts) document.fonts.ready.then(() => { place(); });
  if (location.hostname === '127.0.0.1') window.__cj = { get s() { return s; }, set s(v) { s = v; }, go, story, keep, get bake() { return Bake.state; }, press: Bake.press };
})();
