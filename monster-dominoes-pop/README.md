# Monster Dominoes Pop!

Place dominoes with a monster on each half. Three or more of the same monster touching will vanish. Clear a group with each half of one domino and both pay double. Open `index.html` through any web server; there is nothing to install or build.

## Where things are

| File | What it holds |
| --- | --- |
| `js/engine.js` | The rules. **All the numbers to tune are at the top.** No page code |
| `js/art.js` | The five monsters, eggs, dominoes, board and title, drawn by code |
| `js/audio.js` | Sounds and music, made by code |
| `js/game.js` | What you see and press: board, menus, tutorial, save |

## How it behaves

- Points: 3 is 30, 4 is 60, 5 is 100, 6 is 150, 7 is 210 and so on (5 x n x (n - 1)). A combo doubles both groups. An empty board pays 500, a cracked egg 20.
- A domino can only ever clear two groups, one for each half, so x2 is the only combo multiplier.
- Nothing falls and nothing chains. A move is settled the moment it lands; the animation is only a show, so fast players are never held up.
- The preview and the real move use the same function (`tryMove`), so the preview is always right.
- **Stone eggs** are the pressure. Without them a sensible player never fills the board. They start at domino 25 and slowly get more common; thick ones (two cracks) join from domino 70. Dominoes with two of the same monster get rarer over the first 120.
- Daily Puzzle: the seed is the player's own date, so everyone with the same date gets the same dominoes. It can be replayed; the first try is kept separately.
- Time Attack: the clock starts with the first domino. Pausing turns the dominoes face down, so it is not a way to think.

## Saves and stars

Everything is in `lga-monster-dominoes-pop`: `g` (finished goals), `tops` (five best scores for Classic and Time Attack), `daily`, `opt` (sound), and `taught`, `egg`, `thick` (tips already shown). Ten goals, 3 stars each: `combo`, `match5`, `match6`, `combo3`, `bite200`, `clear`, `classic1500`, `classic3500`, `attack1200`, `daily`. **Never rename them**, or players lose stars.

## Checking it

- `node tools/simtest.js` checks the rules, then five kinds of pretend player play whole games at the same time. Run it after changing numbers. `node tools/simtest.js careful 50 EGG_STEP=0.006` tries one player with a different number.
- `node tools/serve.js` serves the arcade folder at http://localhost:8837/monster-dominoes-pop/
- Adding `?test` to the address gives the page a `window.MD` helper for testing.
- `tools/cover.html` draws the cover.
