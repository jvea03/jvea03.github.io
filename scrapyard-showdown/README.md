# Scrapyard Showdown

A 3D demolition derby with vehicles built from junk. Plain HTML, CSS and JavaScript with Three.js:
no build step and no server code.

**In the game:** six ways to play (Demolition Derby, Boss Fight with a choice of four bosses, Junkyard Cup,
Scrap Rush, King of the Heap, Test Drive), four arenas, seven vehicles, eleven drivers (ten with perks), seven front
weapons, six rear weapons, and nine specials, four of them won from bosses.

## Play it on this computer
Double-click `index.html`, or for the closest match to the real site run `node tools/serve.js` and
open http://localhost:8801/. You need an internet connection, because Three.js loads from a CDN.
Saves belong to the address you play at, so they do not carry over to the website.

## Put it on the arcade (GitHub Pages)
1. Copy the whole `scrapyard-showdown` folder to the top level of the site, next to the other
   games, so it opens at `jvea03.github.io/scrapyard-showdown/`. (`tools` is optional.)
2. Copy `../games/art/scrapyard.webp` into the arcade's `games/art` folder.
3. Paste the `scrapyard` entry from `../games/add-to-games.js` inside the `GAMES` list in the
   arcade's `games.js`. Do not replace `games.js`.
4. If the online leaderboard is on, add the id `scrapyard` to every list in `firestore.rules`.
5. Commit and push. GitHub Pages updates in a minute or two.

## Put it on your own GitHub Pages
Make a repository, upload the contents of this folder (`index.html` at the top), then
Settings > Pages > Deploy from a branch > `main` / `(root)`. Arcade stars only connect when the
game is on the same website as the arcade.

## Host Three.js yourself (optional)
Save https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js as `lib/three.min.js` and change
the first `<script>` in `index.html` to `src="lib/three.min.js"`. Stay on version 0.160: later
versions dropped this kind of file. Three.js uses the MIT licence. All other models, textures,
sounds and music are original and made in code.

## Controls
| | Keyboard | Touch | Controller |
|---|---|---|---|
| Drive | WASD / arrows | left joystick | left stick, triggers |
| Handbrake | Space | round pedal button | B |
| Front weapon | E | red button | X / RB |
| Rear weapon | Q | purple button | Y |
| Special | Shift | blue button | A / LB |

The attack buttons can also be clicked with the mouse.

R unstick, C camera, Esc or P pause, F fullscreen. In the garage, drag to spin and scroll to zoom.

## Saves
- `scrapyard-showdown-save`: scrap, parts, three builds, settings, totals, records, the cup in progress.
- `lga-scrapyard-showdown`: arcade stars, `{ g: { goalId: 1 } }`, ten goals worth 3 each.

## Where to change things
| To change | File |
|---|---|
| Part stats, prices, rarity; add a part | `js/data/parts.js`, and its model in `js/models.js` |
| Rivals, difficulty, arena layout and colours, modes, cup events | `js/data/world.js` |
| Driving feel | `drive()` and `vertical()` in `js/sim.js` |
| Ramming damage | `collide()` in `js/sim.js` |
| Weapons and specials | `js/arsenal.js`; the first ones are in `useWeapon()` and `useAbility()` in `js/sim.js` |
| Scrap Rush, King of the Heap, belts, boost pads, stampers | `js/modes.js` |
| Rival behaviour | `js/ai.js` |
| Boss attacks, warnings, weak spot | `js/boss.js` |
| Achievements, scrap payouts | `js/progress.js` |
| Arena scenery | `js/arena.js` |
| Camera, HUD, effects on events | `js/match.js` |
| Garage and button pictures (drawn from the real models) | `js/icons.js` |
| Menus, boss picker, results | `js/ui.js` |

`js/sim.js` has no graphics in it, so whole matches run in Node: `node tools/simtest.js` checks
driving, collisions, flips, full derbies, every boss, weapon, mode and arena, the cup and the shop.

## Adding more
- **Vehicle or driver:** an entry in `parts.js`, plus a function in `CHASSIS` or an entry in `FACES` in `models.js`.
  Its garage picture is made for you.
- **Weapon or special:** an entry in `parts.js`, its behaviour in `FIRE` or `ABILITY` in `arsenal.js`, a model in
  `models.js`, a sound in `audio.js`, and when rivals should use it in `ai.js`.
- **Arena:** an entry in `SS.ARENAS` in `world.js`; new kinds of scenery go in `arena.js`.
- **Mode:** an entry in `SS.MODES`, its rule in `modes.js` and a card in `MODE_CARDS` in `ui.js`.
- **Boss:** an entry in `SS.BOSSES` in `boss.js`, a hidden chassis and a prize in `parts.js`, and a model. It then
  appears in the boss picker.
- **Cup:** `SS.CUP` in `world.js` lists the events and the points.
