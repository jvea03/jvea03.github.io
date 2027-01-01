# Billy's Wordslide

Falling letters, spelled into words, with a small mountain goat cheering you on. Open `index.html` through any web server; there is nothing to install or build.

## Where things are

| File | What it holds |
| --- | --- |
| `js/engine.js` | The rules. **All the numbers to tune are at the top** (points, speeds, start tiles, freeze times). No page code |
| `js/words.js` | Unpacks the dictionary, checks words, deals fair letters |
| `js/dictionary.js` | 169,312 words of 3 to 15 letters, made by `tools/build-dict.js`. Credits in `LICENSES.txt` |
| `js/art.js` | The alphabet, tiles, mountains and Billy, drawn by code |
| `js/lines.js` | Everything Billy says. Add a joke to a list and it is used |
| `js/audio.js` | Sounds and music, made by code |
| `js/game.js` | What you see and press: board, menus, tutorial, save |

## How it behaves

- Word powers: 5 letters undercut, 6 landslide (one row), 7 double landslide (two rows), 8 or more avalanche (three rows and a 5-second freeze).
- When the board runs low (under 25 letters) new ones shower in, so there is always enough for a long word. Even a freeze lets a nearly empty board refill.
- Letters: `Dealer` in `js/words.js` keeps vowels near 40%, caps copies of each letter, sometimes deals friendly pairs like ST or ING, and helps longer words along (`kind` in each zone).
- Vowels are always coral. Gold doubles once, however many you use. A star is any letter. Ice stops new letters for 3 seconds.
- The row above the red line shows what is coming and where. A letter that has no room teeters for 3.5 seconds before the run ends.
- Relaxed: letters fall after each word (4 at first, more every 8 words). An avalanche skips the next two drops, ice skips one. A teetering letter gives you one more word. If no everyday word is left, a letter turns into a star.
- Survival has three zones: The foothills (gentle), The climb from level 5 (rockfalls, always with a warning and a quiet moment after) and The summit from level 11 (letters also come in pairs).
- Timed modes hide the letters while paused, so pausing is not a way to think.

## Saves and stars

Everything is in `lga-billys-wordslide`: `g` (finished goals), `best` (one record for each mode), `opt` (sound) and `taught`. Ten goals, 3 stars each: `freeze`, `slide`, `double`, `gold`, `words40`, `survive5`, `survive10`, `survival4k`, `relaxed4k`, `attack2k`. **Never rename them**, or players lose stars.

## Checking it

- `node tools/simtest.js` checks the rules and has four kinds of pretend player play every mode (about 20 seconds). Run it after changing numbers. `node tools/simtest.js survival` runs one part.
- `node tools/serve.js` serves the arcade folder at http://localhost:8835/billys-wordslide/
- `tools/playtest.js` plays the real page by tapping and typing. It uses the save, so use a spare browser.
- `tools/cover.html` draws the cover.
