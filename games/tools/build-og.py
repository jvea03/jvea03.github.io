#!/usr/bin/env python3
"""Generate 1200x630 Open Graph images for the arcade and every live game.

    python3 games/tools/build-og.py
    python3 games/tools/build-og.py --check
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GAMES = ROOT / "games"
OUT = GAMES / "og"
MANIFEST = GAMES / "games.json"
W, H = 1200, 630


def jpeg_size(path: Path):
    data = path.read_bytes()
    if data[:2] != b"\xff\xd8":
        raise ValueError(f"{path.name} is not a JPEG")
    i = 2
    while i < len(data) - 8:
        if data[i] != 0xFF:
            i += 1
            continue
        marker = data[i + 1]
        if marker in (0xC0, 0xC1, 0xC2):
            height = int.from_bytes(data[i + 5:i + 7], "big")
            width = int.from_bytes(data[i + 7:i + 9], "big")
            return width, height
        if marker in (0xD8, 0xD9) or marker == 0x01 or 0xD0 <= marker <= 0xD7:
            i += 2
            continue
        length = int.from_bytes(data[i + 2:i + 4], "big")
        i += 2 + length
    raise ValueError(f"Could not read size of {path.name}")


def font(size, bold=True):
    from PIL import ImageFont
    path = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
    return ImageFont.truetype(path, size)


def cover_image(cover: str):
    from PIL import Image
    src = GAMES / "art" / f"{cover}.webp"
    im = Image.open(src).convert("RGB")
    return im


def fit_cover(im, box):
    from PIL import Image
    tw, th = box
    scale = max(tw / im.width, th / im.height)
    nw, nh = int(im.width * scale), int(im.height * scale)
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - tw) // 2
    top = (nh - th) // 2
    return im.crop((left, top, left + tw, top + th))


def wrap(draw, text, fnt, width):
    words = text.split()
    lines, cur = [], ""
    for word in words:
        trial = word if not cur else cur + " " + word
        if draw.textlength(trial, font=fnt) <= width:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines[:3]


def paint(title: str, cover, subtitle: str):
    from PIL import Image, ImageDraw, ImageFilter
    canvas = Image.new("RGB", (W, H), "#5fbafa")
    draw = ImageDraw.Draw(canvas)
    for y in range(H):
        t = y / H
        r = int(95 + (205 - 95) * t)
        g = int(186 + (238 - 186) * t)
        b = int(250 + (255 - 250) * t)
        draw.line([(0, y), (W, y)], fill=(r, g, b))
    if cover is not None:
        art = fit_cover(cover, (560, 630))
        canvas.paste(art, (0, 0))
        shade = Image.new("RGB", (220, H), "#14233f")
        canvas.paste(Image.blend(canvas.crop((420, 0, 640, H)), shade, 0.35), (420, 0))
    draw.rectangle((0, H - 18, W, H), fill="#46bd6c")
    draw.rectangle((0, 0, W, 18), fill="#14233f")
    logo_path = GAMES / "art" / "logo.webp"
    if logo_path.exists():
        logo = Image.open(logo_path).convert("RGBA")
        logo.thumbnail((92, 118), Image.Resampling.LANCZOS)
        canvas.paste(logo, (600 if cover is not None else 48, 48), logo)
    title_font = font(54)
    sub_font = font(28, bold=False)
    brand_font = font(26)
    x = 600 if cover is not None else 160
    y = 190
    for line in wrap(draw, title, title_font, 540 if cover is not None else 980):
        draw.text((x + 3, y + 3), line, font=title_font, fill="#14233f")
        draw.text((x, y), line, font=title_font, fill="#ffffff")
        y += 64
    y += 12
    for line in wrap(draw, subtitle, sub_font, 540 if cover is not None else 980):
        draw.text((x, y), line, font=sub_font, fill="#14233f")
        y += 36
    draw.text((x, H - 78), "Little Guy Arcade  ·  Free browser games", font=brand_font, fill="#14233f")
    return canvas.filter(ImageFilter.UnsharpMask(radius=1, percent=80, threshold=2))


def targets(data):
    items = [("arcade", data["arcade"]["title"], None, data["arcade"]["ogDescription"])]
    for g in data["games"]:
        if g.get("status") != "live":
            continue
        items.append((g["id"], g["title"], g["cover"], "Free online game from Little Guy Arcade"))
    return items


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = json.loads(MANIFEST.read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    missing = []
    for slug, title, cover, subtitle in targets(data):
        dest = OUT / f"{slug}.jpg"
        if args.check:
            if not dest.exists():
                missing.append(str(dest.relative_to(ROOT)))
                continue
            size = jpeg_size(dest)
            if size != (W, H):
                missing.append(f"{dest.name} is {size}, expected {(W, H)}")
            continue
        if dest.exists() and jpeg_size(dest) == (W, H):
            continue
        from PIL import Image
        art = cover_image(cover) if cover else Image.open(GAMES / "art" / "share.jpg").convert("RGB")
        paint(title, art if cover else art, subtitle).save(dest, "JPEG", quality=82, optimize=True, progressive=True)
        print(dest.relative_to(ROOT))
    if args.check:
        if missing:
            print("OG images are stale or missing:")
            for m in missing:
                print(" ", m)
            return 1
        print("OG images ok")
        return 0
    print("wrote", len(targets(data)), "images")
    return 0


if __name__ == "__main__":
    sys.exit(main())
