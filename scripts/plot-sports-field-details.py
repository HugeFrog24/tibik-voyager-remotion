"""Analytical overlay; unchanged original DOP20 pixels, no Google imagery used."""

import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
A = ROOT / "public/neighborhood/halle-oebisfelder"
m = json.loads((ROOT / "renders/sports-field-details-layout.json").read_text())
r = json.loads(
    (
        ROOT / ".private/neighborhood/references/sports-field-details-registration.json"
    ).read_text()
)
im = Image.open(A / "orthophoto.jpg").crop((1675, 1100, 1785, 1305)).resize((660, 1230))
canvas = Image.new("RGB", (800, 1350), "#eeeae0")
canvas.paste(im, (65, 50))
d = ImageDraw.Draw(canvas)


def point(p):
    return (65 + (p[0] - 85) * 30, 50 + (p[1] + 30) * 30)


def outline(p, color, width=2):
    d.line([point(q) for q in p] + [point(p[0])], fill=color, width=width)


outline(m["runway"], "#ffb869")
outline(m["pit"], "#ffed91")
outline(m["runwaySurfaces"][0]["polygon"], "#5ef6e0")
for p in m["paint"]:
    outline(p, "white", 1)
outline(m["trampoline"]["footprint"], "#5ef6e0")
outline(m["trampoline"]["bed"], "#5ef6e0", 1)
for a in r["anchors"]:
    x, y = point(a["observed"])
    d.ellipse((x - 3, y - 3, x + 3, y + 3), outline="#ffff44", width=2)
for x in range(85, 108, 2):
    d.text((65 + (x - 85) * 30 - 7, 30), str(x), fill="black")
for z in range(-30, 12, 2):
    d.text((15, 50 + (z + 30) * 30 - 5), str(z), fill="black")
d.text(
    (65, 8), "Long jump + user-marked trampoline / East X, South Z (m)", fill="black"
)
d.text(
    (65, 1295),
    "Orange runway / pale yellow pit / aqua estimated trampoline / white paint",
    fill="black",
)
d.text(
    (65, 1315),
    f"Interpreted anchor RMS {r['anchorFit']['rmsMeters']:.2f} m; not survey accuracy. Tree-hidden connection inferred.",
    fill="black",
)
canvas.save(
    ROOT / ".private/neighborhood/references/sports-field-details-alignment.png"
)
print("Saved sports-field alignment overlay.")
