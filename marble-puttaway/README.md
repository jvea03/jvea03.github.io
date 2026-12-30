# Marble Puttaway

Playground marbles meets mini golf, for Little Guy Arcade. Flick your marble, knock the gold one into the hole, use as few strokes as you can. Open `index.html` through any web server; there is nothing to install or build, and it loads nothing from other sites.

## Where things are

| File | What it holds |
| --- | --- |
| `js/physics.js` | Rolling, collisions, slopes, sand, water, pipes, moving parts. No rules, no page code |
| `js/rules.js` | Stroke play, the marble bag (`TYPES`) and the aiming preview |
| `js/duel.js` | Marble Duel, the battle mode: rules, the five arenas, the five rivals and the computer player |
| `js/courses.js` | The thirty courses, six for each place, their pars and tips |
| `js/marbles.js` | The marble skins, when they unlock, and the glass renderer |
| `js/art.js` | All scenery, the five hosts and the logo, drawn by code |
| `js/audio.js` | Sounds, made by code |
| `js/progress.js` | The save |
| `js/game.js` | Menus, aiming, drawing, the main loop |

## Saves and stars

Everything is in `lga-marble-puttaway`. `g` holds one key per finished course, `L1` to `L30`: the 30 arcade stars. **Never rename them**, or players lose stars. Inside the game each course also gives up to 3 medal stars, kept in `m` (finish, par + 2, par), 90 in all. `best` is fewest strokes and `beat` is rivals beaten. The next course opens when the one before is finished.

Skins are only for looks. They unlock by medal stars (`need`), by getting 3 stars on every course in a place (`perfect`), or by beating a rival (`beat`). Bag marbles really play differently (size, weight, speed, how much sand and slopes bother them) and unlock by courses finished (`after`).

## Changing a course

Courses are measured on a 1280 x 720 table. Phones held upright turn the table on its side, so tips must not say "left", "top" and so on. Run `node tools/simtest.js` afterwards.

## Marble Duel

`Duel` sits beside `StrokePlay` and uses the same `MP.World`, so shots behave the same in both. One marble each and one hole. Hit the other marble to earn a second shot; knock it down the hole for a point; sink your own and they get the point. First to 3 wins.

- **Size:** arenas are 1800 x 1010 (`size`), about twice the floor of a course, with a wider hole (`holeR`), and shots are 15% stronger there (`power`).
- **Fairness:** arenas are mirror images, the starting spots cannot see each other, a toss picks who starts and whoever loses a point starts the next. A turn is at most 2 shots (`SHOTS`). Contact counts once per shot. There is no marble bag here, so both sides are equal.
- **Never stuck:** nobody can shoot until both marbles stop. After 16 shots without a point (`STALE`) both start again, closer to the hole each time.
- **Rivals:** the computer player tries shots on copies of the game (`fork()`), scores where both marbles end up, re-tests its favourites with a wobbly hand, then shoots with its own shake. It uses the same shot the player does. The numbers in `RIVALS` are each one's skill and style.

## Checking it

- `node tools/simtest.js [games] [course, or 0] [seed] [marble]` plays every course with a bot whose aim is shaky, and fires 40 random shots per game with random bag marbles to look for anything stuck or lost. About 30 seconds at the default.
- `node tools/dueltest.js [matches]` plays an average player against each rival and two equal players against each other, and reports win rates and fairness. About 45 seconds.
- `node tools/serve.js` serves the arcade folder on this computer. `tools/monkey.js` presses things at random on the real page, and `tools/cover.html` draws the cover.
