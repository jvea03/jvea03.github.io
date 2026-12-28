/* Wires everything together: the loop, state changes, hotkeys. */
(function () {
  const $ = id => document.getElementById(id);
  const STEP = 1 / 60;
  let game = null, backdrop = null, state = 'menu', last = 0, acc = 0, clock = 0, checkAt = 0, runStars = [];

  function hooks() {
    return {
      banner: (a, b, t) => LL.ui.banner(a, b, t),
      levelUp(cards) {
        const g = game;
        state = 'levelup';
        LL.input.clear();
        LL.ui.levelUp(g, cards, card => { g.choose(card); LL.ui.hide(); state = 'play'; });
      },
      over(run) {
        const g = game;
        // let the last burst play out before the results cover it
        setTimeout(() => {
          if (game !== g || state !== 'play') return;
          end(run);
        }, 1300);
      },
    };
  }
  function end(run) {
    state = 'results';
    const news = LL.progress.record(run);
    const stars = runStars.concat(LL.progress.check(run));
    $('hud').hidden = true;
    LL.audio.mood('menu');
    LL.ui.results(run, news, stars);
  }

  const main = (LL.main = {
    start(heroId, worldId) {
      worldId = worldId || 'meadows';
      LL.audio.unlock(); LL.audio.mood('play');
      LL.input.clear(); LL.ui.hide(); LL.ui.hudReset();
      game = new LL.Game(heroId, worldId, hooks());
      game.viewRadius = LL.render.radius;
      runStars = []; checkAt = 0; acc = 0; state = 'play';
      $('hud').hidden = false;
      $('btn-fuse').hidden = true; $('bossbar').hidden = true; $('fusion-timer').hidden = true;
      game.banner(LL.HEROES[heroId].name, game.world.name, 2);
    },
    pause() {
      if (state !== 'play' || game.over) return;
      state = 'pause';
      LL.input.clear();
      LL.ui.pause(game);
    },
    resume() { if (state === 'pause') { LL.ui.hide(); state = 'play'; } },
    quit() { game.over = true; end(game.summary()); },
    get game() { return game; },
    get state() { return state; },
  });

  function key(e) {
    if (e.code === 'KeyF') LL.ui.fullscreen();
    else if (e.code === 'KeyM') {
      const s = LL.progress.save.settings, on = !(s.music || s.sfx);
      s.music = s.sfx = LL.audio.opts.music = LL.audio.opts.sfx = on;
      LL.progress.write();
      if (state === 'play') LL.ui.banner(on ? 'Sound on' : 'Muted', '', 0.8);
      if (state === 'pause') LL.ui.pause(game);
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      if (state === 'play') main.pause(); else if (state === 'pause') main.resume();
    } else if (state === 'play' && (e.code === 'Space' || e.code === 'KeyE')) { e.preventDefault(); game.tryFuse(); }
    else if (state === 'levelup') {
      const n = ['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code);
      if (n >= 0 && LL.ui.cards[n % 3]) LL.ui.cards[n % 3].click();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now; clock += dt;
    LL.input.pollPad();
    if (state === 'play') {
      acc += dt;
      let steps = 0;
      while (acc >= STEP && state === 'play' && steps++ < 5) {
        game.update(STEP, LL.input.move());
        if (game.over) LL.fx.update(STEP);
        acc -= STEP;
      }
      if (steps >= 5) acc = 0;
      LL.ui.tickBanner(dt);
      // hand out arcade stars the moment they are earned
      if ((checkAt -= dt) <= 0 && !game.over) {
        checkAt = 1;
        const won = LL.progress.check(game.summary());
        if (won.length) { runStars.push(...won); LL.ui.banner('★★★ Arcade stars!', won[0], 1.8); }
      }
      LL.ui.hud(game);
    }
    const view = state === 'menu' || !game ? backdrop : game;
    if (state === 'results') LL.fx.update(dt);
    if (state === 'menu') { // a quiet meadow drifting behind the title
      backdrop.p.x = backdrop.world.w / 2 + Math.cos(clock * 0.07) * 250;
      backdrop.p.y = backdrop.world.h / 2 + Math.sin(clock * 0.09) * 170;
      for (const e of backdrop.enemies) { e.age += dt; }
    }
    LL.render.draw(view, clock);
  }

  function boot() {
    const canvas = $('game'), set = LL.progress.save.settings;
    LL.audio.opts.music = set.music; LL.audio.opts.sfx = set.sfx;
    LL.render.init(canvas);
    LL.input.init(canvas);
    LL.input.onKey = key;
    backdrop = new LL.Game('bonk', 'meadows', {});
    backdrop.scenery = true;
    for (let i = 0; i < 26; i++) {
      const e = backdrop.spawn(LL.pick(['grumpcap', 'grumpcap', 'buzzby', 'spitbud', 'puffball', 'prickle']), backdrop.world.w / 2 + LL.rand(-330, 330), backdrop.world.h / 2 + LL.rand(-230, 230));
      e.face = Math.random() < 0.5 ? -1 : 1;
    }
    addEventListener('resize', () => LL.render.resize());
    document.addEventListener('fullscreenchange', () => LL.render.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { main.pause(); LL.audio.suspend(); }
      else LL.audio.unlock();
    });
    addEventListener('pointerdown', () => LL.audio.unlock());
    addEventListener('keydown', () => LL.audio.unlock());
    $('btn-pause').onclick = () => main.pause();
    $('btn-fuse').addEventListener('pointerdown', e => { e.preventDefault(); if (state === 'play') game.tryFuse(); });
    LL.ui.title();
    requestAnimationFrame(frame);
  }
  boot();
})();
