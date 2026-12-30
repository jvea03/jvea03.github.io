/* The thirty courses, six for each place. Everything is measured on a 1280 x 720 table; phones held upright turn the table on its side.
   outline: the edge of the course, corner by corner. open: sides with no wall (roll over one and you are out).
   Par comes from tools/simtest.js. Run it after moving anything. */
(function (root) {
  const MP = root.MP = root.MP || {};
  MP.WORLD = { w: 1280, h: 720 };

  MP.ENVS = {
    dirt: { name: 'Dirt Lot', friction: 175, host: 'Antonia', role: 'Ant. Very strong. Mentions it.' },
    sand: { name: 'Sandbox', friction: 180, host: 'Clawdia', role: 'Crab. Lives in your bucket now.' },
    yard: { name: 'Backyard', friction: 200, host: 'Dash', role: 'Snail. Arrived last Tuesday.' },
    toys: { name: 'Toy Room', friction: 145, host: 'Sir Quacks', role: 'Wind-up duck. Runs out mid-sentence.' },
    site: { name: 'Construction Yard', friction: 160, host: 'Foreman Doug', role: 'Mole. Digs his job.' }
  };

  const C = MP.COURSES = [
    { env: 'dirt', name: 'First Flick', par: 2, tip: 'Pull back, let go. Knock the gold marble into the hole. I could carry it, but fine.',
      outline: [[70, 260], [160, 170], [960, 170], [1150, 290], [1150, 430], [960, 550], [160, 550], [70, 460]],
      shooter: [250, 360], target: [600, 360], hole: { x: 1060, y: 360 },
      solids: [{ x: 420, y: 208, r: 28, mat: 'rock' }, { x: 800, y: 512, r: 30, mat: 'rock' }, { x: 742, y: 526, r: 18, mat: 'rock' }] },

    { env: 'dirt', name: "Stone's Throw", par: 3, tip: "There is a rock in the way. Bounce round it. I would move it, but it is my cousin's.",
      outline: [[60, 200], [160, 100], [1120, 100], [1220, 200], [1220, 520], [1120, 620], [160, 620], [60, 520]],
      shooter: [190,360], target: [420,360], hole: { x: 1070, y: 360 },
      solids: [{ x: 740, y: 360, r: 58, mat: 'rock' }, { x: 560, y: 142, r: 30, mat: 'rock' }, { x: 900, y: 584, r: 26, mat: 'rock' }] },

    { env: 'dirt', name: "Dog Leg", par: 3, tip: "Round the corner. You can bank it off the slanted side, like the big ants do.",
      outline: [[60, 60], [420, 60], [420, 380], [1220, 380], [1220, 660], [220, 660], [60, 500]],
      shooter: [240,140], target: [240,320], hole: { x: 1080, y: 520 },
      solids: [{ x: 760, y: 440, r: 32, mat: 'rock' }] },

    { env: 'dirt', name: 'Rocky Road', par: 5, tip: 'Marbles roll off the little hill. Fall in the puddle and it costs a stroke. Ask me how I know.',
      outline: [[60, 380], [660, 380], [660, 150], [750, 60], [1220, 60], [1220, 660], [60, 660]],
      shooter: [170, 520], target: [400, 520], hole: { x: 950, y: 170 },
      zones: [{ k: 'mound', x: 690, y: 560, r: 95, f: 240 }, { k: 'water', x: 1130, y: 585, rx: 72, ry: 52 }],
      solids: [{ x: 830, y: 330, r: 42, mat: 'rock' }, { x: 1100, y: 290, r: 36, mat: 'rock' }, { x: 560, y: 398, r: 26, mat: 'rock' }, { x: 1052, y: 262, r: 18, mat: 'rock' }] },

    { env: 'dirt', name: "Molehills", par: 4, tip: "Lots of little hills. No idea who made them. Nobody look at the mole.",
      outline: [[60, 100], [1220, 100], [1220, 620], [60, 620]],
      shooter: [160,480], target: [340,430], hole: { x: 1100, y: 230 },
      zones: [{ k: 'mound', x: 540, y: 250, r: 95, f: 240 }, { k: 'mound', x: 650, y: 490, r: 95, f: 240 }, { k: 'mound', x: 860, y: 330, r: 95, f: 240 }],
      solids: [{ x: 1010, y: 500, r: 36, mat: 'rock' }] },

    { env: 'dirt', name: "Puddle Jumper", par: 3, tip: "It rained. Keep to the dry bits, and do not jump the puddles. The name is a lie.",
      outline: [[60, 100], [1220, 100], [1220, 620], [60, 620]],
      shooter: [150,360], target: [320,360], hole: { x: 1100, y: 430 },
      zones: [{ k: 'water', x: 520, y: 200, rx: 120, ry: 62 }, { k: 'water', x: 740, y: 530, rx: 125, ry: 58 }, { k: 'water', x: 970, y: 240, rx: 78, ry: 58 }],
      solids: [{ x: 600, y: 420, r: 30, mat: 'rock' }] },

    { env: 'sand', name: 'Soft Spot', par: 3, tip: 'Loose sand eats speed. Go round it, or hit like you mean it.',
      outline: [[60, 200], [140, 120], [1140, 120], [1220, 200], [1220, 520], [1140, 600], [140, 600], [60, 520]],
      shooter: [170, 360], target: [390, 360], hole: { x: 1110, y: 360 },
      zones: [{ k: 'sand', x: 680, y: 360, rx: 175, ry: 135 }],
      solids: [{ x: 950, y: 360, r: 44, mat: 'sandcastle' }] },

    { env: 'sand', name: "Bucket List", par: 4, tip: "I built five castles before lunch. Please admire them on the way past.",
      outline: [[60, 200], [160, 100], [1120, 100], [1220, 200], [1220, 520], [1120, 620], [160, 620], [60, 520]],
      shooter: [160,360], target: [330,360], hole: { x: 1120, y: 360 },
      solids: [{ x: 560, y: 230, r: 42, mat: 'sandcastle' }, { x: 560, y: 490, r: 42, mat: 'sandcastle' }, { x: 760, y: 360, r: 46, mat: 'sandcastle' }, { x: 960, y: 220, r: 40, mat: 'sandcastle' }, { x: 960, y: 500, r: 40, mat: 'sandcastle' }] },

    { env: 'sand', name: "Dune Buggy", par: 3, tip: "Weave between the soft bits. There is a hump in the middle too, for fun.",
      outline: [[60, 100], [1220, 100], [1220, 620], [60, 620]],
      shooter: [160,520], target: [310,470], hole: { x: 1110, y: 480 },
      zones: [{ k: 'sand', x: 480, y: 230, rx: 125, ry: 105 }, { k: 'sand', x: 740, y: 510, rx: 135, ry: 90 }, { k: 'sand', x: 980, y: 240, rx: 105, ry: 85 }, { k: 'mound', x: 730, y: 250, r: 85, f: 240 }],
      solids: [] },

    { env: 'sand', name: 'Moat Point', par: 5, tip: 'Slanted corners turn a fast marble for you. The moat turns it into my marble.',
      outline: [[60, 60], [1060, 60], [1220, 220], [1220, 500], [1060, 660], [60, 660]],
      shooter: [160, 570], target: [380, 570], hole: { x: 170, y: 170 },
      zones: [{ k: 'water', x: 640, y: 360, rx: 300, ry: 105 }, { k: 'sand', x: 470, y: 130, rx: 95, ry: 62 }],
      solids: [{ x: 200, y: 360, w: 290, h: 30, mat: 'wood' }, { x: 640, y: 360, w: 300, h: 90, mat: 'sandcastle' }] },

    { env: 'sand', name: "Low Tide", par: 3, tip: "The beach tips towards the sea. So do I, after lunch.",
      outline: [[60, 100], [1220, 100], [1220, 620], [60, 620]],
      shooter: [150,250], target: [310,240], hole: { x: 1110, y: 290 },
      zones: [{ k: 'slope', x: 340, y: 100, w: 600, h: 440, ax: 0, ay: 95 }, { k: 'water', x: 640, y: 610, rx: 330, ry: 75 }],
      solids: [{ x: 850, y: 300, r: 42, mat: 'sandcastle' }] },

    { env: 'sand', name: "Sandwich", par: 3, tip: "Under one plank, over the next, with sand as the filling. Crunchy.",
      outline: [[60, 100], [1220, 100], [1220, 620], [60, 620]],
      shooter: [150,500], target: [290,510], hole: { x: 1100, y: 220 },
      zones: [{ k: 'sand', x: 620, y: 360, rx: 110, ry: 95 }],
      solids: [{ x: 440, y: 235, w: 30, h: 270, mat: 'wood' }, { x: 810, y: 485, w: 30, h: 270, mat: 'wood' }] },

    { env: 'yard', name: 'Stick Shift', par: 4, tip: 'Bounce off the sticks to turn corners. Take your time. I do.',
      outline: [[60, 100], [1220, 100], [1220, 620], [60, 620]],
      shooter: [150, 510], target: [290, 470], hole: { x: 1110, y: 210 },
      zones: [{ k: 'weeds', x: 790, y: 190, rx: 90, ry: 60 }],
      solids: [{ x: 400, y: 100, x2: 440, y2: 340, r: 14, mat: 'stick' }, { x: 690, y: 620, x2: 650, y2: 370, r: 14, mat: 'stick' }, { x: 900, y: 100, x2: 935, y2: 340, r: 14, mat: 'stick' }, { x: 1130, y: 520, r: 38, mat: 'wood' }] },

    { env: 'yard', name: "Log Jam", par: 6, tip: "The sticks make a funnel. Aim for the middle and look clever.",
      outline: [[60, 100], [1220, 100], [1220, 620], [60, 620]],
      shooter: [150,360], target: [320,420], hole: { x: 1110, y: 360 },
      solids: [{ x: 480, y: 130, x2: 640, y2: 268, r: 14, mat: 'stick' }, { x: 480, y: 590, x2: 640, y2: 452, r: 14, mat: 'stick' }, { x: 840, y: 360, r: 44, mat: 'wood' }, { x: 990, y: 180, r: 32, mat: 'wood' }, { x: 990, y: 540, r: 32, mat: 'wood' }] },

    { env: 'yard', name: 'Toadstool Hill', par: 6, tip: 'The lawn tilts, so aim uphill. And the toadstools are bouncy. Rude, but bouncy.',
      outline: [[60, 220], [180, 80], [1120, 80], [1220, 180], [1220, 540], [1120, 640], [180, 640], [60, 500]],
      shooter: [170, 360], target: [370, 330], hole: { x: 1110, y: 350 },
      zones: [{ k: 'slope', x: 500, y: 80, w: 300, h: 560, ax: 0, ay: 120 }, { k: 'water', x: 650, y: 615, rx: 125, ry: 50 }, { k: 'weeds', x: 960, y: 560, rx: 110, ry: 55 }],
      solids: [{ x: 965, y: 350, r: 36, mat: 'mushroom' }, { x: 890, y: 215, r: 32, mat: 'mushroom' }, { x: 890, y: 470, r: 32, mat: 'mushroom' }, { x: 430, y: 150, r: 28, mat: 'mushroom' }, { x: 1060, y: 160, r: 26, mat: 'mushroom' }, { x: 420, y: 520, x2: 330, y2: 570, r: 15, mat: 'stick' }] },

    { env: 'yard', name: "Weed Whacker", par: 5, tip: "Someone stopped mowing halfway. Follow the short grass. I ate the rest.",
      outline: [[60, 100], [1220, 100], [1220, 620], [60, 620]],
      shooter: [150,210], target: [300,230], hole: { x: 1110, y: 230 },
      zones: [{ k: 'weeds', x: 420, y: 500, rx: 180, ry: 85 }, { k: 'weeds', x: 720, y: 220, rx: 150, ry: 95 }, { k: 'weeds', x: 1000, y: 510, rx: 140, ry: 80 }],
      solids: [{ x: 520, y: 330, x2: 650, y2: 390, r: 14, mat: 'stick' }, { x: 940, y: 100, x2: 960, y2: 260, r: 14, mat: 'stick' }] },

    { env: 'yard', name: "Duck Pond", par: 4, tip: "Either way round is fine. Straight across is not. I timed it once: nine days.",
      outline: [[60, 60], [1220, 60], [1220, 660], [60, 660]],
      shooter: [150,360], target: [320,230], hole: { x: 1120, y: 420 },
      zones: [{ k: 'water', x: 650, y: 360, rx: 210, ry: 135 }],
      solids: [{ x: 960, y: 180, r: 34, mat: 'mushroom' }, { x: 960, y: 560, r: 34, mat: 'mushroom' }, { x: 400, y: 570, r: 30, mat: 'mushroom' }] },

    { env: 'yard', name: "Slippery Slope", par: 5, tip: "This lawn tilts one way, then the other. Good luck. I just hold on.",
      outline: [[60, 100], [1220, 100], [1220, 620], [60, 620]],
      shooter: [150,360], target: [300,360], hole: { x: 1110, y: 250 },
      zones: [{ k: 'slope', x: 390, y: 100, w: 210, h: 520, ax: 0, ay: -150 }, { k: 'slope', x: 710, y: 100, w: 210, h: 520, ax: 0, ay: 150 }],
      solids: [{ x: 655, y: 220, x2: 655, y2: 440, r: 14, mat: 'stick' }, { x: 1000, y: 265, r: 32, mat: 'mushroom' }] },

    { env: 'toys', name: 'Block Party', par: 4, tip: 'Two ways through! A snug tunnel, or the big ramp, which wants some welly. I would show you but my spring is',
      outline: [[60, 60], [1220, 60], [1220, 660], [60, 660]],
      shooter: [160, 400], target: [330, 400], hole: { x: 1090, y: 190 },
      zones: [{ k: 'slope', x: 540, y: 460, w: 85, h: 200, ax: -640, ay: 0 }, { k: 'slope', x: 625, y: 460, w: 85, h: 200, ax: 640, ay: 0 }],
      solids: [{ x: 625, y: 85, w: 170, h: 50, mat: 'block' }, { x: 625, y: 335, w: 170, h: 250, mat: 'block' }, { x: 930, y: 300, w: 80, h: 80, a: .3, mat: 'block' }, { x: 1060, y: 420, w: 70, h: 70, a: -.2, mat: 'block' }, { x: 380, y: 200, w: 70, h: 70, a: .5, mat: 'block' }],
      roofs: [{ x: 540, y: 110, w: 170, h: 100 }] },

    { env: 'toys', name: "Domino Effect", par: 4, tip: "Mind the gaps. They are precisely one marble wide, plus a bit, plus",
      outline: [[60, 60], [1220, 60], [1220, 660], [60, 660]],
      shooter: [160,360], target: [320,300], hole: { x: 1100, y: 360 },
      solids: [{ x: 520, y: 140, w: 44, h: 130, mat: 'block' }, { x: 520, y: 360, w: 44, h: 130, mat: 'block' }, { x: 520, y: 580, w: 44, h: 130, mat: 'block' }, { x: 820, y: 250, w: 44, h: 130, mat: 'block' }, { x: 820, y: 470, w: 44, h: 130, mat: 'block' }] },

    { env: 'toys', name: "Ramp It Up", par: 4, tip: "Over the top, old bean! Too soft and it rolls right back to",
      outline: [[60, 100], [1220, 100], [1220, 620], [60, 620]],
      shooter: [160,360], target: [330,330], hole: { x: 1090, y: 380 },
      zones: [{ k: 'slope', x: 540, y: 100, w: 90, h: 520, ax: -560, ay: 0 }, { k: 'slope', x: 630, y: 100, w: 90, h: 520, ax: 560, ay: 0 }],
      solids: [{ x: 880, y: 360, w: 50, h: 270, mat: 'block' }, { x: 1010, y: 190, w: 70, h: 70, a: -.3, mat: 'block' }] },

    { env: 'toys', name: 'Tube Station', par: 4, tip: 'Red pipe goes to red pipe. Blue goes to blue. Blue is posher. Please mind the',
      outline: [[60, 60], [1220, 60], [1220, 660], [60, 660]],
      shooter: [150, 520], target: [310, 470], hole: { x: 1130, y: 400 },
      solids: [{ x: 640, y: 360, w: 50, h: 600, mat: 'block' }, { x: 400, y: 330, w: 80, h: 80, a: .2, mat: 'block' }, { x: 960, y: 390, w: 80, h: 80, a: -.25, mat: 'block' }, { x: 1000, y: 210, w: 60, h: 60, a: .4, mat: 'block' }],
      tubes: [{ color: 'red', a: { x: 540, y: 540, dir: Math.PI }, b: { x: 740, y: 540, dir: 0 } }, { color: 'blue', a: { x: 540, y: 170, dir: Math.PI }, b: { x: 1130, y: 160, dir: Math.PI / 2 } }] },

    { env: 'toys', name: "Marble Run", par: 3, tip: "One lane runs downhill and does the work for you. The other lane is for show-",
      outline: [[60, 60], [1220, 60], [1220, 660], [60, 660]],
      shooter: [160,580], target: [300,540], hole: { x: 1110, y: 490 },
      zones: [{ k: 'slope', x: 480, y: 60, w: 420, h: 200, ax: 175, ay: 0 }, { k: 'slope', x: 480, y: 310, w: 420, h: 350, ax: -420, ay: 0 }],
      solids: [{ x: 690, y: 285, w: 420, h: 50, mat: 'block' }, { x: 1010, y: 330, w: 70, h: 70, a: .4, mat: 'block' }] },

    { env: 'toys', name: "Night Express", par: 5, tip: "Three rooms, two pipes. Pipes are express, doors are stopping service. Tickets",
      outline: [[60, 60], [1220, 60], [1220, 660], [60, 660]],
      shooter: [140,250], target: [260,230], hole: { x: 1120, y: 500 },
      solids: [{ x: 450, y: 165, w: 50, h: 210, mat: 'block' }, { x: 450, y: 555, w: 50, h: 210, mat: 'block' }, { x: 840, y: 280, w: 50, h: 440, mat: 'block' }, { x: 1090, y: 330, w: 170, h: 40, mat: 'block' }],
      tubes: [{ color: 'red', a: { x: 350, y: 602, dir: Math.PI }, b: { x: 940, y: 150, dir: 0 } }, { color: 'green', a: { x: 740, y: 250, dir: Math.PI }, b: { x: 1130, y: 160, dir: Math.PI / 2 } }] },

    { env: 'site', name: "Gate Crasher", par: 3, tip: "One gate, in and out, nice and slow. Time it. Do not crash it. I know what the sign says.",
      outline: [[60, 60], [1220, 60], [1220, 660], [60, 660]],
      shooter: [160,360], target: [340,360], hole: { x: 1080, y: 360 },
      solids: [{ x: 640, y: 165, w: 34, h: 210, mat: 'steel' }, { x: 640, y: 555, w: 34, h: 210, mat: 'steel' }, { x: 640, y: 185, w: 28, h: 160, mat: 'gate', move: 'slide', dx: 0, dy: 80, period: 5, phase: -1.57 }, { x: 900, y: 220, r: 34, mat: 'tire' }, { x: 900, y: 500, r: 34, mat: 'tire' }] },

    { env: 'site', name: 'Pipe Dream', par: 6, tip: 'Watch the gate, then go. There is always room beside it. Health and safety, that is.',
      outline: [[60, 60], [1070, 60], [1220, 210], [1220, 510], [1070, 660], [60, 660]],
      shooter: [160, 510], target: [350, 510], hole: { x: 180, y: 200 },
      zones: [{ k: 'water', x: 620, y: 130, rx: 105, ry: 48 }],
      solids: [{ x: 425, y: 360, w: 740, h: 30, mat: 'steel' }, { x: 700, y: 660, w: 36, h: 210, mat: 'gate', move: 'slide', dx: 0, dy: 105, period: 5, phase: 1.57 }, { x: 330, y: 105, r: 34, mat: 'tire' }],
      tubes: [{ color: 'green', a: { x: 1154, y: 360, dir: Math.PI }, b: { x: 460, y: 265, dir: Math.PI } }] },

    { env: 'site', name: "Spin Cycle", par: 5, tip: "Two spinners, going opposite ways. If you get walloped, claim it was on purpose.",
      outline: [[60, 60], [1220, 60], [1220, 660], [60, 660]],
      shooter: [140,360], target: [270,230], hole: { x: 1130, y: 360 },
      solids: [{ x: 690, y: 175, w: 34, h: 230, mat: 'steel' }, { x: 690, y: 545, w: 34, h: 230, mat: 'steel' }, { x: 465, y: 360, len: 120, r: 13, mat: 'gate', move: 'spin', speed: .8, phase: 0 }, { x: 925, y: 360, len: 110, r: 13, mat: 'gate', move: 'spin', speed: -.9, phase: 1 }] },

    { env: 'site', name: "Cement Mixer", par: 6, tip: "Wet cement in the middle, a gate on each side. One is always open. Mostly.",
      outline: [[60, 60], [1220, 60], [1220, 660], [60, 660]],
      shooter: [150,360], target: [310,240], hole: { x: 1120, y: 360 },
      zones: [{ k: 'water', x: 640, y: 360, rx: 170, ry: 95 }],
      solids: [{ x: 640, y: 60, w: 34, h: 120, mat: 'gate', move: 'slide', dx: 0, dy: 60, period: 5, phase: 0 }, { x: 640, y: 660, w: 34, h: 120, mat: 'gate', move: 'slide', dx: 0, dy: 60, period: 5, phase: 0 }, { x: 960, y: 240, r: 32, mat: 'tire' }] },

    { env: 'site', name: "Crossing Guard", par: 4, tip: "Two barriers, up and down, all day long. Best workers I have got.",
      outline: [[60, 100], [1220, 100], [1220, 620], [60, 620]],
      shooter: [150,360], target: [300,360], hole: { x: 1110, y: 360 },
      solids: [{ x: 520, y: 360, w: 34, h: 130, mat: 'gate', move: 'slide', dx: 0, dy: 120, period: 5, phase: 0 }, { x: 780, y: 360, w: 34, h: 130, mat: 'gate', move: 'slide', dx: 0, dy: 120, period: 4.2, phase: 2 }, { x: 960, y: 240, r: 32, mat: 'tire' }] },

    { env: 'site', name: 'Grand Opening', par: 7, tip: 'Last one! Gate, spinner, skinny gaps. Wait for your moment. I believe in you. Hard hat on, though.',
      outline: [[60, 60], [1220, 60], [1220, 660], [60, 660]],
      shooter: [150, 360], target: [290, 360], hole: { x: 1110, y: 360 },
      zones: [{ k: 'water', x: 1010, y: 110, rx: 70, ry: 36 }],
      solids: [{ x: 430, y: 155, w: 34, h: 190, mat: 'steel' }, { x: 430, y: 565, w: 34, h: 190, mat: 'steel' }, { x: 860, y: 240, w: 34, h: 130, mat: 'steel' }, { x: 860, y: 540, w: 34, h: 240, mat: 'steel' },
        { x: 430, y: 170, w: 28, h: 180, mat: 'gate', move: 'slide', dx: 0, dy: 90, period: 5, phase: -1.57 },
        { x: 645, y: 360, len: 118, r: 13, mat: 'gate', move: 'spin', speed: .9, phase: .4 },
        { x: 1000, y: 455, r: 32, mat: 'tire' }],
      tubes: [{ color: 'orange', a: { x: 250, y: 160, dir: Math.PI / 2 }, b: { x: 640, y: 160, dir: 0 } }] }
  ];
  C.forEach((c, i) => { c.n = i + 1; c.friction = MP.ENVS[c.env].friction; });
})(typeof window === 'undefined' ? globalThis : window);
