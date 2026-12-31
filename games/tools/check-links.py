#!/usr/bin/env python3
"""Check arcade internal links, covers and landing pages."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GAMES = ROOT / "games"
data = json.loads((GAMES / "games.json").read_text())
errors = []

def exists_url(url):
    if url.startswith("https://jvea03.github.io/"):
        url = url[len("https://jvea03.github.io"):]
    if url.startswith("/"):
        path = ROOT / url.lstrip("/")
    else:
        path = GAMES / url
    if url.endswith("/"):
        return (path / "index.html").exists() or True  # other Pages repos
    return path.exists()

for g in data["games"]:
    if g.get("status") != "live":
        continue
    cover = GAMES / "art" / f"{g['cover']}.webp"
    if not cover.exists():
        errors.append(f"missing cover for {g['id']}")
    for size in ("w400", "w800"):
        p = GAMES / "art" / size / f"{g['cover']}.webp"
        if not p.exists():
            errors.append(f"missing {size} cover for {g['id']}")
    folder = g["url"].strip("/")
    local = ROOT / folder / "index.html"
    if g.get("hosted") == "site" and not local.exists():
        errors.append(f"missing landing {g['url']}")

index = (GAMES / "index.html").read_text()
for href in re.findall(r'href="(/[^"]+/)"', index):
    folder = href.strip("/")
    if folder and not (ROOT / folder / "index.html").exists() and folder not in {
        "sprout-and-jared-ultra", "frontline-command", "clobberball",
        "team-olivers-classroom-adventure", "cheese-moon-rocket",
    }:
        errors.append(f"broken arcade link {href}")

for g in data["games"]:
    if g.get("status") != "live":
        continue
    og = GAMES / "og" / f"{g['id']}.jpg"
    if not og.exists():
        errors.append(f"missing og image for {g['id']}")
if not (GAMES / "og" / "arcade.jpg").exists():
    errors.append("missing arcade og image")

for page in [GAMES / "index.html", GAMES / "privacy.html", GAMES / "teachers.html", GAMES / "badges.html"]:
    text = page.read_text()
    for src in re.findall(r'(?:src|href)="([^"]+)"', text):
        if src.startswith(("http", "mailto:", "#", "data:")):
            continue
        clean = src.split("?")[0]
        target = (ROOT / clean.lstrip("/")) if clean.startswith("/") else (page.parent / clean)
        target = target.resolve()
        if clean.endswith("/") or (target.exists() and target.is_dir()):
            target = target / "index.html"
        if not target.exists():
            # Games hosted in their own Pages repos are not in this checkout.
            folder = clean.strip("/").split("/")[0]
            if folder in {
                "sprout-and-jared-ultra", "frontline-command", "clobberball",
                "team-olivers-classroom-adventure", "cheese-moon-rocket",
            }:
                continue
            errors.append(f"{page.name} missing {src}")

if errors:
    print("\n".join(errors))
    sys.exit(1)
print("links ok")
