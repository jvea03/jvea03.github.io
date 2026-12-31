#!/usr/bin/env python3
"""Make the 400px and 800px cover images the arcade srcset uses.

    python3 games/tools/build-images.py
"""
from pathlib import Path
import subprocess

ART = Path(__file__).resolve().parents[1] / "art"
SKIP = {"logo.webp", "crowd.webp", "logo-104.webp", "logo-208.webp",
        "crowd-900.webp", "crowd-1400.webp", "crowd-2000.webp"}

def webp(src, dest, width, quality):
    dest.parent.mkdir(parents=True, exist_ok=True)
    subprocess.check_call([
        "ffmpeg", "-y", "-i", str(src), "-vf", f"scale={width}:-1:flags=lanczos",
        "-c:v", "libwebp", "-quality", str(quality), "-compression_level", "6", str(dest),
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

for src in sorted(ART.glob("*.webp")):
    if src.name in SKIP or src.name.startswith("crowd") or src.name.startswith("logo"):
        continue
    webp(src, ART / "w400" / src.name, 400, 72)
    webp(src, ART / "w800" / src.name, 800, 72)
    print(src.name)
print("done")
