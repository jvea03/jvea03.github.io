// Fighter data. Numbers only: the engine (combat.js) reads these, the art (puppets.js) reads the move names.
// Distances are world pixels, times are frames (60 per second), y is negative going up.
//  Every box is [near, far, top, bottom] in front of the fighter; combat.js turns them to face the right way.
//  push   [behind, in front, in front when crouching]: the solid body that keeps fighters apart. Wide enough that two drawings don't cover each other.
//  hurt   where the fighter can be hit, standing and low      half  rough half width, for the computer's guesses
//  s/a/r  start-up, active and recovery frames      box  [near, far, top, bottom] in front of the fighter
//  stun   hit stun      push  knock back speed      up   launch speed (knocks the target off its feet)
//  low    keeps the attacker crouched               go   [from, to, speed] forward movement during the move
//  shots  projectiles: { t: frame, k: kind, x, y, vx, vy, g: gravity, r: radius, life }
(function (root) {
  const B = root.FTB = root.FTB || {};
  // grab: the box that catches a rival, then plays `slam`.   tech: frames in which the caught rival can break free.
  // hold: where the caught rival is carried, as [frame, ahead, height, spin].   toss: how they are let go; `final` hurts when they land.
  // ticks/tick: small hits while holding.   tough: from this frame until it strikes, hits hurt (half) but don't stop it.
  // slip: shots miss.   solo: can't be used while this fighter's own shot is still flying.
  // shots: r / ry size, pw power (a stronger shot blows a weaker one away, equal ones cancel out).
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  // Everything below is written at drawing size. SIZE then shrinks bodies, boxes, reach, throws and wind together
  // (the art in puppets.js uses it too), so what you see always matches what can hit. Change it here and nowhere else.
  B.SIZE = .87;
  // stages: a fighter who changes as they get hurt. at: health share where it starts, walk: speed, take: damage taken, quick: recovery frames saved.
  // wall: builds one ({ t: frame, x: how far ahead, hp: how much it takes, life }).   again: the move this button does instead while the wall stands.
  // topple: knocks the wall over, turning it into that shot.   soak: how many hits `tough` shrugs off, up to frame toughTo.
  // climb: the attacker's own path during a slam, [frame, height, forward].   pin: the frame the caught rival is flat on the floor.
  // slim: a smaller solid body during the move (rolled up in a ball).
  // dive: falling speed an air move starts at.   edge: the shot runs in from the edge of the page behind the fighter.
  // slick: leaves a sticky puddle ({ t: frame, x: how far ahead, half: half its width, life }). It slows the rival, and quick steps slip on it.
  // past: runs straight past the rival. from/to: frames, reach: how far he can start from, land: how far behind them he stops. Can't be hit while running, and hops over walls.
  // perch: draws a wall under the climber.   flat: the frame the pinned rival is squashed flat.
  // trap: leaves a poison apple on the floor ({ t: frame, x: how far ahead, r: how close sets it off, life, poison: frames it stings for }).
  // float: held by magic, not by hand.   stay: a hold that leaves both where they stand.   twin: the rival's reflection does the hitting.
  // mirror: [from, to] frames in which a blow or shot from the front is sent straight back.   glass: the frame the slam's big mirror appears.
  // shots: over: starts above the rival, wherever they are.   bounce: how many times it bounces off the floor.   edge, from: see above and below.
  // hit.odd: turns the target into something ridiculous for that many frames (see B.ODD).   hit.into on a shot: starts that move from where both stand (stay).
  // bean: plants one ({ t: frame, x: how far ahead, fuse: frames until it sprouts, r: how close counts, hit }). Its owner can ride it up.
  // chant: each use is one word louder than the last ({ t: frame, waves: [{ life, r, ry, hit }] }), then it starts again.   steal: takes this much of the rival's ultimate bar.
  // leap: [frame, jump speed, furthest] a jump aimed at the rival. The fighter lands in the last active frame.
  // shots: root: comes out of the ground or the sky, so mirrors can't turn it round.   seek: under the rival, once something has caught them.
  // charge: a move held down. { from: frame it waits on, at: [when it turns right, when it turns hot], max, walk: share of walking speed, to: the three moves it can become }.
  // hit.cling: something grabs the target's leg for that many frames: slow, no jumping or quick steps. Pressing buttons shakes it off.
  // forms: a fighter who can change which version of themselves is fighting. walk, take and quick as in stages, H: the heavy this one uses.   swap: the frame a move changes to the next.
  // sprawl: [from, to, boxes] where they can be hit while stretched out.   prop: furniture for a slam ({ k, t: frame, x }).
  // react: how a hit makes the target move: light, heavy, launch, trip, blast, slam or squash (picked from the numbers when left out).
  // whiff: extra recovery when the move touches nothing.   from: where wind leaves the mouth before it settles to x, y.
  B.FIGHTERS = {
    red: {
      id: 'red', name: 'Little Red', other: 'Little Blue', style: 'Balanced', line: 'I brought snacks. And fists.', word: 'BONK!',
      blurb: 'Quick feet, handy reach, very heavy basket.',
      hp: 1040, walk: 6.2, back: 4.9, jump: 21, air: 7.6, half: 60, tall: 335, low: 222, push: [66, 103, 107],
      hurt: { stand: [[-50, 55, -200, 0], [-72, 87, -345, -180]], low: [[-60, 71, -130, 0], [-66, 99, -240, -110]] }, step: 15.5, guard: 100,
      moves: {
        L1: { name: 'Jab', s: 5, a: 3, r: 9, dmg: 38, stun: 18, push: 6, box: [20, 200, -250, -150], go: [1, 7, 4.5], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Boot', s: 6, a: 4, r: 13, dmg: 30, stun: 20, push: 7, box: [20, 206, -215, -90], go: [2, 8, 4], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Basket Swing', s: 12, a: 5, r: 21, dmg: 88, stun: 25, push: 14, box: [10, 242, -290, -120], go: [6, 15, 5], next: ['sp', 'ult'], big: 1, snd: 'swing' },
        cL: { name: 'Shin Kick', s: 5, a: 3, r: 10, dmg: 28, stun: 16, push: 6, box: [20, 204, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Up She Goes', s: 9, a: 6, r: 24, dmg: 76, stun: 30, push: 5, up: 17, box: [0, 165, -430, -120], next: ['ult'], big: 1, snd: 'swing' },
        aL: { name: 'Air Boot', s: 5, a: 12, r: 8, dmg: 34, stun: 18, push: 6, box: [0, 150, -170, -10], air: 1, snd: 'swish' },
        aH: { name: 'Picnic Drop', s: 9, a: 9, r: 14, dmg: 74, stun: 24, push: 9, box: [-10, 175, -230, 10], air: 1, big: 1, snd: 'swing' },
        spN: { name: 'Basket Bash', s: 17, a: 5, r: 26, dmg: 100, stun: 30, push: 9, up: 13, box: [0, 225, -330, 0], go: [5, 18, 8], next: ['ult'], big: 2, chip: 12, word: 'BASH!', snd: 'swing' },
        spF: { name: 'Hood Dash', s: 10, a: 17, r: 19, dmg: 66, stun: 30, push: 9, box: [-10, 165, -200, -20], low: 1, go: [7, 27, 19], slip: 1, next: ['H', 'ult'], big: 1, chip: 9, word: 'ZOOM!', snd: 'dash' },
        grab: { name: 'Grab', s: 8, a: 4, r: 23, dmg: 0, box: null, grab: [0, 192, -270, -110], go: [2, 7, 5], snd: 'swish' },
        slam: { name: 'Goodnight, Grandma', s: 50, a: 1, r: 24, dmg: 0, box: null, tech: 16, snd: 'swing',
          hold: [[0, 200, 0, 0], [16, 172, 0, 8], [26, 92, -100, 48], [37, 10, -225, 92], [44, -70, -245, 128], [50, -150, -190, 165]], toss: { vx: -11, vy: -5, land: 272 },
          final: { dmg: 122, stun: 0, push: 6, up: 7, react: 'slam', big: 2, word: 'SLAM!' } },
        ult: { name: 'Basket Barrage', s: 18, a: 16, r: 32, dmg: 40, stun: 30, push: 12, box: [0, 205, -330, 0], go: [13, 34, 19], ult: 1, big: 1, chip: 26, into: 'rush', snd: 'ult' },
        rush: { name: 'Basket Barrage', s: 86, a: 1, r: 24, dmg: 0, box: null, snd: 'swing', hold: [[0, 212, 0, 0], [70, 212, 0, 0], [86, 205, -30, 0]], ticks: range(10, i => 6 + i * 7), tick: 11,
          final: { dmg: 145, stun: 0, push: 15, up: 21, big: 2, multi: 1, word: 'BASH!' } }
      },
      cpu: { rush: .95, block: 1, dodge: 1.2, jump: 1, near: { L1: 5, cL: 2, H: 4.5, cH: 1.5, spN: 1.7, grab: 2.6 }, far: { spF: 2 }, ult: [130, 400],
        normal: { vs: { ginger: { rush: 1.3, near: { L1: 6, cL: 2, H: 5, spN: 1, grab: 3 } } } } }
    },

    wolf: {
      id: 'wolf', name: 'Big Bad Wolf', other: 'Bigger Badder Wolf', style: 'Windy', line: 'The cap is a disguise.', word: 'WHAM!',
      blurb: 'Long arms, big lungs, no patience.',
      hp: 1080, walk: 5.8, back: 4.3, jump: 20, air: 7.8, half: 90, tall: 390, low: 290, push: [80, 154, 174],
      hurt: { stand: [[-78, 100, -300, 0], [-50, 150, -395, -270]], low: [[-84, 126, -200, 0], [-20, 170, -300, -170]] }, step: 15, guard: 100,
      moves: {
        L1: { name: 'Claw', s: 7, a: 3, r: 11, dmg: 36, stun: 20, push: 7, box: [30, 215, -345, -236], go: [2, 8, 4], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Other Claw', s: 7, a: 4, r: 13, dmg: 38, stun: 22, push: 8, box: [30, 220, -290, -130], go: [2, 9, 4], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Big Bite', s: 15, a: 5, r: 24, dmg: 92, stun: 28, push: 15, box: [20, 250, -350, -160], go: [9, 19, 9], next: ['sp', 'ult'], big: 1, word: 'CHOMP!', snd: 'bite' },
        cL: { name: 'Ankle Swat', s: 6, a: 3, r: 12, dmg: 34, stun: 18, push: 7, box: [30, 238, -110, 0], low: 1, next: ['cH', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Tail Sweep', s: 12, a: 6, r: 25, dmg: 82, stun: 30, push: 15, up: 9, react: 'trip', box: [0, 240, -120, 0], low: 1, next: ['ult'], big: 1, word: 'SWISH!', snd: 'swing' },
        aL: { name: 'Air Swat', s: 7, a: 10, r: 9, dmg: 40, stun: 19, push: 7, box: [10, 200, -270, -90], air: 1, snd: 'swish' },
        aH: { name: 'Belly Flop', s: 11, a: 14, r: 16, dmg: 90, stun: 26, push: 10, box: [-80, 160, -230, 20], air: 1, big: 1, word: 'FLOP!', snd: 'swing' },
        spN: { name: 'Huff', s: 13, a: 2, r: 24, dmg: 0, box: null, solo: 1, snd: 'huff',
          shots: [{ t: 13, k: 'huff', from: -248, x: 196, y: -112, vx: 18, r: 36, life: 60, pw: 1, hit: { dmg: 36, stun: 19, push: 13, chip: 3 } }] },
        spF: { name: 'Puff', s: 26, a: 3, r: 25, dmg: 0, box: null, solo: 1, snd: 'blow',
          shots: [{ t: 26, k: 'puff', from: -212, x: 206, y: -78, vx: 11, r: 53, life: 110, pw: 2, hit: { dmg: 84, stun: 30, push: 24, up: 9, chip: 9, big: 1, word: 'PUFF!' } }] },
        grab: { name: 'Grab', s: 9, a: 4, r: 25, dmg: 0, box: null, grab: [0, 205, -330, -130], go: [2, 8, 4], snd: 'swish' },
        slam: { name: 'Return to Sender', s: 56, a: 1, r: 24, dmg: 0, box: null, tech: 16, snd: 'swing',
          hold: [[0, 200, 0, 0], [16, 172, -20, -6], [30, 60, -300, -72], [42, 10, -318, -90], [49, -50, -300, -100], [56, 140, -300, -60]], toss: { vx: 13, vy: -8, land: -88 },
          final: { dmg: 122, stun: 0, push: 7, up: 7, react: 'slam', big: 2, word: 'CRUNCH!' } },
        ult: { name: 'I’ll Blow Your House Down', s: 50, a: 64, r: 30, dmg: 0, box: null, tough: 8, ult: 1, snd: 'howl',
          shots: range(8, i => ({ t: 50 + i * 8, k: 'storm', from: -215, x: 200, y: -150, vx: 17, r: 66, ry: 140, life: 90, pw: 3, hit: { dmg: 31, stun: 24, push: 13, chip: 4, multi: 1 } }))
            .concat({ t: 113, k: 'house', x: 190, y: -150, vx: 19, r: 92, life: 90, pw: 3, hit: { dmg: 170, stun: 30, push: 20, up: 16, chip: 10, big: 2, multi: 1, word: 'CRASH!' } }) }
      },
      cpu: { rush: .8, block: .85, dodge: .8, jump: .8, shoot: 1, near: { L1: 4, cL: 1, H: 4.6, cH: 2, grab: 1.6 }, far: { spF: 2, spN: 3 }, ult: [200, 760],
        easy: { rush: 1.4, block: 1.1 }, hard: { block: 1.1 } }
    },

    humpty: {
      id: 'humpty', name: 'Humpty Dumpty', other: 'Robin’s Egg', style: 'Sturdy', line: 'I was PUSHED.', word: 'BONK!',
      blurb: 'Slow and sturdy. The more he cracks, the faster he gets.',
      hp: 1240, walk: 5.7, back: 4.1, jump: 20, air: 7.8, half: 92, tall: 372, low: 268, push: [96, 131, 143],
      hurt: { stand: [[-96, 117, -300, 0], [-72, 89, -362, -290]], low: [[-104, 135, -248, 0]] }, step: 14, guard: 100,
      stages: [{ at: 1, name: 'Fresh', walk: 1, take: 1, quick: 1 }, { at: .62, name: 'Cracked', walk: 1.16, take: 1, quick: 3 }, { at: .32, name: 'Runny', walk: 1.34, take: 1.14, quick: 6 }],
      moves: {
        L1: { name: 'Brick Poke', s: 7, a: 3, r: 10, dmg: 42, stun: 20, push: 7, box: [30, 218, -262, -150], go: [1, 7, 4.5], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Shoe Shine', s: 7, a: 4, r: 15, dmg: 38, stun: 21, push: 16, box: [30, 218, -190, -50], go: [2, 9, 4.5], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Brick by Brick', s: 14, a: 5, r: 22, dmg: 102, stun: 28, push: 16, box: [20, 246, -370, -90], go: [8, 19, 7.5], next: ['sp', 'ult'], big: 1, snd: 'swing' },
        cL: { name: 'Toe Tap', s: 6, a: 3, r: 11, dmg: 32, stun: 17, push: 7, box: [30, 220, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Sunny Side Up', s: 10, a: 6, r: 26, dmg: 84, stun: 30, push: 6, up: 17, box: [0, 188, -450, -130], next: ['ult'], big: 1, word: 'POP!', snd: 'swing' },
        aL: { name: 'Tap Shoes', s: 6, a: 12, r: 8, dmg: 38, stun: 19, push: 7, box: [0, 165, -170, 0], air: 1, snd: 'swish' },
        aH: { name: 'Egg Drop', s: 12, a: 30, r: 14, dmg: 92, stun: 26, push: 11, box: [-100, 135, -190, 20], air: 1, dive: 17, big: 1, word: 'PLOP!', snd: 'swing' },
        spN: { name: 'Up the Wall', s: 13, a: 3, r: 15, dmg: 0, box: null, again: 'shove', wall: { t: 13, x: 196, hp: 2, life: 540 }, snd: 'build' },
        shove: { name: 'Timber!', s: 14, a: 3, r: 22, dmg: 0, box: null, topple: { k: 'bricks', y: -92, vx: 14, r: 66, ry: 96, life: 21, pw: 3, hit: { dmg: 92, stun: 30, push: 17, up: 10, chip: 9, big: 1, word: 'TIMBER!' } }, snd: 'swing' },
        spF: { name: 'Egg Roll', s: 15, a: 30, r: 22, dmg: 82, stun: 30, up: 9, box: [-90, 152, -230, 0], push: 15, slim: [84, 88], go: [13, 45, 14.5], tough: 4, toughTo: 45, soak: 1, next: ['ult'], big: 1, chip: 10, word: 'ROLL!', snd: 'roll' },
        grab: { name: 'Grab', s: 9, a: 4, r: 24, dmg: 0, box: null, grab: [0, 206, -300, -110], go: [2, 7, 4], snd: 'swish' },
        slam: { name: 'The Great Fall', s: 66, a: 1, r: 26, dmg: 0, box: null, tech: 16, pin: 20, perch: 1, snd: 'swing',
          hold: [[0, 218, 0, 0], [11, 236, -40, 0], [20, 340, 0, 0], [53, 340, 0, 0], [57, 300, 0, 0], [66, 178, 0, 0]], climb: [[0, 0, 0], [24, 0, 0], [40, -215, 0], [53, -215, 0], [57, -240, 40], [66, 0, 162]],
          final: { dmg: 126, stun: 0, push: 8, up: 5, react: 'squash', big: 2, word: 'SPLAT!' } },
        ult: { name: 'All the King’s Horses', s: 36, a: 52, r: 24, dmg: 0, box: null, tough: 6, ult: 1, snd: 'horn',
          shots: range(6, i => ({ t: 36 + i * 8, k: 'horse', edge: 1, y: -84, vx: 29, r: 76, ry: 84, life: 90, pw: 3, hit: { dmg: 54, stun: 24, push: 11, chip: 7, multi: 1 } }))
            .concat({ t: 87, k: 'knight', edge: 1, y: -108, vx: 29, r: 96, ry: 108, life: 90, pw: 3, hit: { dmg: 180, stun: 30, push: 20, up: 17, chip: 14, big: 2, multi: 1, word: 'TALLY-HO!' } }) }
      },
      cpu: { rush: .85, block: 1, dodge: .5, jump: .8, near: { L1: 5.4, cL: 1.6, H: 4, cH: 1.8, spF: 1, grab: 2.2 }, far: { spF: 2.4, spN: 3 }, ult: [150, 900],
        easy: { rush: .85, near: { L1: 5, cL: 2, H: 3.5, cH: 1.6, spF: .7, spN: .2, grab: 1.8 } }, normal: { rush: 1 }, hard: { rush: .95, block: 1.12, near: { L1: 5, cL: 2, H: 4, cH: 1.6, spF: .6, grab: 3 } } }      // gentler habits on Easy only
    },

    ginger: {
      id: 'ginger', name: 'Gingerbread Man', other: 'Burnt Batch', style: 'Speedy', line: 'Bite me. Again.', word: 'SNAP!',
      blurb: 'The fastest feet in the book. Breaks if you look at him.',
      hp: 930, walk: 7.3, back: 5.9, jump: 22, air: 8.3, half: 62, tall: 325, low: 214, push: [62, 100, 114],
      hurt: { stand: [[-50, 68, -190, 0], [-52, 78, -325, -170]], low: [[-66, 100, -120, 0], [-60, 110, -228, -100]] }, step: 17, guard: 100,
      moves: {
        L1: { name: 'Crumb Jab', s: 4, a: 3, r: 7, dmg: 34, stun: 18, push: 6, box: [20, 196, -240, -140], go: [1, 6, 5.5], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Snap Kick', s: 5, a: 4, r: 11, dmg: 31, stun: 20, push: 7, box: [20, 208, -200, -80], go: [1, 7, 5], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Ginger Snap', s: 12, a: 6, r: 20, dmg: 82, stun: 25, push: 15, box: [10, 258, -250, -90], go: [5, 17, 9], next: ['sp', 'ult'], big: 1, snd: 'swing' },
        cL: { name: 'Toe Nibble', s: 4, a: 3, r: 10, dmg: 26, stun: 16, push: 6, box: [20, 200, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Rise and Shine', s: 8, a: 7, r: 25, dmg: 72, stun: 30, push: 5, up: 17, box: [-10, 168, -430, -110], next: ['ult'], big: 1, word: 'RISE!', snd: 'swing' },
        aL: { name: 'Crumb Kick', s: 4, a: 12, r: 7, dmg: 32, stun: 18, push: 6, box: [0, 158, -170, 0], air: 1, snd: 'swish' },
        aH: { name: 'Milk Dunk', s: 9, a: 24, r: 12, dmg: 72, stun: 24, push: 9, box: [-50, 128, -170, 16], air: 1, dive: 15, big: 1, word: 'DUNK!', snd: 'swing' },
        spN: { name: 'Icing Slick', s: 11, a: 4, r: 19, dmg: 34, stun: 21, push: 11, box: [30, 236, -120, 0], slick: { t: 12, x: 232, half: 128, life: 420 }, chip: 3, snd: 'squirt' },
        spF: { name: 'Can’t Catch Me', s: 22, a: 5, r: 17, dmg: 50, stun: 27, push: 13, box: [0, 196, -240, -60], past: { from: 7, to: 18, reach: 560, land: 172 }, next: ['ult'], big: 1, chip: 8, word: 'TAG!', snd: 'dash' },
        grab: { name: 'Grab', s: 7, a: 4, r: 22, dmg: 0, box: null, grab: [0, 188, -260, -100], go: [2, 6, 6], snd: 'swish' },
        slam: { name: 'Rolled Out', s: 68, a: 1, r: 22, dmg: 0, box: null, tech: 16, pin: 20, flat: 43, snd: 'swing',
          hold: [[0, 195, 0, 0], [11, 215, -46, 0], [20, 256, 0, 0], [24, 256, 0, 0], [34, 170, 0, 0], [43, 66, 0, 0], [52, -66, 0, 0], [61, 60, 0, 0], [68, 190, 0, 0]],
          climb: [[0, 0, 0], [24, 0, 0], [34, -245, 86], [43, -112, 190], [52, -112, 322], [61, -112, 196], [68, 0, 66]],
          final: { dmg: 118, stun: 0, push: 5, up: 4, react: 'squash', flat: 1, big: 2, word: 'FLAT!' } },
        ult: { name: 'Run, Run, As Fast As You Can', s: 14, a: 17, r: 32, dmg: 36, stun: 30, push: 12, box: [0, 192, -320, 0], go: [10, 31, 22], ult: 1, big: 1, chip: 26, into: 'laps', snd: 'ult' },
        laps: { name: 'Run, Run, As Fast As You Can', s: 94, a: 1, r: 24, dmg: 0, box: null, snd: 'dash', hold: range(13, i => [i * 7, i % 2 ? -205 : 205, 0, 0]).concat([[94, 200, 0, 0]]), climb: range(13, i => [i * 7, 0, i % 2 ? 410 : 0]).concat([[94, 0, 5]]), ticks: range(12, i => 4 + i * 7), tick: 9,
          final: { dmg: 138, stun: 0, push: 18, up: 18, big: 2, multi: 1, word: 'CRUNCH!' } }
      },
      cpu: { rush: .95, block: .9, dodge: .6, jump: 3.4, near: { L1: 5, cL: 2.4, H: 4, cH: 1.5, spN: 1.2, spF: .3, grab: 2.2 }, far: { spF: 0.8, spN: 3 }, ult: [120, 430],
        easy: { rush: .95, dodge: .8, jump: 1.6, near: { L1: 5, cL: 2.4, H: 3.5, cH: 1.5, spN: 1.2, spF: .3, grab: 2.2 }, vs: { red: { jump: 1, near: { L1: 5, cL: 2.8, H: 3.1, cH: 1.5, spN: 1.4, spF: .3, grab: 2 } }, goldie: { jump: 1, rush: .6, block: .5 } } },
        normal: { rush: .5, jump: .4, dodge: 2, near: { L1: 4, cL: 5, H: 1.8, cH: 2, spN: 2.4, grab: 1 } },
        hard: { block: 1.05, rush: .6, near: { L1: 7, cL: 2.4, H: 2.4, cH: 1.2, spN: 1.6, spF: .1, grab: 3 }, far: { spF: 0.25, spN: 5 }, ult: [120, 300], vs: { humpty: { rush: .6, block: 1.3, dodge: 1.5, near: { L1: 6, cL: 2, H: 4.5, cH: 1.2, spN: 1.6, grab: 2.4 }, far: { spF: 0, spN: 5 } }, wolf: { block: 1.3, dodge: 3, jump: 0, rush: .5, near: { L1: 5, cL: 4, H: 1.6, spN: 1, grab: 1 } } } },
        vs: { humpty: { rush: 1, jump: 1, near: { L1: 5, cL: 2.4, H: 3, cH: 1.5, spN: 1.2, spF: 1.6, grab: 1.6 }, far: { spF: 4, spN: 1 } }, wolf: { block: 1.3, dodge: 3, jump: 0, rush: .5, near: { L1: 5, cL: 5, H: 1.3, spN: 2, grab: 1 } } } }
    },

    queen: {
      id: 'queen', name: 'Evil Queen', other: 'Eviller Queen', style: 'Tricky', line: 'The mirror is biased.', word: 'SMACK!',
      blurb: 'Leaves poison apples about and sends your own attacks back.',
      hp: 990, walk: 5.4, back: 4.9, jump: 20.5, air: 7.7, half: 70, tall: 385, low: 270, push: [72, 100, 101],
      hurt: { stand: [[-66, 70, -230, 0], [-44, 62, -372, -220]], low: [[-78, 83, -160, 0], [-44, 75, -268, -150]] }, step: 14.5, guard: 100,
      moves: {
        L1: { name: 'Royal Slap', s: 6, a: 3, r: 10, dmg: 36, stun: 19, push: 7, box: [24, 206, -310, -190], go: [1, 7, 4], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Pointy Boot', s: 7, a: 4, r: 13, dmg: 34, stun: 21, push: 8, box: [24, 214, -210, -70], go: [2, 9, 4], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Reflect on This', s: 14, a: 5, r: 23, dmg: 88, stun: 26, push: 16, box: [20, 266, -310, -130], go: [7, 17, 5.5], next: ['sp', 'ult'], big: 1, snd: 'swing' },
        cL: { name: 'Mind the Hem', s: 6, a: 3, r: 11, dmg: 30, stun: 17, push: 7, box: [24, 214, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Crowning Moment', s: 10, a: 6, r: 25, dmg: 78, stun: 30, push: 6, up: 17, box: [0, 172, -450, -130], next: ['ult'], big: 1, word: 'POKE!', snd: 'swing' },
        aL: { name: 'Pointier Boot', s: 6, a: 12, r: 8, dmg: 34, stun: 18, push: 7, box: [0, 164, -170, 0], air: 1, snd: 'swish' },
        aH: { name: 'Look Out Below', s: 10, a: 9, r: 14, dmg: 76, stun: 24, push: 9, box: [-10, 190, -250, 10], air: 1, big: 1, snd: 'swing' },
        spN: { name: 'Bad Apple', s: 14, a: 2, r: 19, dmg: 0, box: null, trap: { t: 14, x: 236, r: 58, life: 600, poison: 280 }, snd: 'toss' },
        spF: { name: 'Mirror, Mirror', s: 5, a: 23, r: 21, dmg: 0, box: null, whiff: 0, mirror: [4, 28], next: ['H', 'cH', 'ult'], snd: 'tink' },
        grab: { name: 'Grab', s: 8, a: 4, r: 24, dmg: 0, box: null, grab: [0, 196, -290, -120], go: [2, 7, 4.5], snd: 'swish' },
        slam: { name: 'Seven Years’ Bad Luck', s: 64, a: 1, r: 26, dmg: 0, box: null, tech: 16, glass: 20, snd: 'swing', hold: [[0, 200, 0, 0], [16, 206, -26, 0], [24, 232, 0, 0], [64, 232, 0, 0]],
          final: { dmg: 122, stun: 0, push: 12, up: 12, big: 2, word: 'SHATTER!' } },
        ult: { name: 'Fairest of Them All', s: 26, a: 4, r: 36, dmg: 0, box: null, ult: 1, snd: 'ult', shots: [{ t: 26, k: 'glint', x: 150, y: -132, vx: 21, r: 46, ry: 82, life: 70, pw: 3, hit: { dmg: 40, stun: 30, push: 14, chip: 24, big: 1, into: 'fairest' } }] },
        fairest: { name: 'Fairest of Them All', s: 104, a: 1, r: 22, dmg: 0, box: null, stay: 1, twin: 1, snd: 'rise', hold: [[0, 0, 0, 0], [104, 0, 0, 0]], ticks: [36, 47, 58, 69, 80, 88], tick: 17,
          final: { dmg: 152, stun: 0, push: -13, up: 18, big: 2, multi: 1, word: 'RUDE!' } }
      },
      cpu: { rush: .9, block: 1, dodge: 1, jump: .7, mirror: 1.3, near: { L1: 5, cL: 2, H: 4.5, cH: 1.5, spF: .5, grab: 2 }, far: { spN: 5 }, ult: [150, 640],
        easy: { rush: 2.2, block: 1.6, near: { L1: 5, cL: 1, H: 6, spF: 1.2, grab: 3 }, vs: { giant: { rush: 2.8, block: 2, jump: 2.5 } } },
        hard: { block: .8, mirror: .7, rush: .5, vs: { jack: { block: 1.05, mirror: .7, rush: .5 } } },
        vs: { wolf: { block: .75, mirror: .7 } } }
    },

    fairy: {
      id: 'fairy', name: 'Fairy Godmother', other: 'Hairy Godmother', locked: 1, style: 'Magical', line: 'Hold still, dear. This might work.', word: 'ZING!',
      blurb: 'Marvellous from far away. A bit clumsy up close.',
      hp: 1060, walk: 6, back: 5, jump: 21, air: 7.4, half: 76, tall: 350, low: 252, push: [76, 114, 132],
      hurt: { stand: [[-62, 88, -190, 0], [-52, 88, -318, -170]], low: [[-74, 118, -140, 0], [-54, 114, -232, -120]] }, step: 15, guard: 100,
      moves: {
        L1: { name: 'Wand Rap', s: 6, a: 3, r: 10, dmg: 35, stun: 19, push: 8, box: [24, 214, -270, -150], go: [1, 8, 4], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Glass Slipper', s: 7, a: 4, r: 14, dmg: 34, stun: 21, push: 9, box: [24, 206, -190, -60], go: [2, 9, 4], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Oh, This Old Thing', s: 15, a: 5, r: 25, dmg: 90, stun: 27, push: 18, box: [10, 256, -330, -100], go: [8, 19, 6], next: ['sp', 'ult'], big: 1, snd: 'swing' },
        cL: { name: 'Fuzzy Slipper', s: 6, a: 3, r: 12, dmg: 28, stun: 17, push: 8, box: [24, 204, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Ta-Da!', s: 11, a: 7, r: 26, dmg: 78, stun: 30, push: 7, up: 17, box: [-10, 172, -450, -120], next: ['ult'], big: 1, word: 'TA-DA!', snd: 'sparkle' },
        aL: { name: 'Flutter Kick', s: 6, a: 13, r: 8, dmg: 33, stun: 18, push: 7, box: [0, 160, -160, 0], air: 1, snd: 'swish' },
        aH: { name: 'Grand Entrance', s: 11, a: 22, r: 14, dmg: 78, stun: 25, push: 10, box: [-86, 146, -170, 16], air: 1, dive: 14, big: 1, word: 'FLUMP!', snd: 'swing' },
        spN: { name: 'Wish Upon a Star', s: 16, a: 2, r: 28, dmg: 0, box: null, solo: 1, snd: 'sparkle',
          shots: [{ t: 16, k: 'star', x: 160, y: -190, vx: 12.5, vy: -7, g: .82, r: 32, life: 110, bounce: 3, pw: 1, hit: { dmg: 44, stun: 20, push: 14, chip: 4 } }] },
        spF: { name: 'Pumpkin Drop', s: 20, a: 2, r: 26, dmg: 0, box: null, solo: 1, snd: 'sparkle',
          shots: [{ t: 20, k: 'pumpkin', over: 1, y: -980, vx: 0, vy: 7.5, g: .54, r: 57, ry: 52, life: 120, pw: 2, hit: { dmg: 82, stun: 28, push: 6, up: 8, react: 'squash', chip: 8, big: 1, word: 'GOURD!' } }] },
        grab: { name: 'Grab', s: 9, a: 4, r: 26, dmg: 0, box: null, grab: [0, 190, -270, -100], go: [2, 8, 4], snd: 'swish' },
        slam: { name: 'Oopsie-Daisy', s: 60, a: 1, r: 26, dmg: 0, box: null, tech: 16, float: 1, snd: 'sparkle', hold: [[0, 196, 0, 0], [15, 196, -20, 0], [34, 206, -285, -40], [46, 206, -300, 22], [54, 206, -292, -14], [60, 206, -290, -30]], toss: { vx: 1, vy: 12, land: -88 },
          final: { dmg: 118, stun: 0, push: 7, up: 7, react: 'slam', big: 2, word: 'OOPS!' } },
        ult: { name: 'Midnight Makeover', s: 30, a: 4, r: 32, dmg: 0, box: null, ult: 1, snd: 'ult', shots: [{ t: 30, k: 'makeover', x: 170, y: -122, vx: 15, r: 74, life: 80, pw: 3, hit: { dmg: 78, stun: 34, push: 9, chip: 22, big: 1, odd: 290, word: 'POOF!' } }] }
      },
      cpu: { rush: .85, block: 1, dodge: 1, jump: .8, shoot: 1, near: { L1: 5, cL: 2.2, H: 3, cH: 1.8, grab: 1.8 }, far: { spN: 4, spF: 2.4 }, ult: [170, 620],
        easy: { rush: 1.9, block: 1.2, near: { L1: 4.5, cL: 1, H: 5.5, cH: 1.2, grab: 3 }, far: { spN: 5, spF: 1.5 } },
        normal: { rush: 1.3, near: { L1: 6, cL: 1.2, H: 5, cH: 1, grab: 2.6 }, vs: { wolf: { rush: 2, block: .8, near: { L1: 5, cL: .6, H: 7, cH: 1, grab: 3 } } } },
        hard: { vs: { ginger: { rush: .5, block: 1.1, dodge: 2, near: { L1: 5, cL: 3, H: 2.5, grab: 2 }, far: { spN: 6, spF: 1 } } } },
        vs: { ginger: { rush: 2, block: 1.3, near: { L1: 5, cL: 1, H: 6, grab: 3 } } } }
    },

    jack: {
      id: 'jack', name: 'Jack', other: 'Jill', style: 'Sneaky', line: 'It was like that when I found it.', word: 'THWACK!',
      blurb: 'Plants beans, picks pockets, wears a stolen hen.',
      hp: 935, walk: 6.3, back: 5, jump: 21.5, air: 7.8, half: 60, tall: 330, low: 222, push: [64, 94, 98],
      hurt: { stand: [[-50, 52, -200, 0], [-58, 68, -318, -180]], low: [[-60, 68, -130, 0], [-58, 82, -228, -110]] }, step: 15.5, guard: 100,
      moves: {
        L1: { name: 'Cheeky Jab', s: 5, a: 3, r: 8, dmg: 35, stun: 18, push: 6, box: [20, 198, -240, -140], go: [1, 7, 4.5], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Pole Poke', s: 6, a: 4, r: 13, dmg: 32, stun: 20, push: 8, box: [20, 226, -210, -90], go: [2, 8, 4], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Beanpole', s: 13, a: 5, r: 22, dmg: 82, stun: 25, push: 15, box: [10, 264, -300, -90], go: [6, 16, 5.5], next: ['sp', 'ult'], big: 1, snd: 'swing' },
        cL: { name: 'Mind the Gap', s: 6, a: 3, r: 11, dmg: 29, stun: 17, push: 7, box: [20, 216, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Growth Spurt', s: 9, a: 6, r: 25, dmg: 75, stun: 30, push: 5, up: 17, box: [-6, 168, -430, -120], next: ['ult'], big: 1, word: 'BOING!', snd: 'swing' },
        aL: { name: 'Hop Kick', s: 5, a: 12, r: 8, dmg: 33, stun: 18, push: 6, box: [0, 152, -170, -10], air: 1, snd: 'swish' },
        aH: { name: 'Cow Tipper', s: 9, a: 9, r: 14, dmg: 75, stun: 24, push: 9, box: [-10, 184, -240, 10], air: 1, big: 1, word: 'MOO!', snd: 'swing' },
        spN: { name: 'Magic Bean', s: 14, a: 2, r: 18, dmg: 0, box: null, bean: { t: 14, x: 228, fuse: 48, r: 54, hit: { dmg: 80, stun: 30, push: 5, up: 17, chip: 8, big: 1, word: 'SPROUT!' } }, snd: 'toss' },
        spF: { name: 'Finders Keepers', s: 11, a: 6, r: 20, dmg: 52, stun: 26, push: 8, box: [0, 186, -240, -50], go: [4, 17, 14], steal: 22, next: ['H', 'ult'], chip: 5, big: 1, word: 'YOINK!', snd: 'dash' },
        grab: { name: 'Grab', s: 8, a: 4, r: 23, dmg: 0, box: null, grab: [0, 190, -270, -110], go: [2, 7, 5], snd: 'swish' },
        slam: { name: 'Chop Chop', s: 62, a: 1, r: 24, dmg: 0, box: null, tech: 16, float: 1, stalk: 18, snd: 'toss', hold: [[0, 200, 0, 0], [18, 205, 0, 0], [30, 212, -250, 0], [54, 212, -250, 0], [62, 246, -210, -34]], toss: { vx: 8, vy: 5, land: -88 },
          final: { dmg: 120, stun: 0, push: 7, up: 7, react: 'slam', big: 2, word: 'TIMBER!' } },
        ult: { name: 'Hill of Beans', s: 26, a: 40, r: 26, dmg: 0, box: null, ult: 1, snd: 'ult',
          shots: range(6, i => ({ t: 26 + i * 7, k: 'stalk', root: 1, seek: 1, x: 170 + i * 118, y: -160, vx: 0, r: 62, ry: 160, life: 8, pw: 3, hit: { dmg: 40, stun: 30, push: 6, chip: 6, multi: 1 } }))
            .concat({ t: 72, k: 'stalk', root: 1, seek: 1, x: 330, y: -190, vx: 0, r: 96, ry: 190, life: 9, pw: 3, hit: { dmg: 145, stun: 30, push: 9, up: 20, chip: 12, big: 2, multi: 1, word: 'FULL OF BEANS!' } }) }
      },
      cpu: { rush: .9, block: 1, dodge: 1.2, jump: 1, near: { L1: 5, cL: 2, H: 4, cH: 1.5, spF: 1.6, grab: 2.2 }, far: { spN: 4, spF: 1 }, ult: [130, 620],
        easy: { rush: 1.2, vs: { ginger: { rush: 2.4, block: 1.4, near: { L1: 5, cL: 1.5, H: 6, spF: 1.6, grab: 2.8 } }, red: { rush: 1.8 }, giant: { rush: 2.4, block: 1.6, jump: 2.5, near: { L1: 5, cL: 1.5, H: 6, spF: 2, grab: 2.6 } } } }, normal: { rush: .8, block: .8, vs: { giant: { block: 1 } } }, hard: { rush: .6, block: .8, vs: { queen: { rush: .5, block: .75, near: { L1: 4.4, cL: 1.6, H: 5.2, cH: 1.8, spF: 2, grab: 2 } }, humpty: { near: { L1: 4.6, cL: 1.8, H: 4.8, cH: 1.7, spF: 1.8, grab: 2 } } } } }
    },

    giant: {
      id: 'giant', name: 'The Giant', other: 'The Other Giant', style: 'Huge', line: 'I’m the small one.', word: 'WHUMP!',
      blurb: 'The runt of a very large family. Do not upset his mum.',
      hp: 1150, walk: 5, back: 3.9, jump: 21, air: 7.9, half: 100, tall: 440, low: 330, push: [92, 146, 162],
      hurt: { stand: [[-98, 118, -330, 0], [-46, 96, -440, -310]], low: [[-104, 142, -230, 0], [-40, 126, -330, -210]] }, step: 13, guard: 110,
      moves: {
        L1: { name: 'Pat on the Head', s: 7, a: 4, r: 11, dmg: 42, stun: 19, push: 8, box: [30, 236, -330, -170], go: [1, 8, 3.5], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Big Toe', s: 8, a: 4, r: 15, dmg: 38, stun: 24, push: 8, box: [30, 232, -190, -40], go: [2, 10, 3.5], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Wooden Spoon', s: 18, a: 5, r: 28, dmg: 102, stun: 28, push: 16, box: [10, 304, -360, -80], go: [9, 21, 5], tough: 6, soak: 1, next: ['sp', 'ult'], big: 1, snd: 'swing' },
        cL: { name: 'Little Toe', s: 7, a: 4, r: 13, dmg: 34, stun: 18, push: 9, box: [30, 236, -100, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Upsy-Daisy', s: 13, a: 6, r: 34, dmg: 86, stun: 30, push: 4, up: 18, box: [0, 190, -500, -130], next: ['ult'], big: 1, word: 'UPSY!', snd: 'swing' },
        aL: { name: 'Falling Hand', s: 7, a: 12, r: 9, dmg: 40, stun: 19, push: 7, box: [0, 196, -270, -50], air: 1, snd: 'swish' },
        aH: { name: 'Spoon From Above', s: 12, a: 9, r: 16, dmg: 92, stun: 26, push: 11, box: [-10, 236, -300, 10], air: 1, big: 1, snd: 'swing' },
        spN: { name: 'Fee-Fi-Fo-Fum', s: 18, a: 3, r: 21, dmg: 0, box: null, chant: { t: 18, waves: [
          { word: 'FEE!', life: 12, r: 40, ry: 26, hit: { dmg: 44, stun: 20, push: 10, chip: 4 } }, { word: 'FI!', life: 19, r: 46, ry: 32, hit: { dmg: 56, stun: 23, push: 12, chip: 6 } },
          { word: 'FO!', life: 28, r: 54, ry: 38, hit: { dmg: 70, stun: 26, push: 14, chip: 8, big: 1 } }, { word: 'FUM!', life: 90, r: 72, ry: 52, hit: { dmg: 124, stun: 30, push: 10, up: 16, chip: 14, big: 2, react: 'trip', word: 'FUM!' } }] }, snd: 'swing' },
        spF: { name: 'Take a Seat', s: 32, a: 20, r: 30, dmg: 98, stun: 30, push: 10, up: 7, box: [-104, 116, -110, 24], air: 1, leap: [13, 20, 560], react: 'squash', flat: 1, chip: 12, big: 2, word: 'SAT ON!', snd: 'suck' },
        grab: { name: 'Grab', s: 10, a: 4, r: 26, dmg: 0, box: null, grab: [0, 200, -350, -120], go: [2, 9, 3.5], snd: 'swish' },
        slam: { name: 'Flicked Away', s: 58, a: 1, r: 24, dmg: 0, box: null, tech: 16, float: 1, snd: 'swing', hold: [[0, 210, 0, 0], [16, 206, -30, 0], [30, 200, -208, 0], [58, 200, -208, 0]], toss: { vx: 19, vy: -9, land: -448 },
          final: { dmg: 126, stun: 0, push: 9, up: 7, react: 'slam', big: 2, word: 'TINY!' } },
        ult: { name: 'I’m Telling Mum', s: 34, a: 6, r: 46, dmg: 0, box: null, ult: 1, snd: 'ult', shots: [{ t: 34, k: 'foot', over: 1, root: 1, y: -1500, vx: 0, vy: 11, g: 1, r: 150, ry: 92, life: 140, pw: 3, hit: { dmg: 270, stun: 34, push: 8, up: 7, react: 'squash', flat: 1, chip: 30, big: 2, word: 'MUM!' } }] }
      },
      cpu: { rush: .8, block: .9, dodge: .5, jump: .5, shoot: 1, near: { L1: 5, cL: 1.8, H: 4, cH: 1.8, spN: 1.5, spF: .5, grab: 2.4 }, far: { spN: 4, spF: 2 }, ult: [120, 900],
        easy: { rush: .4, block: .6, near: { L1: 5, cL: 3, H: 2.5, cH: 1.8, spN: 1.5, grab: 2.4 }, far: { spN: 1, spF: .5 }, vs: { red: { rush: .3, block: .1 }, wolf: { rush: .2, block: .3, near: { L1: 5, cL: 4, H: 1, cH: 2, grab: 2 } }, queen: { near: { L1: 5, cL: 4, H: 0.8, cH: 2, spN: .4, grab: 3 } }, jack: { near: { L1: 5, cL: 4, H: 0.9, cH: 2, spN: .4, grab: 3 } } } }, normal: { rush: .6, block: .75, vs: { red: { block: .9, near: { L1: 5.5, cL: 2, H: 3.6, cH: 1.6, spN: 1.4, spF: .3, grab: 2.6 } }, queen: { near: { L1: 5, cL: 1.6, H: 4.4, cH: 1.8, spN: 1.6, spF: .8, grab: 2.4 } }, jack: { near: { L1: 5, cL: 1.6, H: 4.3, cH: 1.8, spN: 1.6, spF: .7, grab: 2.4 } } } }, hard: { rush: 1, block: 1.3, dodge: .8, vs: { red: { block: 1.3, near: { L1: 7, cL: 3, H: 1.5, cH: 1.2, spN: 1, grab: 3 } }, wolf: { block: 1, rush: .7 } } } }
    },

    goldie: {
      id: 'goldie', name: 'Goldie & the Bears', other: 'Silver & the Bears', many: 1, style: 'Picky', line: 'I didn’t touch anything. Much.', word: 'CLONK!',
      blurb: 'Hold special and let go when the porridge is just right.',
      hp: 1130, walk: 6.4, back: 5, jump: 21, air: 7.6, half: 62, tall: 338, low: 226, push: [66, 118, 131],
      hurt: { stand: [[-52, 76, -200, 0], [-62, 98, -330, -180]], low: [[-62, 101, -130, 0], [-62, 119, -234, -110]] }, step: 15.5, guard: 100,
      moves: {
        L1: { name: 'Bowl Cut', s: 5, a: 3, r: 9, dmg: 41, stun: 18, push: 6, box: [20, 200, -240, -140], go: [1, 7, 4.5], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Buckle Shoe', s: 6, a: 4, r: 13, dmg: 31, stun: 20, push: 7, box: [20, 208, -200, -80], go: [2, 8, 4], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Baby’s Chair', s: 13, a: 5, r: 25, dmg: 92, stun: 25, push: 15, box: [10, 254, -310, -100], go: [6, 16, 5.5], next: ['sp', 'ult'], big: 1, snd: 'swing' },
        cL: { name: 'Toe Stomp', s: 5, a: 3, r: 11, dmg: 29, stun: 17, push: 7, box: [20, 204, -90, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'swish' },
        cH: { name: 'Bed Head', s: 9, a: 6, r: 25, dmg: 76, stun: 30, push: 5, up: 17, box: [-6, 168, -430, -120], next: ['ult'], big: 1, word: 'BOING!', snd: 'swing' },
        aL: { name: 'Skip Kick', s: 5, a: 12, r: 8, dmg: 33, stun: 18, push: 6, box: [0, 152, -170, -10], air: 1, snd: 'swish' },
        aH: { name: 'Musical Chairs', s: 10, a: 9, r: 14, dmg: 76, stun: 24, push: 9, box: [-10, 182, -240, 10], air: 1, big: 1, word: 'SIT!', snd: 'swing' },
        spN: { name: 'Porridge', s: 90, a: 1, r: 10, dmg: 0, box: null, charge: { from: 6, at: [20, 39], max: 68, walk: .65, to: ['cold', 'right', 'hot'] }, snd: 'stir' },
        cold: { name: 'Too Cold', s: 6, a: 4, r: 18, dmg: 44, stun: 21, push: 11, box: [20, 232, -210, -60], go: [1, 7, 4], next: ['ult'], chip: 3, snd: 'splat' },
        right: { name: 'Just Right', s: 6, a: 6, r: 20, dmg: 132, stun: 32, push: 12, up: 14, box: [0, 312, -270, -10], go: [1, 9, 5], next: ['ult'], chip: 14, big: 2, word: 'JUST RIGHT!', snd: 'slosh' },
        hot: { name: 'Too Hot', s: 7, a: 7, r: 30, dmg: 68, stun: 26, push: 19, box: [-165, 206, -350, 0], next: ['ult'], chip: 8, big: 1, word: 'TOO HOT!', snd: 'steam' },
        spF: { name: 'Baby Bear', s: 15, a: 2, r: 19, dmg: 0, box: null, solo: 1, snd: 'cub', shots: [{ t: 15, k: 'cub', x: 90, y: -38, vx: 10.4, r: 36, ry: 36, life: 110, pw: 1, hit: { dmg: 22, stun: 15, push: 3, chip: 2, cling: 150 } }] },
        grab: { name: 'Grab', s: 8, a: 4, r: 23, dmg: 0, box: null, grab: [0, 190, -270, -110], go: [2, 7, 5], snd: 'swish' },
        slam: { name: 'This Bed Is Just Right', s: 50, a: 1, r: 26, dmg: 0, box: null, tech: 16, float: 1, prop: { k: 'bed', t: 10, x: 222 }, snd: 'swing', hold: [[0, 200, 0, 0], [14, 214, -210, -10], [23, 222, -250, -60], [33, 226, -84, -88], [39, 226, -52, -88], [50, 226, -130, -88]], toss: { vx: 6, vy: -19, land: -448 },
          final: { dmg: 120, stun: 0, push: 7, up: 7, react: 'slam', big: 2, word: 'TOO HARD!' } },
        ult: { name: 'It Was Them!', s: 18, a: 16, r: 34, dmg: 38, stun: 30, push: 12, box: [0, 200, -320, 0], go: [13, 34, 18], ult: 1, big: 1, chip: 26, into: 'home', snd: 'ult' },
        home: { name: 'It Was Them!', s: 106, a: 1, r: 26, dmg: 0, box: null, snd: 'growl', hold: [[0, 212, 0, 0], [16, 250, 0, 0], [106, 250, 0, 0]], ticks: range(8, i => 28 + i * 9), tick: 13,
          final: { dmg: 150, stun: 0, push: 17, up: 20, big: 2, multi: 1, word: 'GRRROAR!' } }
      },
      cpu: { rush: .95, block: 1.05, dodge: 1.1, jump: .9, near: { L1: 5.6, cL: 2, H: 3.2, cH: 1.5, spN: .6, grab: 2.4 }, far: { spF: 2.6, spN: 1.9 }, ult: [130, 400], easy: { rush: 1.8, block: 1.5, dodge: 1.8, near: { L1: 5, cL: 2, H: 5, cH: 1.5, spN: .3, grab: 3 }, far: { spF: 3, spN: 1.2 }, vs: { queen: { block: 1.7 } } }, normal: { vs: { humpty: { rush: .65, block: .8 }, fairy: { block: .8 } } }, hard: { vs: { wolf: { block: .75 }, giant: { block: .87 } } } }
    },

    pigs: {
      id: 'pigs', name: 'Three Little Pigs', other: 'Three Other Pigs', many: 1, style: 'Stacked', line: 'We are one normal man.', word: 'OINK!',
      blurb: 'Three pigs in one coat. Special changes who is on top.',
      hp: 1000, walk: 5.7, back: 4.7, jump: 20.5, air: 7.7, half: 74, tall: 395, low: 280, push: [74, 109, 124],
      hurt: { stand: [[-64, 78, -280, 0], [-48, 78, -388, -260]], low: [[-76, 105, -190, 0], [-50, 101, -276, -170]] }, step: 14.5, guard: 100,
      forms: [{ name: 'Straw', walk: 1.17, take: 1.08, quick: 3, H: 'H' }, { name: 'Sticks', walk: 1, take: 1, quick: 1, H: 'H2' }, { name: 'Bricks', walk: .87, take: .86, quick: 0, H: 'H3' }],
      moves: {
        L1: { name: 'Trotter', s: 6, a: 3, r: 10, dmg: 36, stun: 19, push: 7, box: [24, 212, -310, -190], go: [1, 7, 4], next: ['L2', 'H', 'sp', 'ult'], snd: 'swish' },
        L2: { name: 'Other Trotter', s: 7, a: 4, r: 13, dmg: 34, stun: 21, push: 8, box: [24, 214, -240, -90], go: [2, 9, 4], next: ['H', 'sp', 'ult'], snd: 'swish' },
        H: { name: 'Haymaker', s: 12, a: 5, r: 21, dmg: 73, stun: 25, push: 14, box: [16, 238, -330, -110], go: [6, 15, 6.5], next: ['sp', 'ult'], big: 1, word: 'HAY!', snd: 'swing' },
        H2: { name: 'Pointy Stick', s: 15, a: 4, r: 24, dmg: 84, stun: 25, push: 17, box: [30, 322, -250, -130], go: [8, 17, 4], next: ['sp', 'ult'], big: 1, word: 'POKE!', snd: 'swing' },
        H3: { name: 'Chimney Pot', s: 19, a: 6, r: 28, dmg: 106, stun: 29, push: 13, box: [10, 238, -430, -50], go: [9, 21, 4.5], tough: 6, soak: 1, next: ['sp', 'ult'], big: 2, word: 'CLONK!', snd: 'swing' },
        cL: { name: 'Bottom Pig Bites', s: 6, a: 3, r: 11, dmg: 31, stun: 17, push: 7, box: [24, 212, -110, 0], low: 1, next: ['cH', 'H', 'sp', 'ult'], snd: 'bite' },
        cH: { name: 'Pop Goes the Piggy', s: 10, a: 6, r: 26, dmg: 78, stun: 30, push: 6, up: 17, box: [-6, 172, -480, -130], next: ['ult'], big: 1, word: 'POP!', snd: 'boing' },
        aL: { name: 'Kicky Trotters', s: 6, a: 12, r: 8, dmg: 34, stun: 18, push: 7, box: [0, 160, -170, 0], air: 1, snd: 'swish' },
        aH: { name: 'Whole Hog', s: 11, a: 22, r: 15, dmg: 82, stun: 25, push: 10, box: [-84, 146, -180, 16], air: 1, dive: 14, big: 1, word: 'HOG!', snd: 'swing' },
        spN: { name: 'All Change!', s: 12, a: 7, r: 17, dmg: 48, stun: 23, push: 15, box: [-60, 196, -330, -20], swap: 9, next: ['ult'], chip: 4, snd: 'swap' },
        spF: { name: 'Pig Pile', s: 24, a: 5, r: 36, dmg: 98, stun: 30, push: 9, up: 7, box: [50, 396, -190, 0], sprawl: [26, 56, [[-66, 70, -150, 0], [60, 330, -150, 0]]], react: 'squash', chip: 11, big: 1, next: ['ult'], word: 'PIG PILE!', snd: 'squeal' },
        grab: { name: 'Grab', s: 9, a: 4, r: 25, dmg: 0, box: null, grab: [0, 198, -310, -110], go: [2, 8, 4], snd: 'swish' },
        slam: { name: 'Down the Chimney', s: 72, a: 1, r: 26, dmg: 0, box: null, tech: 16, float: 1, prop: { k: 'pot', t: 10, x: 216 }, snd: 'swing', hold: [[0, 200, 0, 0], [16, 208, -230, 0], [27, 214, -290, -150], [37, 216, -88, -180], [72, 216, -88, -180]],
          final: { dmg: 122, stun: 0, push: 11, up: 15, big: 2, word: 'BOILING!' } },
        ult: { name: 'Home Sweet Home', s: 26, a: 4, r: 34, dmg: 0, box: null, ult: 1, snd: 'ult', shots: [{ t: 26, k: 'plan', x: 150, y: -44, vx: 18, r: 58, ry: 44, life: 72, pw: 3, hit: { dmg: 38, stun: 30, push: 14, chip: 24, big: 1, into: 'build' } }] },
        build: { name: 'Home Sweet Home', s: 118, a: 1, r: 24, dmg: 0, box: null, stay: 1, snd: 'build', hold: [[0, 0, 0, 0], [118, 0, 0, 0]], ticks: [22, 34, 48, 60, 74, 86], tick: 16,
          final: { dmg: 156, stun: 0, push: 12, up: 17, big: 2, multi: 1, word: 'SOLD!' } }
      },
      cpu: { rush: .85, block: 1, dodge: .9, jump: .7, near: { L1: 5, cL: 2, H: 4.4, cH: 1.5, spN: 1, spF: .5, grab: 2.2 }, far: { spF: 1.6, spN: 1.2 }, ult: [150, 640], easy: { vs: { red: { block: 1.8 }, giant: { rush: 1.2, block: 1.6 }, ginger: { block: 2.7, rush: 1.3 }, queen: { block: .65, rush: .7 } } }, vs: { ginger: { block: 1.7, rush: .95 }, queen: { block: .65, rush: .7 } }, normal: { vs: { red: { block: .6, rush: .7 }, humpty: { block: .7, rush: .7 }, ginger: { block: 1.5, rush: .95 }, queen: { block: .65, rush: .7 } } }, hard: { vs: { red: { block: .82, rush: .8 }, ginger: { block: 1.8, rush: .8, dodge: 1.3 }, wolf: { block: .75 }, goldie: { block: 1.45, rush: .95 }, queen: { block: .65, rush: .7 } } } }
    }
  };
  // Midnight Makeover: a pumpkin on legs. It can waddle, hop and bump, and that is all, until the clock strikes twelve.
  B.ODD = { walk: .84, take: .8, tall: 225, push: [70, 78], hurt: [[-72, 76, -225, 0]], bump: { name: 'Bump', s: 7, a: 9, r: 14, dmg: 40, stun: 18, push: 12, box: [0, 152, -190, -10], go: [3, 14, 9], word: 'BONK!', snd: 'jump' }, end: { dmg: 104, stun: 30, push: 5, up: 15, big: 1, word: 'TWELVE!' } };
  const shrink = (o, ...keys) => { for (const k of keys) if (typeof o[k] === 'number') o[k] *= B.SIZE; else if (o[k]) o[k] = o[k].map(v => v * B.SIZE); };
  const size = f => {
    shrink(f, 'half', 'tall', 'low', 'push'); for (const k in f.hurt) f.hurt[k] = f.hurt[k].map(b => b.map(v => v * B.SIZE)); if (f.moves) for (const st of f.stages || []) if (st.dims) size(st.dims); if (!f.moves) return;
    for (const m of Object.values(f.moves)) {
      shrink(m, 'box', 'grab', 'slim', 'reel'); if (m.go) m.go = [m.go[0], m.go[1], m.go[2] * B.SIZE]; if (m.climb) m.climb = m.climb.map(h => h.map((v, i) => i ? v * B.SIZE : v)); if (m.wall) shrink(m.wall, 'x'); if (m.slick) shrink(m.slick, 'x', 'half'); if (m.trap) shrink(m.trap, 'x', 'r', 'gap'); if (m.vanish) shrink(m.vanish, 'land'); if (m.rapid) for (const h of m.rapid.then || []) shrink(h, 'box'); if (m.verse) for (const v of m.verse.sets) for (const s of v.shots) shrink(s, 'x', 'y', 'r', 'ry'); if (m.bean) shrink(m.bean, 'x', 'r'); if (m.leap) m.leap = [m.leap[0], m.leap[1], m.leap[2] * B.SIZE]; if (m.chant) for (const w of m.chant.waves) shrink(w, 'r', 'ry'); if (m.past) shrink(m.past, 'reach', 'land'); if (m.prop) shrink(m.prop, 'x'); if (m.sprawl) m.sprawl[2] = m.sprawl[2].map(b => b.map(v => v * B.SIZE)); if (m.topple) shrink(m.topple, 'y', 'r', 'ry');
      if (m.hold) m.hold = m.hold.map(h => [h[0], h[1] * B.SIZE, h[2] * B.SIZE, h[3]]);
      for (const s of m.shots || []) shrink(s, 'x', 'y', 'from', 'r', 'ry');
    }
  };
  Object.values(B.FIGHTERS).forEach(size);
  // The second half of the cast lives in fighters2.js.
  B.enlist = list => { for (const f of list) { size(f); B.FIGHTERS[f.id] = f; B.ROSTER.push(f.id); } };
  shrink(B.ODD, 'tall', 'push'); shrink(B.ODD.bump, 'box'); B.ODD.hurt = B.ODD.hurt.map(b => b.map(v => v * B.SIZE));
  B.ROSTER = ['red', 'wolf', 'humpty', 'ginger', 'queen', 'fairy', 'jack', 'giant', 'goldie', 'pigs'];
  if (typeof module !== 'undefined') module.exports = B;
})(typeof window !== 'undefined' ? window : globalThis);
