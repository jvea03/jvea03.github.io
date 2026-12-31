(() => {
  if (!window.PlayKit) return;
  const folder = location.pathname.split('/')[1] || 'game';
  const key = 'lga-play-' + folder;
  const set = PlayKit.settings(key);
  const help = document.body.dataset.help || 'Read the how to play notes, then start.';
  const scene = document.body.dataset.scene || 'doodle';
  const song = document.body.dataset.song || 'meadow';
  const app = document.getElementById('app') || document.getElementById('lga-stage');
  if (!app) return;
  PlayKit.audio.theme(song);
  if (window.PlayScenes) PlayScenes.mount(scene);

  const title = document.createElement('section');
  title.id = 'pk-title';
  title.className = 'card';
  title.innerHTML = PlayKit.mascot() + `<h1>${document.title.split(':')[0]}</h1><p>${help}</p><div class="row"><button class="go" type="button" id="pk-start">Play</button><button type="button" id="pk-how">How to play</button></div>`;
  document.body.append(title);

  const pause = document.createElement('div');
  pause.id = 'pk-pause';
  pause.className = 'pk-pause';
  pause.hidden = true;
  pause.innerHTML = `<div class="card"><h2>Paused</h2>
    <label>Sound <input id="pk-vol" type="range" min="0" max="1" step=".05"></label>
    <label>Music <input id="pk-mus" type="range" min="0" max="1" step=".05"></label>
    <label>Calm <input id="pk-calm" type="checkbox"> Less motion</label>
    <div class="row"><button class="go" type="button" id="pk-resume">Keep going</button><button type="button" id="pk-quit">Title</button></div></div>`;
  document.body.append(pause);

  const bar = document.createElement('div');
  bar.className = 'row';
  bar.innerHTML = `<button type="button" id="pk-pause-btn">Pause</button>`;
  app.append(bar);

  const how = document.createElement('dialog');
  how.innerHTML = `<p>${help}</p><button type="button">Got it</button>`;
  document.body.append(how);
  how.querySelector('button').onclick = () => how.close();

  const sync = () => {
    const s = set.get();
    document.getElementById('pk-vol').value = s.vol;
    document.getElementById('pk-mus').value = s.mus;
    document.getElementById('pk-calm').checked = !!s.calm;
    document.body.classList.toggle('pk-calm', !!s.calm);
  };
  sync();
  const openPause = () => { pause.hidden = false; PlayKit.audio.music(false); };
  const closePause = () => { pause.hidden = true; PlayKit.audio.music(true, set.get()); };
  document.getElementById('pk-pause-btn').onclick = openPause;
  document.getElementById('pk-resume').onclick = closePause;
  document.getElementById('pk-quit').onclick = () => { closePause(); title.hidden = false; PlayKit.audio.music(false); };
  document.getElementById('pk-how').onclick = () => how.showModal();
  document.getElementById('pk-start').onclick = () => {
    PlayKit.wake();
    PlayKit.audio.play('tap', set.get());
    PlayKit.audio.music(true, set.get());
    title.hidden = true;
    try { if (!localStorage.getItem(key + '-seen')) { how.showModal(); localStorage.setItem(key + '-seen', '1'); } } catch {}
  };
  for (const id of ['pk-vol', 'pk-mus']) document.getElementById(id).oninput = e => set.set(id === 'pk-vol' ? 'vol' : 'mus', +e.target.value);
  document.getElementById('pk-calm').onchange = e => set.set('calm', e.target.checked);
  addEventListener('keydown', e => { if (e.key === 'Escape') pause.hidden ? openPause() : closePause(); });
  addEventListener('pointerdown', () => PlayKit.wake(), { once: true });

  window.PlayPolish = {
    settings: set,
    sound(name) { PlayKit.audio.play(name, set.get()); },
    win() {
      PlayKit.audio.play('win', set.get());
      PlayKit.burst(innerWidth / 2, innerHeight / 3, '#ffc72e', 22);
      PlayKit.toast('You did it!');
    },
    lose() { PlayKit.audio.play('lose', set.get()); PlayKit.shake(); },
    bump() { PlayKit.shake(); },
    burst: PlayKit.burst,
  };
})();
