/* Presses, drags and types at random on the real page. In the browser console on the game page:
     await eval(await (await fetch('tools/monkey.js')).text())
   It uses the save, so run it in a spare browser. It fast-forwards the game, so it only takes a few seconds. */
(async rounds => {
  const errs = [], A = MP.app, cv = document.querySelector('#view'), R = n => Math.random() * n, seen = {}; addEventListener('error', e => errs.push(e.message + ' ' + e.lineno));
  const E = (t, x, y, id) => cv.dispatchEvent(new PointerEvent(t, { pointerId: id || 1, clientX: x, clientY: y, bubbles: true, button: 0 })), K = (t, key) => dispatchEvent(new KeyboardEvent(t, { key, bubbles: true }));
  const run = s => { for (let i = 0; i < s * 30; i++) A.tick(1 / 30); A.draw(1 / 30); };
  for (let i = 0; i < rounds; i++) {
    const r = R(10);
    if (r < 6) { E('pointerdown', R(innerWidth), R(innerHeight)); E('pointermove', R(innerWidth), R(innerHeight)); run(.05); if (R(1) < .1) E('pointerdown', 5, 5, 2); E(R(1) < .1 ? 'pointercancel' : 'pointerup', R(innerWidth), R(innerHeight)); run(R(6)); }
    else if (r < 7.5) { const k = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', ' ', 'Enter', 'p', 'Escape', 'r', 'm', 'b', '1', '2', '3', '4'][R(15) | 0]; K('keydown', k); run(R(.6)); K('keyup', k); }
    else { const b = [...document.querySelectorAll('button')].filter(x => x.offsetParent && !x.disabled); if (b.length) b[R(b.length) | 0].click(); run(.2); }
    if (A.game) { for (const m of A.game.world.marbles) if (!isFinite(m.x + m.y)) errs.push('lost marble'); seen[A.game.course.n] = 1; }
    if (i % 25 === 0) { dispatchEvent(new Event('resize')); await new Promise(q => setTimeout(q, 20)); }
  }
  return JSON.stringify({ rounds, errs: errs.slice(0, 5), courses: Object.keys(seen), stars: MP.progress.total, screen: A.screen });
})(300);
