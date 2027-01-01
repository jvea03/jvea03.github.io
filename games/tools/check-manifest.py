#!/usr/bin/env python3
"""Validate games/games.json."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
data = json.loads((ROOT / "games" / "games.json").read_text())
ID_RE = re.compile(r"^[a-z][a-z0-9-]{1,31}$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
cats = {c["id"] for c in data["categories"]}
retired = set(data.get("retired") or [])
ids = []
errors = []
for g in data["games"]:
    ids.append(g.get("id"))
    if not ID_RE.match(g.get("id") or ""):
        errors.append(f"bad id {g.get('id')}")
    if g.get("id") in retired:
        errors.append(f"retired id still in games: {g['id']}")
    for key in ("title", "category", "description", "cover", "url", "added", "status", "seoTitle"):
        if not g.get(key):
            errors.append(f"{g.get('id')} missing {key}")
    if g.get("category") not in cats:
        errors.append(f"{g.get('id')} bad category")
    if g.get("status") not in ("live", "retired"):
        errors.append(f"{g.get('id')} bad status")
    if not DATE_RE.match(g.get("added") or ""):
        errors.append(f"{g.get('id')} bad added date")
    if "phone" not in g:
        errors.append(f"{g.get('id')} missing phone")
    cover = ROOT / "games" / "art" / f"{g.get('cover')}.webp"
    if not cover.exists():
        errors.append(f"missing cover {cover.name}")
if len(ids) != len(set(ids)):
    errors.append("duplicate ids")
for rid in retired:
    if not ID_RE.match(rid):
        errors.append(f"bad retired id {rid}")
if errors:
    print("\n".join(errors))
    sys.exit(1)
print(f"manifest ok: {len(ids)} games, {len(retired)} retired")
