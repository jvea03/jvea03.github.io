/* Words: unpacks the dictionary, checks words, finds words in a set of letters and deals fair tiles.
   No page code in here, so tools/simtest.js can run it too. */
(function (root) {
  const LW = root.LW = root.LW || {};

  const words = [], masks = [], tiers = [], index = new Map();
  const maskOf = w => { let m = 0; for (let i = 0; i < w.length; i++) m |= 1 << (w.charCodeAt(i) - 97); return m; };
  function unpack() {
    if (words.length) return;
    const re = /([0-9A-R])([a-z]+)/g, src = root.LW_DICT; let m, prev = '';
    while ((m = re.exec(src))) {
      const c = m[1].charCodeAt(0), tier = c < 58 ? 0 : c < 74 ? 1 : 2;
      prev = prev.slice(0, tier === 0 ? c - 48 : tier === 1 ? c - 65 : c - 74) + m[2];
      index.set(prev, words.length); words.push(prev); masks.push(maskOf(prev)); tiers.push(tier);
    }
    root.LW_DICT = null;
    for (let i = 0; i < words.length; i++) if (tiers[i] > 0) common.push(i);
    common.sort((a, b) => words[b].length - words[a].length); // longest first
    for (const i of common) if (tiers[i] === 2 && words[i].length > 3 && words[i].length < 8) easy.push(i);
  }
  const common = [], easy = [];

  const has = w => index.has(w);

  /* letters: array of single characters, '?' for a wildcard. */
  function fits(word, counts, wild) {
    let need = 0; const used = fits.buf; used.fill(0);
    for (let i = 0; i < word.length; i++) {
      const c = word.charCodeAt(i) - 97;
      if (++used[c] > counts[c] && ++need > wild) return false;
    }
    return true;
  }
  fits.buf = new Int8Array(26);
  function tally(letters) {
    const counts = new Int8Array(26); let wild = 0, mask = 0;
    for (const l of letters) if (l === '?') wild++; else { const c = l.charCodeAt(0) - 97; counts[c]++; mask |= 1 << c; }
    return { counts, wild, mask };
  }
  const bits = n => { let c = 0; while (n) { n &= n - 1; c++; } return c; };

  /* First common word with min..max letters that these letters can spell. */
  function findCommon(letters, min, max, rng, easyOnly, accept) {
    const t = tally(letters), n = common.length, off = rng ? Math.floor(rng() * n) : 0;
    for (let k = 0; k < n; k++) {
      const i = common[(k + off) % n], w = words[i];
      if (w.length < min || w.length > max || (easyOnly && tiers[i] < 2)) continue;
      if (t.wild ? bits(masks[i] & ~t.mask) > t.wild : masks[i] & ~t.mask) continue;
      if (fits(w, t.counts, t.wild) && (!accept || accept(w))) return w;
    }
    return null;
  }
  /* The best word by a score function. pool: 'all', 'common' or 'easy'. */
  function best(letters, score, pool, maxLen) {
    const t = tally(letters); let top = null, topScore = -1;
    const list = pool === 'all' ? null : common, n = list ? list.length : words.length;
    for (let k = 0; k < n; k++) {
      const i = list ? list[k] : k, w = words[i];
      if (w.length > (maxLen || 9) || (pool === 'easy' && tiers[i] < 2)) continue;
      if (t.wild ? bits(masks[i] & ~t.mask) > t.wild : masks[i] & ~t.mask) continue;
      if (!fits(w, t.counts, t.wild)) continue;
      const s = score(w); if (s > topScore) { topScore = s; top = w; }
    }
    return top;
  }
  const canSpell = (word, letters) => { const t = tally(letters); return fits(word, t.counts, t.wild); };

  /* Turn picked tiles (with '?') into a real word. prefer(word) returns true for magic words. */
  function resolve(chars, prefer) {
    const s = chars.join('');
    if (!s.includes('?')) return has(s) ? s : null;
    let found = null, rank = -1;
    const parts = s.split('');
    (function go(i, word) {
      if (i === parts.length) {
        const id = index.get(word);
        if (id === undefined) return;
        const r = (prefer && prefer(word) ? 10 : 0) + tiers[id];
        if (r > rank) { rank = r; found = word; }
        return;
      }
      if (parts[i] !== '?') return go(i + 1, word + parts[i]);
      for (let c = 97; c < 123; c++) go(i + 1, word + String.fromCharCode(c));
    })(0, '');
    return found;
  }

  /* ---- dealing tiles ---- */
  const FREQ = { e: 11, a: 9, i: 8, o: 7, u: 3.6, n: 6, r: 6.4, t: 6.4, l: 5.4, s: 5.6, d: 4, g: 3, b: 2.3, c: 3, m: 2.8, p: 2.8, f: 1.9, h: 2.8, v: 1.1, w: 1.6, y: 1.9, k: 1.3, j: .4, x: .45, q: .25, z: .45 };
  const VOWELS = 'aeiou', RARE = 'jqxz';
  const isVowel = c => VOWELS.includes(c);
  function draw(rng, pool) {
    let sum = 0; for (const c of pool) sum += FREQ[c];
    let r = rng() * sum; for (const c of pool) if ((r -= FREQ[c]) <= 0) return c;
    return pool[0];
  }
  const VPOOL = VOWELS.split(''), CPOOL = Object.keys(FREQ).filter(c => !isVowel(c));

  function fill(rng, kept, n) {
    const out = [], all = kept.slice(), total = kept.length + n;
    const cnt = c => all.filter(x => x === c).length;
    const target = Math.round(total * (.33 + rng() * .12)); // 3 or 4 vowels in 9
    for (let i = 0; i < n; i++) {
      const v = all.filter(isVowel).length, left = n - i;
      const wantVowel = v < target && (rng() < (target - v) / left);
      let c, tries = 0;
      do {
        c = draw(rng, wantVowel ? VPOOL : CPOOL); tries++;
      } while (tries < 12 && (cnt(c) >= (c === 'e' ? 2 : RARE.includes(c) ? 1 : 2) || (c === 'q' && !all.includes('u')) || (RARE.includes(c) && all.some(x => RARE.includes(x)))));
      out.push(c); all.push(c);
    }
    return out;
  }
  function missing(word, letters) {
    const t = tally(letters), need = []; let wild = t.wild;
    for (const ch of word) { const c = ch.charCodeAt(0) - 97; if (t.counts[c] > 0) t.counts[c]--; else if (wild > 0) wild--; else need.push(ch); }
    return need;
  }
  function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* How easy a set of letters is to read words in: counts everyday words of 4 to 7 letters. */
  function friendly(letters) {
    const t = tally(letters); let s = 0;
    for (const i of easy) if (!(masks[i] & ~t.mask) && fits(words[i], t.counts, 0)) s += words[i].length < 6 ? 1 : 2;
    return s;
  }
  /* Deal a few sets and keep the friendliest, so the letters never feel like soup. */
  function deal(rng, kept, n, opts) {
    let top = null, most = -1; const tries = (opts && opts.tries) || 6;
    for (let i = 0; i < tries; i++) { const got = dealOnce(rng, kept, n, opts), s = friendly(kept.concat(got)); if (s > most) { most = s; top = got; } }
    return top;
  }

  /* Deal n new letters to go with the kept ones.
     opts.min: always leave a common word at least this long. opts.seeds: words to make possible if we can. */
  function dealOnce(rng, kept, n, opts) {
    const o = opts || {}, min = Math.min(o.min || 4, kept.length + n);
    if (o.seeds && o.seeds.length) {
      const list = shuffle(o.seeds.slice(), rng);
      for (const w of list) {
        const need = missing(w, kept);
        if (need.length > n) continue;
        for (let t = 0; t < 6; t++) {
          const rest = fill(rng, kept.concat(need), n - need.length), got = need.concat(rest), all = kept.concat(got);
          if (t === 5 || (balanced(all) && findCommon(all, min, 9))) return shuffle(got, rng);
        }
      }
    }
    for (let t = 0; t < 14; t++) {
      const got = fill(rng, kept, n), all = kept.concat(got);
      if (balanced(all) && findCommon(all, min, 9)) return got;
    }
    // Random draws did not work out: build the letters around a real word instead.
    for (let len = min; len >= 3; len--) {
      const off = Math.floor(rng() * common.length);
      for (let k = 0; k < common.length; k++) {
        const i = common[(k + off) % common.length], w = words[i];
        if (w.length !== len || tiers[i] < 2) continue;
        const need = missing(w, kept);
        if (need.length <= n) return shuffle(need.concat(fill(rng, kept.concat(need), n - need.length)), rng);
      }
    }
    return fill(rng, kept, n);
  }
  function balanced(all) {
    const v = all.filter(isVowel).length, k = all.length;
    return k < 6 || (v >= Math.floor(k * .23) && v <= Math.ceil(k * .56));
  }

  LW.words = { unpack, has, best, findCommon, canSpell, resolve, deal, friendly, shuffle, isVowel, isRare: c => RARE.includes(c), count: () => words.length,
    randomEasy(rng, min, max) { for (;;) { const i = common[Math.floor(rng() * common.length)]; if (tiers[i] === 2 && words[i].length >= min && words[i].length <= max) return words[i]; } } };
})(typeof window === 'undefined' ? globalThis : window);
