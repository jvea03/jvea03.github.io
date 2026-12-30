/* The battle screen: tiles, the word rack, buttons, and playing back what the rules decided. */
(function (root) {
  const LW = root.LW = root.LW || {}, G = LW.game, U = LW.ui, { $, h, btn, icon, wait } = U, A = LW.audio;
  let scene = null, el = null;

  function build() {
    const s = $('battle'); el = {};
    el.canvas = h('canvas', { role: 'img', 'aria-label': 'The battle. Tap an enemy to aim at it or read about it.' }); el.banner = h('div', { cls: 'banner', 'aria-live': 'polite' });
    el.stage = h('div', { cls: 'stage' }, el.canvas, el.banner, h('div', { cls: 'tl' }, btn('Menu', () => LW.fight && LW.fight.pause(), { icon: 'gear', cls: 'small dim' }), btn('Leave', () => LW.fight && LW.fight.toMap(), { icon: 'map', cls: 'small dim', aria: 'Leave the battle' })), h('div', { cls: 'tr' }, btn('', () => LW.fight && LW.fight.inspect(), { icon: 'book', cls: 'icon small dim', aria: 'About this enemy' })));
    el.hp = h('i'); el.hpn = h('b'); el.hpbox = h('div', { cls: 'hp' }, el.hp, el.hpn); el.sts = h('div', { cls: 'sts' }); el.trick = h('div', { cls: 'trick' }); el.rack = h('div', { cls: 'rack' }); el.info = h('div', { cls: 'info', role: 'status' }); el.tiles = h('div', { cls: 'tiles' }); el.acts = h('div', { cls: 'acts' });
    el.panel = h('div', { cls: 'panel' }, h('div', { cls: 'hud' }, icon('heart'), el.hpbox, el.sts), el.trick, el.rack, el.info, el.tiles, el.acts); s.append(el.stage, el.panel);
    scene = LW.scene = new LW.Scene(el.canvas); el.canvas.addEventListener('pointerdown', e => LW.fight && LW.fight.tap(e.clientX, e.clientY));
    const fit = () => { if (LW.screen === 'battle') { scene.size(); document.documentElement.style.setProperty('--panel', el.panel.offsetHeight + 'px'); } }; addEventListener('resize', fit); if (root.ResizeObserver) new ResizeObserver(fit).observe(el.stage);
  }

  class Fight {
    constructor(b, o) { this.b = b; this.o = o; this.picks = []; this.busy = true; this.seen = new Set(); this.done = new Promise(r => { this.end = r; }); }
    pace(ms) { return wait(ms * (G.settings.fast ? .55 : 1)); }
    async run() {
      if (!el) build(); LW.fight = this; const b = this.b; U.show('battle'); scene.reset(this.o.realm); scene.shown = {}; scene.state = b.snap(); scene.start(); scene.paused = false; document.documentElement.style.setProperty('--panel', el.panel.offsetHeight + 'px');
      this.render(true); A.music(this.o.boss ? (this.o.realm === 'hollow' ? 'hollow' : 'boss') : this.o.realm); b.enemies.forEach(e => scene.act(e.uid, 'rise', .4));
      if (this.o.boss) { A.play('roar'); scene.kick(6); await this.pace(500); if (this.quit) return this.done; if (this.o.pre) await U.talk(this.o.pre); await this.rules(b.boss.def, b.boss.name); } else await this.pace(350);
      if (this.quit) return this.done; this.busy = false; this.render(); this.teach(); return this.done;
    }
    rules(def, name) { return U.modal({ title: name, icon: 'boss', cls: 'slim', body: h('div', {}, U.sprite(scene.art({ id: this.b.boss.id, phase: this.b.boss.phase }), 1.4), h('p', { cls: 'mid note' }, def.def), (this.b.boss.phases ? this.b.boss.phases[this.b.boss.phase].rules : def.rules).map(r => h('div', { cls: 'kv' }, icon('mark', 'sm'), h('span', {}, r))), h('p', { cls: 'mid', style: 'margin-top:10px' }, 'Long words hurt bosses much more than short ones.')), buttons: [{ label: 'Begin', cls: 'red' }] }).result; }

    /* ---- drawing the panel ---- */
    render(fresh) {
      const b = this.b, S = this.view = b.snap(); scene.state = S; this.hud(S);
      el.tiles.textContent = ''; b.tiles.forEach((t, i) => {
        const c = LW.tile(t); const isNew = fresh || !this.seen.has(t.id); const nm = t.off ? 'Erased tile' : (t.sp === 'wild' ? 'Wildcard' : 'Letter ' + t.ch.toUpperCase()) + (t.sp && t.sp !== 'wild' ? ', ' + LW.TILES[t.sp].name : '');
        const d = h('button', { cls: 'tile' + (this.picks.includes(i) ? ' used' : '') + (isNew ? ' new' : ''), type: 'button', disabled: t.off > 0, 'aria-label': nm, 'data-i': i, style: isNew ? 'animation-delay:' + i * 25 + 'ms' : '', onpointerdown: e => { if (e.button === 0) { e.preventDefault(); this.pick(i); } }, onclick: e => { if (e.detail === 0) this.pick(i); } }, c); el.tiles.append(d);
      });
      b.tiles.forEach(t => this.seen.add(t.id)); this.rack();
    }
    hud(S) {
      const p = S.p; el.hp.style.width = p.hp / p.max * 100 + '%'; el.hpn.textContent = p.hp + '/' + p.max; el.hpbox.classList.toggle('low', p.hp < p.max * .3); el.sts.textContent = '';
      const add = (k, n) => { const [nm, tx] = LW.STATUS[k]; el.sts.append(h('button', { cls: 'st', type: 'button', title: nm + ': ' + tx, 'aria-label': nm + ' ' + (n || ''), onclick: () => U.toast(tx, { head: nm, icon: k }) }, icon(k), n || '')); }; if (p.block) add('block', p.block); for (const k in p.st) add(k, p.st[k].t < 50 ? p.st[k].t : '');
      el.banner.textContent = ''; if (S.edict) el.banner.append(h('div', {}, 'Edict: ' + S.edict)); if (S.seal) el.banner.append(h('div', { cls: 'sealed' }, 'Magic words are sealed (' + S.seal + '). Special tiles are stronger.')); if (S.clue) el.banner.append(h('div', {}, 'Webster: “' + S.clue + '”' + (this.b.clue ? ' (' + this.b.clue.length + ' letters)' : '')));
      if (!this.busy && this.b.secretHere(G.save.obscure)) el.banner.append(h('div', { cls: 'secret' }, icon('star', 'sm'), 'Secret word')); // it says one is there, never which
      const f = S.foes[S.target], d = f && f.hp > 0 && LW.CREATURE(f.id), t = el.trick; t.textContent = ''; if (d) { const el2 = d.weakEl ? LW.ELEMENTS[d.weakEl].name.toLowerCase() + ' magic (like ' + LW.LESSON[d.weakEl].toUpperCase() + ')' : ''; t.append(h('b', {}, f.name + ' '), d.weak || el2 ? 'is weak to ' : '', [d.weak && LW.SHAPES[d.weak].tx, el2].filter(Boolean).join(' and '), d.resist ? h('i', {}, '. Resists ' + LW.SHAPES[d.resist].tx) : ''); }
    }
    rack() {
      const b = this.b, pv = this.picks.length ? b.preview(this.picks) : null; this.pv = pv; el.rack.textContent = ''; const chars = pv ? pv.word : null;
      if (!this.picks.length) el.rack.append(h('p', {}, this.busy ? '...' : 'Tap letters or type a word'));
      this.picks.forEach((i, k) => { const t = b.tiles[i], c = LW.tile(Object.assign({}, t, { as: t.sp === 'wild' && chars ? chars[k] : null })); el.rack.append(h('button', { type: 'button', 'aria-label': 'Remove ' + t.ch, onclick: () => this.pick(i) }, c)); });
      [...el.tiles.children].forEach((d, i) => d.classList.toggle('used', this.picks.includes(i)));
      const I = el.info; I.className = 'info'; I.textContent = ' ';
      if (pv) { I.classList.add('ok'); { I.append(pv.n + ' damage'); if (pv.spell) { I.classList.add('magic'); I.append(' + ' + (b.known.has(pv.word) ? 'magic!' : '...?!')); } else if (pv.cooling) I.append(h('small', {}, '  magic ready in ' + pv.cooling)); if (pv.tag === 'weak') { I.classList.add('weak'); I.append(' weak spot!'); } if (pv.tag === 'resist') I.append(h('small', {}, '  (resisted)')); const w = { echo: 'used already: half', edict: 'breaks the edict', roots: 'roots protect it', plates: pv.word.length >= 5 ? 'cracks a plate' : 'plates absorb it', 'same length': 'same length as last time: half' }, y = pv.why.find(q => w[q]); if (y) I.append(h('small', {}, '  ' + w[y])); } } else if (this.picks.length >= 3) I.append(h('small', {}, 'Not a word'));
      const u = b.itemUsed, items = Object.keys(LW.ITEMS).reduce((n, k) => n + (G.save.items[k] || 0), 0); el.acts.textContent = '';
      el.acts.append(btn('Bag', () => this.bag(), { icon: 'bag', n: items, disabled: this.busy || u || !items, aria: 'Bag, ' + items + ' items' }), btn('Hint', () => this.hint(), { icon: 'hint', n: b.hints, disabled: this.busy || b.hints <= 0, aria: 'Hint, ' + b.hints + ' left' }), btn('New letters', () => this.shuffle(), { icon: 'fresh', n: b.shuffles, disabled: this.busy || b.shuffles <= 0, aria: 'New letters, ' + b.shuffles + ' left' }), btn('Mix', () => this.mix(), { icon: 'swap', disabled: this.busy, aria: 'Mix: move your letters around, free' }), btn('Cast', () => this.cast(), { cls: 'cast ' + (pv ? pv.spell ? 'gold pulse' : 'go' : 'dim'), disabled: this.busy || !pv }));
      $('battle').classList.toggle('busy', this.busy);
    }

    /* ---- input ---- */
    pick(i) { if (this.busy || U.busy()) return; A.wake(); const t = this.b.tiles[i]; if (!t || t.off) return; const k = this.picks.indexOf(i); if (k >= 0) { this.picks.splice(k, 1); A.play('untile'); } else { this.picks.push(i); A.play('tile', this.picks.length - 1); } this.rack(); }
    key(e) {
      const k = e.key; if (this.busy) return; const F = document.activeElement;
      if (/^[a-z]$/i.test(k)) { const c = k.toLowerCase(), T = this.b.tiles, free = T.map((t, i) => i).filter(i => !T[i].off && !this.picks.includes(i)), i = free.find(i => T[i].ch === c && T[i].sp && T[i].sp !== 'wild'), j = i !== undefined ? i : free.find(i => T[i].ch === c && T[i].sp !== 'wild'), w = j !== undefined ? j : free.find(i => T[i].sp === 'wild'); if (w !== undefined) this.pick(w); else A.play('no'); e.preventDefault(); } else if (k === ' ') { this.mix(); e.preventDefault(); } else if (k === 'Backspace') { if (this.picks.length) { this.picks.pop(); A.play('untile'); this.rack(); } e.preventDefault(); } else if (k === 'Enter') { if (this.pv && (!F || F === document.body || !F.closest('.acts .btn:not(.cast), .stage .btn, .tile:focus-visible'))) { this.cast(); e.preventDefault(); } } else if (k === 'Escape') { if (this.picks.length) { this.picks = []; this.rack(); } else this.pause(); e.preventDefault(); } else if (k === 'ArrowLeft' || k === 'ArrowRight') { const n = this.b.enemies.length; let q = this.b.target; for (let s = 0; s < n; s++) { q = (q + (k === 'ArrowLeft' ? n - 1 : 1)) % n; if (this.b.enemies[q].hp > 0) break; } this.b.aim(q); this.retarget(); e.preventDefault(); }
    }
    retarget() { scene.state = this.view = this.b.snap(); this.hud(this.view); this.rack(); }
    tap(x, y) { if (this.busy || U.busy()) return; const i = scene.pickAt(x, y); if (i < 0) return; if (this.b.target !== i && this.b.alive().length > 1) { this.b.aim(i); A.play('click'); this.retarget(); } else this.inspect(); }
    inspect() {
      if (this.busy) return; const b = this.b, e = b.tgt; if (!e) return; const d = e.def, it = b.intent(e), line = (ic, tx) => h('div', { cls: 'kv' }, icon(ic, 'sm'), h('span', {}, tx));
      U.modal({ title: e.name, icon: 'book', cls: 'slim', close: true, body: h('div', {}, U.sprite(scene.art({ id: e.id, phase: e.phase }), d.boss ? 1.3 : 2), h('p', { cls: 'mid note' }, d.def), line(it.k === 'guard' ? 'shield' : it.k === 'frozen' ? 'frost' : it.k, 'Next: ' + it.tx), d.weak ? line('mark', 'Weak to ' + LW.SHAPES[d.weak].tx + '.' + (d.weakTx ? ' ' + d.weakTx : '')) : null, d.weakEl ? line('focus', 'Weak to ' + LW.ELEMENTS[d.weakEl].name.toLowerCase() + ' magic, like ' + [LW.LESSON[d.weakEl]].concat(LW.SPELLS.filter(s => s.el === d.weakEl && s.w !== LW.LESSON[d.weakEl] && b.known.has(s.w)).map(s => s.w)).slice(0, 4).join(', ').toUpperCase() + '.') : null, d.resist ? line('shield', 'Resists ' + LW.SHAPES[d.resist].tx + '.') : null, d.resistEl ? line('shield', 'Resists ' + LW.ELEMENTS[d.resistEl].name.toLowerCase() + ' magic.') : null, (e.phases ? e.phases[e.phase].rules : d.rules || []).map(r => line('charge', r)), e.elite ? line('elite', 'Printed in bold: tougher, but worth more.') : null) });
    }
    pause() { if (this.busy && !this.b.over) { /* still allowed: the playback simply waits behind the window */ } scene.paused = true; const m = LW.screens.pauseMenu(() => this.leave()); m.result.then(() => { scene.paused = false; }); }
    async toMap() { if (scene.paused || U.busy()) return; scene.paused = true; await this.leave(); scene.paused = false; }
    async leave() { if (this.b.over) return; const run = LW.game.save.run, arc = run && run.archive, to = await U.modal({ title: 'Leave the battle?', close: true, cls: 'slim', body: h('p', { cls: 'mid' }, 'This battle starts again if you come back. The rest of your progress is saved.'), buttons: [{ label: 'Stay', cls: 'go' }, arc ? null : { label: 'Back to path', cls: 'teal', value: 'quit' }, { label: arc ? 'World map' : 'All levels', cls: 'red', icon: 'map', value: arc ? 'quit' : 'levels' }].filter(Boolean) }).result; if (to && LW.fight === this) { this.quit = true; scene.stop(); LW.fight = null; this.end(to); } }
    hint() { const ids = this.b.hint(); if (!ids) return; this.picks = ids; A.play('light'); this.rack(); if (!this.b.hinted.full) { el.info.className = 'info magic'; el.info.textContent = 'It starts like this...'; } }
    mix() { if (this.busy) return; const T = this.b.tiles, kept = this.picks.map(i => T[i].id); this.b.mix(); this.picks = kept.map(id => T.findIndex(t => t.id === id)); A.play('shuffle'); this.render(); [...el.tiles.children].forEach((d, i) => { d.style.animationDelay = i * 15 + 'ms'; d.classList.add('mixed'); }); }
    shuffle() { if (this.busy) return; const ev = this.b.reshuffle(); if (!ev) return; this.picks = []; A.play('shuffle'); this.render(); }
    bag() {
      const rows = Object.keys(LW.ITEMS).filter(k => G.save.items[k] > 0).map(k => h('button', { cls: 'row', type: 'button', onclick: () => { const ev = this.b.useItem(k); if (!ev) { U.toast(k === 'potion' ? 'You are already at full health.' : 'That would do nothing right now.'); return; } G.save.items[k]--; G.write(); m.shut(); this.picks = []; this.playback(ev).then(() => { this.busy = false; this.render(); }); } }, icon(k, 'lg'), h('div', { cls: 'grow' }, h('b', {}, LW.ITEMS[k].name + ' ×' + G.save.items[k]), h('small', {}, LW.ITEMS[k].tx)))), m = U.modal({ title: 'Bag', icon: 'bag', close: true, cls: 'slim', body: h('div', {}, h('p', { cls: 'note' }, 'One item each turn. Using one does not end your turn.'), rows) });
    }

    async cast() {
      if (this.busy || !this.pv) return; this.busy = true; U.tip(null); const pv = this.pv, spots = [...el.rack.querySelectorAll('canvas')].map(c => ({ r: c.getBoundingClientRect(), c })), ev = this.b.play(this.picks); if (!ev) { this.busy = false; return; }
      this.lastSpots = spots; this.picks = []; this.word = pv.word; el.rack.textContent = ''; el.info.textContent = ' '; $('battle').classList.add('busy');
      await this.playback(ev); if (this.quit) return; const rare = G.obscure(pv.word); if (rare) { await this.secret(pv.word); if (this.quit) return; U.goals(rare); } const q = LW.QUIPS[pv.word];
      if (this.b.over) return this.finish(); this.busy = false; this.render(); if (q && !G.save.tips['q_' + pv.word]) U.once('q_' + pv.word, q); else this.teach();
    }
    async finish() { await this.pace(this.b.over === 'win' ? 700 : 900); while (scene.paused) await wait(120); if (this.quit) return; scene.stop(); LW.fight = null; this.end(this.b.over); }

    /* ---- letters fly from the rack, past Jot's staff, into the enemy ---- */
    fly(target) {
      const box = $('fly'), h0 = scene.heroPos(), staff = scene.toPage({ x: h0.x + 24, y: h0.y - 50 }), hit = scene.toPage(target), slow = G.settings.fast ? .6 : 1, base = $('app').getBoundingClientRect(); let last = Promise.resolve();
      this.lastSpots.forEach((s, i) => { const c = U.copy(s.c); c.style.width = s.r.width + 'px'; c.style.height = s.r.height + 'px'; box.append(c); const w = s.r.width / 2, hh = s.r.height / 2, at = (x, y, k, r) => `translate(${x - w - base.left}px,${y - hh - base.top}px) scale(${k}) rotate(${r}deg)`, sx = s.r.left + w, sy = s.r.top + hh; const an = c.animate ? c.animate([{ transform: at(sx, sy, 1, 0), offset: 0, filter: 'none' }, { transform: at(staff.x + (i - 3) * 6, staff.y - 14, .8, i % 2 ? 20 : -20), offset: .52, filter: 'brightness(1.3)' }, { transform: at((staff.x + hit.x) / 2, Math.min(staff.y, hit.y) - 34, .62, 160), offset: .76, filter: 'brightness(2)' }, { transform: at(hit.x, hit.y, .22, 360), offset: 1, filter: 'brightness(3)' }], { duration: 620 * slow, delay: i * 42 * slow, easing: 'ease-in', fill: 'both' }) : null; last = wait((620 + i * 42) * slow).then(() => { if (an) an.cancel(); c.remove(); scene.burst(target.x, target.y, ['#fff2a8', '#ffd85c', '#98f0d8', '#ffffff'], 7, 70); }); });
      return last;
    }
    secret(w) { // a word from the hidden list
      const n = G.save.obscure.length; A.play('discover');
      return U.modal({ title: 'Secret word!', icon: 'star', cls: 'slim', body: h('div', { cls: 'mid' }, h('div', { role: 'img', 'aria-label': w, style: 'display:flex;justify-content:center;gap:3px;margin:6px 0 10px' }, w.split('').map((ch, i) => { const c = LW.tile({ id: i, ch, sp: 'gold' }); c.style.cssText = 'width:min(44px,' + (100 / w.length - 1) + '%);height:auto'; return c; })), h('p', { cls: 'mid' }, LW.OBSCURE[w]), n <= 5 ? h('p', { cls: 'mid note' }, n + ' of 5 found') : null), buttons: [{ label: 'Nice!', cls: 'go' }] }).result;
    }
    discover(w) {
      const s = LW.SPELL[w], r = LW.ELEMENTS[s.el].ramp; A.play('discover'); const n = G.save.known.length;
      return new Promise(done => { const f = h('div', { cls: 'found', style: '--c:' + r[2], role: 'dialog', 'aria-label': 'New magic word: ' + w }, h('h3', {}, s.true !== undefined ? 'One of the five magical words!' : s.secret ? 'A secret magic word!' : 'A magic word!'), h('div', { cls: 'w' }, w.split('').map((ch, i) => { const c = LW.tile({ id: i, ch, sp: 'gold' }); c.style.animationDelay = i * .06 + 's'; return c; })), h('p', {}, s.tx), h('p', { cls: 'big', style: 'font-size:20px;color:#b8a8d0' }, 'Written in your spellbook: ' + n)); let over = false; const end = () => { if (over) return; over = true; f.remove(); done(); }; setTimeout(() => f.addEventListener('click', end), 350); setTimeout(end, 5200); $('app').append(f); });
    }

    /* ---- playing the events back ---- */
    async playback(list) {
      this.busy = true;
      for (const e of list) {
        if (this.quit) return; while (scene.paused) await wait(120);
        const S = e.s, at = e.e ? scene.center(e.e) : (() => { const q = scene.heroPos(); return { x: q.x, y: q.y - 30 }; })(), foe = e.e && S.foes.find(f => f.uid === e.e);
        const up = () => { scene.state = S; this.hud(S); };
        switch (e.t) {
          case 'word': scene.pose = 'cast'; scene.anim.hero = { k: 'cast', t: 0, len: .9 }; A.play('cast', e.word.length); if (e.repeat) U.toast('An echo of an old word: half damage.'); await this.fly(at); up(); break;
          case 'hit': {
            up(); scene.act(e.e, 'hurt', .35); const big = e.word ? e.word.length : 3, col = e.dot === 'burn' ? '#ffb050' : e.dot === 'poison' ? '#a8f060' : e.el ? LW.ELEMENTS[e.el].ramp[3] : e.crit ? '#ffe45c' : '#ffffff'; scene.number(at.x + (Math.random() - .5) * 14, at.y - 14, e.n, { color: col, scale: e.crit || e.n >= 25 ? 2 : e.word && big >= 6 ? 2 : 1 });
            if (e.crit) { scene.number(at.x, at.y - 34, e.tag === 'true' ? 'Unlocked!' : 'Critical!', { color: '#ffe45c' }); A.play('crit'); scene.kick(9); scene.blink('#fff2a8', .12); } else if (e.word) { A.play('hit', big); scene.kick(big >= 5 ? big * 1.1 : 1.5); } else A.play('hit', 1);
            if (e.tag === 'weak') scene.number(at.x + 6, at.y + 4, 'Weak!', { color: '#ffb050' }); if (e.tag === 'resist') scene.number(at.x + 6, at.y + 4, 'Resisted', { color: '#b8b8c8' }); if (e.soaked) scene.number(at.x - 10, at.y + 14, 'Blocked ' + e.soaked, { color: '#90c8f0' }); if (e.word) scene.burst(at.x, at.y, ['#ffd85c', '#ffffff', '#f0752a'], 8 + big * 4, 60 + big * 12); await this.pace(e.dot ? 380 : 330); break;
          }
          case 'spell': { const s = LW.SPELL[e.w]; if (e.first) { const g = G.learn([e.w]); G.write(); await this.discover(e.w); U.goals(g); } up(); A.play(s.el); const self = s.fx.every(f => ['heal', 'regen', 'block', 'barrier', 'cleanse', 'revive', 'focus', 'luck', 'reflect', 'again', 'tiles', 'coins', 'shuffles', 'treasure'].includes(f[0])), q = self ? scene.heroPos() : at; if (s.fx.some(f => f[0] === 'all') && s.el !== 'water') S.foes.forEach(f => { if (f.hp > 0) { const z = scene.center(f.uid); scene.magic(s.el, z.x, z.y); } }); else scene.magic(s.el, q.x, self ? q.y - 28 : q.y, s.w.length > 5); scene.number(this.W2(), 60, s.w.toUpperCase() + '!', { color: LW.ELEMENTS[s.el].ramp[3], scale: 2 }); await this.pace(520); break; }
          case 'truth': up(); A.play('light'); scene.magic('light', at.x, at.y, 1); scene.blink('#ffffff', .25); await this.pace(300); break;
          case 'heal': up(); if (e.n > 0) { const q = scene.heroPos(); A.play('heal'); scene.number(q.x, q.y - 52, '+' + e.n, { color: '#a8f090' }); for (let i = 0; i < 14; i++) scene.part({ x: q.x + (Math.random() - .5) * 30, y: q.y - Math.random() * 20, vy: -40, life: .8, c: '#a8f090', size: 2 }); await this.pace(300); } break;
          case 'mend': up(); if (e.n) scene.number(at.x, at.y - 10, '+' + e.n, { color: '#a8f090' }); await this.pace(260); break;
          case 'block': up(); A.play('blockd'); { const q = scene.heroPos(); scene.number(q.x, q.y - 60, 'Block ' + S.p.block, { color: '#90c8f0' }); } await this.pace(260); break;
          case 'eblock': up(); A.play('blockd'); scene.number(at.x, at.y, 'Block ' + foe.block, { color: '#90c8f0' }); await this.pace(300); break;
          case 'status': { up(); const nm = LW.STATUS[e.k][0], q = e.e ? at : { x: scene.heroPos().x, y: scene.heroPos().y - 44 }; scene.number(q.x, q.y - 4, nm, { color: e.bad ? '#ff9a88' : e.e ? '#d8b0ff' : '#98f0d8' }); if (e.bad) A.play('curse'); await this.pace(300); break; }
          case 'note': up(); scene.number(e.e ? at.x : scene.heroPos().x + 20, e.e ? at.y : scene.heroPos().y - 64, e.tx, { color: '#ffe45c' }); await this.pace(340); break;
          case 'cleanse': up(); this.tilesNow(S); scene.number(at.x, at.y - 34, 'Purified', { color: '#ffffff' }); await this.pace(260); break;
          case 'crack': up(); A.play(e.grow ? 'frost' : 'crack'); if (!e.grow) { scene.burst(at.x, at.y, ['#98c4f8', '#e4fbff', '#ffffff'], 26, 120); scene.number(at.x, at.y - 24, e.plates ? 'Crack!' : 'Armor broken!', { color: '#e4fbff' }); scene.kick(5); } else scene.number(at.x, at.y - 24, 'Crystal plates!', { color: '#98c4f8' }); await this.pace(320); break;
          case 'die': { const f = e.s.foes.find(q => q.uid === e.e), i = S.foes.indexOf(f); if (i >= 0) { const p = scene.foePos(i); scene.ghosts.push({ x: p.x, y: p.y, art: scene.art(f), t: 0, len: e.boss ? 1.4 : .5 }); scene.burst(p.x, p.y - 20, ['#fff', '#ffd85c', '#c070d8', '#98f0d8'], e.boss ? 120 : 36, e.boss ? 170 : 90); for (let k = 0; k < (e.boss ? 26 : 6); k++) scene.part({ x: p.x, y: p.y - 24, vx: (Math.random() - .5) * 120, vy: -Math.random() * 90, g: 40, life: 1.2, c: '#fff2a8', ch: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)] }); } up(); A.play(e.boss ? 'crit' : 'die'); if (e.boss) { scene.kick(14); scene.blink('#ffffff', .4); } await this.pace(e.boss ? 1100 : 380); break; }
          case 'refill': up(); this.tilesNow(S); await this.pace(260); break;
          case 'act': { up(); if (e.k === 'charge') { scene.act(e.e, 'windup', .5); A.play('warn'); scene.number(at.x, at.y - 24, 'Charging!', { color: '#ff9a88' }); U.once('charge', 'It is winding up. A heavy blow comes next turn: guard yourself, freeze it, or finish it off!'); } else if (e.k === 'rest') scene.act(e.e, 'hop', .4); else { scene.act(e.e, 'windup', .3); } if (e.k === 'rest' && e.tx) scene.number(at.x, at.y - 16, '...', { color: '#d8c8e4' }); await this.pace(e.k === 'rest' ? 420 : 300); break; }
          case 'ouch': { if (e.e) { scene.act(e.e, 'lunge', .34); await this.pace(150); } up(); const q = scene.heroPos(); if (e.n > 0) { scene.pose = 'hurt'; scene.anim.hero = { k: 'hurt', t: 0, len: .4 }; scene.number(q.x, q.y - 56, '-' + e.n, { color: '#ff9484', scale: e.heavy || e.n > 18 ? 2 : 1 }); A.play('ouch'); scene.kick(e.heavy ? 9 : 3); if (e.heavy) scene.blink('#ff5040', .16); } if (e.soaked) { A.play('blockd'); scene.number(q.x + 14, q.y - 38, 'Blocked ' + e.soaked, { color: '#90c8f0' }); } if (e.dot === 'curse') { A.play('curse'); scene.number(q.x, q.y - 70, 'Cursed tile!', { color: '#ffc0f0' }); } await this.pace(340); break; }
          case 'reflect': up(); A.play('blockd'); scene.act(e.e, 'lunge', .3); scene.number(scene.heroPos().x + 22, scene.heroPos().y - 46, 'Reflected!', { color: '#e4fbff' }); await this.pace(280); break;
          case 'skip': up(); scene.number(at.x, at.y - 10, 'Frozen!', { color: '#c0ecfa' }); A.play('frost'); scene.burst(at.x, at.y, ['#c0ecfa', '#fff'], 20, 60); await this.pace(380); break;
          case 'tiles': up(); this.tilesNow(S, e.ids); if (e.bad && e.ids.length) { A.play('curse'); const m = { frozen: 'Frozen tile! Your words are weaker until you use it.', cursed: 'Cursed tile! Use it in a word before its number runs out.', off: 'A letter has been erased. It will come back.', swap: 'Your letters have changed!' }[e.k]; if (!U.once('t_' + e.k, m)) scene.number(at.x, at.y - 24, { frozen: 'Chilled!', cursed: 'Cursed!', off: 'Erased!', swap: 'Scrambled!' }[e.k], { color: '#ffc0f0' }); } await this.pace(420); break;
          case 'call': up(); scene.act(e.e, 'rise', .4); A.play('nature'); scene.burst(at.x, at.y + 14, ['#6e4a34', '#966c48', '#7cab4c'], 20, 60); await this.pace(360); break;
          case 'edict': up(); A.play('warn'); U.toast(e.tx, { head: 'New edict', icon: 'edict' }); await this.pace(500); break;
          case 'seal': up(); A.play('shadow'); U.toast('Magic words will not work for a few turns. Special tiles are stronger instead.', { head: 'Magic is sealed', icon: 'seal' }); await this.pace(500); break;
          case 'unseal': up(); A.play('light'); U.toast('Your magic words work again.', { head: 'The seal breaks', icon: 'word' }); await this.pace(300); break;
          case 'phase': A.play('roar'); scene.kick(12); scene.blink('#ffffff', .4); await this.pace(500); up(); scene.act(e.e, 'rise', .5); if (e.say) U.toast(e.say, { icon: 'boss', stay: 3.4 }); if (foe && foe.id === 'hollow') { await this.pace(500); await U.talk(LW.FINALE.phases[e.phase]); await U.modal({ title: e.name, icon: 'boss', cls: 'slim', body: h('div', {}, U.sprite('hollow' + e.phase, 1.3), e.rules.map(r => h('p', { cls: 'mid' }, r))), buttons: [{ label: 'Bring it on', cls: 'red' }] }).result; } await this.pace(400); break;
          case 'revive': up(); A.play('discover'); scene.magic('light', scene.heroPos().x, scene.heroPos().y - 28, 1); scene.number(scene.heroPos().x, scene.heroPos().y - 60, 'Up again!', { color: '#ffe45c', scale: 2 }); await this.pace(700); break;
          case 'win': up(); scene.pose = 'cheer'; scene.anim.hero = { k: 'cheer', t: 0, len: 3 }; A.play('win'); await this.pace(500); break;
          case 'lose': up(); A.play('lose'); scene.dark = .45; await this.pace(700); break;
          default: up();
        }
      }
    }
    W2() { return scene.W / 2; }
    tilesNow(S, zap) { [...el.tiles.children].forEach((d, i) => { const t = S.tiles[i], c = d.querySelector('canvas'); if (!t) return; LW.drawTile(c, t); d.disabled = t.off > 0; d.classList.remove('used', 'zap', 'new'); if (zap && zap.includes(t.id)) { void d.offsetWidth; d.classList.add('zap'); } if (!this.seen.has(t.id)) { this.seen.add(t.id); void d.offsetWidth; d.classList.add('new'); } }); }

    /* Webster explains one thing at a time, the first time it matters. */
    teach() {
      const b = this.b, tips = G.save.tips, T = b.tiles; if (this.o.tutorial && !tips.t1 && b.turn === 1) { tips.t1 = 1; return U.tip('Tap letters to spell a word of 3 or more, then press Cast. Psst: try FIRE.', 0); }
      if (this.o.tutorial && !tips.t2) { U.once('t2', 'Longer words hit much harder. The little sign over its head shows what it will do next.'); return; } if (this.o.tutorial && !tips.t3 && b.turn > 2) { U.once('t3', 'Stuck? Mix moves your letters around so you can see new words. It is free. Hint shows how a word starts.'); return; }
      if (b.alive().length > 1 && !b.boss && U.once('aim', 'More than one! Tap an enemy to aim at it.')) return; if (b.tgt && b.tgt.def.weak && U.once('weak', 'Look under the picture: every creature has a kind of word it cannot stand.')) return; if (b.found.length && U.once('cool', 'Magic words need a rest after each use, but they still work as ordinary words.')) return; if (b.p.block > 3 && U.once('block', 'The blue number is your block. It soaks up damage and fades a little each turn.')) return;
      for (const k of ['heal', 'gold', 'shield', 'charge', 'wild', 'legend']) if (T.some(t => t.sp === k) && U.once('sp_' + k, LW.TILES[k].name + '! ' + LW.TILES[k].tx)) return;
    }
  }
  LW.startFight = (b, o) => new Fight(b, o || {}).run();
})(typeof window === 'undefined' ? globalThis : window);
