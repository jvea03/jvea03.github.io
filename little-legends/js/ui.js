/* Menus and HUD. Screens are rebuilt each time they are shown. */
(function () {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, ...kids) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    for (const k of kids) if (k != null && k !== false) e.append(k);
    return e;
  };
  const button = (text, cls, onClick) => {
    const b = el('button', 'btn ' + (cls || ''), text);
    b.type = 'button';
    b.onclick = () => { LL.audio.unlock(); LL.audio.play('click'); onClick(b); };
    return b;
  };
  const pic = (source, w, h) => {
    const c = LL.makeCanvas(w, h), g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(source, Math.floor((w - source.width) / 2), Math.floor((h - source.height) / 2));
    return c;
  };
  const face = id => pic(LL.sprite(id).normal.r[0], 24, 26);

  function show(node, dim) {
    const s = $('screen');
    s.replaceChildren(node);
    s.className = dim ? 'dim' : '';
    s.scrollTop = 0;
    $('banner').hidden = true;
    const first = s.querySelector('[data-focus]');
    if (first) first.focus({ preventScroll: true });
  }
  const hide = () => { $('screen').replaceChildren(); };

  function toggles() {
    const set = LL.progress.save.settings, row = el('div', 'row');
    row.dataset.toggles = ''; // the arcade's "How to earn stars" button goes in here, see /games/info.js
    const items = [['music', 'Music'], ['sfx', 'Sound'], ['shake', 'Screen shake'], ['numbers', 'Damage numbers']];
    for (const [key, label] of items) {
      const text = () => label + ': ' + (set[key] ? 'On' : 'Off');
      row.append(button(text(), '', b => {
        set[key] = !set[key];
        LL.audio.opts.music = set.music; LL.audio.opts.sfx = set.sfx;
        LL.progress.write();
        b.textContent = text();
      }));
    }
    if (document.documentElement.requestFullscreen) row.append(button('Fullscreen', '', () => LL.ui.fullscreen()));
    return row;
  }

  const UI = (LL.ui = {
    hide,
    fullscreen() {
      const d = document;
      if (d.fullscreenElement) d.exitFullscreen();
      else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => {});
    },

    title() {
      const home = el('a', 'btn', '‹ Arcade');
      home.href = '/games/';
      const play = button('Play', 'big', () => UI.select());
      play.dataset.focus = 1;
      show(el('div', 'panel',
        el('h1', '', 'Little', el('br'), 'Legends'),
        el('p', 'sub', 'Tiny heroes. Enormous hordes. Ten legends, five worlds: survive, fuse with your friends and bonk every boss.'),
        play,
        el('div', 'row',
          button('How to play', '', () => UI.help()),
          button('Records  ★ ' + LL.progress.stars() + '/30', '', () => UI.records()),
          button('Settings', '', () => UI.settings()),
          home,
        ),
      ));
    },

    select() {
      const P = LL.progress;
      let chosen = P.isOpen(P.save.last) ? P.save.last : 'bonk';
      const grid = el('div', 'heroes'), info = el('p', 'sub'), cards = {};
      let world = LL.WORLDS[P.save.world] ? P.save.world : 'meadows';
      const pick = id => {
        const h = LL.HEROES[id];
        if (!P.isOpen(id)) { info.textContent = 'Someone is still out there. Rescue them from a cage, then beat the world\u2019s final boss to keep them.'; return; }
        chosen = id;
        for (const k in cards) cards[k].classList.toggle('sel', k === id);
        info.textContent = h.title + '. ' + h.perk + '. "' + h.quip + '"';
      };
      for (const id in LL.HEROES) {
        const h = LL.HEROES[id], open = P.isOpen(id);
        const card = el('button', 'hero' + (open ? '' : ' locked'), face(id), el('b', '', open ? h.name : '???'), el('small', '', open ? h.attack : 'Locked'));
        card.type = 'button';
        card.onclick = () => { LL.audio.unlock(); LL.audio.play('click'); pick(id); };
        cards[id] = card;
        grid.append(card);
      }
      const worlds = el('div', 'worlds'), worldInfo = el('p', 'worldinfo'), tabs = {};
      const pickWorld = k => {
        world = k;
        for (const n in tabs) tabs[n].classList.toggle('sel', n === k);
        const W = LL.WORLDS[k];
        worldInfo.textContent = 'Difficulty ' + '\u2605'.repeat(W.level) + '\u2606'.repeat(5 - W.level) + '  \u00b7  Boss: ' + LL.BOSSES[W.boss].name + '  \u00b7  ' + W.bossAt.toLocaleString() + ' to defeat';
      };
      for (const k in LL.WORLDS) {
        const b = el('button', '', (P.save.cleared.includes(k) ? '\u2713 ' : '') + LL.WORLDS[k].name);
        b.type = 'button';
        b.onclick = () => { LL.audio.unlock(); LL.audio.play('click'); pickWorld(k); };
        tabs[k] = b;
        worlds.append(b);
      }
      const go = button('Start run', 'big green', () => { P.save.last = chosen; P.save.world = world; P.write(); LL.main.start(chosen, world); });
      go.dataset.focus = 1;
      show(el('div', 'panel', el('h2', '', 'Choose your legend'), grid, info, worlds, worldInfo, el('div', 'row', button('Back', '', () => UI.title()), go)), true);
      pick(chosen);
      pickWorld(world);
    },

    help() {
      const lines = [
        'Move with WASD, the arrow keys, or drag anywhere on a touch screen.',
        'Attacks are automatic. You only have to stay alive and in the right place.',
        'Grab crystals to level up, then pick one of three upgrades (keys 1, 2, 3).',
        'Stand beside a cage to rescue a legend and FUSE. Press Space or the round button to fuse again when it glows.',
        'Beat the world\u2019s final boss to keep the legends you rescued.',
        'Red, orange and purple markings show where an attack is about to land. Get off them.',
        'Max your signature attack and take its partner card to forge a legendary weapon.',
        'Every enemy you defeat fills the meter. Fill it to call out a boss, then fill it again for the world\u2019s final boss.',
        'One run can carry up to five different abilities, so choose a build.',
        'Esc or P pauses. F is fullscreen. M mutes.',
      ];
      const list = el('ul', 'goals');
      for (const t of lines) list.append(el('li', '', t));
      const back = button('Got it', 'big', () => UI.title());
      back.dataset.focus = 1;
      show(el('div', 'panel', el('h2', '', 'How to play'), el('div', 'box', list), back), true);
    },

    records() {
      const P = LL.progress, goals = el('ul', 'goals'), scores = el('ul', 'goals');
      for (const [id, text] of P.GOALS) goals.append(el('li', P.got[id] ? 'on' : '', el('span', '', text), el('i', '', '★★★')));
      for (const s of P.save.scores) scores.append(el('li', 'on', el('span', '', LL.HEROES[s.hero].name + (s.won ? ' (won)' : '') + '  ' + LL.WORLDS[s.world || 'meadows'].name + '  ·  ' + LL.time(s.time) + '  ·  Lv ' + s.level + '  ·  ' + s.kills + ' KO'), el('i', '', s.score.toLocaleString())));
      if (!P.save.scores.length) scores.append(el('li', '', 'No runs yet.'));
      const back = button('Back', 'big', () => UI.title());
      back.dataset.focus = 1;
      show(el('div', 'panel',
        el('h2', '', 'Arcade stars: ' + P.stars() + ' / 30'),
        el('div', 'box', goals),
        el('h2', '', 'Best runs'),
        el('div', 'box', scores),
        back,
      ), true);
    },

    settings() {
      const back = button('Back', 'big', () => UI.title());
      back.dataset.focus = 1;
      show(el('div', 'panel', el('h2', '', 'Settings'), toggles(), back), true);
    },

    pause(game) {
      const have = [game.hero.attack + ' Lv ' + game.weapon.lvl + (game.weapon.evo ? ' (' + game.hero.legend + ')' : '')];
      for (const u of LL.UPGRADES) if (game.taken[u.id]) have.push(u.name + ' ' + game.taken[u.id]);
      for (const ev of LL.EVOLUTIONS) if (game.evolved.includes(ev.id)) have.push(ev.name);
      const resume = button('Resume', 'big green', () => LL.main.resume());
      resume.dataset.focus = 1;
      show(el('div', 'panel',
        el('h2', '', 'Paused'),
        el('div', 'box', el('p', '', have.join('  ·  '))),
        resume,
        toggles(),
        el('div', 'row', button('Restart', '', () => LL.main.start(game.heroId, game.world.id)), button('Give up', '', () => LL.main.quit())),
      ), true);
    },

    levelUp(game, cards, done) {
      const wrap = el('div', 'cards');
      const ready = performance.now() + 350; // so a finger already on the screen does not pick by accident
      let taken = false;
      cards.forEach((c, i) => {
        const art = c.hero ? face(c.hero) : pic(LL.icon(c.icon), 16, 16);
        const card = el('button', 'card' + (c.legend ? ' legend' : ''), art, el('b', '', c.name), el('small', '', c.text), el('em', '', c.note));
        card.type = 'button';
        if (c.color && !c.legend) card.style.setProperty('--c', c.color);
        card.onclick = () => {
          if (taken || performance.now() < ready) return;
          taken = true;
          done(c);
        };
        wrap.append(card);
      });
      show(el('div', 'panel', el('h2', '', 'Level ' + game.p.level + '!'), el('p', 'sub', 'Pick one upgrade'), wrap), true);
      UI.cards = Array.from(wrap.children);
    },

    results(run, news, stars) {
      const stat = (label, value) => el('div', '', el('b', '', value), label);
      const again = button('Play again', 'big green', () => LL.main.start(run.hero, run.world));
      again.dataset.focus = 1;
      const extra = [];
      for (const id of run.unlocked) extra.push(el('p', 'news', LL.HEROES[id].name + ' joins your roster!'));
      for (const id of run.waiting) extra.push(el('p', 'news', 'Beat the final boss to keep ' + LL.HEROES[id].name + '.'));
      for (const t of stars) extra.push(el('p', 'stars', '★★★  ' + t));
      for (const t of news) extra.push(el('p', 'news', t + '!'));
      show(el('div', 'panel',
        el('h2', '', run.won ? LL.WORLDS[run.world].winTitle : 'Bonked!'),
        el('p', 'sub', run.won ? LL.WORLDS[run.world].winText : 'Every legend needs a nap sometimes.'),
        face(run.hero),
        el('div', 'box',
          el('div', 'stats', stat('Score', run.score.toLocaleString()), stat('Survived', LL.time(run.time)), stat('Level', run.level), stat('Defeated', run.kills), stat('Damage', run.damage.toLocaleString()), stat('Arcade stars', LL.progress.stars() + '/30')),
          ...extra,
        ),
        again,
        el('div', 'row', button('Change legend', '', () => UI.select()), button('Main menu', '', () => UI.title())),
      ), true);
      const canvas = $('screen').querySelector('.panel > canvas');
      canvas.style.cssText = 'width:96px;height:104px;image-rendering:pixelated';
    },

    /* ---------- HUD ---------- */
    banner(title, sub, time) {
      const b = $('banner');
      b.replaceChildren(title, sub ? el('small', '', sub) : '');
      b.hidden = false;
      b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
      UI.bannerTime = time;
    },
    tickBanner(dt) {
      if (UI.bannerTime > 0 && (UI.bannerTime -= dt) <= 0) $('banner').hidden = true;
    },
    hudReset() { UI.last = {}; UI.bannerTime = 0; $('banner').hidden = true; },
    hud(game) {
      const last = UI.last, p = game.p;
      const set = (key, value, fn) => { if (last[key] !== value) { last[key] = value; fn(value); } };
      set('xp', Math.round(p.xp / p.need * 100), v => { $('xpbar').firstElementChild.style.width = v + '%'; });
      set('lvl', p.level, v => { $('lvl').textContent = 'Lv ' + v; });
      set('hpw', Math.round(p.hp / p.maxHp * 100), v => { $('hpbar').firstElementChild.style.width = v + '%'; });
      set('hpt', Math.ceil(p.hp) + ' / ' + p.maxHp, v => { $('hpbar').lastElementChild.textContent = v; });
      set('clock', LL.time(game.t), v => { $('clock').textContent = v; });
      const next = game.nextBoss(), shown = game.bossState === 'none' ? Math.min(game.tally, next.count) : -1;
      set('goal', shown + '/' + next.count, () => {
        $('goal').hidden = shown < 0; // the boss health bar takes over during a fight
        if (shown < 0) return;
        $('goal').firstElementChild.textContent = 'Boss: ' + shown.toLocaleString() + ' / ' + next.count.toLocaleString() + ' defeated';
        $('goal').querySelector('i').style.width = shown / next.count * 100 + '%';
      });
      set('kills', game.kills, v => { $('kills').textContent = v; });
      set('fusion', game.fusion ? game.fusion.name + ' ' + Math.ceil(game.fusion.time) + 's' : '', v => { $('fusion-timer').textContent = v; $('fusion-timer').hidden = !v; });
      const boss = game.boss && !game.boss.dead ? game.boss : null;
      set('boss', boss ? Math.ceil(boss.hp / boss.maxHp * 200) : -1, v => {
        $('bossbar').hidden = v < 0;
        if (v < 0) return;
        $('bossbar').querySelector('b').textContent = boss.def.name;
        $('bossbar').querySelector('i').style.width = v / 2 + '%';
      });
      const btn = $('btn-fuse'), can = game.friends.length && !game.fusion;
      set('fbtn', can ? game.friends[game.partnerIndex % game.friends.length] : '', id => {
        btn.hidden = !id;
        if (!id) return;
        const c = btn.querySelector('canvas'), g = c.getContext('2d');
        g.clearRect(0, 0, c.width, c.height);
        g.drawImage(LL.sprite(id).normal.r[0], 1, 2);
      });
      if (can) set('charge', Math.floor(game.charge), v => {
        btn.querySelector('i').style.height = v + '%';
        btn.querySelector('span').textContent = v >= 100 ? 'FUSE!' : v + '%';
        btn.classList.toggle('ready', v >= 100);
      });
    },
  });
})();
