# Scrapyard Showdown

A 3D demolition derby with vehicles built from junk. Plain HTML, CSS and JavaScript with Three.js:
no build step and no server code.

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
| Handbrake | Space | BRAKE | B |
| Front weapon | E | FIRE | X / RB |
| Rear weapon | Q | REAR | Y |
| Special | Shift | SPECIAL | A / LB |

R unstick, C camera, Esc or P pause, F fullscreen. In the garage, drag to spin and scroll to zoom.

## Saves
- `scrapyard-showdown-save`: scrap, parts, three builds, settings, totals.
- `lga-scrapyard-showdown`: arcade stars, `{ g: { goalId: 1 } }`, ten goals worth 3 each.

## Where to change things
| To change | File |
|---|---|
| Part stats, prices, rarity; add a part | `js/data/parts.js`, and its model in `js/models.js` |
| Rivals, difficulty, arena layout, modes | `js/data/world.js` |
| Driving feel | `drive()` and `vertical()` in `js/sim.js` |
| Ramming damage | `collide()` in `js/sim.js` |
| Weapons and specials | `useWeapon()` and `useAbility()` in `js/sim.js` |
| Rival behaviour | `js/ai.js` |
| Boss attacks, warnings, weak spot | `js/boss.js` |
| Achievements, scrap payouts | `js/progress.js` |
| Arena scenery | `js/arena.js` |
| Camera, HUD, effects on events | `js/match.js` |

`js/sim.js` has no graphics in it, so whole matches run in Node: `node tools/simtest.js` checks
driving, collisions, flips, 24 full derbies and the shop.

## Adding the rest of the plan
- **Chassis** (bathtub, garbage truck, sports car, bulldozer): an entry in `parts.js` and a
  function in `CHASSIS` in `models.js`.
- **Arenas**: an entry in `SS.ARENAS`. Collisions, ramps and rivals use the layout at once;
  `arena.js` needs the new scenery. Whole-arena ice would be a grip multiplier in `drive()`.
- **Modes** (Scrap Rush, King of the Junkyard): an entry in `SS.MODES` with an `over(sim)` rule,
  scoring in `sim.step`, and a card in `play` in `ui.js`. Payouts are in `progress.finish()`.
- **Bosses** (The Compactor, Drill Sergeant, The Junk King): Big Betty in `js/boss.js` is the pattern to
  copy. A boss is an entry in `SS.BOSSES`, a hidden chassis in `parts.js` and a model in `models.js`.
  `thinkBoss()` only knows Betty so far, so a second boss needs it split per boss.
- **Championship**: a list of matches played in order from `main.js`.
