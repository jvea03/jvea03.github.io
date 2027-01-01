# Vaultabulary

Solve the clues, open the small locks, then unscramble the letters you recovered to crack the vault. Open `index.html` through any web server; there is nothing to install or build.

## Where things are

| File | What it holds |
| --- | --- |
| `js/campaign.js` | The 40 campaign vaults, four worlds of ten, with treasure names. Plain text, easy to edit |
| `js/daily.js` | 100 Daily Vaults, one per calendar day, then around again |
| `js/rapid.js` | 60 short vaults for Rapid Crack |
| `js/core.js` | The rules. **Numbers to tune are in `RULES` at the top** (hints, star limits, points, time). No page code |
| `js/art.js` | The alphabet, four vault characters (face, arms, shoes), and the treasures, drawn by code. The face's mood is `data-mood` on the vault: smug, laugh, worry, panic |
| `js/scenery.js` | The four cartoon rooms, drawn by code, with creatures peeking out |
| `js/audio.js` | Cartoon sounds (boings, slide whistle, a laugh for each vault) and music, made by code |
| `js/game.js` | What you see and press: screens, modes, tutorial, saving |

## How it behaves

- **Order of locks:** in the puzzle files, locks are listed in password order. The game shuffles them (except in vaults 1 to 5), so the recovered letters always come out scrambled. A vault looks the same every time.
- **Extra letters:** none in vaults 1 to 4, one up to 10, two up to 25, then three. Daily has two, Rapid Crack one.
- **Stars:** 3 for no hints and at most 1 wrong try. 2 for up to 3 hints and up to 4 wrong tries. Otherwise 1. Your best result is kept.
- **Moving on:** two unsolved vaults are always open, so nobody gets stuck. Stars never lock anything.
- **Hints:** five in each vault. In Rapid Crack a hint costs 10 seconds and skipping a vault costs 5.
- **Rapid Crack:** 3 minutes, 100 points a lock, 300 a vault. The clock stops while a door opens and while paused, and pausing hides the puzzle.
- **Daily Vault:** picked from the player's own date. A half-finished vault is kept, in the campaign too.

## Adding or changing puzzles

Edit the text, then run `node tools/validate.js`. It checks that every answer holds its password letter, that no clue contains its own answer and that words are not repeated too soon, then plays every vault with no hints and again with random button mashing. `node tools/validate.js words` also lists other everyday words the same letters can spell, to catch clues with two answers (it borrows the dictionary from Billy's Wordslide). Add new Daily Vaults at the end of the file, in one batch: a different total changes which vault each date gets.

## Saves and stars

Everything is in `lga-vaultabulary`: `s` (best stars for levels 1 to 40), `g` (arcade goals), `day` (streak), `rapid` (best score), `cur` (half-finished vaults), `opt` (sound) and `taught`. Ten goals, 3 arcade stars each: `bank5`, `bank10`, `tomb5`, `tomb10`, `lab5`, `lab10`, `hide5`, `hide10`, `daily1`, `rapid3`. **Never rename them**, or players lose stars.

## Checking it

- `node tools/validate.js` checks and plays all the puzzles (a second or two).
- `node tools/serve.js` serves the arcade folder at http://localhost:8836/vaultabulary/
- `tools/playtest.js` plays the real page by tapping and typing. It uses the save, so use a spare browser.
- `tools/cover.html` draws the cover.
