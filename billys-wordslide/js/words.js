/* Words: unpacks the dictionary, checks words, and deals fair letters.
   No page code in here, so tools/simtest.js can run it too. */
(function (root) {
  const LL = root.LL = root.LL || {};
  const all = new Map();            // word -> 0 valid, 1 common, 2 very common
  const common = [], masks = [], easy = [], easyMasks = [];    // words of 3 to 9 letters that most people know, and which letters each one uses
  const MAX = 15;

  const maskOf = w => { let m = 0; for (let i = 0; i < w.length; i++) m |= 1 << (w.charCodeAt(i) - 97); return m; };
  const bits = n => { let c = 0; while (n) { n &= n - 1; c++; } return c; };

  function unpack() {
    if (all.size) return;
    const re = /([0-;A-LP-[])([a-z]+)/g, src = root.LL_DICT; let m, prev = '';
    while ((m = re.exec(src))) {
      const c = m[1].charCodeAt(0), tier = c < 60 ? 0 : c < 77 ? 1 : 2;
      prev = prev.slice(0, c - (tier === 0 ? 48 : tier === 1 ? 65 : 80)) + m[2];
      all.set(prev, tier);
      if (tier && prev.length <= 9) { common.push(prev); masks.push(maskOf(prev)); if (tier === 2) { easy.push(prev); easyMasks.push(maskOf(prev)); } }
    }
    root.LL_DICT = null;
  }
  const has = w => all.has(w);

  /* letters: single characters, '?' for a wildcard */
  function tally(letters) {
    const counts = new Int8Array(26); let wild = 0, mask = 0;
    for (const l of letters) if (l === '?') wild++; else { const c = l.charCodeAt(0) - 97; counts[c]++; mask |= 1 << c; }
    return { counts, wild, mask };
  }
  const used = new Int8Array(26);
  function fits(word, t) {
    let need = 0; used.fill(0);
    for (let i = 0; i < word.length; i++) { const c = word.charCodeAt(i) - 97; if (++used[c] > t.counts[c] && ++need > t.wild) return false; }
    return true;
  }
  /* Common words these letters can spell. Stops after `limit`. */
  function find(letters, min, max, limit, rng) {
    const t = tally(letters), n = common.length, off = rng ? Math.floor(rng() * n) : 0, out = [];
    for (let k = 0; k < n && out.length < limit; k++) {
      const i = (k + off) % n, w = common[i];
      if (w.length < min || w.length > max) continue;
      const miss = masks[i] & ~t.mask;
      if (miss && (!t.wild || bits(miss) > t.wild)) continue;
      if (fits(w, t)) out.push(w);
    }
    return out;
  }

  /* How many very common words of min to max letters these letters can spell, counting no further than `limit`. */
  function countEasy(letters, min, max, limit) {
    const t = tally(letters); let n = 0;
    for (let i = 0; i < easy.length && n < limit; i++) { const w = easy[i]; if (w.length < min || w.length > max) continue; const miss = easyMasks[i] & ~t.mask; if (miss && (!t.wild || bits(miss) > t.wild)) continue; if (fits(w, t)) n++; }
    return n;
  }

  /* Turn picked letters (with '?') into a real word, choosing the best known one. */
  function resolve(chars) {
    const s = chars.join('');
    if (!s.includes('?')) return has(s) ? s : null;
    let found = null, rank = -1;
    (function go(i, word) {
      if (rank === 2) return;
      if (i === chars.length) { const t = all.get(word); if (t !== undefined && t > rank) { rank = t; found = word; } return; }
      if (chars[i] !== '?') return go(i + 1, word + chars[i]);
      for (let c = 97; c < 123; c++) go(i + 1, word + String.fromCharCode(c));
    })(0, '');
    return found;
  }

  /* ---- dealing letters ---- */
  const FREQ = { e: 11, a: 8.6, i: 7.6, o: 7, u: 3.6, n: 6, r: 6.4, t: 6.6, l: 5.2, s: 5.6, d: 4, g: 2.9, b: 2.2, c: 3.1, m: 2.8, p: 2.8, f: 1.8, h: 2.7, v: 1, w: 1.5, y: 1.9, k: 1.2, j: .32, x: .35, q: .16, z: .35 };
  const VOWELS = 'aeiou', RARE = 'jqxz', AWKWARD = 'jqxzvkwfybu', isVowel = c => VOWELS.includes(c);

  /* Letters that like each other. Now and then a few of them arrive one after another. */
  const FRIENDS = 'ing er st th ed re ch sh es est un ly in at or en al le ar te on ea ight ter'.split(' ');

  function pick(rng, weight) {
    let sum = 0; const list = [];
    for (const c in FREQ) { const w = FREQ[c] * weight(c); if (w > 0) { sum += w; list.push([c, w]); } }
    let r = rng() * sum;
    for (const [c, w] of list) if ((r -= w) <= 0) return c;
    return list[list.length - 1][0];
  }
  class Dealer {
    constructor(rng) { this.rng = rng; this.run = 0; this.dealt = 0; this.sinceSpecial = 0; this.sinceRare = 0; this.last = ''; this.queue = []; this.kindness = .25; }
    /* board: the letters already in play, so a new one can fix what is missing */
    next(board) {
      const n = board.length, count = {}; let v = 0, rare = 0;
      for (const c of board) { count[c] = (count[c] || 0) + 1; if (isVowel(c)) v++; if (RARE.includes(c)) rare++; }
      const share = n ? v / n : .4;
      let pv = .4 + (.4 - share) * 1.5;                       // steer the board back towards 40% vowels
      if (this.run <= -3) pv = 1; else if (this.run >= 2) pv = 0; // never 4 consonants or 3 vowels in a row
      const vowel = this.rng() < Math.max(.12, Math.min(.88, pv)) && pv > 0 || pv >= 1;
      /* The most of one letter a board should hold: tight for awkward letters, looser for useful ones */
      const most = l => RARE.includes(l) ? 1 : Math.max(2, (AWKWARD.includes(l) ? .055 : FREQ[l] / 100 * 1.6) * Math.max(n, 26));
      const friend = this.queue.shift(); let c = null;
      if (friend && (count[friend] || 0) < most(friend) && (isVowel(friend) ? this.run < 2 : this.run > -3) && Math.abs(share - .4) < .12) c = friend; else this.queue = [];
      if (!c) c = pick(this.rng, l => {
        if (isVowel(l) !== vowel) return 0;
        if (RARE.includes(l) && (rare >= 2 || this.dealt < 28 || this.sinceRare < 12)) return 0;
        if (l === 'q' && !count.u) return 0;
        const have = count[l] || 0, fair = Math.max(1, FREQ[l] / 100 * Math.max(n, 24));
        return have >= most(l) ? .004 : (l === this.last ? .2 : 1) * (have > fair + 1 ? .15 : have > fair ? .5 : have === 0 ? 1.4 : 1);
      });
      if (!friend && !this.queue.length && this.rng() < .09) { const f = FRIENDS.filter(s => s[0] === c); if (f.length) this.queue = [...f[Math.floor(this.rng() * f.length)]].slice(1); }
      this.last = c; this.run = isVowel(c) ? Math.max(1, this.run + 1) : Math.min(-1, this.run - 1);
      this.dealt++; this.sinceRare = RARE.includes(c) ? 0 : this.sinceRare + 1;
      return c;
    }
    /* The next letter for a board. Two gentle nudges, so luck never decides the run:
       - if everyday short words are running out, send the letter that opens up the most of them
       - sometimes (`kindness`) choose between three fair letters, taking the one that helps longer words */
    helpful(board) {
      if (board.length < 8) return this.next(board);
      if (countEasy(board, 3, 5, 12) < 12) {
        let top = null, most = -1; for (const l of 'eatrionsldm') { const k = countEasy([...board, l], 3, 5, 60) - board.filter(x => x === l).length * 3; if (k > most) { most = k; top = l; } }
        this.queue = []; this.last = top; this.dealt++; this.sinceRare++; this.run = isVowel(top) ? Math.max(1, this.run + 1) : Math.min(-1, this.run - 1); return top;
      }
      if (this.queue.length || this.rng() > this.kindness) return this.next(board);
      let best = null, most = -1;
      for (let i = 0; i < 3; i++) { const was = [this.run, this.dealt, this.sinceRare, this.last, this.queue.slice()], c = this.next(board), after = [this.run, this.dealt, this.sinceRare, this.last, this.queue], k = countEasy([...board, c], 6, 8, 80); if (k > most) { most = k; best = [c, after]; } [this.run, this.dealt, this.sinceRare, this.last, this.queue] = was; }
      [this.run, this.dealt, this.sinceRare, this.last, this.queue] = best[1]; return best[0];
    }
    /* Special tiles stay rare: about 1 in 13, never close together. */
    kind() {
      if (this.dealt < 8 || this.sinceSpecial++ < 6) return null;
      const r = this.rng();
      const k = r < .055 ? 'gold' : r < .1 ? 'ice' : r < .135 ? 'wild' : null;
      if (k) this.sinceSpecial = 0;
      return k;
    }
  }
  LL.words = { unpack, has, find, countEasy, resolve, tally, fits, Dealer, isVowel, MAX, all, common };
})(typeof window === 'undefined' ? globalThis : window);
