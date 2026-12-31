(() => {
  const parseWords = text => String(text || '').split(/[\n,]+/).map(s => s.trim().toLowerCase()).filter(s => /^[a-z]{3,9}$/.test(s));
  const defaults = ['spell', 'learn', 'write', 'story', 'magic', 'light', 'brave', 'cloud', 'plant', 'smile'];

  function practice(settings) {
    const words = (settings.words && settings.words.length ? settings.words : parseWords(settings.wordText)).slice();
    const list = words.length ? words : defaults;
    const limit = Math.max(0, +settings.timeLimit || 0);
    let i = 0, right = 0, left = limit, timer = 0;
    const root = document.createElement('div');
    root.id = 'lga-practice';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.style.cssText = 'position:fixed;inset:0;z-index:90;background:#2c2230e6;display:flex;align-items:center;justify-content:center;padding:16px;font:700 18px/1.4 Georgia,serif;color:#2c2230';
    const card = document.createElement('div');
    card.style.cssText = 'width:min(520px,100%);background:#fff7e4;border-radius:18px;padding:22px';
    root.append(card);
    document.body.append(root);
    const stop = () => { clearInterval(timer); root.remove(); };
    const show = () => {
      if (i >= list.length) {
        card.innerHTML = `<h2>Practice finished</h2><p>${right} of ${list.length} correct.</p><button type="button" id="pr-close">Close</button>`;
        card.querySelector('#pr-close').onclick = stop;
        return;
      }
      const word = list[i];
      const scramble = word.split('').sort(() => Math.random() - .5).join('');
      card.innerHTML = `<h2>Classroom spelling</h2><p>Word ${i + 1} of ${list.length}${limit ? ` · <span id="pr-time">${left}</span>s` : ''}</p>
        <p>Unscramble: <b>${scramble}</b></p>
        <label>Your spelling <input id="pr-ans" autocomplete="off" spellcheck="false" style="width:100%;min-height:44px;margin-top:6px"></label>
        <p id="pr-fb" role="status"></p>
        <button type="button" id="pr-go">Check</button> <button type="button" id="pr-close">End practice</button>`;
      const input = card.querySelector('#pr-ans');
      input.focus();
      const check = () => {
        const ans = input.value.trim().toLowerCase();
        const ok = ans === word;
        if (ok) right++;
        if (window.TeacherPack) TeacherPack.record('wordsmith', { item: word, correct: ok ? 1 : 0, answer: ans });
        card.querySelector('#pr-fb').textContent = ok ? 'Correct!' : 'It was ' + word + '.';
        i++; setTimeout(show, 800);
      };
      card.querySelector('#pr-go').onclick = check;
      card.querySelector('#pr-close').onclick = stop;
      input.onkeydown = e => { if (e.key === 'Enter') check(); };
      if (limit) {
        left = limit;
        clearInterval(timer);
        timer = setInterval(() => {
          left--;
          const t = card.querySelector('#pr-time');
          if (t) t.textContent = left;
          if (left <= 0) { clearInterval(timer); check(); }
        }, 1000);
      }
    };
    show();
  }

  const game = {
    id: 'wordsmith',
    name: 'The Last Wordsmith',
    path: '/the-last-wordsmith/',
    defaults: { words: defaults.join('\n'), timeLimit: '0', difficulty: 'normal' },
    fields: [
      { key: 'difficulty', label: 'Practice difficulty', type: 'select', options: [['easy', 'Shorter words'], ['normal', 'Any listed words'], ['hard', 'Longer words first']] },
      { key: 'timeLimit', label: 'Seconds per word (0 means no timer)', type: 'number' },
      { key: 'words', label: 'Custom spelling list, one word per line', type: 'textarea', hint: '3 to 9 letters. Classroom practice uses this list. The free adventure stays the same.' },
    ],
    normalize(s) {
      let words = Array.isArray(s.words) ? s.words : parseWords(s.words);
      if (s.difficulty === 'easy') words = words.filter(w => w.length <= 5);
      if (s.difficulty === 'hard') words = words.slice().sort((a, b) => b.length - a.length);
      return { difficulty: s.difficulty || 'normal', timeLimit: String(Math.max(0, Math.min(120, +s.timeLimit || 0))), words, wordText: Array.isArray(s.words) ? s.words.join('\n') : (s.words || '') };
    },
    apply() {},
    practice,
    worksheet(s, key) {
      const words = (s.words && s.words.length ? s.words : parseWords(s.wordText || s.words));
      const rows = words.map((w, i) => `<tr><td>${i + 1}</td><td>${key ? w : w.split('').sort(() => Math.random() - .5).join(' ')}</td><td>${key ? '' : '____________'}</td></tr>`).join('');
      TeacherPack.printHtml('Wordsmith worksheet', `<h1>The Last Wordsmith</h1><p>${key ? 'Answer key' : 'Spelling worksheet'}</p>
        <table><thead><tr><th>#</th><th>${key ? 'Word' : 'Letters'}</th><th>${key ? '' : 'Spelling'}</th></tr></thead><tbody>${rows}</tbody></table>`);
    },
  };

  function boot() {
    if (!window.TeacherPack) return;
    TeacherPack.applyClassLink(game);
    TeacherPack.addButton(game);
    if (new URLSearchParams(location.search).get('practice') === '1' && TeacherPack.classOn('wordsmith')) practice(TeacherPack.classSettings('wordsmith'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
