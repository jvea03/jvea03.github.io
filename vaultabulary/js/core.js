/* The rules of Vaultabulary, with no page code, so tools/validate.js can play every vault in Node.
   Numbers to tune are in RULES. */
(function (G) {
  'use strict';
  const RULES = {
    hints: 5,                                  // hints in one vault
    three: { hints: 0, wrong: 1 },             // three stars: no more than this
    two: { hints: 3, wrong: 4 },               // two stars: no more than this
    rapidTime: 180, lockPts: 100, vaultPts: 300, hintCost: 10, skipCost: 5,
  };

  // Small seeded random numbers, so a vault always looks the same
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => { let a = hash(String(seed)); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const mix = (list, r) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- reading the puzzle files ----------
  const cells = line => line.split('|').map(s => s.trim());
  function readBlock(text) {
    const lines = text.trim().split('\n').map(s => s.trim()).filter(Boolean), v = {};
    if (lines[0][0] === '#') [v.name, v.art, v.loot] = cells(lines.shift().slice(1));
    [v.pw, v.clue, v.extra] = cells(lines.shift());
    v.locks = lines.map(l => { const [word, clue, extra] = cells(l); return { word, clue, extra }; });
    return v;
  }
  const readBlocks = text => text.trim().split(/\n\s*\n/).map(readBlock);
  const readRapid = text => text.trim().split('\n').map(l => {
    const c = cells(l), v = { pw: c[0], clue: c[1], locks: [] };
    for (let i = 2; i < c.length; i += 2) v.locks.push({ word: c[i], clue: c[i + 1] });
    return v;
  });
  const campaign = G.VB_CAMPAIGN.map(readBlocks), daily = readBlocks(G.VB_DAILY), rapid = readRapid(G.VB_RAPID);
  // The practice vault
  const lesson = { name: 'Practice Vault', pw: 'MAP', clue: 'Something that helps you find your way', extra: 'Explorers unfold it', plain: true, extraLetters: 0, locks: [
    { word: 'MOUSE', clue: 'A small rodent', extra: 'It squeaks' }, { word: 'STAR', clue: 'It shines in the night sky', extra: 'You wish on one' }, { word: 'SHIP', clue: 'It sails across the ocean', extra: 'A captain steers it' }] };

  // How many letters that do not belong are mixed in, for each campaign level (1 to 40)
  const strays = n => n <= 4 ? 0 : n <= 10 ? 1 : n <= 25 ? 2 : 3;
  const source = id => {
    const [kind, n] = id.split(':');
    if (kind === 'c') { const i = +n - 1; return Object.assign({ extraLetters: strays(+n), plain: +n <= 5 }, campaign[Math.floor(i / 10)][i % 10]); }
    if (kind === 'd') return Object.assign({ extraLetters: 2 }, daily[+n]);
    if (kind === 'r') return Object.assign({ extraLetters: 1 }, rapid[+n]);
    return lesson;
  };

  // ---------- building a vault ----------
  const STRAY = 'AAEEIIOORSTLNDCUMPHGBYFW';
  function lockOf(word, clue, extra, stray, r) {
    const own = [...word], add = [];
    const pool = mix([...STRAY].filter(c => !own.includes(c)), r);
    for (const c of pool) { if (add.length >= stray) break; if (!add.includes(c)) add.push(c); }
    let tray, tries = 0;
    do tray = mix(own.concat(add), r); while (tray.slice(0, own.length).join('') === word && ++tries < 50);
    return { word, clue, extra: extra || '', tray: tray.map((c, id) => ({ id, c, gone: false })), slots: Array(own.length).fill(null), fixed: Array(own.length).fill(false), extraShown: false, done: false };
  }
  function build(id) {
    const s = source(id), r = rng('vault' + id + s.pw), n = s.locks.length;
    let order = s.locks.map((_, i) => i), tries = 0;
    if (!s.plain) do order = mix(order, r); while (order.map(i => s.pw[i]).join('') === s.pw && ++tries < 50);
    const v = { id, pw: s.pw, name: s.name || '', art: s.art || '', loot: s.loot || '', hints: 0, wrong: 0, open: false, n };
    v.locks = order.map(i => {
      const L = lockOf(s.locks[i].word, s.locks[i].clue, s.locks[i].extra, s.extraLetters, r);
      const spots = [...L.word].map((c, k) => c === s.pw[i] ? k : -1).filter(k => k >= 0);
      L.mark = spots[Math.floor(r() * spots.length)];
      return L;
    });
    // The final lock uses exactly the recovered letters, in the order the locks sit on the door
    v.final = lockOf(s.pw, s.clue, s.extra, 0, r);
    v.final.tray = v.locks.map((L, k) => ({ id: k, c: L.word[L.mark], gone: false }));
    v.final.mark = -1;
    return v;
  }

  // ---------- playing a lock ----------
  const free = L => L.tray.filter(t => !t.gone && !L.slots.includes(t.id));
  const spell = L => L.slots.map(id => id === null ? ' ' : L.tray.find(t => t.id === id).c).join('');
  const full = L => !L.slots.includes(null);
  function place(L, id) {
    const t = L.tray.find(x => x.id === id), i = L.slots.indexOf(null);
    if (L.done || !t || t.gone || L.slots.includes(id) || i < 0) return -1;
    L.slots[i] = id; return i;
  }
  const type = (L, ch) => { const t = free(L).find(x => x.c === ch); return t ? place(L, t.id) : -1; };
  function take(L, i) { if (L.done || L.fixed[i] || L.slots[i] === null) return false; L.slots[i] = null; return true; }
  function back(L) { for (let i = L.slots.length - 1; i >= 0; i--) if (take(L, i)) return i; return -1; }
  const clear = L => { let n = 0; L.slots.forEach((_, i) => { if (take(L, i)) n++; }); return n; };
  const shuffle = (L, r) => { const was = L.tray.map(t => t.id).join(); let k = 0; do L.tray = mix(L.tray, r || Math.random); while (L.tray.map(t => t.id).join() === was && ++k < 20); };
  const ready = v => v.locks.every(L => L.done);
  function submit(v, L) {
    if (L.done) return 'done';
    if (L === v.final && !ready(v)) return 'early';
    if (!full(L)) return 'short';
    if (spell(L) !== L.word) { v.wrong++; return 'wrong'; }
    L.done = true; if (L === v.final) v.open = true;
    return 'ok';
  }

  // ---------- hints ----------
  const stray = L => { // a letter with more copies left than the answer needs
    const need = {}; for (const c of L.word) need[c] = (need[c] || 0) + 1;
    return L.tray.filter(t => !t.gone && !need[t.c]);
  };
  function canHint(v, L, kind) {
    if (L.done || v.hints >= RULES.hints) return false;
    if (kind === 'letter') return spell(L) !== L.word;
    if (kind === 'remove') return stray(L).length > 0;
    return !!L.extra && !L.extraShown;
  }
  function hint(v, L, kind) {
    if (!canHint(v, L, kind)) return null;
    v.hints++;
    if (kind === 'extra') { L.extraShown = true; return { text: L.extra }; }
    if (kind === 'remove') {
      const list = stray(L), t = list.find(x => L.slots.includes(x.id)) || list[0], i = L.slots.indexOf(t.id);
      if (i >= 0) L.slots[i] = null;
      t.gone = true; return { id: t.id, letter: t.c };
    }
    const now = spell(L), i = [...L.word].findIndex((c, k) => now[k] !== c), c = L.word[i];
    let t = free(L).find(x => x.c === c);
    if (!t) { const j = L.slots.findIndex((id, k) => id !== null && !L.fixed[k] && now[k] === c && L.word[k] !== c); t = L.tray.find(x => x.id === L.slots[j]); L.slots[j] = null; }
    L.slots[i] = t.id; L.fixed[i] = true; return { at: i, letter: c };
  }

  const stars = v => v.hints <= RULES.three.hints && v.wrong <= RULES.three.wrong ? 3 : v.hints <= RULES.two.hints && v.wrong <= RULES.two.wrong ? 2 : 1;

  // ---------- days ----------
  const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dayNo = key => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const dailyId = key => 'd:' + ((dayNo(key) - dayNo('2027-01-01')) % daily.length + daily.length) % daily.length;
  // Add a finished day to { last, streak, best, total }. Finishing the same day twice changes nothing.
  function finishDay(s, key) {
    if (s.last && dayNo(key) <= dayNo(s.last)) return s;
    s.streak = s.last && dayNo(key) - dayNo(s.last) === 1 ? s.streak + 1 : 1;
    s.last = key; s.best = Math.max(s.best || 0, s.streak); s.total = (s.total || 0) + 1; return s;
  }
  const streakNow = (s, key) => s.last && dayNo(key) - dayNo(s.last) <= 1 ? s.streak : 0;

  // A level is open while fewer than two vaults before it are unsolved, so one hard vault never blocks the way
  const isOpen = (won, n) => { let miss = 0; for (let i = 1; i < n; i++) if (!won(i)) miss++; return miss < 2; };

  G.VB = { RULES, campaign, daily, rapid, source, build, free, spell, full, place, type, take, back, clear, shuffle, ready, submit, canHint, hint, stars, dayKey, dayNo, dailyId, finishDay, streakNow, isOpen, rng, mix };
})(typeof window === 'undefined' ? globalThis : window);
