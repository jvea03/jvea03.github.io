#!/usr/bin/env python3
"""Legacy helper. firestore.rules now accepts any well-formed game id, so adding a game does not rebuild the rules.

Kept so old notes that mention this script still find a file. Running it checks the rules file and exits.
"""
from pathlib import Path
RULES = Path(__file__).resolve().parents[1] / "firestore.rules"
text = RULES.read_text()
if "gameId(id)" not in text or "legacyIds()" not in text:
    raise SystemExit("firestore.rules is missing the well-formed game id check")
print(f"{RULES} already accepts any well-formed game id. No rebuild needed.")
raise SystemExit(0)

"""Rebuild games/firestore.rules from the game ids in games.js.

Run from the repo root after adding, renaming or retiring a game:
    python3 games/tools/build-rules.py

Then paste the new rules into the Firebase console and publish them
before, or together with, the matching site deploy.

RETIRED lists ids of games that are no longer on the arcade. They stay in
gameIds() so player and account documents that already hold stars or save
versions under those keys can still be written. The arcade client ignores
retired ids in the visible star total, tiles, leaderboards and Most popular.
"""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
GAMES_JS = ROOT / "games" / "games.js"
RULES = ROOT / "games" / "firestore.rules"

# Games removed from games.js. Keep these ids until no live document still uses them.
RETIRED = ['doodle', 'keycap', 'picnic', 'mahjong', 'sudoku', 'snack']

text = GAMES_JS.read_text()
ids = re.findall(r"\{\s*id:\s*'([a-z]{2,20})'", text)
if not ids:
    raise SystemExit("No game ids found in games.js")
if len(ids) != len(set(ids)):
    raise SystemExit("Duplicate game ids in games.js")
overlap = [i for i in RETIRED if i in ids]
if overlap:
    raise SystemExit("Retired ids still listed in games.js: " + ", ".join(overlap))
if len(RETIRED) != len(set(RETIRED)):
    raise SystemExit("Duplicate retired game ids")
ids = ids + RETIRED

quoted = ", ".join(f"'{i}'" for i in ids)
checks = " && ".join(f"within(g.get('{i}', 0), 0, 30)" for i in ids)
total = " + ".join(f"g.get('{i}', 0)" for i in ids)
account_checks = " && ".join(
    f"(!('{i}' in d.g) || within(d.g.{i}, 0, 30))" for i in ids
)

rules = f"""rules_version = '2';
// Little Guy Arcade: one public document per player, and a private one for players with an account. Names are positions in fixed word lists, so nobody can post text.
// Game id lists are generated from games.js and RETIRED in games/tools/build-rules.py. Do not edit those lists by hand.
service cloud.firestore {{
  match /databases/{{database}}/documents {{
    function within(v, low, high) {{ return v is int && v >= low && v <= high; }}
    function gameIds() {{ return [{quoted}]; }}
    function stamped(d) {{
      return d.u is int && d.u >= request.time.toMillis() - 120000 && d.u <= request.time.toMillis() + 120000;
    }}
    function paced() {{
      return resource == null || !('u' in resource.data) || request.time.toMillis() >= resource.data.u + 400;
    }}
    function valid(d) {{
      let g = d.g;
      return d.keys().hasOnly(['a', 'b', 'n', 'stars', 'g', 'u']) && d.keys().hasAll(['a', 'b', 'n', 'stars', 'g', 'u'])
        && stamped(d)
        && within(d.a, 0, 19) && within(d.b, 0, 19) && within(d.n, 10, 99)
        && g is map && g.keys().hasOnly(gameIds())
        && {checks}
        && d.stars == {total};
    }}
    function validAccount(d) {{
      return d.keys().hasOnly(['g', 'v', 'u']) && d.keys().hasAll(['g', 'v', 'u'])
        && stamped(d)
        && d.g is map && d.g.size() <= 80 && d.g.keys().hasOnly(gameIds())
        && {account_checks}
        && d.v is map && d.v.size() <= 80 && d.v.keys().hasOnly(gameIds());
    }}
    match /players/{{uid}} {{
      allow get: if true;
      allow list: if request.query.limit <= 25;
      allow create: if request.auth != null && request.auth.uid == uid && valid(request.resource.data);
      allow update: if request.auth != null && request.auth.uid == uid && valid(request.resource.data) && paced();
      allow delete: if request.auth != null && request.auth.uid == uid;
    }}
    // The stars of a player with an account, every game included, and the version of each saved game. Only that player can see or change them.
    match /accounts/{{uid}} {{
      allow get, delete: if request.auth != null && request.auth.uid == uid;
      allow create: if request.auth != null && request.auth.uid == uid && validAccount(request.resource.data);
      allow update: if request.auth != null && request.auth.uid == uid && validAccount(request.resource.data) && paced();
    }}
    // Their saved games, one document each: the save as text, its version, its stars and when it was saved.
    match /saves/{{uid}}/games/{{game}} {{
      allow get, delete: if request.auth != null && request.auth.uid == uid;
      allow create, update: if request.auth != null && request.auth.uid == uid && game in gameIds()
        && request.resource.data.keys().hasOnly(['d', 'v', 'n', 't']) && request.resource.data.keys().hasAll(['d', 'v', 'n', 't'])
        && request.resource.data.d is string && request.resource.data.d.size() <= 700000
        && request.resource.data.v is string && request.resource.data.v.size() <= 40
        && within(request.resource.data.n, 0, 30) && request.resource.data.t is int
        && request.resource.data.t >= request.time.toMillis() - 120000 && request.resource.data.t <= request.time.toMillis() + 120000;
    }}
    // Play counters behind Most popular. Anyone can add one play at a time, nothing else.
    match /plays/{{game}} {{
      allow read: if true;
      allow create: if game in gameIds() && request.resource.data.keys().hasOnly(['n']) && request.resource.data.n == 1;
      allow update: if game in gameIds() && request.resource.data.keys().hasOnly(['n']) && request.resource.data.n == resource.data.n + 1
        && request.resource.data.n <= 10000000;
    }}
    // Teacher Pack. A signed-in teacher may read only their own document. Clients cannot grant a pack.
    // Writes are reserved for the Firebase console, Admin SDK, or a future payment webhook.
    match /entitlements/{{uid}} {{
      allow get: if request.auth != null && request.auth.uid == uid;
      allow list, create, update, delete: if false;
    }}
  }}
}}
"""
RULES.write_text(rules)
print(f"Wrote {RULES} with {len(ids)} games: {', '.join(ids)}")
