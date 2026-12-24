"""Analytical overlays on unchanged DOP20 pixels; baseline audit remains historical."""

import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
A = ROOT / "public/neighborhood/halle-oebisfelder"
source = Image.open(A / "orthophoto.jpg")
trees = json.loads(
    (
        ROOT / ".private/neighborhood/references/courtyard-north-tree-heights.json"
    ).read_text()
)["trees"]
fixtures = json.loads(
    (
        ROOT / ".private/neighborhood/references/sports-side-fixtures-registration.json"
    ).read_text()
)["fixtures"]


def figure(bounds, scale, title, subtitle):
    a, n, b, s = bounds
    crop = source.crop((1250 + a * 5, 1250 + n * 5, 1250 + b * 5, 1250 + s * 5)).resize(
        (round((b - a) * scale), round((s - n) * scale))
    )
    im = Image.new("RGB", (crop.width + 60, crop.height + 110), "#eeece3")
    im.paste(crop, (30, 65))
    d = ImageDraw.Draw(im)
    d.text((30, 12), title, fill="#202c28")
    d.text((30, 32), subtitle, fill="#39443f")
    d.text(
        (30, im.height - 25),
        "North up | +X east, +Z south (metres) | DOP20 / GeoBasis-DE, LVermGeo ST, dl-de/by-2-0",
        fill="#39443f",
    )
    return im, d, lambda x, z: (30 + (x - a) * scale, 65 + (z - n) * scale)


im, d, p = figure(
    (-34, -47, 112, 26),
    9,
    "Approved courtyard and north additions: 12 trees",
    "Orange: interpreted crown extent; dot: root; label: audit ID and DOM1 minus DGM1 height. Other audit flags remain for manual review.",
)
for t in trees:
    x, _, z = t["position"]
    u, v = p(x, z)
    r = t["crownRadius"] * 9
    d.ellipse((u - r, v - r, u + r, v + r), outline="#ffba48", width=2)
    d.ellipse((u - 3, v - 3, u + 3, v + 3), fill="#ff742b")
    label = "/".join(t["auditCrownIds"]) + f" {t['height']:.1f}m"
    tx, ty = u - r, v - r - 13
    if t["id"] == "north-06":
        ty = v + r + 2
    if t["id"] == "north-08":
        ty = v + r + 2
    d.text((tx, ty), label, fill="white", stroke_width=2, stroke_fill="#27362c")
im.save(ROOT / ".private/neighborhood/references/courtyard-north-tree-additions.png")
im, d, p = figure(
    (37, -1, 87, 13),
    22,
    "Sports-side fixtures: bin + bench and gravel-field cover",
    "Orange outlines show modeled placements; source pixels retained. Small fixture details and positions are interpreted, not surveyed.",
)
for name, f in fixtures.items():
    x, z = f["center"]
    u, v = p(x, z)
    if name == "bench":
        r = f["depth"] * 11
        h = f["length"] * 11
        d.rectangle((u - r, v - h, u + r, v + h), outline="#ffb440", width=3)
    else:
        r = f.get("collarRadius", f["radius"]) * 22
        d.ellipse((u - r, v - r, u + r, v + r), outline="#ffb440", width=3)
    d.line((u, v, u + 18, v + 24), fill="white", width=2)
    d.text((u + 20, v + 24), name, fill="white", stroke_width=2, stroke_fill="#27362c")
im.save(ROOT / ".private/neighborhood/references/sports-side-fixtures-alignment.png")
print("Saved addition and fixture alignment overlays.")
