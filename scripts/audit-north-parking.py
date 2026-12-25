"""Source overlay and independent polygon-clearance checks for the parked fleet.

Run export-perimeter-audit.mjs and export-north-parking-audit.mjs first.
Requires Pillow + Shapely; outputs remain local. Only the licensed retained DOP20
is shown, never Google pixels or manufacturer drawings.
"""
import hashlib
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from shapely import set_precision
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "outputs/north-parking-review"
DATA = ROOT / "public/neighborhood/halle-oebisfelder"
J = json.loads((OUT / "layout.json").read_text(encoding="utf-8"))
P = json.loads((ROOT / "renders/perimeter-project-snapshot.json").read_text(encoding="utf-8"))
S = json.loads((DATA / "scene.json").read_text(encoding="utf-8"))


def polygon(points):
    # Clipping produces coincident triangle edges at floating-point precision.
    # Snap to 0.1 micrometre only for robust independent GEOS area operations.
    return set_precision(Polygon(points).buffer(0), 1e-7)


cars = [(c, polygon(c["footprint"])) for c in J["cars"]]
floor = unary_union([polygon(p["polygon"]) for p in J["ground"]])
retained = unary_union([polygon(p["polygon"]) for p in P["surfaces"]
                       if p["kind"] in ("surface", "sports", "sand", "soil", "structure")
                       and not p["id"].startswith("north parking ")])
roofs = unary_union([polygon([[b["roofs"][i+j], b["roofs"][i+j+2]] for j in (0, 3, 6)])
                     for b in S["buildings"] for i in range(0, len(b["roofs"]), 9)])
fence = LineString(P["ring"] + [P["ring"][0]])
outside = sum(p.difference(floor).area for _, p in cars)
pair_gaps = [(a["id"], b["id"], p.distance(q)) for i, (a, p) in enumerate(cars)
             for b, q in cars[i+1:]]
trunk_gaps = [(c["id"], t["id"], p.distance(Point(t["position"][0], t["position"][2])))
              for c, p in cars for t in P["trees"]]
tree_hash = hashlib.sha256(json.dumps(J["trees"], ensure_ascii=False,
                                    separators=(",", ":")).encode()).hexdigest()
before = OUT / "before-trees.json"
trees_preserved = json.loads(before.read_text(encoding="utf-8")) == J["trees"] if before.exists() else None
metrics = {
    "vehicles": len(cars), "bodyTemplates": len(J["prototypes"]),
    "westPerpendicular": 9, "eastParallel": 11,
    "fourTyreContacts": len(J["contacts"]),
    "maximumContactResidualMeters": max(c["error"] for c in J["contacts"]),
    "maximumSuspensionCorrectionMeters": max(abs(c["suspension"]) for c in J["contacts"]),
    "paddedVehicleAreaOutsidePavingM2": outside,
    "minimumPaddedVehicleGapMeters": min(pair_gaps, key=lambda p: p[2]),
    "minimumPaddedVehicleToTrunkCenterMeters": min(trunk_gaps, key=lambda p: p[2]),
    "minimumVehicleToSchoolFenceMeters": min(p.distance(fence) for _, p in cars),
    "parkingFloorVsRetainedHardSurfacesM2": floor.intersection(retained).area,
    "parkingFloorVsSourceRoofsM2": floor.intersection(roofs).area,
    "retainedNorthernTreesUnchanged": trees_preserved,
    "retainedNorthernTreesSha256": tree_hash,
    "newFloorAreaM2": floor.area,
    "sourcePixelSizeMeters": .2,
    "interpretationUncertaintyMeters": 1,
    "meaning": "Geometric consistency in the source coordinate grid, not independent survey accuracy. Approximate aerial vehicle footprints; canopy/shadow occlusion. Models, colours and plates synthesized. Headcount/ownership unknown."
}
assert outside < .00001
assert min(g[2] for g in pair_gaps) > .25
assert min(g[2] for g in trunk_gaps) > .4
assert metrics["parkingFloorVsRetainedHardSurfacesM2"] < .0001
assert metrics["parkingFloorVsSourceRoofsM2"] < .0001
assert metrics["maximumContactResidualMeters"] < 1e-7
assert trees_preserved is not False
(OUT / "alignment.json").write_text(json.dumps(metrics, indent=2)+"\n", encoding="utf-8")

source = Image.open(DATA / "orthophoto.jpg").convert("RGB")
font = ImageFont.load_default(size=17)
small = ImageFont.load_default(size=14)
for name, bounds, scale in [("west-pocket", (-13, -56, 27, -38), 3),
                            ("parallel-row", (28, -55, 125, -39), 3)]:
    x0,z0,x1,z1 = bounds
    px = tuple(round((q+250)*5) for q in bounds)
    original = source.crop(px).resize(((px[2]-px[0])*scale, (px[3]-px[1])*scale), Image.Resampling.NEAREST)
    overlay = original.copy()
    d = ImageDraw.Draw(overlay)
    def pt(q):
        return ((q[0]-x0)*5*scale, (q[1]-z0)*5*scale)
    for boundary in ([floor] if floor.geom_type == "Polygon" else floor.geoms):
        d.line([pt(q) for q in boundary.exterior.coords], fill="#ffd467", width=2)
        for hole in boundary.interiors:
            d.line([pt(q) for q in hole.coords], fill="#ffd467", width=2)
    for c, p in cars:
        if not (x0-3 < c["center"][0] < x1+3):
            continue
        d.line([pt(q) for q in p.exterior.coords], fill="#5bf1ed", width=2)
        cx,cz = c["center"]
        yaw=c["yaw"]
        d.line([pt((cx,cz)),pt((cx-math.sin(yaw)*1.2,cz-math.cos(yaw)*1.2))], fill="white", width=2)
        d.text(pt((cx+.2,cz+.1)),c["id"],font=small,fill="white",stroke_width=2,stroke_fill="black")
    # Stack source and registered overlay at exactly the same scale/crop.
    page=Image.new("RGB", (original.width, original.height*2+100), "#16232b")
    page.paste(original,(0,35));page.paste(overlay,(0,original.height+70))
    title=ImageDraw.Draw(page)
    title.text((8,8),"RETAINED DOP20 SOURCE - north up, 20 cm / original pixel",font=font,fill="white")
    title.text((8,original.height+43),"MODEL ENVELOPES cyan / front axes white / parking floor yellow; interpreted +/-1 m",font=small,fill="white")
    title.text((8,page.height-23),"GeoBasis-DE / LVermGeo ST - dl-de/by-2-0. Numerical fit is not survey accuracy.",font=small,fill="#d0d7d9")
    page.save(OUT / ("alignment-"+name+".png"))

print(json.dumps(metrics, indent=2))
