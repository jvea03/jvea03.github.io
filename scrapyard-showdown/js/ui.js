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
  const bossText = () => {
    const b = P().save.bosses.betty;
    return b ? `Beaten ${b.wins} time${b.wins > 1 ? 's' : ''}. Best time ${clock(b.best)}.` : 'An enormous monster truck with a bow and a temper. Beat her to win her special move.';
  };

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
      const card = (id, title, text) => `<button class="card mode ${state.mode === id ? 'on' : ''}" data-mode="${id}"><b>${title}</b><span>${text}</span></button>`;
      return `${bar('Choose your mayhem')}
      <div class="sheet">
        <div class="row">
          ${card('derby', 'Demolition Derby', 'Eight heaps enter Rusty Acres. The last one still rolling wins. Earns scrap and stars.')}
          ${card('boss', 'Boss: Big Betty', bossText())}
          ${card('test', 'Test Drive', 'Mess about with punching-bag cars. In the garage you can try on parts you have not bought and test drive them free.')}
        </div>
        ${state.mode !== 'test' ? `<div class="chips"><span>Difficulty:</span>${Object.entries(SS.DIFFICULTY).map(([id, d]) => `<button class="chip ${diff === id ? 'on' : ''}" data-diff="${id}">${d.name} <small>scrap x${d.scrap}</small></button>`).join('')}</div>` : ''}
        <div class="chips"><span>Build:</span>${P().save.loadouts.map((l, i) => `<button class="chip ${P().save.slot === i ? 'on' : ''}" data-slot="${i}">${i + 1}. ${esc(SS.PARTS.chassis[l.chassis].name)}</button>`).join('')}</div>
        <div class="row end"><button class="btn" data-go="garage">Garage</button><button class="btn big go" data-act="start">Start!</button></div>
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
        const art = tab === 'paint' ? `<i class="swatch" style="background:#${p.hex.toString(16).padStart(6, '0')}"></i>` : '';
        return `<button class="card part ${on ? 'on' : ''} ${state.tryOn[tab] === id ? 'sel' : ''}" data-part="${id}" style="--rar:${rar.color}">${art}<b>${esc(p.name)}</b><small>${rar.name}</small><span class="tag">${tag}</span></button>`;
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
        <div class="detail"><div><b style="color:${SS.RARITY[part.rarity].color}">${esc(part.name)}</b><p>${esc(part.desc || 'A fresh coat. Adds no speed, despite what you have heard.')}</p></div><div class="buy">${action}<button class="btn small" data-act="try">Test drive</button>${trying ? `<button class="btn small" data-act="clear">Undo ${trying} try-on${trying > 1 ? 's' : ''}</button>` : ''}</div></div>
      </div>`;
    },

    awards: () => `${bar('Achievements')}
      <div class="sheet scroll">
        <p class="note">Each one is worth 3 Little Guy Arcade stars and a pile of scrap.</p>
        <div class="awards">${P().GOALS.map(g => `<div class="award ${P().got[g.id] ? 'got' : ''}"><b>${P().got[g.id] ? '★' : '☆'} ${g.name}</b><span>${g.text}</span>${scrapTag(g.reward)}</div>`).join('')}</div>
        <p class="note">Derbies played ${P().save.totals.matches} · won ${P().save.totals.wins} · rivals wrecked ${P().save.totals.kos} · junk smashed ${P().save.totals.props}${P().save.bosses.betty ? ' · Betty beaten ' + P().save.bosses.betty.wins : ''}</p>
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
        <div><h3>Touch</h3><p>Left thumb: joystick. Up to go, down to reverse, sideways to steer.<br>Right thumb: front and rear weapons, brake and special.<br>Turn your phone sideways.</p></div>
        <div><h3>Smash smarter</h3><p>Ram with your <b>nose</b> into their <b>side</b>. Speed and weight add damage.<br>Heavy rivals are tough head-on but <b>soft from the side and behind</b>.<br>Green wrenches repair you. Ramps let you fly.<br>Late in a derby the <b>rust storm</b> closes in: stay inside it.</p></div>
      </div>`,

    pause: () => `<div class="modal"><h2>Paused</h2>
      <button class="btn big go" data-act="resume">Resume</button>
      <button class="btn" data-act="restart">Restart</button>
      <button class="btn" data-go="settings">Settings</button>
      <button class="btn" data-go="help">How to play</button>
      <button class="btn" data-act="quit">Quit to ${state.fromGarage ? 'garage' : 'menu'}</button></div>`,

    results: () => {
      const { r, out } = state.result;
      const boss = r.mode === 'boss';
      return `<div class="modal results ${r.won ? 'won' : ''}">
        <h2>${boss ? (r.won ? 'Betty is busted!' : 'Flattened by Betty!') : r.won ? 'Last Heap Rolling!' : r.place <= 3 ? 'Podium finish!' : 'Scrapped!'}</h2>
        <p class="note">${boss ? (r.won ? 'Time ' + clock(r.time) + (out.record ? '. New best!' : '') : 'Watch for the red warnings, then go for the tank on her tail.') : `Finished #${r.place} of 8`}</p>
        <table>${out.lines.map(([n, v]) => `<tr><td>${n}</td><td>${v}</td></tr>`).join('')}<tr class="total"><td>Scrap earned</td><td>${scrapTag(out.total)}</td></tr></table>
        ${out.prize ? `<div class="prize">New special won: ${esc(out.prize)}! Fit it in the garage.</div>` : ''}
        ${out.goals.map(g => `<div class="award got"><b>★ ${g.name}</b><span>+3 stars</span>${scrapTag(g.reward)}</div>`).join('')}
        <div class="row"><button class="btn big go" data-act="restart">Again!</button><button class="btn" data-go="garage">Garage</button><button class="btn" data-go="title">Menu</button></div>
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
    if (now && root.dataset.last === name + state.tab) { now.scrollTop = top; now.scrollLeft = left; }
    const t = root.querySelector('.tabs');
    if (t) t.scrollLeft = tabLeft;
    root.dataset.last = name + state.tab;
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
