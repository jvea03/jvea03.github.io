/* Start-up, the frame loop, and moving between the garage and a match. */
(function () {
  const SS = window.SS;
  const $ = id => document.getElementById(id);
  if (!window.THREE) {
    $('screen').innerHTML = '<div class="modal"><h2>Could not load the 3D engine</h2><p>Check your internet connection and reload the page.</p></div>';
    return;
  }
  const T = window.THREE;
  const canvas = $('view');
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch {
    $('screen').innerHTML = '<div class="modal"><h2>3D is not available</h2><p>This browser or device could not start WebGL.</p></div>';
    return;
  }

  const QUALITY = {
    low: { ratio: 0.85, shadows: 0, particles: 0.45, far: 170 },
    medium: { ratio: 1.3, shadows: 0, particles: 0.8, far: 220 },
    high: { ratio: 2, shadows: 2048, particles: 1.2, far: 260 },
  };
  const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1 && matchMedia('(hover: none)').matches;
  const weak = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 3;
  const autoQuality = weak ? 'low' : touch ? 'medium' : 'high';
  const quality = () => { const q = SS.progress.save.settings.quality; return QUALITY[q === 'auto' ? autoQuality : q] || QUALITY.medium; };
  document.body.classList.toggle('touch', touch);

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const garage = SS.createGarage(canvas);
  let match = null, matchLoad = null, matchMode = null, matchCup = false, matchArena = null, last = 0;
  SS.initIcons(renderer);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality().ratio));
    renderer.setSize(w, h, false);
    for (const cam of [garage.camera, match && match.camera]) if (cam) { cam.aspect = w / h; cam.updateProjectionMatrix(); }
  }
  window.addEventListener('resize', resize);

  const app = {
    autoQuality,
    inMatch: () => !!match,
    showCar: load => garage.show(load),
    /* mode is an id from SS.MODES, or 'cup' to play the next event of the Junkyard Cup. */
    startMatch(mode, loadout) {
      app.leaveMatch();
      const set = SS.progress.save.settings;
      matchCup = mode === 'cup';
      if (matchCup && !SS.progress.save.cup) SS.progress.cup.start(SS.progress.loadout().driver);
      const event = matchCup ? SS.CUP.events[SS.progress.save.cup.event] : { mode, boss: set.boss, arena: set.arena };
      const ids = Object.keys(SS.ARENAS);
      // Bosses fight at home; "random" picks somewhere other than last time.
      const arena = event.mode === 'boss' ? undefined : event.arena === 'random' ? ids.filter(a => a !== matchArena)[(Math.random() * (ids.length - (matchArena ? 1 : 0))) | 0] : event.arena;
      matchArena = arena || matchArena;
      matchMode = mode; mode = event.mode;
      matchLoad = loadout || (mode === 'test' ? SS.progress.loadout() : null);
      match = SS.createMatch({
        mode, boss: event.boss, arena, rivals: matchCup && mode !== 'boss' ? SS.progress.save.cup.rivals : null, difficulty: SS.progress.save.settings.difficulty, loadout: matchLoad || SS.progress.loadout(), quality: quality(),
        onEnd: r => {
          const out = SS.progress.finish(r);
          if (matchCup) out.cup = SS.progress.cup.record(r);
          SS.ui.state.result = { r, out };
          SS.ui.show('results');
          for (const g of out.goals) SS.ui.toast(`★ ${g.name} +3 stars`);
        },
      });
      SS.input.clear();
      SS.input.active = true;
      garage.active = false;
      $('hud').hidden = false;
      SS.audio.unlock(); SS.audio.music(true, mode === 'boss' ? 'boss' : arena);
      SS.ui.show(null);
      resize();
    },
    restart() { app.startMatch(matchMode, matchMode === 'test' ? matchLoad : null); },
    leaveMatch() {
      if (!match) return;
      match.dispose(); match = null;
      SS.input.active = false;
      garage.active = true;
      $('hud').hidden = true;
      garage.show(SS.progress.loadout(), false);
    },
    pause() {
      if (!match || match.paused || match.over) return;
      match.paused = true;
      SS.audio.engine(null); SS.input.clear();
      SS.ui.state.cup = matchCup; SS.ui.show('pause');
    },
    resume() { if (match) { match.paused = false; SS.input.clear(); SS.ui.show(null); } },
    fullscreen() {
      const el = document.documentElement;
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else {
        const go = el.requestFullscreen || el.webkitRequestFullscreen;
        if (!go) { SS.ui.toast('On iPhone, use Share, then Add to Home Screen'); return; }
        Promise.resolve(go.call(el)).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
      }
    },
    applyQuality() { resize(); if (match) SS.ui.toast('Shadows and particles change next match'); },
    screenChanged(name) { if (name === 'garage') garage.show(SS.ui.mockup(), false); else if (name === 'title' || name === 'play') garage.show(SS.progress.loadout(), false); },
  };

  SS.input.setupTouch();
  SS.input.onKey(code => {
    SS.audio.unlock();
    if (code === 'KeyF') app.fullscreen();
    if (!match) return;
    if (code === 'Escape' || code === 'KeyP') { if (match.paused) app.resume(); else app.pause(); }
    if (code === 'KeyC') match.far = !match.far;
    if (code === 'KeyR' && !match.paused && match.countdown <= 0 && match.sim.player.alive && match.sim.player.speed < 6) match.sim.reset(match.sim.player);
  });
  $('btn-pause').addEventListener('click', () => app.pause());
  $('btn-cam').addEventListener('click', () => { if (match) match.far = !match.far; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) app.pause(); SS.audio.suspend(document.hidden); });
  window.addEventListener('pointerdown', () => SS.audio.unlock(), { once: true });

  SS.ui.init(app);
  garage.show(SS.progress.loadout(), false);
  SS.ui.show('title');
  resize();

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    app.tick(dt);
  }
  app.tick = dt => {
    if (match) {
      match.update(dt, match.over ? { throttle: 0, steer: 0, fire: false, fireRear: false, ability: false, brake: true } : SS.input.read());
      renderer.render(match.scene, match.camera);
    } else {
      const s = SS.ui.state.screen;
      // How much of the width the menu covers, so the car can sit beside it.
      const panel = s === 'garage' ? (window.innerWidth > window.innerHeight ? (window.innerHeight <= 520 ? 0.54 : 0.46) : 0.5) : s === 'title' && window.innerWidth > window.innerHeight ? -0.38 : 0;
      garage.update(dt, panel);
      renderer.render(garage.scene, garage.camera);
    }
  };
  requestAnimationFrame(frame);
  SS.app = app;
  SS.debug = { get match() { return match; }, garage, renderer };
})();
