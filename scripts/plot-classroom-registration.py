"""Plot the interpreted room on the unchanged local DOP20, north up."""

import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1] / "public/neighborhood/halle-oebisfelder"
DEST = ROOT / "references/classroom"
report = json.loads((DEST / "classroom-layout.json").read_text())
im = Image.open(ROOT / "orthophoto.jpg").convert("RGB")
bounds = (1150, 1060, 1550, 1435)
im = im.crop(bounds).resize((1200, 1125))
draw = ImageDraw.Draw(im)


def point(p):
    return ((1250 + 5 * p[0] - bounds[0]) * 3, (1250 + 5 * p[2] - bounds[1]) * 3)


polygon = [point(p) for p in report["worldCorners"]]
draw.polygon(polygon, fill=None, outline="#ffec55", width=8)
x, y = polygon[0]
draw.line([(x, y), (x - 140, y - 135)], fill="#ffec55", width=5)
draw.rectangle((18, 18, 890, 100), fill="#f4f0e5")
draw.text(
    (35, 35),
    "CLASSROOM / 2. Obergeschoss - interpreted footprint on local DOP20",
    fill="#263b36",
)
draw.text(
    (35, 61),
    "Source walls and aerial unchanged; north-up. Roof displacement / partition position uncertain.",
    fill="#263b36",
)
draw.text((35, 83), "GeoBasis-DE / LVermGeo ST - dl-de/by-2-0", fill="#263b36")
im.save(DEST / "classroom-placement.png")
print("Saved classroom placement overlay on unchanged official aerial.")
