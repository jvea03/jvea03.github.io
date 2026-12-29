/* Start-up. */
(function () {
  const LW = window.LW;
  addEventListener('contextmenu', e => { if (e.target.closest('.tiles, .stage')) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) LW.audio.wake(); });
  document.body.classList.toggle('calm', LW.game.settings.calm);
  // Let the page paint "Opening the dictionary" before the busy part.
  requestAnimationFrame(() => setTimeout(() => {
    LW.words.unpack();
    document.documentElement.style.setProperty('--grain', 'url(' + LW.paper.grain().toDataURL() + ')');
    LW.paper.installFont().then(() => LW.screens.title());
  }, 30));
})();
