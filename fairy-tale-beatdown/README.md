# Fairy Tale Beatdown

A 2D cartoon fighting game set in a pop-up storybook. Plain JavaScript and canvas: no build step, no outside files.

**Status: finished.** 17 fighters (10 open, 6 to unlock, Mother Goose hidden), 10 places, story mode with 17 endings, a hidden last chapter, quick fights, two players, practice, 30 arcade stars, controls you can change. The cover (`games/art/fairytale.webp`) and the entry in `games/add-to-games.js` are ready. Keep Mother Goose and the six unlockable fighters out of the cover and the entry: she is the surprise, they are the rewards.

## Files

- `js/fighters.js`: every fighter's numbers and moves. Balance changes go here.
- `js/combat.js`: the fight rules. No drawing, so it can be tested in Node.
- `js/cpu.js`: computer opponents. They see the fight a moment late and press the same buttons as a player.
- `js/art.js`: the drawings (SVG), cut out once while loading. `js/puppets.js`: joints and poses.
- `js/stage.js`: arena and effects. `js/audio.js`: sounds and music, all made in code.
- `js/input.js`: keyboard, touch, gamepads. `js/game.js`: menus, camera, health bars, saving, main loop.

Loading: the title opens once Red, the Wolf and the scenery are cut out. The rest follow in the background (`fill` in `game.js`), never during a fight, and a fight waits for the fighters it needs (`need`).

The second half of the cast is in `fighters2.js`, `art2.js` and `puppets2.js`; their shots, props and sounds are in `extras.js`.

- `js/arenas.js`: the nine other places, their hazards, and Mother Goose's tricks (`B.tricks`).
- `js/story.js`: every word of story mode, who meets whom, the 30 star goals (`B.GOALS`) and how hard stories get (`B.CLIMB`).
- `js/book.js`: the fighter picker, story scenes, endings, unlocks, star book and controls page.

To add a fighter: numbers in `fighters.js`, drawings in `art.js`, a rig and poses in `puppets.js`, then its id in `B.ROSTER`.

## Fight basics

Light, heavy, special (toward the rival for the second one), slam, block, ultimate. Xbox: X, Y, B, A, LB, RB. Slams (`grab` then `slam` in `fighters.js`) beat blocking, lose to quick hits, and can be escaped by pressing slam when caught. Tapping a direction twice is a quick step.

Every fighter gets one trick nobody else has: Red dashes in close and slips through wind, the Wolf controls space with wind (Huff is small and fast, Puff is big and slow, the ultimate is a storm). Humpty builds a brick wall, kicks it over (special again), and rolls through a hit; as he loses health his shell cracks, and he gets faster but takes more damage. The Gingerbread Man is the fastest: he squirts icing on the floor (a rival who quick-steps on it slips), runs straight through rivals to tag them from behind (over walls too), and his rolling pin leaves them flat. The Evil Queen sets traps and waits: a poison apple on the floor (a low kick squashes it, a jump clears it), a mirror that sends hits and shots back (a grab beats it), and an ultimate where your own reflection climbs out and beats you up. The Fairy Godmother changes things from far away: a bouncing star, a pumpkin from above, and a makeover that turns a rival into a pumpkin who can only walk, hop and bump until midnight. Jack plants a bean that sprouts a moment later under whoever is standing there (a rival goes flying, Jack rides it up, a low kick digs it up), and his other special picks pockets: it steals ultimate bar. The Giant stomps Fee, Fi, Fo, Fum: each use runs further along the floor and hurts more, then starts again (jump it). He also jumps on rivals and sits on them, and tells his mum, whose slipper comes down on whoever upset him. Goldie holds special to warm her porridge and lets go when it is just right (too soon is a cold lump, too late boils over); Baby Bear runs along the floor and hugs a rival's leg so they can't jump or quick-step (press buttons to shake him off, a low kick sends him home); her ultimate blames the bears. The Three Little Pigs are stacked in one coat: special changes who is on top (Straw is quick, Sticks has reach, Bricks hits hardest and takes least), each with their own heavy; the other special topples the whole stack; the ultimate builds a house around the rival and drops it on them. Specials must not be the same move with a different thing thrown.

The later seven: Rumpelstiltskin reels rivals in on golden thread and gambles, the Ugly Duckling grows up as the fight goes on, Hansel & Gretel fight as a pair, the Mad Hatter never quite knows what he will throw, Pinocchio's nose gets longer the longer he fibs (hold special), Medusa turns people to stone if they look, and Mother Goose works through her nursery rhymes in order (the next one is shown under her health).

## Story mode

Five fights each, then a scene with whoever has been telling the story. Until the hidden chapter she is only a black shape called The Narrator. After three different stories the hidden chapter starts by itself, and it stays on the title page until it is won. Winning it unlocks her. The other six unlock one at a time after 1 to 6 different stories: Fairy Godmother, Ugly Duckling, Hansel & Gretel, Mad Hatter, Pinocchio, Medusa (`locked` in the fighter files; `B.PICK` puts them in that order on the picking page). Every loss in a story makes the next try a little easier. The place in a story is kept in `run`.

## The shared engine

`B.SIZE` in `fighters.js` sets how big everyone is. It shrinks the art, boxes, reach, throws and wind together, so they never drift apart.

New fighters get all of this from their numbers in `fighters.js`. Boxes are measured from the feet, facing right.

- **Push box** (`push`): [behind, in front, in front when crouching]. As wide as the drawing in front (measured from the picture), so two fighters toe to toe do not cover each other; never capes or tails behind. If you widen one, widen the front of `hurt` too, or short moves stop reaching. Fighters on the ground cannot pass through each other; jumps can cross over.
- **Hurt boxes** (`hurt`): where they can be hit, standing and crouching.
- **Hit box** (`box` on a move) and **grab box** (`grab`): active frames only. `s`, `a`, `r` are startup, active and recovery frames.
- **Throws** (`slam`): `tech` is how long an escape works, `hold` is the path the victim is carried along, `toss` is how they are let go. Damage lands once, when they hit the floor. The hands follow the victim by themselves.
- **Projectiles** (`shots`): `from` is the mouth height they leave at, growing to full size over 10 frames. `r` and `ry` size, `pw` strength when two meet, `solo` one at a time.

- **Combos**: a hit only adds to a combo while the target can't act. Later hits and repeated moves do less, a move that already landed can't be chained into again, and 8 hits is the limit. Hitting someone mid-attack is a COUNTER, during their recovery a PUNISH; both hurt 20% more. Missing costs extra recovery (`whiff`).
- **Reactions** (`react` on a hit): light, heavy, launch, trip, blast, slam or squash (flattened from above). Each needs its own poses in `puppets.js` (`jabA`, `reelA`, `launchA` and so on); `react()` there picks and blends them.

- **Walls** (`wall` on a move): something solid the fighter builds. It stops the rival, their hits and most shots, and breaks after two light hits, one heavy hit, Puff or a body thrown into it. `again` is the move the same button does while it stands, `topple` knocks it over.
- **Stages** (`stages` on a fighter): speed, damage taken and quickness that change as health drops.
- **Tough moves**: `tough` and `toughTo` are the frames that shrug off hits, `soak` how many. `slim` narrows the push box during a move. `pin` and `climb` are for slams where the victim lies flat while the attacker goes up. `edge` brings shots in from the side of the screen.
- **Floor traps** (`slick`): a puddle at `x`, `half` wide, lasting `life` frames. Rivals walk slowly on it and slip if they quick-step. Its owner speeds up.
- **Running past** (`past`): from frame `from` to `to` he can't be hit and ends up `land` behind a rival within `reach`. Rivals in the corner get hit from the front.
- **Flattened** (`flat` on a slam or hit): the victim is squashed thin until they get up. Works on any fighter with no extra art. `perch` gives a slam Humpty's wall to stand on.
- **Poison traps** (`trap`): something left on the floor, one per fighter. Touching it poisons for `poison` frames. Poison never finishes anyone off.
- **Mirror** (`mirror`): the frames in which a hit goes back to whoever threw it. Shots turn round and change sides.
- **More shots**: `over` starts above the rival, `bounce` is how many times it bounces, and `hit.into` starts another move when it lands (with `stay`, nobody is moved; with `twin`, the rival's reflection does the hitting).
- **Makeover** (`hit.odd`): turns the target into the pumpkin in `B.ODD` for that many frames. Works on any fighter: it borrows their head.
- **Slams without hands**: `float` lifts by magic, `glass` traps the rival in the big mirror from that frame.
- **Beans** (`bean`): planted at `x`, sprouts after `fuse` frames and catches anyone within `r`. One per fighter. The owner rides it up.
- **Chants** (`chant`): one button, a list of `waves` used in order. Being hit doesn't reset it.
- **Leaps** (`leap`): [frame, jump speed, furthest] aims a jump at the rival; the landing starts the recovery.
- **Stealing** (`hit.steal`): takes that much of the rival's ultimate bar. Not through a block.
- **Rooted shots** (`root`): from the ground or the sky, so mirrors can't return them. `seek` puts the next one under a rival who has already been caught.
- **Held moves** (`charge`): waits on frame `from` while the button is held, then becomes one of the three moves in `to`, depending on how long. `at` is when it turns right and when it turns wrong again.
- **Clinging** (`hit.cling`): something holds the target's leg for that many frames: half speed, no jumps, no quick steps. Each button press shakes off a bit.
- **Forms** (`forms` on a fighter): versions of one fighter with their own speed, toughness and heavy (`H`). `swap` on a move is the frame it changes to the next. Every round starts with the first.
- **Stretched out** (`sprawl`): where a fighter can be hit while a move leaves them lying down.
- **Slam furniture** (`prop`): a bed or a pot that comes up through the page at `x` from frame `t`.
- **Computer habits** (`cpu`): how often it picks each move. An `easy`, `normal` or `hard` block inside changes them for that level only, and `vs` changes them against one rival. After the same move three or four times in a row, rivals start expecting it: they time a jump over repeated shots and walk in through the gaps, and they wait out a repeated slow swing and hit back.

To see the boxes, press F2 or use **Boxes** in practice: yellow push, blue hurt, red hit, purple grab, orange wind.

## Menus

Exactly one button is red: the one you are on. `light()` in `game.js` puts the class `here` on it every frame. Do not use the browser's `:focus` for this: it does not show while the page lacks the keyboard, and a controller works without that. Teal with a tick means chosen.

The "How to earn stars" button in the pause and controls menus comes from the arcade (`/games/info.js`), so it only shows on the site. Keep its `<script>` line in `index.html`.

## Saving

Everything is in `lga-fairy-tale-beatdown`. `g` holds the arcade stars: `T-<fighter>` for each of the 17 stories, and `finale`, `normal`, `hard`, `perfect`, `combo`, `happy`, `close`, `escape`, `counter`, `tour`, `cast`, `tough`, `weather`. `tale` is the best difficulty each story was finished on. Never rename any of these.

## Testing

- `node tools/simtest.js [matches]`: checks every move, then runs CPU fights for fairness, difficulty and lock-downs. Add a part to run just that, such as `rules3` `story` or `hard:fairy:red`. The fair-fight checks are strict (35 to 65%), so with few matches some pairings always miss.
- `node tools/serve.js`: play at http://localhost:8833/fairy-tale-beatdown/ (opening `index.html` directly works too).