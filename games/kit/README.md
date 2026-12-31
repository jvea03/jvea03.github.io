# Little Guy starter kit

One script, no dependencies:

```html
<script src="/games/analytics.js" defer></script>
<script src="/games/info.js" defer></script>
<script src="/games/kit/littleguy.js" defer></script>
```

The other Pages repos are on the same origin, `jvea03.github.io`, so that path works there too. Games that already load `/games/info.js` also get the kit automatically.

## Add a game in 5 minutes

1. Host the game on `jvea03.github.io`.
2. Add cover art to `games/art/` and run `python3 games/tools/build-images.py`.
3. Add the game to `games/games.json` with id, title, category, description, cover, url, phone, tags, added, status `live`, plus the SEO title, how-to-play and about text.
4. Add its star counter and save keys to `games/stars.js`.
5. Run `python3 games/tools/build.py` and commit the generated files.
6. Include the three scripts above on the game page.

Adding a game does not require a Firestore rules change. Rules accept any id that matches `^[a-z][a-z0-9-]{1,31}$`.

## Kit API

`window.LittleGuy`:

- `saveStars(id, n)` / `loadStars(id)` — local stars, and a cloud write when the player is signed in
- `saveProgress(id, data)` / `loadProgress(id)` — extra local progress for new games
- `submitScore(id, n)` / `leaderboard(id)` — post and read a per-game board
- `mute()` / `pause()` — saved preferences
- `backLink()` — a link to `/games/`
- `event(name, params)` — GA4 event with `game_id`

Existing games keep their own saves and menus. The arcade still reads those saves. `window.LGA` and `window.Arcade` point at the same kit.

## Analytics events

Measurement ID `G-K7VKBV6KKN`, property `572110440`. Every event includes `game_id`.

| Event | When |
| --- | --- |
| `game_open` | The arcade tile is used, or a game page loads |
| `game_stars` | Stars go up, and again when the player leaves |
| `game_complete` | The game reaches 30 stars |
| `game_time` | Seconds spent, sent when the page hides |
| `game_pause` / `game_resume` | Kit pause helper |
| `game_mute` | Kit mute helper |
| `category_filter` | Arcade filters, unchanged |
| `badge_earned` | A cross-game badge is earned |
| `challenge_progress` | Weekly challenge progress changes |
| `rate_game` | A signed-in player votes or unvotes |

No username, email or player id is sent.

## Quality checklist

- Original art
- Sound, and mute
- Title screen
- How to play
- Real depth or progression
- Mobile and touch
- Accessibility
- Performance budget
