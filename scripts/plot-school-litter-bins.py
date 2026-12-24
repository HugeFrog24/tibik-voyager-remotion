"""Numbered placement review over the unchanged local DOP20, not a Google image."""

import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
A = ROOT / "public/neighborhood/halle-oebisfelder"
r = json.loads(
    (
        ROOT / ".private/neighborhood/references/school-litter-bins-registration.json"
    ).read_text()
)
a, n, b, s = -40, -43, 56, 50
k = 9
crop = (
    Image.open(A / "orthophoto.jpg")
    .crop((1250 + a * 5, 1250 + n * 5, 1250 + b * 5, 1250 + s * 5))
    .resize(((b - a) * k, (s - n) * k))
)
im = Image.new("RGB", (crop.width + 345, crop.height + 110), "#eeece3")
im.paste(crop, (25, 60))
d = ImageDraw.Draw(im)
d.text(
    (25, 12),
    "School litter bins | Seven marked additions + original sports bin",
    fill="#20332b",
)
d.text(
    (25, 32),
    "North up. Orange: new copies. Blue S: existing sports bin. Source image unchanged.",
    fill="#36483d",
)


def point(x, z):
    return 25 + (x - a) * k, 60 + (z - n) * k


for bin in r["bins"]:
    x, _, z = bin["position"]
    u, v = point(x, z)
    d.ellipse((u - 3, v - 3, u + 3, v + 3), outline="#ffba48", width=2)
    tx, ty = u + 18, v - 24
    d.line((u, v, tx, ty + 10), fill="#ffba48", width=2)
    d.ellipse(
        (tx - 10, ty - 6, tx + 12, ty + 16), fill="#aa5419", outline="white", width=2
    )
    d.text((tx - 2, ty - 1), str(bin["marker"]), fill="white")
    lx = crop.width + 45
    ly = 75 + (bin["marker"] - 1) * 77
    d.text((lx, ly), f"{bin['marker']}  {bin['zone']}", fill="#20332b")
    d.text((lx, ly + 20), f"X {x:.2f} / Z {z:.2f} m", fill="#36483d")
x, _, z = r["retainedSportsBin"]["position"]
u, v = point(x, z)
d.ellipse((u - 9, v - 9, u + 9, v + 9), fill="#2c6680", outline="white", width=2)
d.text((u - 3, v - 5), "S", fill="white")
lx = crop.width + 45
d.text((lx, 640), "S  Existing sports-side bin retained", fill="#2c6680")
d.text((lx, 680), "Ground positions interpreted from marks", fill="#36483d")
d.text((lx, 700), "and aerial; adjusted for door/gate access.", fill="#36483d")
d.text((lx, 730), "Bin 5: west side of existing bench.", fill="#36483d")
d.text(
    (25, im.height - 28),
    "GeoBasis-DE / LVermGeo ST | dl-de/by-2-0 | DOP20 0.2 m pixels | +X east, +Z south",
    fill="#36483d",
)
im.save(ROOT / ".private/neighborhood/references/school-litter-bins-alignment.png")
print("Saved numbered bin placement overlay.")
