"""Georeferenced comparison artifact; original DOP20 remains unchanged."""

import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public/neighborhood/halle-oebisfelder"
m = json.loads((ROOT / "renders/running-track-layout.json").read_text())
r = json.loads(
    (
        ROOT / ".private/neighborhood/references/running-track-registration.json"
    ).read_text()
)
im = (
    Image.open(ASSETS / "orthophoto.jpg")
    .crop((1525, 1065, 1825, 1465))
    .resize((900, 1200))
)
canvas = Image.new("RGB", (1010, 1325), "#eeeae0")
canvas.paste(im, (65, 55))
d = ImageDraw.Draw(canvas)


def point(p):
    return (65 + (p[0] - 55) * 15, 55 + (p[1] + 37) * 15)


for surface in m["surfaces"]:
    p = surface["polygon"]
    color = "#5ef6e0" if surface["kind"] == "corner" else "#ffba6f"
    d.line([point(p[0]), point(p[1])], fill=color, width=2)
    d.line([point(p[2]), point(p[3])], fill=color, width=2)
for paint in m["paint"]:
    if paint["kind"] != "divider":
        d.line(
            [point(p) for p in paint["polygon"]] + [point(paint["polygon"][0])],
            fill="white",
            width=1,
        )
for a in r["visibleStraightAnchors"] + r["visibleCornerTransitions"]:
    x, y = point(a["point"])
    d.ellipse((x - 3, y - 3, x + 3, y + 3), outline="#fff363", width=2)
for x in range(55, 116, 5):
    d.text((65 + (x - 55) * 15 - 8, 32), str(x), fill="black")
for z in range(-35, 44, 5):
    d.text((12, 55 + (z + 37) * 15 - 5), str(z), fill="black")
d.text(
    (65, 10),
    "Track alignment on unchanged DOP20: orange straight edges / aqua bend edges",
    fill="black",
)
d.text(
    (65, 1270),
    "Yellow circles: interpreted image anchors. White: corner boundary/middle markers.",
    fill="black",
)
d.text(
    (65, 1295),
    f"Visible straight RMS {r['visibleStraightFit']['rmsMeters']:.2f} m; corner-transition RMS {r['refinement']['finalJoinFit']['rmsMeters']:.2f} m (not survey accuracy).",
    fill="black",
)
canvas.save(ROOT / ".private/neighborhood/references/running-track-alignment.png")
print("Saved DOP20 alignment overlay.")
