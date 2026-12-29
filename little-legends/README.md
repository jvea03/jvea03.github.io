# Little Legends

A top-down pixel-art survival roguelite. Plain HTML, CSS and JavaScript: no build step, no
downloads, no server code.

Ten legends (three open, seven rescued from cages), five worlds with their own enemies, hazard
and two bosses, nine pick-up abilities that evolve, and Legend Fusion.

## Play it on this computer
Double-click `index.html`. (Saves made this way stay with that file, not with the website.)

## Put it on the arcade (GitHub Pages)
1. Copy the whole `little-legends` folder to the top level of the site, next to the other games,
   so it opens at `jvea03.github.io/little-legends/`.
2. Copy `../games/art/legends.webp` into the arcade's `art` folder.
3. Paste the `legends` entry from `../games/add-to-games.js` inside the `GAMES` list in the
   arcade's `games.js`. Do not replace `games.js`.
4. If the online leaderboard is on, check `firestore.rules` allows the new game id `legends`.
5. Commit and push. GitHub Pages updates in a minute or two.

## Put it on your own GitHub Pages
Make a repository, upload the contents of this folder to it (`index.html` at the top), then
Settings > Pages > Deploy from a branch > `main` / `(root)`. It opens at
`yourname.github.io/repository-name/`. The "Arcade" button and arcade stars only connect when the
game is on the same website as the arcade.

## Controls
WASD / arrows / drag to move. Space or the round button to fuse. 1, 2, 3 pick upgrades.
Esc or P pause, F fullscreen, M mute.

## Arcade stars (30)
Ten goals worth 3 each, saved in `lga-little-legends`. The list is in `js/progress.js`.
Everything else (unlocks, settings, high scores) is saved in `little-legends-save`.

## Where to change things
| To add or change        | File |
|-------------------------|------|
| A legend                | `js/data/characters.js`, a sprite in `js/data/art.js`, a weapon in `js/weapons.js` |
| An enemy                | `js/data/enemies.js` and a sprite; new behaviour goes in `think()` in `js/game.js` |
| An upgrade or evolution | `js/data/upgrades.js` (new abilities also in `js/weapons.js`) |
| Waves, events, a world  | `js/data/worlds.js`  |
| A boss                  | `js/boss.js` |
| Difficulty              | `spawn()` in `js/game.js` (enemy growth) and the wave table |

A new world added to `js/data/worlds.js` shows up on the character screen by itself.
