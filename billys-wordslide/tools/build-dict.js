/* Builds js/dictionary.js from two free word lists (see LICENSES.txt).
     node tools/build-dict.js <enable1.txt> <folder of wordlist-english json files>
   Players never run this; it is only here so the word list can be rebuilt.

   Packed format: words are sorted, and each is stored as one mark plus the letters that differ
   from the word before it. The mark says how many letters are shared (0-11) and how common it is:
   '0'-';' = valid, 'A'-'L' = common, 'P'-'[' = very common. */
const fs = require('fs'), path = require('path');
const [enable, folder] = process.argv.slice(2);
if (!folder) { console.error('usage: node tools/build-dict.js enable1.txt wordlist-folder'); process.exit(1); }

const ok = w => /^[a-z]{3,15}$/.test(w) && /[aeiouy]/.test(w);
const scowl = n => JSON.parse(fs.readFileSync(path.join(folder, `english-words-${n}.json`), 'utf8'))
  .concat(JSON.parse(fs.readFileSync(path.join(folder, `american-words-${n}.json`), 'utf8')))
  .concat(JSON.parse(fs.readFileSync(path.join(folder, `british-words-${n}.json`), 'utf8'))).filter(ok);

/* Words a family game should not know. Stored in ROT13 so nobody has to read them here. */
const rot = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
const PART = rot('shpx fuvg phag avtt snttbg ovgpu jubev jubersh jrgonpx genaal ergneqr qvyqb cbeab cvff nffubyr betnfz crqbcuvy vaprfg cravf intvan intvav jnaxre jnaxvat ohttre fdhnj crqrenfg avten zbyrfg fpebghz fznegnff wnpxnff qhznff').split(' ');
const FULL = new Set(rot('gjng gjngf zvys zvysf frkgvat ploefrk wvunqvfg wvunqvfgf snt sntf sntl snttl xvxr xvxrf fcvp fcvpf fcvx fcvxf jbc jbcf qntb qntbf qntbrf tbbx tbbxf puvax puvaxf pbba pbbaf qnexl qnexvr qnexvrf qnexrl qnexrlf qlxr qlxrf qlxrl ergneq ergneqf encr encrq encre encref encrf encvfg encvfgf encvat onfgneq onfgneqf onfgneql jubef juber jubeq jubref jubevfu fyhg fyhgf fyhggl fyhggvfu pbpx pbpxf qvpx qvpxf qvpxl cevpx cevpxf jnax jnaxf cbea cbeaf cbeal gvg gvgf gvggl gvggvrf nefr nefrf nff nffrf phz phzf frzra frzraf frk frkl frkrq frkrf frkvat rebgvp nany nanyyl nahf nahfrf arteb artebrf wrj wrjf wrjrq wrjvat tlc tlcf tlccrq ubaxl ubaxvr ubaxvrf ubaxrl yrfob yrfobf yrfovna ubzb ubzbf penc pencf penccl penccrq penccvat obbo obbof gheq gheqf anmv anmvf pyvg pyvgf pyvgbevf ihyin ihyinf betl betvrf chor chorf grfgvpyr fgvssvr obare obaref ubeal nobevtvar nob nobf cbbsgre avc avcf fjvat xnssve xnssvef xnsve xnsvef puvanzna uhfgyre unerz trvfun oernfg oernfgf avccyr avccyrf rwnphyngr fbqbzl fbqbzvgr zvatr fuvxfn zhynggb cbafl crba tbbxf obatf ovzobf ovzob').split(' '));
['swing', 'nip', 'nips', 'peon', 'pansy', 'hustler', 'whord', 'whors'].forEach(w => FULL.delete(w));
const START = rot('rebgvp znfgheong sbeavpng cebfgvghg fyhggv cbeavr gvggvr frkvr juber').split(' '); // long words the lists above miss
const rude = w => FULL.has(w) || PART.some(p => w.includes(p)) || START.some(p => w.startsWith(p));

const valid = new Set(fs.readFileSync(enable, 'utf8').split(/\r?\n/).filter(ok));
const extra = [];
for (const n of [10, 20, 35, 40, 50]) for (const w of scowl(n)) if (!valid.has(w)) { valid.add(w); extra.push(w); }
const easy = new Set([...scowl(10), ...scowl(20)]), common = new Set([...easy, ...scowl(35)]);

const words = [...valid].filter(w => !rude(w)).sort();
let out = '', prev = '', counts = { valid: 0, common: 0, easy: 0 };
for (const w of words) {
  let n = 0; while (n < 11 && n < w.length - 1 && w[n] === prev[n]) n++;
  const tier = easy.has(w) ? 2 : common.has(w) ? 1 : 0;
  out += (tier === 0 ? String.fromCharCode(48 + n) : String.fromCharCode((tier === 1 ? 65 : 80) + n)) + w.slice(n);
  counts[['valid', 'common', 'easy'][tier]]++; prev = w;
}
fs.writeFileSync(path.join(__dirname, '../js/dictionary.js'),
  '/* Packed English word list, 3 to 15 letters. Built by tools/build-dict.js; sources and licences in LICENSES.txt. */\n(typeof window === "undefined" ? globalThis : window).LL_DICT = "' + out + '";\n');
console.log(words.length, 'words', counts, 'removed', valid.size - words.length, 'bytes', out.length);
if (process.argv[4]) fs.writeFileSync(process.argv[4], extra.join(' ') + '\n\nREMOVED\n' + [...valid].filter(rude).map(rot).join(' '));
