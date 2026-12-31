(() => {
  const parseWords = text => String(text || '').split(/[\n,]+/).map(s => s.trim().toLowerCase()).filter(s => /^[a-z0-9]{1,12}$/.test(s));
  const defaults = ['sad', 'lad', 'flash', 'salad', 'glad', 'dash'];
  const game = {
    id: 'keycap',
    name: 'Keycap Carnival',
    path: '/keycap-carnival/',
    defaults: { words: defaults.join('\n'), level: 'home' },
    fields: [
      { key: 'level', label: 'Starting level', type: 'select', options: [['home', 'Home row'], ['top', 'Top row'], ['bottom', 'Bottom row'], ['numbers', 'Numbers'], ['all', 'Full keyboard']] },
      { key: 'words', label: 'Custom word list, one word per line', type: 'textarea', hint: 'Letters and numbers only, up to 12 characters. A class session uses this list. Free play stays the same.' },
    ],
    normalize(s) {
      const words = Array.isArray(s.words) ? s.words : parseWords(s.words);
      return { level: s.level || 'home', words: words.length ? words : defaults, wordText: Array.isArray(s.words) ? s.words.join('\n') : (s.words || '') };
    },
    apply(settings) {
      if (!window.KeycapCarnival) return;
      KeycapCarnival.setClassWords(settings && settings.words ? settings.words : null);
    },
    worksheet(s, key) {
      const words = s.words && s.words.length ? s.words : defaults;
      const rows = words.map((w, i) => `<tr><td>${i + 1}</td><td>${w}</td><td>${key ? w : '____________'}</td></tr>`).join('');
      TeacherPack.printHtml('Keycap Carnival worksheet', `<h1>Keycap Carnival</h1><p>${key ? 'Answer key' : 'Type these words'}</p><table><thead><tr><th>#</th><th>Word</th><th>${key ? 'Word' : 'Typed'}</th></tr></thead><tbody>${rows}</tbody></table>`);
    },
    csvColumns: ['time', 'student', 'item', 'correct', 'answer', 'wpm', 'acc'],
  };
  function boot() {
    if (!window.TeacherPack) return;
    TeacherPack.applyClassLink(game);
    TeacherPack.addButton(game);
    if (TeacherPack.classOn('keycap')) game.apply(TeacherPack.classSettings('keycap'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
