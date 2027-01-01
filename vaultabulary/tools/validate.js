/* Checks every puzzle and plays every vault. Run: node tools/validate.js
   Add "words" to also list other real words the same letters can spell, to spot clues with two answers. */
const path = require('path'), js = f => require(path.join(__dirname, '..', 'js', f));
js('campaign.js'); js('daily.js'); js('rapid.js'); js('core.js');
const VB = globalThis.VB, bad = [], say = m => bad.push(m), flat = VB.campaign.flat();
let locks = 0;

const stem = w => w.length > 4 ? w.slice(0, Math.max(4, w.length - 2)) : w;
function text(where, word, clue, extra, needExtra) {
  if (!/^[A-Z]{3,11}$/.test(word || '')) say(`${where}: bad answer "${word}"`);
  if (!clue || clue.length < 4) say(`${where}: ${word} has no clue`);
  if (needExtra && !extra) say(`${where}: ${word} has no extra clue`);
  for (const c of [clue, extra]) if (c) {
    if (c.length > 90) say(`${where}: ${word} clue is too long (${c.length})`);
    if (/[^\x20-\x7e]/.test(c)) say(`${where}: ${word} odd character in clue`);
    for (const w of c.toUpperCase().match(/[A-Z]+/g) || []) if (w === word || (word.length > 4 && w.startsWith(stem(word))) || (w.length > 3 && word.includes(w))) say(`${where}: clue for ${word} gives it away with "${w}"`);
  }
}
function check(list, where, extra) {
  const seen = {}, pws = {};
  list.forEach((p, i) => {
    const at = `${where} ${i + 1} (${p.pw})`;
    text(at, p.pw, p.clue, p.extra, extra);
    if (pws[p.pw]) say(`${at}: password already used`); pws[p.pw] = 1;
    if (p.locks.length !== p.pw.length) say(`${at}: ${p.locks.length} locks for ${p.pw.length} letters`);
    p.locks.forEach((L, k) => {
      locks++; text(at, L.word, L.clue, L.extra, extra);
      if (!L.word.includes(p.pw[k] || '?')) say(`${at}: ${L.word} has no ${p.pw[k]}`);
      if (L.word === p.pw) say(`${at}: password is also a lock`);
      const key = L.word, gap = where === 'Daily' ? 14 : where === 'Rapid' ? 3 : 99;
      if (key in seen && i - seen[key] < gap) say(`${at}: ${key} already used in ${where} ${seen[key] + 1}`);
      seen[key] = i;
    });
  });
}
check(flat, 'Campaign', true); check(VB.daily, 'Daily', true); check(VB.rapid, 'Rapid', false);
if (flat.length !== 40 || VB.campaign.some(w => w.length !== 10)) say('Campaign is not 4 x 10');
flat.forEach((p, i) => { if (!p.name || !p.art || !p.loot) say(`Campaign ${i + 1}: missing name or treasure`); });

// Play every vault the way a person would: letters only, no hints
const ids = [...flat.map((_, i) => 'c:' + (i + 1)), ...VB.daily.map((_, i) => 'd:' + i), ...VB.rapid.map((_, i) => 'r:' + i), 'lesson'];
const r = VB.rng('test');
for (const id of ids) try {
  const v = VB.build(id), again = VB.build(id);
  if (JSON.stringify(v) !== JSON.stringify(again)) say(`${id}: not the same twice`);
  if (VB.submit(v, v.final) !== 'early') say(`${id}: final lock opens early`);
  for (const L of v.locks) {
    for (const c of L.word) if (VB.type(L, c) < 0) say(`${id}: cannot type ${c} of ${L.word}`);
    if (VB.submit(v, L) !== 'ok') say(`${id}: ${L.word} refused`);
  }
  const got = v.locks.map(L => L.word[L.mark]);
  if (got.slice().sort().join('') !== [...v.pw].sort().join('')) say(`${id}: recovered letters ${got.join('')} do not make ${v.pw}`);
  if (id[0] !== 'l' && !VB.source(id).plain && got.join('') === v.pw) say(`${id}: password letters are already in order`);
  for (const c of v.pw) if (VB.type(v.final, c) < 0) say(`${id}: cannot type ${c} of password ${v.pw}`);
  if (VB.submit(v, v.final) !== 'ok' || !v.open || VB.stars(v) !== 3) say(`${id}: vault did not open with 3 stars`);

  // Now mash random buttons on it. Letters must never be lost or doubled, and hints must always finish the job.
  const m = VB.build(id);
  for (const L of [...m.locks, m.final]) {
    const size = L.tray.length;
    for (let k = 0; k < 60 && !L.done; k++) {
      const x = r();
      if (x < .5) VB.place(L, Math.floor(r() * size)); else if (x < .6) VB.back(L); else if (x < .7) VB.take(L, Math.floor(r() * L.word.length)); else if (x < .75) VB.clear(L); else if (x < .8) VB.shuffle(L, r); else if (x < .85) VB.submit(m, L);
      else { m.hints = 0; VB.hint(m, L, ['letter', 'remove', 'extra'][Math.floor(r() * 3)]); }
      const used = L.slots.filter(s => s !== null);
      if (new Set(used).size !== used.length || L.tray.length !== size || used.some(u => L.tray.find(t => t.id === u).gone)) { say(`${id}: ${L.word} letters broken`); break; }
      if (L.fixed.some((f, i) => f && VB.spell(L)[i] !== L.word[i])) { say(`${id}: ${L.word} revealed letter moved`); break; }
    }
    for (let k = 0; k < 20 && !L.done && VB.canHint(Object.assign(m, { hints: 0 }), L, 'letter'); k++) VB.hint(m, L, 'letter');
    if (!L.done && VB.submit(m, L) !== 'ok') say(`${id}: ${L.word} not solvable by hints`);
  }
} catch (e) { say(`${id}: could not be played (${e.message})`); }

// Days and streaks
const s = {}; for (const d of ['2027-02-27', '2027-02-28', '2027-03-01', '2027-03-01']) VB.finishDay(s, d);
if (s.streak !== 3 || s.best !== 3 || s.total !== 3) say('streak across months is wrong');
VB.finishDay(s, '2027-03-04'); if (s.streak !== 1 || s.best !== 3) say('streak does not reset');
if (VB.streakNow(s, '2027-03-05') !== 1 || VB.streakNow(s, '2027-03-06') !== 0) say('lapsed streak still shows');
if (VB.dailyId('2026-12-30') !== VB.dailyId('2026-12-30') || VB.dailyId('2026-12-31') === VB.dailyId('2027-01-01')) say('daily vault is wrong');

if (process.argv.includes('words')) {
  // Everyday words (from Billy's Wordslide) that the same letters also spell at the same length
  const fs = require('fs'), dir = path.join(__dirname, '..', '..', 'billys-wordslide', 'js', 'dictionary.js');
  const src = fs.readFileSync(dir, 'utf8').match(/LL_DICT = "([^"]+)"/)[1], re = /([0-;A-LP-[])([a-z]+)/g, common = {}; let m, prev = '';
  while ((m = re.exec(src))) { const c = m[1].charCodeAt(0), tier = c < 60 ? 0 : c < 77 ? 1 : 2; prev = prev.slice(0, c - (tier === 0 ? 48 : tier === 1 ? 65 : 80)) + m[2]; if (tier) (common[prev.length] = common[prev.length] || []).push(prev.toUpperCase()); }
  const fits = (w, tray) => { const t = tray.slice(); for (const c of w) { const i = t.indexOf(c); if (i < 0) return false; t.splice(i, 1); } return true; };
  for (const id of ids) { const v = VB.build(id); for (const L of [...v.locks, v.final]) { const o = (common[L.word.length] || []).filter(w => w !== L.word && fits(w, L.tray.map(t => t.c))); if (o.length) console.log(`${id} ${L.word}${L === v.final ? '*' : ''} (${L.clue}): ${o.join(' ')}`); } }
}
console.log(`${ids.length} vaults (${flat.length} campaign, ${VB.daily.length} daily, ${VB.rapid.length} rapid, 1 practice), ${locks} locks`);
console.log('Locks per campaign vault: ' + flat.map(p => p.locks.length).join(' '));
console.log(bad.length ? bad.length + ' PROBLEMS\n' + bad.join('\n') : 'All good');
process.exitCode = bad.length ? 1 : 0;
