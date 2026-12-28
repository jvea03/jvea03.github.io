/* Menus: title, garage, match setup, achievements, settings, pause and results. */
(function () {
  const SS = window.SS;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const P = () => SS.progress;

  const state = { screen: 'title', tab: 'chassis', tryOn: {}, mode: 'derby', back: 'title' };
  let app = null;

  /* The equipped build plus any parts being tried on. */
  const mockup = () => ({ ...P().loadout(), ...state.tryOn });
  const scrapTag = n => `<span class="scrap">${n}</span>`;
  const starsTag = () => `<span class="stars">★ ${P().stars()}/30</span>`;
  const bar = (title, back = 'title') => `<div class="topbar"><button class="btn small" data-go="${back}">‹ Back</button><h2>${title}</h2><div class="wallet">${scrapTag(P().save.scrap)}${starsTag()}</div></div>`;

  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const MODE_CARDS = [
    ['derby', 'Demolition Derby', 'Eight heaps go in. The last one rolling wins.'],
    ['boss', 'Boss Fight', 'Pick a boss, dodge the warnings, hit the weak spot, win its special.'],
    ['cup', 'Junkyard Cup', 'Four events against the same rivals, then the Junk King.'],
    ['rush', 'Scrap Rush', 'Grab the most scrap in 100 seconds. Wrecks spill half of theirs.'],
    ['king', 'King of the Heap', 'Hold the golden circle. Alone on it scores double.'],
    ['test', 'Test Drive', 'Punching-bag cars, no pressure. Free to try unbought parts.'],
  ];
  const record = id => {
    const r = P().save.records[id];
    if (id === 'cup') return P().save.cups ? 'Won ' + P().save.cups + (P().save.cups > 1 ? ' times' : ' time') : '';
    if (id === 'derby') return P().save.totals.wins ? 'Won ' + P().save.totals.wins : '';
    if (id === 'boss') return Object.keys(SS.BOSSES).filter(b => P().save.bosses[b]).length + ' of ' + Object.keys(SS.BOSSES).length + ' beaten';
    return r ? 'Best ' + r.best + ' ' + SS.MODES[id].unit : '';
  };
  const eventName = e => (e.mode === 'boss' ? SS.BOSSES[e.boss].name : SS.MODES[e.mode].name + ', ' + SS.ARENAS[e.arena].name);

  /* The part of the play screen under the mode cards: which boss, which arena, or the cup so far. */
  function modeOptions() {
    const s = P().save.settings;
    if (state.mode === 'boss') {
      return `<h3>Pick your boss</h3><div class="bosses">${Object.entries(SS.BOSSES).map(([id, b]) => {
        const rec = P().save.bosses[id], prize = SS.PARTS.ability[b.part];
        return `<button class="card boss ${s.boss === id ? 'on' : ''}" data-boss="${id}"><img src="${SS.icon('chassis', id)}" alt=""><b>${b.name}</b><small>${b.title}</small><span class="skulls" aria-label="Difficulty ${b.level} of 4">${'●'.repeat(b.level)}${'○'.repeat(4 - b.level)}</span><span>${b.text}</span><em>${rec ? `✓ Beaten${rec.wins > 1 ? ' x' + rec.wins : ''}, best ${clock(rec.best)}` : 'Prize: ' + prize.name}</em></button>`;
      }).join('')}</div>`;
    }
    if (state.mode === 'cup') {
      const c = P().save.cup, at = c ? c.event : 0;
      return `<h3>${c ? 'Cup in progress' : 'The road to the crown'}</h3>
        <ol class="road">${SS.CUP.events.map((e, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}">${i < at ? '✓ ' : i + 1 + '. '}${eventName(e)}</li>`).join('')}</ol>
        ${c ? standings(P().cup.table()) : '<p class="note">Better places score more points. Finish in the top 3 after four events to face the Junk King. Beat him for the Trophy Chrome paint.</p>'}
        ${c ? '<div class="chips"><button class="btn small danger" data-act="cupquit">Give up this cup</button></div>' : ''}`;
    }
    return `<h3>Arena</h3><div class="arenas">${[...Object.entries(SS.ARENAS), ['random', { name: 'Surprise me', text: 'Somewhere different each time.' }]].map(([id, a]) => `<button class="card arena ${s.arena === id ? 'on' : ''}" data-arena="${id}">${id === 'random' ? '<i>?</i>' : `<img src="${SS.arenaIcon(id)}" alt="">`}<b>${a.name}</b><span>${a.text}</span></button>`).join('')}</div>`;
  }
  const standings = rows => `<table class="stand">${rows.map((t, i) => `<tr class="${t.id === 'me' ? 'me' : ''}"><td>${i + 1}</td><td><img src="${SS.icon('driver', t.id === 'me' ? P().loadout().driver : t.id)}" alt=""></td><td>${t.name}</td><td>${t.pts} pts</td></tr>`).join('')}</table>`;

  const SCREENS = {
    title: () => `
      <div class="title">
        <h1><span>Scrapyard</span> Showdown</h1>
        <p class="sub">Bolt on junk. Bonk your friends.</p>
        <div class="menu">
          <button class="btn big go" data-go="play">Play</button>
          <button class="btn big" data-go="garage">Garage</button>
          <button class="btn" data-go="awards">Achievements</button>
          <button class="btn" data-go="settings">Settings</button>
          <button class="btn" data-go="help">How to play</button>
        </div>
        <div class="wallet">${scrapTag(P().save.scrap)}${starsTag()}</div>
        <div class="corner"><a class="btn small" href="../games/">‹ Arcade</a><button class="btn small" data-act="full">⛶ Fullscreen</button></div>
      </div>`,

    play: () => {
      const diff = P().save.settings.difficulty;
      return `${bar('Choose your mayhem')}
      <div class="sheet scroll play">
        <div class="modes">${MODE_CARDS.map(([id, title, text]) => `<button class="card mode ${state.mode === id ? 'on' : ''}" data-mode="${id}"><b>${title}</b><span>${text}</span><em>${record(id)}</em></button>`).join('')}</div>
        ${modeOptions()}
        ${state.mode !== 'test' ? `<div class="chips"><span>Difficulty:</span>${Object.entries(SS.DIFFICULTY).map(([id, d]) => `<button class="chip ${diff === id ? 'on' : ''}" data-diff="${id}">${d.name} <small>scrap x${d.scrap}</small></button>`).join('')}</div>` : ''}
        <div class="chips"><span>Build:</span>${P().save.loadouts.map((l, i) => `<button class="chip ${P().save.slot === i ? 'on' : ''}" data-slot="${i}">${i + 1}. ${esc(SS.PARTS.chassis[l.chassis].name)}</button>`).join('')}</div>
        <div class="row end stick"><button class="btn" data-go="garage">Garage</button><button class="btn big go" data-act="start">${state.mode === 'cup' ? (P().save.cup ? 'Next event' : 'Enter the cup') : state.mode === 'boss' ? 'Fight!' : 'Start!'}</button></div>
      </div>`;
    },

    garage: () => {
      const save = P().save, load = P().loadout(), tab = state.tab;
      const shown = mockup(), trying = Object.keys(state.tryOn).length;
      const before = SS.statBars(load), after = SS.statBars(shown);
      const stats = after.map(([name, v, text], i) => {
        const old = before[i][1], up = v - old, weight = name === 'Weight';
        const cls = Math.abs(up) < 0.005 ? '' : (up > 0) !== weight ? 'better' : 'worse';
        return `<div class="stat ${cls}"><span>${name}</span><i><u style="width:${Math.min(v, old) * 100}%"></u><s style="left:${Math.min(v, old) * 100}%;width:${Math.abs(up) * 100}%"></s></i><em>${text}</em></div>`;
      }).join('');
      const items = Object.entries(SS.PARTS[tab]).filter(([, p]) => !p.hidden).map(([id, p]) => {
        const owned = P().owns(tab, id), on = load[tab] === id, rar = SS.RARITY[p.rarity];
        const tag = on ? 'Equipped' : owned ? 'Owned' : p.prize ? p.prizeText : scrapTag(p.cost);
        const art = tab === 'paint' ? `<i class="swatch" style="background:#${p.hex.toString(16).padStart(6, '0')}"></i>` : `<img src="${SS.icon(tab, id)}" alt="">`;
        return `<button class="card part ${on ? 'on' : ''} ${state.tryOn[tab] === id ? 'sel' : ''}" data-part="${id}" style="--rar:${rar.color}">${art}<b>${esc(p.name)}</b><small>${p.perk ? esc(p.perk) : rar.name}</small><span class="tag">${tag}</span></button>`;
      }).join('');
      const id = shown[tab], part = SS.PARTS[tab][id], owned = P().owns(tab, id);
      const action = load[tab] === id ? '<span class="have">✓ Equipped</span>'
        : owned ? '<button class="btn go" data-act="equip">Equip</button>'
          : part.prize ? `<button class="btn" disabled>${part.prizeText} to win this</button>`
          : save.scrap >= part.cost ? `<button class="btn go" data-act="buy">Buy for ${scrapTag(part.cost)}</button>`
            : `<button class="btn" disabled>Need ${part.cost - save.scrap} more scrap</button>`;
      return `${bar('Garage')}
      <div class="slots">${save.loadouts.map((l, i) => `<button class="chip ${save.slot === i ? 'on' : ''}" data-slot="${i}">Build ${i + 1}</button>`).join('')}</div>
      <div class="statbox">${stats}</div>
      <div class="bench">
        <div class="tabs">${SS.SLOTS.map(([s, n]) => `<button class="tab ${tab === s ? 'on' : ''}" data-tab="${s}">${n}</button>`).join('')}</div>
        <div class="parts">${items}</div>
        <div class="detail"><div><b style="color:${SS.RARITY[part.rarity].color}">${esc(part.name)}</b><p>${part.perk ? '<strong>' + esc(part.perk) + '.</strong> ' : ''}${esc(part.desc || 'A fresh coat. Adds no speed, despite what you have heard.')}</p></div><div class="buy">${action}<button class="btn small" data-act="try">Test drive</button>${trying ? `<button class="btn small" data-act="clear">Undo ${trying} try-on${trying > 1 ? 's' : ''}</button>` : ''}</div></div>
      </div>`;
    },

    awards: () => `${bar('Achievements')}
      <div class="sheet scroll">
        <p class="note">Each one is worth 3 Little Guy Arcade stars and a pile of scrap.</p>
        <div class="awards">${P().GOALS.map(g => `<div class="award ${P().got[g.id] ? 'got' : ''}"><b>${P().got[g.id] ? '★' : '☆'} ${g.name}</b><span>${g.text}</span>${scrapTag(g.reward)}</div>`).join('')}</div>
        <p class="note">Derbies played ${P().save.totals.matches} · won ${P().save.totals.wins} · rivals wrecked ${P().save.totals.kos} · junk smashed ${P().save.totals.props}<br>${Object.entries(SS.BOSSES).map(([id, b]) => (P().save.bosses[id] ? '✓ ' : '○ ') + b.name).join(' · ')} · ${P().save.cups ? '✓' : '○'} Junkyard Cup</p>
      </div>`,

    settings: () => {
      const s = P().save.settings;
      const slider = (k, name) => `<label><span>${name}</span><input type="range" min="0" max="1" step="0.05" value="${s[k]}" data-vol="${k}"></label>`;
      return `${bar('Settings', state.back)}
      <div class="sheet scroll form">
        ${slider('master', 'Volume')}${slider('sfx', 'Effects')}${slider('music', 'Music')}
        <label><span>Graphics</span><select data-set="quality">${['auto', 'low', 'medium', 'high'].map(q => `<option value="${q}" ${s.quality === q ? 'selected' : ''}>${q[0].toUpperCase() + q.slice(1)}${q === 'auto' ? ' (' + app.autoQuality + ')' : ''}</option>`).join('')}</select></label>
        <label><span>Screen shake</span><input type="checkbox" data-set="shake" ${s.shake ? 'checked' : ''}></label>
        <div class="row"><button class="btn" data-act="full">⛶ Fullscreen</button>${state.back === 'title' ? '<button class="btn danger" data-act="reset">Erase progress</button>' : ''}</div>
      </div>`;
    },

    help: () => `${bar('How to play', state.back)}
      <div class="sheet scroll help">
        <div><h3>Keyboard</h3><p><kbd>W A S D</kbd> or arrows: drive<br><kbd>Space</kbd>: handbrake (drift)<br><kbd>E</kbd>: front weapon · <kbd>Q</kbd>: rear weapon<br><kbd>Shift</kbd>: special<br><kbd>R</kbd>: unstick · <kbd>C</kbd>: camera<br><kbd>Esc</kbd> or <kbd>P</kbd>: pause · <kbd>F</kbd>: fullscreen</p></div>
        <div><h3>Touch</h3><p>Left thumb: joystick. Up to go, down to reverse, sideways to steer.<br>Right thumb: the attack buttons. Each shows its weapon and counts down until it is ready again.<br>Turn your phone sideways.</p></div>
        <div><h3>Smash smarter</h3><p>Ram with your <b>nose</b> into their <b>side</b>. Speed and weight add damage.<br>Heavy rivals are tough head-on but <b>soft from the side and behind</b>.<br>Green wrenches repair you. Ramps let you fly.<br>Late in a derby the <b>rust storm</b> closes in: stay inside it.<br><b>Red circles</b> mean something is about to land there.</p></div>
        <div><h3>Attack buttons</h3><p>They sit at the bottom of the screen: click or tap them, or use the key shown on each. Green means ready. The dark part shrinks as it recharges.<br>An empty slot can be filled in the garage.</p></div>
      </div>`,

    pause: () => `<div class="modal"><h2>Paused</h2>
      <button class="btn big go" data-act="resume">Resume</button>
      ${state.cup ? '' : '<button class="btn" data-act="restart">Restart</button>'}
      <button class="btn" data-go="settings">Settings</button>
      <button class="btn" data-go="help">How to play</button>
      <button class="btn" data-act="quit">Quit to ${state.fromGarage ? 'garage' : 'menu'}</button></div>`,

    results: () => {
      const { r, out } = state.result;
      const boss = r.mode === 'boss' && SS.BOSSES[r.boss], timed = SS.MODES[r.mode].timed, c = out.cup;
      const cup = !c ? '' : c.finale ? (c.champion ? `<div class="prize gold">🏆 Junkyard Cup champion! +${c.pay} scrap${c.first ? '. Trophy Chrome paint unlocked!' : ''}</div>` : '<p class="note">The cup is still yours to win. Have another go at him.</p>')
        : standings(c.table) + `<p class="note"><b>${c.qualified ? 'You qualified! The Junk King is waiting.' : c.out ? 'Out of the cup this time: only the top 3 meet the King. Here is 60 scrap for the bus home.' : 'You are #' + c.rank + ' in the cup.'}</b></p>`;
      const again = !c ? 'Again!' : c.champion || c.out ? '' : c.finale ? 'Try again' : c.qualified ? 'Face the King' : 'Next event';
      return `<div class="modal results ${r.won ? 'won' : ''}">
        <h2>${boss ? (r.won ? boss.busted : boss.lost) : timed ? (r.won ? (r.mode === 'rush' ? 'Richest heap!' : 'King of the Heap!') : r.place <= 3 ? 'Podium finish!' : 'Out of time!') : r.won ? 'Last Heap Rolling!' : r.place <= 3 ? 'Podium finish!' : 'Scrapped!'}</h2>
        <p class="note">${boss ? (r.won ? 'Time ' + clock(r.time) + (out.record ? '. New best!' : '') : boss.tip) : `Finished #${r.place} of ${r.table.length}${timed ? ' with ' + Math.floor(r.points) + ' ' + SS.MODES[r.mode].unit + (out.record ? '. New best!' : '') : ''}`}</p>
        <table>${out.lines.map(([n, v]) => `<tr><td>${n}</td><td>${v}</td></tr>`).join('')}<tr class="total"><td>Scrap earned</td><td>${scrapTag(out.total)}</td></tr></table>
        ${out.prize ? `<div class="prize">New special won: ${esc(out.prize)}! Fit it in the garage.</div>` : ''}
        ${cup}
        ${out.goals.map(g => `<div class="award got"><b>★ ${g.name}</b><span>+3 stars</span>${scrapTag(g.reward)}</div>`).join('')}
        <div class="row stick">${again ? `<button class="btn big go" data-act="restart">${again}</button>` : ''}<button class="btn" data-go="garage">Garage</button><button class="btn" data-go="title">Menu</button></div>
      </div>`;
    },
  };

  function render() {
    const root = $('screen'), name = state.screen;
    const keep = root.querySelector('.parts, .scroll'), top = keep && keep.scrollTop, left = keep && keep.scrollLeft;
    const tabs = root.querySelector('.tabs'), tabLeft = tabs ? tabs.scrollLeft : 0;
    root.className = name ? 's-' + name : '';
    root.innerHTML = name ? SCREENS[name]() : '';
    const now = root.querySelector('.parts, .scroll');
    if (now && root.dataset.last === name + state.tab + state.mode) { now.scrollTop = top; now.scrollLeft = left; }
    const t = root.querySelector('.tabs');
    if (t) t.scrollLeft = tabLeft;
    root.dataset.last = name + state.tab + state.mode;
  }

  function show(name) { state.screen = name; render(); if (app) app.screenChanged(name); }

  function init(a) {
    app = a;
    $('screen').addEventListener('click', e => {
      const b = e.target.closest('button, a');
      if (!b) return;
      SS.audio.unlock();
      if (b.tagName === 'A') return;
      SS.audio.play('click');
      const d = b.dataset;
      if (d.go) {
        const from = state.screen;
        if (d.go === 'settings' || d.go === 'help') { if (from === 'title' || from === 'pause') state.back = from; }
        if (d.go === 'title' || d.go === 'garage') { if (app.inMatch()) app.leaveMatch(); }
        show(d.go);
      } else if (d.mode) { state.mode = d.mode; render(); }
      else if (d.boss) { P().save.settings.boss = d.boss; P().write(); render(); }
      else if (d.arena) { P().save.settings.arena = d.arena; P().write(); render(); }
      else if (d.diff) { P().save.settings.difficulty = d.diff; P().write(); render(); }
      else if (d.slot !== undefined) { P().save.slot = +d.slot; P().write(); state.tryOn = {}; render(); app.showCar(P().loadout()); }
      else if (d.tab) { state.tab = d.tab; render(); }
      else if (d.part) {
        if (P().loadout()[state.tab] === d.part) delete state.tryOn[state.tab]; else state.tryOn[state.tab] = d.part;
        render(); app.showCar(mockup());
      }
      else if (d.act) act(d.act);
    });
    $('screen').addEventListener('input', e => {
      const t = e.target, s = P().save.settings;
      if (t.dataset.vol) s[t.dataset.vol] = +t.value;
      else if (t.dataset.set) s[t.dataset.set] = t.type === 'checkbox' ? t.checked : t.value;
      else return;
      P().write(); SS.audio.unlock(); SS.audio.apply();
      if (t.dataset.set === 'quality') app.applyQuality();
    });
  }

  function act(a) {
    const tab = state.tab, id = state.tryOn[tab];
    if (a === 'buy' && id) {
      if (P().buy(tab, id)) {
        P().equip(tab, id); delete state.tryOn[tab]; SS.audio.play('buy');
        const goals = P().check(null);
        render();
        for (const g of goals) toast(`★ ${g.name} +3 stars, +${g.reward} scrap`);
        render();
      } else SS.audio.play('nope');
    } else if (a === 'equip' && id) { P().equip(tab, id); delete state.tryOn[tab]; render(); app.showCar(mockup()); }
    else if (a === 'clear') { state.tryOn = {}; render(); app.showCar(P().loadout()); }
    else if (a === 'try') { state.fromGarage = true; app.startMatch('test', mockup()); }
    else if (a === 'start') { state.fromGarage = false; app.startMatch(state.mode); }
    else if (a === 'resume') app.resume();
    else if (a === 'restart') app.restart();
    else if (a === 'quit') { app.leaveMatch(); show(state.fromGarage ? 'garage' : 'title'); }
    else if (a === 'cupquit') { if (confirm('Give up this Junkyard Cup and start over?')) { P().save.cup = null; P().write(); render(); } }
    else if (a === 'full') app.fullscreen();
    else if (a === 'reset') {
      if (confirm('Erase all scrap, parts, builds and stars for Scrapyard Showdown?')) { P().reset(); state.tryOn = {}; app.showCar(P().loadout()); show('title'); }
    }
  }

  function toast(text) {
    const d = document.createElement('div');
    d.className = 'toast'; d.textContent = text;
    $('toasts').append(d);
    setTimeout(() => d.remove(), 3500);
  }

  SS.ui = { init, show, render, toast, state, mockup };
})();
