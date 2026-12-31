// The second half of the cast. Same rules as fighters.js: numbers only, written at drawing size and shrunk when they enlist.
// Extra words used here (the engine explains each one in combat.js):
//  vanish  { from, to, land }  gone between those frames, back again `land` behind the rival (or in the same spot if you hold away)
//  rapid   { every, base, max, then }  several hits from one move; pressing special again adds more. then: how the later hits differ
//  lucky   { t, to }  at frame t it turns into one of these moves, never the same one twice running
//  verse   { t, sets }  each use says the next rhyme, and something out of it turns up
//  gaze    only works on people standing up and looking.   hit.stone: turned to stone for that many frames (press buttons to crack it)
//  use     inside stages: which move a button does in that stage.   dims: how big they are in it.   bloom: changing shoves everyone back
//  shots   wait: hangs there first, as a warning.  back: turns round after that many frames.  hunt: every bounce aims at the rival.  at: x counts from the rival
//  whirl   [from, to] the caught rival spins like a top.   hide: [from, to] the caught rival is out of sight.   rock: the frame they turn to stone
//  secret  not named anywhere until she has been beaten.   locked: how many finished stories it takes to meet them
(function (root) {
  const B = root.FTB, range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  B.enlist([
    {
      id: 'rumpel', name: 'Rumpelstiltskin', other: 'Gary', style: 'Trickster', line: 'You will never guess. Go on. Guess.', word: 'STOMP!',
      blurb: 'Reels you in on a gold thread, then isn’t there.',
      hp: 960, walk: 6.4, back: 5.2, jump: 21.5, air: 7.9, half: 60, tall: 318, low: 214, push: [62, 91, 102],
      hurt: { stand: [[-54, 61, -185, 0], [-50, 65, -318, -165]], low: [[-64, 84, -120, 0], [-54, 88, -220, -100]] }, step: 16, guard: 100,
      moves: {
        L1: { name: 'Bony Finger', s: 5, a: 3, r: 8, dmg: 35, stun: 18, push: 6, box: [20, 198, -230, -130], go: [1, 7, 4.8], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Curly Toe', s: 6, a: 4, r: 12, dmg: 32, stun: 20, push: 7, box: [20, 206, -190, -70], go: [2, 8, 4.4], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Spinning Wheel', s: 13, a: 5, r: 22, dmg: 84, stun: 25, push: 15, box: [10, 252, -300, -70], go: [6, 16, 6], next: ['sp', 'ult'], big: 1, word: 'WHIRR!', snd: 'swing' },
        cL: { name: 'Shin Prod', s: 5, a: 3, r: 11, dmg: 28, stun: 17, push: 7, box: [20, 204, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Straw Into Ow', s: 9, a: 6, r: 25, dmg: 75, stun: 30, push: 5, up: 17, box: [-6, 166, -430, -120], next: ['ult'], big: 1, word: 'OW!', snd: 'swing' },
        aL: { name: 'Hop and Kick', s: 5, a: 12, r: 8, dmg: 33, stun: 18, push: 6, box: [0, 152, -170, -10], air: 1, snd: 'swish' },
        aH: { name: 'Temper Tantrum', s: 10, a: 20, r: 14, dmg: 76, stun: 24, push: 9, box: [-70, 132, -170, 16], air: 1, dive: 14, big: 1, snd: 'swing' },
        spN: { name: 'Golden Thread', s: 17, a: 4, r: 22, dmg: 46, stun: 36, push: 0, reel: 278, box: [60, 440, -215, -120], whiff: 13, chip: 3, thread: 1, next: ['ult'], snd: 'zip' },
        spF: { name: 'Vanishing Act', s: 30, a: 2, r: 9, dmg: 0, box: null, vanish: { from: 8, to: 25, land: 190 }, snd: 'vanish' },
        grab: { name: 'Grab', s: 8, a: 4, r: 23, dmg: 0, box: null, grab: [0, 188, -260, -100], go: [2, 7, 5], snd: 'swish' },
        slam: { name: 'Taken for a Spin', s: 58, a: 1, r: 24, dmg: 0, box: null, tech: 16, float: 1, whirl: [18, 58], snd: 'spin', hold: [[0, 195, 0, 0], [16, 200, -20, 0], [30, 206, -70, 0], [58, 206, -76, 0]], toss: { vx: 12, vy: -9, land: -448 },
          final: { dmg: 120, stun: 0, push: 7, up: 7, react: 'slam', big: 2, word: 'SPUN!' } },
        ult: { name: 'Name That Name', s: 26, a: 4, r: 34, dmg: 0, box: null, ult: 1, snd: 'ult', shots: [{ t: 26, k: 'card', x: 150, y: -62, vx: 17, r: 46, ry: 54, life: 76, pw: 3, hit: { dmg: 40, stun: 30, push: 12, chip: 24, big: 1, into: 'guess' } }] },
        guess: { name: 'Name That Name', s: 132, a: 1, r: 26, dmg: 0, box: null, stay: 1, snd: 'rise', hold: [[0, 0, 0, 0], [132, 0, 0, 0]], ticks: [40, 70, 100], tick: 32,
          final: { dmg: 160, stun: 0, push: 12, up: 19, big: 2, multi: 1, word: 'WRONG!' } }
      },
      cpu: { rush: .9, block: 1, dodge: 1, jump: .9, near: { L1: 5, cL: 2, H: 4, cH: 1.5, spF: .5, grab: 2.3 }, far: { spN: 3.4, spF: 1.6 }, ult: [150, 640], normal: { rush: .6, block: .85 }, easy: { rush: 2, block: 1.2, dodge: 1.5, near: { L1: 5, cL: 2, H: 5, cH: 1.5, spF: .3, grab: 3 }, far: { spN: 3, spF: .8 } } }
    },
    {
      id: 'duck', name: 'Ugly Duckling', other: 'Uglier Duckling', locked: 2, style: 'Late Bloomer', line: 'Laugh now. I’m told it gets better.', word: 'QUACK!',
      blurb: 'Hit him enough and something beautiful happens. To you, mostly.',
      hp: 990, walk: 5.9, back: 4.8, jump: 20.5, air: 7.7, half: 66, tall: 300, low: 212, push: [66, 100, 109],
      hurt: { stand: [[-66, 76, -190, 0], [-36, 80, -300, -165]], low: [[-72, 93, -124, 0], [-40, 97, -216, -104]] }, step: 15, guard: 100,
      stages: [{ at: 1, name: 'Ugly', walk: 1, take: 1, quick: 0 },
        { at: .3, name: 'Beautiful', walk: 1.2, take: 1.1, quick: 2, bloom: 1, use: { L1: 'swL1', H: 'swH', spN: 'swN', spF: 'swF' }, dims: { half: 74, tall: 385, low: 262, push: [72, 113, 125], hurt: { stand: [[-74, 91, -200, 0], [-34, 93, -385, -180]], low: [[-78, 109, -140, 0], [-36, 113, -266, -120]] } } }],
      moves: {
        L1: { name: 'Peck', s: 5, a: 3, r: 9, dmg: 37, stun: 18, push: 6, box: [20, 194, -250, -120], go: [1, 7, 5], next: ['L2', 'H', 'sp', 'ult'], snd: 'peck' },
        L2: { name: 'Webbed Foot', s: 6, a: 4, r: 13, dmg: 32, stun: 20, push: 7, box: [20, 204, -190, -50], go: [2, 8, 4.5], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Honk', s: 13, a: 5, r: 22, dmg: 84, stun: 25, push: 17, box: [16, 244, -290, -100], go: [6, 15, 5], next: ['sp', 'ult'], big: 1, word: 'HONK!', snd: 'honk' },
        cL: { name: 'Ankle Biter', s: 5, a: 3, r: 11, dmg: 29, stun: 17, push: 7, box: [20, 200, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'peck' },
        cH: { name: 'Duck, Then Don’t', s: 9, a: 6, r: 25, dmg: 76, stun: 30, push: 5, up: 17, box: [-6, 166, -420, -110], next: ['ult'], big: 1, word: 'UP!', snd: 'swing' },
        aL: { name: 'Paddle', s: 5, a: 12, r: 8, dmg: 33, stun: 18, push: 6, box: [0, 152, -160, 0], air: 1, snd: 'swish' },
        aH: { name: 'Cannonball', s: 10, a: 22, r: 14, dmg: 78, stun: 24, push: 9, box: [-74, 134, -170, 16], air: 1, dive: 15, big: 1, word: 'SPLOSH!', snd: 'swing' },
        spN: { name: 'Wing Slap', s: 9, a: 56, r: 17, dmg: 24, stun: 20, push: 4, box: [10, 214, -270, -70], go: [3, 60, 3], rapid: { every: 8, base: 3, max: 7 }, multi: 1, chip: 2, next: ['H', 'ult'], snd: 'flap' },
        spF: { name: 'Feather Flurry', s: 15, a: 3, r: 24, dmg: 0, box: null, solo: 1, snd: 'flap', shots: range(4, i => ({ t: 15, k: 'quills', x: 110 + i * 8, y: -120 - i * 26, vx: 15 - i * .8, vy: .6 - i * 1.7, g: .02, r: 24, ry: 16, life: 34, pw: 1, hit: { dmg: 26, stun: 20, push: 8, chip: 2, multi: 1 } })) },
        swL1: { name: 'Elegant Peck', s: 5, a: 3, r: 9, dmg: 37, stun: 19, push: 7, box: [20, 222, -340, -190], go: [1, 7, 4.5], next: ['L2', 'H', 'sp', 'ult'], snd: 'peck' },
        swH: { name: 'Grand Wing', s: 12, a: 5, r: 21, dmg: 86, stun: 26, push: 17, box: [16, 262, -320, -90], go: [5, 15, 6.5], next: ['sp', 'ult'], big: 1, word: 'SWOON!', snd: 'swing' },
        swN: { name: 'Wing Waltz', s: 9, a: 40, r: 18, dmg: 27, stun: 22, push: 5, box: [-90, 236, -300, -60], go: [3, 46, 6.5], rapid: { every: 10, base: 3, max: 4 }, multi: 1, chip: 3, next: ['H', 'ult'], snd: 'flap' },
        swF: { name: 'Swan Dive', s: 34, a: 10, r: 22, dmg: 88, stun: 28, push: 14, up: 10, box: [-60, 150, -190, 24], air: 1, leap: [9, 19, 640], chip: 8, big: 1, word: 'SPLASH!', snd: 'flap' },
        grab: { name: 'Grab', s: 8, a: 4, r: 24, dmg: 0, box: null, grab: [0, 188, -260, -100], go: [2, 7, 5], snd: 'swish' },
        slam: { name: 'Keep It Warm', s: 72, a: 1, r: 24, dmg: 0, box: null, tech: 16, pin: 20, snd: 'swing', hold: [[0, 200, 0, 0], [11, 218, -46, 0], [20, 254, 0, 0], [64, 254, 0, 0], [72, 200, 0, 0]], climb: [[0, 0, 0], [22, 0, 0], [33, -205, 140], [42, -82, 254], [60, -82, 254], [65, -170, 200], [72, 0, 54]],
          final: { dmg: 120, stun: 0, push: 6, up: 5, react: 'squash', big: 2, word: 'HATCHED!' } },
        ult: { name: 'Beautiful Revenge', s: 16, a: 16, r: 34, dmg: 38, stun: 30, push: 12, box: [0, 200, -320, 0], go: [12, 32, 19], ult: 1, big: 1, chip: 26, into: 'soar', snd: 'ult' },
        soar: { name: 'Beautiful Revenge', s: 104, a: 1, r: 26, dmg: 0, box: null, snd: 'flap', hold: [[0, 205, 0, 0], [14, 120, -40, 0], [46, 60, -800, 340], [76, 40, -860, 700], [94, 34, -10, 1352], [104, 40, 0, 1352]], climb: [[0, 0, 0], [14, -60, 30], [46, -900, 90], [76, -980, 90], [94, -110, 90], [104, 0, -60]], ticks: [18, 25, 32, 39, 94], tick: 20,
          final: { dmg: 152, stun: 0, push: 15, up: 14, big: 2, multi: 1, word: 'GORGEOUS!' } }
      },
      cpu: { rush: .9, block: 1, dodge: 1, jump: .9, near: { L1: 5, cL: 2, H: 3.6, cH: 1.5, spN: 2, grab: 2.2 }, far: { spF: 3 }, ult: [130, 400], easy: { rush: 1.9, block: 1.4, dodge: 1.5 } }
    },
    {
      id: 'hansel', name: 'Hansel & Gretel', other: 'Franz & Greta', many: 1, locked: 3, style: 'Teamwork', line: 'We have eaten bigger houses than you.', word: 'CRUNCH!',
      blurb: 'Two of them, one health bar, no bedtime.',
      hp: 905, walk: 6, back: 4.9, jump: 21, air: 7.6, half: 72, tall: 318, low: 220, push: [84, 101, 108],
      hurt: { stand: [[-84, 69, -190, 0], [-80, 79, -318, -170]], low: [[-88, 86, -130, 0], [-84, 94, -226, -110]] }, step: 15, guard: 100,
      moves: {
        L1: { name: 'Gretel’s Jab', s: 5, a: 3, r: 9, dmg: 36, stun: 18, push: 6, box: [20, 200, -230, -120], go: [1, 7, 4.5], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Hansel’s Jab', s: 6, a: 4, r: 13, dmg: 34, stun: 20, push: 7, box: [20, 210, -230, -90], go: [2, 8, 4.5], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Lollipop', s: 14, a: 5, r: 23, dmg: 88, stun: 26, push: 15, box: [10, 262, -330, -80], go: [6, 16, 5.5], next: ['sp', 'ult'], big: 1, word: 'STICKY!', snd: 'swing' },
        cL: { name: 'Clog', s: 5, a: 3, r: 11, dmg: 30, stun: 17, push: 7, box: [20, 206, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Boost', s: 10, a: 6, r: 26, dmg: 78, stun: 30, push: 5, up: 17, box: [-10, 168, -460, -120], next: ['ult'], big: 1, word: 'WHEE!', snd: 'jump' },
        aL: { name: 'Four Feet', s: 5, a: 12, r: 8, dmg: 34, stun: 18, push: 6, box: [-20, 156, -160, 0], air: 1, snd: 'swish' },
        aH: { name: 'Pile On', s: 10, a: 20, r: 15, dmg: 78, stun: 25, push: 9, box: [-86, 140, -170, 16], air: 1, dive: 14, big: 1, snd: 'swing' },
        spN: { name: 'Breadcrumb Trap', s: 15, a: 2, r: 20, dmg: 0, box: null, trap: { k: 'crumbs', t: 15, x: 170, n: 3, gap: 84, r: 40, life: 540, hit: { dmg: 30, stun: 42, push: 2, chip: 4, word: 'PECK! PECK!', big: 1 } }, snd: 'toss' },
        spF: { name: 'Candy Combo', s: 14, a: 26, r: 30, dmg: 30, stun: 28, push: 3, box: [30, 330, -140, 0], go: [8, 18, 5], rapid: { every: 13, base: 2, max: 2, then: [{ dmg: 50, stun: 30, push: 12, up: 11, box: [30, 330, -330, -40], big: 1, chip: 6, word: 'TAG TEAM!' }] }, sprawl: [12, 46, [[-84, 56, -240, 0], [60, 270, -170, 0]]], chip: 4, next: ['ult'], snd: 'dash' },
        grab: { name: 'Grab', s: 8, a: 4, r: 24, dmg: 0, box: null, grab: [0, 192, -270, -100], go: [2, 7, 5], snd: 'swish' },
        slam: { name: 'One, Two, Three!', s: 60, a: 1, r: 24, dmg: 0, box: null, tech: 16, float: 1, snd: 'swing', hold: [[0, 200, 0, 0], [16, 196, -46, -30], [26, 140, -84, 34], [36, 212, -110, -44], [47, 116, -96, 44], [60, 224, -190, -60]], toss: { vx: 16, vy: -12, land: -448 },
          final: { dmg: 122, stun: 0, push: 8, up: 7, react: 'slam', big: 2, word: 'THREE!' } },
        ult: { name: 'Sweet Revenge', s: 30, a: 60, r: 26, dmg: 0, box: null, tough: 8, ult: 1, snd: 'ult',
          shots: range(7, i => ({ t: 30 + i * 9, k: 'candy' + i % 4, over: 1, root: 1, y: -900, vx: 0, vy: 17, g: .6, r: 54, ry: 44, life: 70, pw: 3, hit: { dmg: 42, stun: 26, push: 3, chip: 6, multi: 1 } }))
            .concat({ t: 98, k: 'cake', over: 1, root: 1, y: -1100, vx: 0, vy: 15, g: .8, r: 128, ry: 92, life: 90, pw: 3, hit: { dmg: 150, stun: 30, push: 10, up: 13, react: 'squash', chip: 14, big: 2, multi: 1, word: 'SWEET!' } }) }
      },
      cpu: { rush: .9, block: 1, dodge: 1, jump: .8, near: { L1: 5, cL: 2, H: 3.6, cH: 1.5, spF: 1.4, grab: 2.3 }, far: { spN: 3.4, spF: 1.6 }, ult: [100, 900], easy: { rush: 1.4, block: 1.2 } }
    },
    {
      id: 'hatter', name: 'Mad Hatter', other: 'Sad Hatter', locked: 4, style: 'Unpredictable', line: 'I have no idea what I’m about to do either.', word: 'BONKERS!',
      blurb: 'Even he doesn’t know what’s in the hat.',
      hp: 910, walk: 6, back: 5, jump: 21, air: 7.8, half: 62, tall: 392, low: 262, push: [66, 97, 106],
      hurt: { stand: [[-54, 61, -230, 0], [-54, 71, -385, -210]], low: [[-64, 82, -150, 0], [-56, 90, -264, -130]] }, step: 15.5, guard: 100,
      moves: {
        L1: { name: 'Teaspoon', s: 5, a: 3, r: 9, dmg: 35, stun: 18, push: 6, box: [22, 206, -290, -170], go: [1, 7, 4.3], next: ['L2', 'H', 'sp', 'ult'], snd: 'tink' },
        L2: { name: 'Stripy Sock', s: 6, a: 4, r: 13, dmg: 33, stun: 20, push: 7, box: [22, 214, -210, -80], go: [2, 8, 4], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Hat Swat', s: 13, a: 5, r: 23, dmg: 85, stun: 25, push: 15, box: [10, 256, -340, -110], go: [6, 16, 5.5], next: ['sp', 'ult'], big: 1, word: 'FWUMP!', snd: 'swing' },
        cL: { name: 'Butter Side Down', s: 6, a: 3, r: 11, dmg: 29, stun: 17, push: 7, box: [22, 210, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Hats Off', s: 9, a: 6, r: 25, dmg: 76, stun: 30, push: 5, up: 17, box: [-6, 170, -470, -140], next: ['ult'], big: 1, word: 'GOOD DAY!', snd: 'boing' },
        aL: { name: 'Coat Tails', s: 6, a: 12, r: 8, dmg: 33, stun: 18, push: 6, box: [0, 160, -180, 0], air: 1, snd: 'swish' },
        aH: { name: 'One Lump', s: 10, a: 9, r: 14, dmg: 76, stun: 24, push: 9, box: [-10, 186, -240, 10], air: 1, big: 1, word: 'OR TWO?', snd: 'swing' },
        spN: { name: 'Teapot Toss', s: 14, a: 2, r: 20, dmg: 0, box: null, solo: 1, lucky: { t: 10, to: ['pota', 'potb', 'potc'] }, snd: 'swish' },
        pota: { name: 'Teapot Toss', s: 6, a: 2, r: 22, dmg: 0, box: null, snd: 'toss', shots: [{ t: 6, k: 'teapot', x: 120, y: -200, vx: 15, vy: -3, g: .2, r: 38, ry: 32, life: 90, pw: 1, hit: { dmg: 46, stun: 23, push: 13, chip: 4, big: 1, word: 'TEA!' } }] },
        potb: { name: 'Teapot Toss', s: 6, a: 2, r: 22, dmg: 0, box: null, snd: 'toss', shots: [{ t: 6, k: 'teapot', x: 100, y: -240, vx: 8.5, vy: -19, g: .72, r: 38, ry: 32, life: 110, pw: 1, hit: { dmg: 56, stun: 28, push: 8, up: 9, chip: 6, big: 1, word: 'TEA!' } }] },
        potc: { name: 'Teapot Toss', s: 6, a: 2, r: 22, dmg: 0, box: null, snd: 'toss', shots: [{ t: 6, k: 'teapot', x: 120, y: -120, vx: 10, vy: -8, g: .8, r: 38, ry: 32, life: 130, bounce: 4, pw: 1, hit: { dmg: 44, stun: 23, push: 11, chip: 4, big: 1, word: 'TEA!' } }] },
        spF: { name: 'Hat Trick', s: 20, a: 2, r: 20, dmg: 0, box: null, lucky: { t: 13, to: ['mallet', 'mouse', 'glove', 'cake'] }, snd: 'rummage' },
        mallet: { name: 'Flamingo Croquet', s: 8, a: 6, r: 25, dmg: 90, stun: 30, push: 20, up: 9, box: [10, 292, -330, 0], next: ['ult'], chip: 10, big: 2, word: 'FORE!', snd: 'squawk' },
        mouse: { name: 'Dormouse', s: 7, a: 2, r: 20, dmg: 0, box: null, snd: 'squeal', shots: [{ t: 7, k: 'dormouse', x: 100, y: -34, vx: 13.5, r: 42, ry: 34, life: 100, pw: 1, hit: { dmg: 50, stun: 28, push: 9, up: 8, react: 'trip', chip: 5, big: 1, word: 'ZZZIP!' } }] },
        glove: { name: 'Boxing Glove', s: 7, a: 5, r: 25, dmg: 60, stun: 26, push: 22, box: [40, 470, -290, -150], next: ['ult'], chip: 7, big: 1, word: 'BOING!', snd: 'boing' },
        cake: { name: 'A Slice of Cake', s: 9, a: 1, r: 12, dmg: 0, box: null, gift: 14, snd: 'munch' },
        grab: { name: 'Grab', s: 8, a: 4, r: 24, dmg: 0, box: null, grab: [0, 194, -300, -120], go: [2, 7, 5], snd: 'swish' },
        slam: { name: 'Down the Rabbit Hole', s: 62, a: 1, r: 26, dmg: 0, box: null, tech: 16, float: 1, hide: [30, 48], prop: { k: 'hole', t: 12, x: 214 }, snd: 'swing', hold: [[0, 200, 0, 0], [16, 212, -80, 0], [22, 214, -96, 0], [30, 214, 0, 0], [48, 214, 0, 0], [49, 214, -940, 150], [62, 214, -520, 190]], toss: { vx: 0, vy: 15, land: 272 },
          final: { dmg: 122, stun: 0, push: 7, up: 7, react: 'slam', big: 2, word: 'LATE!' } },
        ult: { name: 'Unbirthday Party', s: 26, a: 4, r: 34, dmg: 0, box: null, ult: 1, snd: 'ult', shots: [{ t: 26, k: 'invite', x: 150, y: -60, vx: 17, r: 46, ry: 52, life: 76, pw: 3, hit: { dmg: 40, stun: 30, push: 12, chip: 24, big: 1, into: 'party' } }] },
        party: { name: 'Unbirthday Party', s: 128, a: 1, r: 26, dmg: 0, box: null, stay: 1, snd: 'party', hold: [[0, 0, 0, 0], [128, 0, 0, 0]], ticks: [34, 48, 62, 76, 90, 102], tick: 16,
          final: { dmg: 156, stun: 0, push: 13, up: 17, big: 2, multi: 1, word: 'MAKE A WISH!' } }
      },
      cpu: { rush: .85, block: 1, dodge: 1, jump: 1, shoot: 1, near: { L1: 5, cL: 2, H: 3.6, cH: 1.5, spF: 1.6, grab: 2.2 }, far: { spN: 3, spF: 1.8 }, ult: [150, 640], easy: { rush: 2.3, block: 1.8, dodge: 2 } }
    },
    {
      id: 'pinocchio', name: 'Pinocchio & Cricket', other: 'Splinter & Cricket', many: 1, locked: 5, style: 'Far-Reaching', line: 'I have never lost a fight. Ow. My nose.', word: 'KNOCK!',
      blurb: 'Hold special to tell a bigger fib.',
      hp: 925, walk: 5.9, back: 5, jump: 21, air: 7.7, half: 60, tall: 335, low: 226, push: [64, 91, 98],
      hurt: { stand: [[-52, 55, -200, 0], [-56, 69, -335, -180]], low: [[-62, 74, -130, 0], [-58, 86, -232, -110]] }, step: 15, guard: 100,
      moves: {
        L1: { name: 'Wooden Jab', s: 6, a: 3, r: 9, dmg: 34, stun: 18, push: 7, box: [22, 205, -240, -140], go: [1, 7, 3.6], next: ['L2', 'H', 'sp', 'ult'], snd: 'knock' },
        L2: { name: 'Peg Kick', s: 7, a: 4, r: 13, dmg: 33, stun: 21, push: 8, box: [22, 236, -200, -70], go: [2, 8, 3.6], next: ['H', 'sp', 'ult'], snd: 'knock' },
        H: { name: 'Long Arm', s: 15, a: 5, r: 24, dmg: 74, stun: 25, push: 16, box: [20, 296, -270, -110], go: [8, 17, 4], next: ['sp', 'ult'], big: 1, word: 'KNOCK KNOCK!', snd: 'swing' },
        cL: { name: 'Toe Cap', s: 6, a: 3, r: 12, dmg: 29, stun: 17, push: 7, box: [22, 230, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'knock' },
        cH: { name: 'Jack in a Box', s: 10, a: 6, r: 26, dmg: 76, stun: 30, push: 6, up: 17, box: [-6, 170, -450, -120], next: ['ult'], big: 1, word: 'SPROING!', snd: 'boing' },
        aL: { name: 'Loose Leg', s: 6, a: 12, r: 8, dmg: 33, stun: 18, push: 7, box: [0, 170, -170, 0], air: 1, snd: 'swish' },
        aH: { name: 'Timber', s: 10, a: 9, r: 14, dmg: 76, stun: 24, push: 9, box: [-10, 196, -240, 10], air: 1, big: 1, snd: 'swing' },
        spN: { name: 'Growing Nose', s: 80, a: 1, r: 10, dmg: 0, box: null, charge: { nose: 1, from: 7, at: [15, 32], max: 58, walk: .35, to: ['nose1', 'nose2', 'nose3'] }, snd: 'creak' },
        nose1: { name: 'A Small Fib', s: 4, a: 4, r: 18, dmg: 38, stun: 21, push: 12, box: [40, 292, -265, -170], next: ['ult'], whiff: 6, chip: 3, snd: 'boing' },
        nose2: { name: 'A Proper Lie', s: 4, a: 4, r: 23, dmg: 50, stun: 24, push: 16, box: [40, 410, -265, -170], next: ['ult'], whiff: 8, chip: 5, big: 1, word: 'LIAR!', snd: 'boing' },
        nose3: { name: 'An Absolute Whopper', s: 4, a: 5, r: 30, dmg: 78, stun: 30, push: 22, up: 8, box: [40, 580, -265, -170], next: ['ult'], whiff: 11, chip: 9, big: 2, word: 'WHOPPER!', snd: 'boing' },
        spF: { name: 'Cricket Assist', s: 14, a: 2, r: 20, dmg: 0, box: null, solo: 1, snd: 'chirp', shots: [{ t: 14, k: 'cricket', x: 90, y: -90, vx: 6, vy: -14, g: .9, r: 34, ry: 34, life: 190, bounce: 4, hunt: 1, pw: 1, hit: { dmg: 40, stun: 24, push: 7, chip: 3, big: 1, word: 'BONK!' } }] },
        grab: { name: 'Grab', s: 8, a: 4, r: 24, dmg: 0, box: null, grab: [0, 194, -270, -110], go: [2, 7, 5], snd: 'swish' },
        slam: { name: 'Strings Attached', s: 64, a: 1, r: 24, dmg: 0, box: null, tech: 16, float: 1, strings: 14, snd: 'creak', hold: [[0, 200, 0, 0], [16, 206, -30, 0], [26, 210, -150, 0], [56, 210, -150, 0], [64, 210, -230, -40]], toss: { vx: 4, vy: 9, land: -88 },
          final: { dmg: 120, stun: 0, push: 7, up: 7, react: 'slam', big: 2, word: 'SNIP!' } },
        ult: { name: 'Wooden Wonder', s: 24, a: 7, r: 36, dmg: 36, stun: 32, push: 0, box: [0, 420, -300, -40], ult: 1, big: 1, chip: 26, into: 'wonder', snd: 'ult' },
        wonder: { name: 'Wooden Wonder', s: 104, a: 1, r: 26, dmg: 0, box: null, snd: 'knock', hold: [[0, 330, 0, 0], [12, 330, 0, 0], [90, 330, 0, 0], [104, 330, -20, 0]], ticks: range(11, i => 12 + i * 7), tick: 10,
          final: { dmg: 156, stun: 0, push: 13, up: 21, big: 2, multi: 1, word: 'REAL BOY!' } }
      },
      cpu: { rush: .8, block: 1, dodge: 1, jump: .7, near: { L1: 5, cL: 2, H: 4, cH: 1.5, grab: 2.2 }, far: { spN: 3, spF: 2.4 }, ult: [130, 420], easy: { rush: 2.3, block: 1.8, dodge: 2 } }
    },
    {
      id: 'medusa', name: 'Medusa', other: 'Her Sister', locked: 6, style: 'Stony', line: 'My eyes are up here. Do have a look.', word: 'HISS!',
      blurb: 'Decides where you may stand. Duck when she glares.',
      hp: 1010, walk: 5.3, back: 4.7, jump: 20.5, air: 7.6, half: 72, tall: 385, low: 272, push: [74, 105, 116],
      hurt: { stand: [[-70, 80, -230, 0], [-52, 80, -375, -215]], low: [[-80, 103, -160, 0], [-54, 101, -272, -145]] }, step: 14.5, guard: 100,
      moves: {
        L1: { name: 'Clawed Slap', s: 6, a: 3, r: 10, dmg: 36, stun: 19, push: 7, box: [24, 210, -310, -180], go: [1, 7, 4], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Hair Pull', s: 7, a: 4, r: 13, dmg: 35, stun: 21, push: 8, box: [24, 220, -340, -160], go: [2, 9, 4], next: ['H', 'sp', 'ult'], snd: 'hiss' },
        H: { name: 'Tail Whip', s: 15, a: 5, r: 24, dmg: 90, stun: 26, push: 17, box: [0, 286, -230, -20], go: [8, 18, 4.5], next: ['sp', 'ult'], big: 1, word: 'WHIP!', snd: 'swing' },
        cL: { name: 'Tail Tip', s: 6, a: 3, r: 12, dmg: 30, stun: 17, push: 7, box: [24, 222, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Uncoil', s: 10, a: 6, r: 26, dmg: 78, stun: 30, push: 6, up: 17, box: [-6, 172, -470, -130], next: ['ult'], big: 1, word: 'SPRING!', snd: 'boing' },
        aL: { name: 'Snap', s: 6, a: 12, r: 8, dmg: 34, stun: 18, push: 7, box: [0, 166, -210, -20], air: 1, snd: 'hiss' },
        aH: { name: 'Dead Weight', s: 11, a: 20, r: 15, dmg: 80, stun: 25, push: 10, box: [-70, 150, -180, 16], air: 1, dive: 14, big: 1, word: 'THUD!', snd: 'swing' },
        spN: { name: 'Serpent Strike', s: 16, a: 2, r: 20, dmg: 0, box: null, trap: { k: 'snake', t: 16, x: 235, r: 158, life: 560, wind: 24, bites: 2, hit: { dmg: 58, stun: 26, push: 12, chip: 5, big: 1, word: 'BITE!' } }, snd: 'hiss' },
        spF: { name: 'Stone Gaze', s: 27, a: 8, r: 27, dmg: 30, stun: 20, push: 0, box: [70, 480, -345, -140], gaze: 1, chip: 4, stone: 82, snd: 'gaze' },
        grab: { name: 'Grab', s: 9, a: 4, r: 25, dmg: 0, box: null, grab: [0, 198, -300, -120], go: [2, 8, 4], snd: 'swish' },
        slam: { name: 'Rock Garden', s: 62, a: 1, r: 26, dmg: 0, box: null, tech: 16, float: 1, rock: 20, snd: 'hiss', hold: [[0, 200, 0, 0], [16, 206, -40, 0], [24, 206, -46, 0], [46, 206, -46, 0], [62, 220, -52, 24]], toss: { vx: 5, vy: 2, land: 272 },
          final: { dmg: 122, stun: 0, push: 7, up: 7, react: 'slam', big: 2, word: 'CRUMBLE!' } },
        ult: { name: 'Petrifying Presence', s: 28, a: 4, r: 36, dmg: 0, box: null, ult: 1, snd: 'ult', shots: [{ t: 28, k: 'glare', x: 150, y: -60, vx: 18, r: 46, ry: 54, life: 74, pw: 3, hit: { dmg: 40, stun: 30, push: 12, chip: 24, big: 1, into: 'statue' } }] },
        statue: { name: 'Petrifying Presence', s: 126, a: 1, r: 26, dmg: 0, box: null, stay: 1, rock: 6, snd: 'stone', hold: [[0, 0, 0, 0], [16, 0, 0, 0], [30, 0, -64, 0], [126, 0, -64, 0]], ticks: [48, 62, 76, 90, 102], tick: 18,
          final: { dmg: 158, stun: 0, push: 14, up: 15, big: 2, multi: 1, word: 'SMASHED IT!' } }
      },
      cpu: { rush: .8, block: 1.05, dodge: 1, jump: .6, near: { L1: 5, cL: 2, H: 4.2, cH: 1.6, grab: 2.2 }, far: { spN: 4, spF: 2 }, ult: [150, 640], easy: { rush: 1.3, block: 1.2 } }
    },
    {
      id: 'goose', name: 'Mother Goose', other: 'Father Gander', secret: 1, style: 'The Author', line: 'I wrote you. I can unwrite you.', word: 'EDITED!',
      blurb: 'It is her book. You are just in it.',
      hp: 910, walk: 5.4, back: 4.6, jump: 20.5, air: 7.7, half: 84, tall: 405, low: 290, push: [84, 111, 123],
      hurt: { stand: [[-84, 85, -240, 0], [-30, 91, -400, -220]], low: [[-92, 105, -170, 0], [-34, 111, -288, -150]] }, step: 14.5, guard: 105,
      moves: {
        L1: { name: 'Correction', s: 6, a: 3, r: 10, dmg: 37, stun: 19, push: 7, box: [26, 216, -330, -180], go: [1, 7, 4], next: ['L2', 'H', 'sp', 'ult'], snd: 'peck' },
        L2: { name: 'Underline', s: 7, a: 4, r: 13, dmg: 35, stun: 21, push: 8, box: [26, 222, -240, -80], go: [2, 9, 4], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Red Pen', s: 14, a: 5, r: 24, dmg: 80, stun: 25, push: 16, box: [10, 272, -340, -90], go: [7, 17, 5], next: ['sp', 'ult'], big: 1, word: 'CROSSED OUT!', snd: 'swing' },
        cL: { name: 'Footnote', s: 6, a: 3, r: 11, dmg: 31, stun: 17, push: 7, box: [26, 218, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Exclamation Mark', s: 10, a: 6, r: 26, dmg: 80, stun: 30, push: 6, up: 17, box: [-6, 176, -480, -140], next: ['ult'], big: 1, word: 'HONK!', snd: 'honk' },
        aL: { name: 'Comma', s: 6, a: 12, r: 8, dmg: 35, stun: 18, push: 7, box: [0, 170, -190, 0], air: 1, snd: 'swish' },
        aH: { name: 'Full Stop', s: 11, a: 22, r: 15, dmg: 84, stun: 25, push: 10, box: [-86, 146, -180, 16], air: 1, dive: 15, big: 1, word: 'FULL STOP.', snd: 'swing' },
        spN: { name: 'Enchanted Book', s: 18, a: 2, r: 27, dmg: 0, box: null, solo: 1, snd: 'page', shots: [{ t: 18, k: 'book', x: 140, y: -180, vx: 15, r: 48, ry: 40, life: 92, back: 32, pw: 2, hit: { dmg: 46, stun: 22, push: 12, chip: 4, big: 1, word: 'READ IT!' } }] },
        spF: { name: 'Nursery Rhyme', s: 24, a: 3, r: 34, dmg: 0, box: null, snd: 'rhyme', verse: { t: 24, sets: [
          { text: 'Hickory, dickory, dock!', shots: [{ k: 'clock', at: 1, root: 1, x: 0, y: -150, vx: 0, r: 50, ry: 150, life: 9, wait: 52, pw: 3, hit: { dmg: 54, stun: 30, push: 5, up: 14, chip: 5, big: 1, word: 'DONG!' } }] },
          { text: 'The cow jumped over the moon!', shots: [{ k: 'cow', x: -190, y: -90, vx: 14.5, vy: -20, g: .8, r: 74, ry: 56, life: 120, pw: 3, hit: { dmg: 62, stun: 28, push: 12, up: 8, react: 'squash', chip: 6, big: 1, word: 'MOO!' } }] },
          { text: 'Four and twenty blackbirds!', shots: range(4, i => ({ k: 'crow', x: 40, y: [-90, -210, -130, -250][i], vx: 17, r: 28, ry: 24, life: 90, wait: 1 + i * 11, pw: 1, hit: { dmg: 17, stun: 18, push: 7, chip: 2, multi: 1 } })) }] } },
        grab: { name: 'Grab', s: 9, a: 4, r: 25, dmg: 0, box: null, grab: [0, 202, -320, -120], go: [2, 8, 4], snd: 'swish' },
        slam: { name: 'Closed Book', s: 62, a: 1, r: 26, dmg: 0, box: null, tech: 16, float: 1, flat: 61, prop: { k: 'covers', t: 12, x: 214 }, snd: 'swing', hold: [[0, 200, 0, 0], [16, 210, -80, 0], [30, 214, -52, 0], [62, 214, -52, 0]],
          final: { dmg: 124, stun: 0, push: 7, up: 6, react: 'squash', flat: 1, big: 2, word: 'SHUT!' } },
        ult: { name: 'The End', s: 30, a: 4, r: 36, dmg: 0, box: null, ult: 1, snd: 'ult', shots: [{ t: 30, k: 'leaf', x: 150, y: -60, vx: 17, r: 46, ry: 54, life: 80, pw: 3, hit: { dmg: 42, stun: 30, push: 12, chip: 26, big: 1, into: 'finis' } }] },
        finis: { name: 'The End', s: 132, a: 1, r: 28, dmg: 0, box: null, stay: 1, snd: 'page', hold: [[0, 0, 0, 0], [132, 0, 0, 0]], ticks: [40, 54, 68, 82, 96, 108], tick: 16,
          final: { dmg: 164, stun: 0, push: 14, up: 17, big: 2, multi: 1, word: 'THE END.' } }
      },
      cpu: { rush: .85, block: 1.05, dodge: .9, jump: .7, shoot: 1, near: { L1: 5, cL: 2, H: 4.2, cH: 1.6, spF: .5, grab: 2.2 }, far: { spN: 3, spF: 3 }, ult: [150, 640], easy: { rush: 1.8, block: 1.2, dodge: 1.6 } }
    }
  ]);
  if (typeof module !== 'undefined') module.exports = B;
})(typeof window !== 'undefined' ? window : globalThis);
