#!/usr/bin/env python3
"""Generate the arcade catalog, sitemap, landing SEO and grid from games.json.

    python3 games/tools/build.py           # write generated files
    python3 games/tools/build.py --check   # fail if generated files are stale
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GAMES = ROOT / "games"
MANIFEST = GAMES / "games.json"
STARS = GAMES / "stars.js"
ID_RE = re.compile(r"^[a-z][a-z0-9-]{1,31}$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
CATS_ORDER = ["action", "adventure", "jump", "racing", "sports", "fight", "arcade", "puzzle", "word", "learn"]


def load_manifest():
    data = json.loads(MANIFEST.read_text())
    games = data["games"]
    ids = [g["id"] for g in games]
    if len(ids) != len(set(ids)):
        raise SystemExit("Duplicate game ids in games.json")
    retired = set(data.get("retired") or [])
    for g in games:
        if not ID_RE.match(g["id"]):
            raise SystemExit(f"Bad game id: {g['id']}")
        if g["id"] in retired:
            raise SystemExit(f"Retired id still live: {g['id']}")
        for key in ("title", "category", "description", "cover", "url", "added", "status"):
            if not g.get(key) and g.get(key) is not False:
                raise SystemExit(f"{g['id']} missing {key}")
        if g["status"] not in ("live", "retired"):
            raise SystemExit(f"{g['id']} status must be live or retired")
        if g["category"] not in CATS_ORDER:
            raise SystemExit(f"{g['id']} unknown category {g['category']}")
        if not DATE_RE.match(g["added"]):
            raise SystemExit(f"{g['id']} added must be YYYY-MM-DD")
        if "phone" not in g:
            raise SystemExit(f"{g['id']} missing phone")
        cover = GAMES / "art" / f"{g['cover']}.webp"
        if not cover.exists():
            raise SystemExit(f"Missing cover {cover}")
    return data


def live_games(data):
    return [g for g in data["games"] if g.get("status") == "live"]


def js_str(s):
    return json.dumps(s, ensure_ascii=False)


def generate_games_js(data):
    stars = STARS.read_text()
    if "const RUNTIME = [" not in stars:
        raise SystemExit("stars.js must define RUNTIME")
    stars = re.sub(r"^const CATS = .*\n", "", stars, flags=re.M)
    catalog = []
    for g in live_games(data):
        bits = [
            f"id: {js_str(g['id'])}",
            f"cat: {js_str(g['category'])}",
            f"name: {js_str(g['title'])}",
            f"url: {js_str(g['url'])}",
            f"art: {js_str(g['cover'])}",
        ]
        if g.get("featured"):
            bits.append("featured: true")
        if g.get("phone") is False:
            bits.append("phone: false")
        if g.get("fresh"):
            bits.append("fresh: true")
        if g.get("scary"):
            bits.append("scary: true")
        bits.append(f"added: {js_str(g['added'])}")
        bits.append(f"find: {js_str(g.get('tags') or '')}")
        bits.append(f"how: {js_str(g.get('how') or '')}")
        bits.append(f"earn: {js_str(g.get('earn') or '')}")
        catalog.append("  { " + ", ".join(bits) + " }")
    cats = ", ".join(f"{c['id']}: {js_str(c['name'])}" for c in data["categories"])
    return f"""{stars.rstrip()}
const CATALOG = [
{chr(10).join(x + ',' for x in catalog)}
];
const CATS = {{ {cats} }};
const GAMES = CATALOG.map(meta => {{
  const run = RUNTIME.find(r => r.id === meta.id);
  if (!run) throw new Error('No star runtime for ' + meta.id);
  return Object.assign({{}}, run, meta);
}});
"""


def day_js(games):
    rows = [
        {"id": g["id"], "art": g["cover"], "title": g["title"], "url": g["url"]}
        for g in games
    ]
    payload = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
    return f"""// Picks the featured game for the UTC date and starts its cover before the page paints.
(() => {{
  const games = {payload};
  const key = new Date().toISOString().slice(0, 10);
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  const g = games[(h >>> 0) % games.length];
  window.__lgaDayGame = g;
  if (g && !document.querySelector('link[rel="preload"][as="image"]')) {{
    const pre = document.createElement('link');
    pre.rel = 'preload';
    pre.as = 'image';
    pre.href = 'art/w800/' + g.art + '.webp';
    pre.setAttribute('imagesrcset', 'art/w400/' + g.art + '.webp 400w, art/w800/' + g.art + '.webp 800w, art/' + g.art + '.webp 1200w');
    pre.setAttribute('imagesizes', '(max-width: 760px) 92vw, 560px');
    pre.setAttribute('fetchpriority', 'high');
    document.head.append(pre);
  }}
  if (!g || !document.getElementById('featured') || document.getElementById('day-cover')) return;
  document.write('<img id="day-cover" src="art/w800/' + g.art + '.webp" srcset="art/w400/' + g.art + '.webp 400w, art/w800/' + g.art + '.webp 800w, art/' + g.art + '.webp 1200w" sizes="(max-width: 760px) 92vw, 560px" alt="" width="400" height="300" loading="eager" decoding="async" fetchpriority="high">');
}})();
"""


def tile(g, featured=False, eager=False):
    art = g["cover"]
    src = f"art/w800/{art}.webp" if featured else f"art/w400/{art}.webp"
    sizes = "(max-width: 760px) 92vw, 560px" if featured else "(max-width: 760px) 46vw, 280px"
    loading = "eager" if featured or eager else "lazy"
    extra = ' fetchpriority="high"' if featured else ""
    cls = "tile big" if featured else ("tile eager" if eager else "tile")
    play = '<span class="play">Play</span>' if featured else ""
    scary = '<span class="scary">Scary</span>' if g.get("scary") else ""
    name = html.escape(g["title"])
    # day.js writes today's cover here. The boot image stays available when JavaScript is off.
    img = (
        f'<script src="day.js"></script><noscript><img src="{src}" srcset="art/w400/{art}.webp 400w, art/w800/{art}.webp 800w, art/{art}.webp 1200w" '
        f'sizes="{sizes}" alt="" width="400" height="300" loading="{loading}" decoding="async"{extra}></noscript>'
        if featured else
        f'<img src="{src}" srcset="art/w400/{art}.webp 400w, art/w800/{art}.webp 800w, art/{art}.webp 1200w" '
        f'sizes="{sizes}" alt="" width="400" height="300" loading="{loading}" decoding="async"{extra}>'
    )
    return (
        f'<a class="{cls}" href="{html.escape(g["url"])}" data-game="{g["id"]}">'
        f"{img}"
        f"<h3>{name}</h3><span class=\"got\"><svg aria-hidden=\"true\"><use href=\"#star\"/></svg>0/30</span>{play}{scary}</a>"
    )


def generate_index(data, current):
    games = live_games(data)
    featured = next((g for g in games if g.get("featured")), games[0])
    newest = sorted([g for g in games if g["id"] != featured["id"]], key=lambda g: g["added"], reverse=True)[:4]
    cats = {c["id"]: c["name"] for c in data["categories"]}
    jump = "".join(f'<a href="#cat-{c["id"]}">{html.escape(c["name"])}</a>' for c in data["categories"])
    sections = []
    for cid in CATS_ORDER:
        group = [g for g in games if g["category"] == cid]
        if not group:
            continue
        tiles = "".join(tile(g) for g in group)
        sections.append(
            f'<section id="cat-{cid}" aria-labelledby="t-{cid}"><h2 id="t-{cid}">{html.escape(cats[cid])}</h2>'
            f'<div class="grid">{tiles}</div></section>'
        )
    noscript = "".join(f'<li><a href="{html.escape(g["url"])}">{html.escape(g["title"])}</a></li>' for g in games)
    items = []
    for i, g in enumerate(games, 1):
        items.append({
            "@type": "ListItem",
            "position": i,
            "url": data["site"] + g["url"],
            "name": g["title"],
            "description": g["description"],
        })
    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "name": data["arcade"]["title"],
                "url": data["site"] + "/games/",
                "description": data["arcade"]["description"],
            },
            {
                "@type": "ItemList",
                "name": "Little Guy Arcade games",
                "numberOfItems": len(games),
                "itemListElement": items,
            },
        ],
    }
    ld_text = json.dumps(ld, ensure_ascii=False, separators=(",", ":"))
    digest = hashlib.sha256(ld_text.encode()).digest()
    import base64
    csp_hash = "sha256-" + base64.b64encode(digest).decode()

    out = current
    old_ld = re.search(r'<script type="application/ld\+json">(.*?)</script>', out, re.S)
    out = re.sub(
        r'<script type="application/ld\+json">.*?</script>',
        f'<script type="application/ld+json">{ld_text}</script>',
        out,
        count=1,
        flags=re.S,
    )
    # Keep the existing CSP hash when the JSON-LD text did not change.
    if not old_ld or old_ld.group(1) != ld_text:
        out = re.sub(r"'sha256-[^']+'", f"'{csp_hash}'", out, count=1)
    # day.js inserts the preload for today's cover. A fixed boot preload would race that request.
    out = re.sub(
        r'\n?<link rel="preload" href="art/w800/[^"]+" as="image"[^>]*>',
        '',
        out,
        count=1,
    )
    featured_html = (
        f'<section class="featured" aria-labelledby="t-featured"><h2 id="t-featured">Featured game of the day</h2>'
        f'<div id="featured">{tile(featured, featured=True)}</div></section>'
    )
    new_html = (
        '<section aria-labelledby="t-new"><h2 id="t-new">New</h2><div class="grid two" id="new">'
        + "".join(tile(g, eager=True) for g in newest)
        + "</div></section>"
    )
    out = re.sub(
        r'<div class="lead" id="lead">.*?</div>\s*<section id="popular"',
        f'<div class="lead" id="lead">\n      {featured_html}\n      {new_html}\n    </div>\n    <section id="popular"',
        out,
        count=1,
        flags=re.S,
    )
    out = re.sub(
        r'<div id="all">.*?</div></div>\s*<noscript>',
        f'<div id="all"><nav id="jump" aria-label="Game categories">{jump}</nav><div id="cats">{"".join(sections)}</div></div>\n    <noscript>',
        out,
        count=1,
        flags=re.S,
    )
    out = re.sub(
        r"<noscript><p>JavaScript is off, so stars and search are hidden\..*?</noscript>",
        "<noscript><p>JavaScript is off, so stars and search are hidden. You can still open a game:</p><ul>"
        + noscript
        + "</ul></noscript>",
        out,
        count=1,
        flags=re.S,
    )
    # cache-bust generated scripts
    out = out.replace('src="games.js?v=25"', 'src="games.js?v=26"')
    out = out.replace('src="arcade.js?v=13"', 'src="arcade.js?v=14"')
    out = out.replace('src="arcade.js?v=14"', 'src="arcade.js?v=15"')
    out = out.replace('src="arcade.js?v=15"', 'src="arcade.js?v=16"')
    out = out.replace('src="arcade.js?v=16"', 'src="arcade.js?v=17"')
    out = out.replace('href="arcade.css?v=7"', 'href="arcade.css?v=8"')
    out = out.replace('href="arcade.css?v=9"', 'href="arcade.css?v=10"')
    out = out.replace('href="arcade.css?v=10"', 'href="arcade.css?v=11"')
    out = out.replace('href="arcade.css?v=11"', 'href="arcade.css?v=12"')
    if 'src="day.js"' not in out.split('</head>')[0]:
        out = out.replace('<link rel="stylesheet" href="arcade.css?v=12">', '<script src="day.js"></script>\n<link rel="stylesheet" href="arcade.css?v=12">', 1)
    out = out.replace('https://jvea03.github.io/games/art/share.jpg', 'https://jvea03.github.io/games/og/arcade.jpg')
    out = out.replace('Little Guy Arcade cover art', 'Little Guy Arcade share preview')
    if 'appcheck.js' not in out:
        out = out.replace('<script src="config.js"></script>', '<script src="config.js"></script>\n  <script src="appcheck.js"></script>')
    if 'kit/littleguy.js' not in out:
        out = out.replace('<script src="arcade.js?v=17"></script>', '<script src="kit/littleguy.js"></script>\n  <script src="arcade.js?v=17"></script>')
    if "worker-src 'self'" not in out:
        out = out.replace("base-uri 'self'", "worker-src 'self'; base-uri 'self'")
    return out


def generate_sitemap(data):
    updated = data["arcade"]["updated"]
    urls = [
        ("https://jvea03.github.io/games/", updated),
        ("https://jvea03.github.io/games/privacy.html", updated),
        ("https://jvea03.github.io/games/teachers.html", updated),
        ("https://jvea03.github.io/games/badges.html", updated),
    ]
    # Keep the previous sitemap order for live games that were already listed, then any new ones.
    previous = []
    sitemap = GAMES / "sitemap.xml"
    if sitemap.exists():
        previous = re.findall(r"<loc>https://jvea03.github.io(/[^<]+)</loc>", sitemap.read_text())
    live = {g["url"]: g for g in live_games(data)}
    seen = set()
    ordered = []
    for path in previous:
        if path in live and path not in seen:
            ordered.append(live[path])
            seen.add(path)
    for g in live_games(data):
        if g["url"] not in seen:
            ordered.append(g)
    lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, lastmod in urls:
        lines.append(f"  <url><loc>{loc}</loc><lastmod>{lastmod}</lastmod></url>")
    for g in ordered:
        lastmod = g.get("updated") or updated
        lines.append(f'  <url><loc>{data["site"]}{g["url"]}</loc><lastmod>{lastmod}</lastmod></url>')
    lines.append("</urlset>")
    return "\n".join(lines) + "\n"


def seo_block(g, site):
    title = html.escape(g["seoTitle"], quote=True)
    desc = html.escape(g["description"], quote=True)
    og_title = html.escape(g.get("ogTitle") or g["seoTitle"], quote=True)
    og_desc = html.escape(g.get("ogDescription") or g["description"], quote=True)
    tw_title = html.escape(g.get("twitterTitle") or g["seoTitle"], quote=True)
    tw_desc = html.escape(g.get("twitterDescription") or g["description"], quote=True)
    url = site + g["url"]
    image = f"{site}/games/og/{g['id']}.jpg"
    play = g.get("playMode") or "SinglePlayer"
    ld = {
        "@context": "https://schema.org",
        "@type": "VideoGame",
        "name": g.get("jsonLdName") or g["title"],
        "description": g.get("jsonLdDescription") or g["description"],
        "url": url,
        "image": image,
        "genre": g["genre"],
        "gamePlatform": "Web browser",
        "applicationCategory": "Game",
        "operatingSystem": "Any",
        "publisher": {"@type": "Organization", "name": "The Little Guy Games"},
        "isAccessibleForFree": True,
        "playMode": play,
    }
    ld_text = json.dumps(ld, ensure_ascii=False, separators=(",", ":"))
    return "\n".join([
        f"<title>{html.escape(g['seoTitle'])}</title>",
        f'<meta name="description" content="{desc}">',
        f'<link rel="canonical" href="{html.escape(g.get("canonical") or url)}">',
        '<meta property="og:type" content="website">',
        f'<meta property="og:title" content="{og_title}">',
        f'<meta property="og:description" content="{og_desc}">',
        f'<meta property="og:url" content="{html.escape(url)}">',
        f'<meta property="og:image" content="{html.escape(image)}">',
        f'<meta property="og:image:alt" content="{html.escape(g["title"])} share preview">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{tw_title}">',
        f'<meta name="twitter:description" content="{tw_desc}">',
        f'<meta name="twitter:image" content="{html.escape(image)}">',
        f'<meta name="twitter:image:alt" content="{html.escape(g["title"])} share preview">',
        f'<script type="application/ld+json">{ld_text}</script>',
    ])


LANDING_CSS = """<style id="lga-landing-css">
html.lga-seo,html.lga-seo body{height:auto!important;min-height:100%;overflow-x:hidden!important;overflow-y:auto!important}
#lga-stage{position:relative;width:100%;height:100vh;height:100dvh;overflow:hidden;transform:translateZ(0)}
#lga-about{box-sizing:border-box;max-width:760px;margin:0 auto;padding:20px 16px 32px;font:600 16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#14233f;background:#fff8e4}
#lga-about h1,#lga-about h2{margin:0 0 8px;font-size:1.35rem;line-height:1.2}
#lga-about p{margin:0 0 10px}
#lga-about img{display:block;width:min(280px,100%);height:auto;border-radius:12px;margin:0 0 12px}
#lga-about a{color:#1a5fae}
#lga-about .lga-discord{margin-top:14px}
#lga-about .lga-discord span{display:block;margin-top:4px;color:#4d5c7a;font-size:13px}
</style>"""

DISCORD_HTML = (
    '<p class="lga-discord"><a data-discord href="https://discord.gg/z288eBGb6r" '
    'target="_blank" rel="noopener">Join our Discord</a>'
    '<span>Discord is for ages 13+</span></p>'
)
# Learning games and the classroom word game stay free of the Discord invite.
NO_DISCORD = {"peck", "team", "cheese", "wordsmith"}


def patch_landing(path: Path, g, site):
    text = path.read_text()
    original = text
    block = seo_block(g, site)
    # Replace from <title> through the JSON-LD script, leaving landing CSS and analytics tags in place.
    text2, n = re.subn(
        r"<title>.*?</title>.*?<script type=\"application/ld\+json\">.*?</script>",
        block,
        text,
        count=1,
        flags=re.S,
    )
    if n != 1:
        raise SystemExit(f"Could not patch SEO in {path}")
    text = text2
    about = g.get("aboutHtml")
    if about:
        text3, n = re.subn(
            r'<section id="lga-about">.*?</section>',
            f'<section id="lga-about">\n{about}\n</section>',
            text,
            count=1,
            flags=re.S,
        )
        if n != 1:
            raise SystemExit(f"Could not patch about section in {path}")
        text = text3
    if 'id="lga-landing-css"' in text:
        text = re.sub(r'<style id="lga-landing-css">.*?</style>', LANDING_CSS, text, count=1, flags=re.S)
    if g["id"] not in NO_DISCORD and g.get("category") != "learn":
        if "data-discord" not in text:
            text = text.replace("</section>\n</body>", DISCORD_HTML + "\n</section>\n</body>", 1)
    elif "data-discord" in text:
        text = re.sub(r'\n?<p class="lga-discord">.*?</p>', "", text, count=1, flags=re.S)
    if 'src="/games/kit/littleguy.js"' not in text:
        if 'src="/games/analytics.js"' in text:
            text = text.replace('<script src="/games/analytics.js" defer></script>',
                                '<script src="/games/analytics.js" defer></script>\n<script src="/games/kit/littleguy.js" defer></script>', 1)
        elif 'src="/games/info.js"' in text:
            text = text.replace('<script src="/games/info.js" defer></script>',
                                '<script src="/games/info.js" defer></script>\n<script src="/games/kit/littleguy.js" defer></script>', 1)
    if text != original:
        return text
    return original


def write(path: Path, content: str, check: bool, changed: list):
    old = path.read_text() if path.exists() else None
    if old != content:
        changed.append(str(path.relative_to(ROOT)))
        if not check:
            path.write_text(content)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    og = subprocess.run([sys.executable, str(GAMES / "tools" / "build-og.py")] + (["--check"] if args.check else []), cwd=ROOT)
    if og.returncode:
        return og.returncode
    data = load_manifest()
    changed = []
    games_js = generate_games_js(data)
    write(GAMES / "games.js", games_js, args.check, changed)
    write(GAMES / "day.js", day_js(live_games(data)), args.check, changed)
    index = generate_index(data, (GAMES / "index.html").read_text())
    write(GAMES / "index.html", index, args.check, changed)
    write(GAMES / "sitemap.xml", generate_sitemap(data), args.check, changed)
    for g in live_games(data):
        folder = g["url"].strip("/")
        page = ROOT / folder / "index.html"
        if not page.exists():
            continue  # hosted in another Pages repo
        patched = patch_landing(page, g, data["site"])
        write(page, patched, args.check, changed)
    if args.check:
        if changed:
            print("Generated files are stale:")
            for c in changed:
                print(" ", c)
            print("Run python3 games/tools/build.py")
            return 1
        print("Generated files are up to date")
        return 0
    print("Wrote", len(changed), "files")
    for c in changed:
        print(" ", c)
    return 0


if __name__ == "__main__":
    sys.exit(main())
