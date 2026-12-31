(() => {
  const KEY = 'keycap-carnival-1';
  const $ = id => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const state = Object.assign({ cleared: {}, bestWpm: 0, bestAcc: 0 }, load());

  const LEVELS = [
    { id: 'home', name: 'Home row', keys: 'asdfghjkl', words: ['sad','lad','flash','salad','glad','dash','hall','falls','gala','lash','jag','half'] },
    { id: 'homewords', name: 'Home row words', keys: 'asdfghjkl', words: ['salad','flash','glass','shall','falls','flags','half','dash','glad','hall'] },
    { id: 'top', name: 'Top row', keys: 'qwertyuiopasdfghjkl', words: ['tree','quiet','power','write','your','type','great','party','water','letter'] },
    { id: 'bottom', name: 'Bottom row', keys: 'zxcvbnmasdfghjklqwertyuiop', words: ['zebra','cabin','brave','maze','jump','vivid','box','quiz','snack','pixel'] },
    { id: 'numbers', name: 'Numbers', keys: '1234567890', words: ['12','45','90','18','27','64','33','50','81','76'] },
    { id: 'all', name: 'Full keyboard', keys: 'abcdefghijklmnopqrstuvwxyz', words: ['carnival','keyboard','popcorn','balloon','little','parade','cookie','rocket','garden','friend'] },
  ];
  const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

  let level = null, words = [], idx = 0, typed = '', drops = [], lives = 3, score = 0;
  let correct = 0, wrong = 0, started = 0, raf = 0, last = 0, running = false, classWords = null;

  function show(id) { for (const s of ['home','play','over']) $(s).hidden = s !== id; }
  function unlocked(i) { return i === 0 || !!state.cleared[LEVELS[i - 1].id]; }

  function paintHome() {
    const box = $('levels');
    box.replaceChildren();
    LEVELS.forEach((lv, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.disabled = !unlocked(i);
      b.textContent = lv.name + (state.cleared[lv.id] ? ' ★' : '');
      b.onclick = () => start(lv);
      box.append(b);
    });
    $('best').textContent = `${state.bestWpm || 0} WPM · ${state.bestAcc || 0}%`;
    show('home');
  }

  function activeWords(lv) {
    if (classWords && classWords.length) return classWords.slice();
    return lv.words.slice();
  }

  function start(lv) {
    level = lv;
    words = activeWords(lv);
    idx = 0; typed = ''; drops = []; lives = 3; score = 0; correct = 0; wrong = 0;
    started = Date.now(); running = true; last = performance.now();
    $('levelName').textContent = lv.name;
    paintKeys();
    spawn();
    show('play');
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
    hud();
  }

  function spawn() {
    if (idx >= words.length) return;
    const word = words[idx];
    drops.push({ word, y: 8, x: 18 + (idx * 17) % 64, typed: 0 });
  }

  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const speed = 18 + LEVELS.indexOf(level) * 4;
    for (const d of drops) d.y += speed * dt * (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.55 : 1);
    const missed = drops.filter(d => d.y > 92);
    if (missed.length) {
      drops = drops.filter(d => d.y <= 92);
      lives -= missed.length;
      wrong += missed.length;
      if (lives <= 0) return end(false);
      if (!drops.length) { idx++; spawn(); }
    }
    drawDrops();
    raf = requestAnimationFrame(tick);
  }

  function drawDrops() {
    const stage = $('stage');
    stage.replaceChildren();
    for (const d of drops) {
      const el = document.createElement('div');
      el.className = 'drop';
      el.style.left = d.x + '%';
      el.style.top = d.y + '%';
      el.innerHTML = `<b>${d.word.slice(0, d.typed)}</b>${d.word.slice(d.typed)}`;
      stage.append(el);
    }
    const cur = drops[0];
    $('prompt').innerHTML = cur ? `<span id="typed">${cur.word.slice(0, cur.typed)}</span>${cur.word.slice(cur.typed)}` : '';
  }

  function hud() {
    const mins = Math.max(1 / 60, (Date.now() - started) / 60000);
    const wpm = Math.round((correct / 5) / mins);
    const acc = correct + wrong ? Math.round(correct / (correct + wrong) * 100) : 100;
    $('wpm').textContent = wpm;
    $('acc').textContent = acc + '%';
    $('lives').textContent = lives;
    $('score').textContent = score;
  }

  function paintKeys() {
    const box = $('keys');
    box.replaceChildren();
    const allow = new Set((level ? level.keys : 'abcdefghijklmnopqrstuvwxyz').split(''));
    for (const row of ROWS) {
      const line = document.createElement('div');
      line.className = 'line';
      for (const ch of row) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = ch;
        b.dataset.key = ch;
        if (!allow.has(ch) && !(level && level.id === 'all')) b.classList.add('dim');
        b.onclick = () => press(ch);
        line.append(b);
      }
      box.append(line);
    }
  }

  function press(ch) {
    if (!running || !drops[0]) return;
    const d = drops[0];
    const want = d.word[d.typed];
    if (ch === want) {
      d.typed++; correct++;
      if (window.PlayPolish) PlayPolish.sound('tap');
      if (d.typed >= d.word.length) {
        score += 10 + d.word.length;
        drops.shift();
        idx++;
        if (idx >= words.length && !drops.length) return end(true);
        if (!drops.length) spawn();
      }
    } else { wrong++; if (window.PlayPolish) PlayPolish.sound('bad'); }
    hud();
    drawDrops();
    highlight(ch);
  }

  function highlight(ch) {
    for (const b of $('keys').querySelectorAll('button')) b.classList.toggle('hot', b.dataset.key === ch);
    setTimeout(() => { for (const b of $('keys').querySelectorAll('button')) b.classList.remove('hot'); }, 120);
  }

  function end(won) {
    running = false;
    cancelAnimationFrame(raf);
    const mins = Math.max(1 / 60, (Date.now() - started) / 60000);
    const wpm = Math.round((correct / 5) / mins);
    const acc = correct + wrong ? Math.round(correct / (correct + wrong) * 100) : 100;
    state.bestWpm = Math.max(state.bestWpm || 0, wpm);
    state.bestAcc = Math.max(state.bestAcc || 0, acc);
    if (won && acc >= 80) state.cleared[level.id] = { wpm, acc };
    save(state);
    if (window.TeacherPack && TeacherPack.classOn('keycap')) {
      TeacherPack.record('keycap', { item: level.id, correct: won ? 1 : 0, answer: `${wpm} wpm ${acc}%`, wpm, acc });
    }
    $('overTitle').textContent = won ? 'Carnival clear!' : 'The snacks got away';
    $('overText').textContent = `${wpm} WPM · ${acc}% accuracy · score ${score}`;
    show('over');
    if (won && window.PlayPolish) PlayPolish.win();
  }

  addEventListener('keydown', e => {
    if ($('play').hidden) return;
    if (e.key.length === 1) { e.preventDefault(); press(e.key.toLowerCase()); }
  });
  $('again').onclick = paintHome;
  $('homeBtn').onclick = () => { running = false; cancelAnimationFrame(raf); paintHome(); };

  window.KeycapCarnival = {
    setClassWords(list) { classWords = Array.isArray(list) && list.length ? list : null; },
    startLevel(id) { const lv = LEVELS.find(x => x.id === id) || LEVELS[0]; start(lv); },
    typeText(text) { for (const ch of String(text).toLowerCase()) press(ch); },
    finishWin() { if (level) { idx = words.length; drops = []; end(true); } },
    state: () => state,
    LEVELS,
  };
  paintHome();
})();
