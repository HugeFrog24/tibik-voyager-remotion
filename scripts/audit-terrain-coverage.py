"""Read-only 500 m terrain/material/canopy audit; no scene corrections.

Run the layout exporter first. Requires the local GIS virtual environment.
XZ is the scene's east/south metric frame; rasterio uses east/north internally.
The audit measures footprints, not per-camera visibility or verified tree trunks.
"""

import csv
import hashlib
import json
import math
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image, ImageDraw, ImageFont
from rasterio.features import rasterize, shapes
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from scipy.optimize import linear_sum_assignment
from shapely import affinity
from shapely.geometry import Point, Polygon, box, mapping, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
A = ROOT / "public/neighborhood/halle-oebisfelder"
OUT = ROOT / "outputs/terrain-review"
OUT.mkdir(parents=True, exist_ok=True)
P = json.loads((ROOT / "renders/perimeter-project-snapshot.json").read_text())
S = json.loads((A / "scene.json").read_text())
old_path = ROOT / ".private/neighborhood/references/perimeter-audit/audit.json"
OLD = json.loads(old_path.read_text()) if old_path.exists() else {"crowns": [], "stats": {}}
RES, SIZE = .2, 2500
EXT = [-250, -250, 250, 250]
tr = from_origin(-250, 250, RES, RES)
tr1 = from_origin(-250, 250, 1, 1)
protected = ["scene.json", "orthophoto.jpg", "sources/dom1.tif", "sources/dgm1.tif"]


def hashes():
    return {f: hashlib.sha256((A / f).read_bytes()).hexdigest() for f in protected}


before = hashes()


def polygon(points):
    p = Polygon([(x, -z) for x, z in points])
    return p if p.is_valid else p.buffer(0)


def xz_geo(g):
    return mapping(affinity.scale(g, yfact=-1, origin=(0, 0)))


def mask(g, one=False):
    n = 500 if one else SIZE
    if g.is_empty:
        return np.zeros((n, n), dtype=bool)
    return rasterize([(mapping(g), 1)], out_shape=(n, n), transform=tr1 if one else tr,
                     dtype="uint8").astype(bool)


frame = box(-250, -250, 250, 250)
campus = polygon(P["ring"])
roofs, roof_records = [], []
for building in S["buildings"]:
    v = building["roofs"]
    ps = [polygon([(v[i + j], v[i + j + 2]) for j in (0, 3, 6)]) for i in range(0, len(v), 9)]
    g = unary_union([p for p in ps if p.area > .00001]).intersection(frame)
    if g.is_empty:
        continue
    roofs.append(g)
    roof_records.append({"id": building["id"], "areaM2": round(g.area, 1),
                         "geometry": xz_geo(g.simplify(.08)),
                         "aerialMaterial": building["id"] not in P["customRoofBuildingIds"]})
buildings = unary_union(roofs)
surfaces = [(p, polygon(p["polygon"])) for p in P["surfaces"]]
surfaces = [(p, g) for p, g in surfaces if g.area > .00001]
coverage = unary_union([g for p, g in surfaces if p["kind"] != "paint"])
hard = unary_union([g for p, g in surfaces if p["kind"] in ("surface", "sports")])
volumes = unary_union([g for p, g in surfaces if p["kind"] == "structure"])
roof = mask(buildings)
covered = mask(coverage)
inside = mask(campus)
remaining = ~roof & ~covered


def coverage_stats(g):
    m = mask(g.intersection(frame))
    open_ground = m & ~roof
    return {"areaM2": round(float(m.sum()) * RES ** 2, 1),
            "roofM2": round(float((m & roof).sum()) * RES ** 2, 1),
            "openM2": round(float(open_ground.sum()) * RES ** 2, 1),
            "customM2": round(float((open_ground & covered).sum()) * RES ** 2, 1),
            "aerialM2": round(float((m & remaining).sum()) * RES ** 2, 1),
            "aerialPercent": round(float((m & remaining).sum()) / max(1, open_ground.sum()) * 100, 1)}


# Opening is only for readable contours. Statistics always use the unsmoothed mask.
clean = ndi.binary_opening(remaining, iterations=1)
uncovered = [shape(g).simplify(.24, preserve_topology=True) for g, value in
             shapes(clean.astype("uint8"), mask=clean, transform=tr)
             if value == 1 and shape(g).area >= 2]

zones = [
    ("G01", "North entrance lawns", [-24, -39, 45, -28]),
    ("G02", "North-east planting belt", [44, -38, 112, -23]),
    ("G03", "North-west courtyard", [2, -20, 18, -2]),
    ("G04", "North-east courtyard", [20, -20, 37, -2]),
    ("G05", "South-west courtyard", [3, 7, 18, 19]),
    ("G06", "South-east courtyard", [21, 7, 37, 19]),
    ("G07", "East entrance frontage", [43, 3, 61, 24]),
    ("G08", "Sports-field interior", [63, -29, 104, 33]),
    ("G09", "Sports perimeter", [59, -36, 114, 42]),
    ("G10", "South gardens", [-14, 27, 62, 46]),
    ("G11", "West service corner", [-26, -34, -10, 5]),
    ("G12", "Zerbster row approaches", [5, -112, 174, -62]),
    ("G13", "East residential approaches", [48, 57, 178, 77]),
    ("G14", "AWO surroundings", [-46, 61, 46, 125]),
    ("G15", "North-west housing context", [-77, -240, 2, -58]),
    ("G16", "Eastern neighborhood context", [125, -55, 246, 57]),
]
regions = []
for ident, name, bounds in zones:
    x0, z0, x1, z1 = bounds
    g = box(x0, -z1, x1, -z0)
    if ident <= "G11":
        g = g.intersection(campus)
    regions.append({"id": ident, "name": name, "bounds": bounds,
                    "anchor": [(x0 + x1) / 2, (z0 + z1) / 2], **coverage_stats(g)})
next(r for r in regions if r["id"] == "G09")["anchor"] = [111, 12]

with rasterio.open(A / "sources/dom1.tif") as d, rasterio.open(A / "sources/dgm1.tif") as g:
    chm = d.read(1) - g.read(1)
grid_x, grid_z = np.meshgrid(np.arange(500) - 249.5, np.arange(500) - 249.5)
veg = (chm > 3) & ~mask(buildings.buffer(.7), one=True)
smooth = ndi.gaussian_filter(np.maximum(chm, 0), .8)
peaks = (smooth == ndi.maximum_filter(smooth, size=5)) & (smooth > 4) & veg
rgb = np.asarray(Image.open(A / "orthophoto.jpg").resize((500, 500), Image.Resampling.BOX)).astype(float)
green = (rgb[:, :, 1] > rgb[:, :, 0] * .97) & (rgb[:, :, 1] > rgb[:, :, 2] * 1.03)
seeds = []
for r, c in sorted(zip(*np.where(peaks), strict=True), key=lambda p: -smooth[p]):
    x, z = float(grid_x[r, c]), float(grid_z[r, c])
    if all(math.hypot(x - s["x"], z - s["z"]) > 4 for s in seeds):
        disk = (grid_x - x) ** 2 + (grid_z - z) ** 2 < 25
        if veg[disk].mean() >= .2:
            seeds.append({"x": x, "z": z, "height": round(float(chm[r, c]), 2),
                          "greenFraction": round(float(green[disk].mean()), 2)})
seeds.sort(key=lambda t: (t["z"], t["x"]))
old_ids = {(c["x"], c["z"]): c["id"] for c in OLD["crowns"]}
new_no = 0
for s in seeds:
    if (s["x"], s["z"]) in old_ids:
        s["id"] = old_ids[(s["x"], s["z"])]
    else:
        new_no += 1
        s["id"] = f"N{new_no:03}"
    s["radius"] = round(min(5.5, max(2, s["height"] * .23)), 1)
    pt = Point(s["x"], -s["z"])
    s["scope"] = "campus" if campus.covers(pt) else "boundary" if campus.buffer(5).covers(pt) else "context"

trees = []
for i, t in enumerate(P["trees"]):
    x, _, z = t["position"]
    pt = Point(x, -z)
    disk = (grid_x - x) ** 2 + (grid_z - z) ** 2 <= max(2, t["crownRadius"]) ** 2
    trees.append({"id": t["id"], "reviewId": f"T{i + 1:03}", "x": x, "z": z,
                  "height": t["height"], "radius": t["crownRadius"], "group": t["group"],
                  "localHeight95": round(float(np.percentile(chm[disk], 95)), 2),
                  "scope": "campus" if campus.covers(pt) else "boundary" if campus.buffer(5).intersects(pt.buffer(t["crownRadius"])) else "context",
                  "declaredCrowns": t.get("auditCrownIds", [t["auditCrownId"]] if "auditCrownId" in t else [])})

# Honor declared multi-apex crown groupings first, then assign other roots one-to-one.
claimed = {}
tree_matches = {}
for i, t in enumerate(trees):
    for j, s in enumerate(seeds):
        if s["id"] in t["declaredCrowns"]:
            assert j not in claimed, "A registered crown was claimed twice"
            claimed[j] = i
            tree_matches.setdefault(i, []).append(j)
ti = [i for i in range(len(trees)) if i not in tree_matches]
si = [j for j in range(len(seeds)) if j not in claimed]
dist = np.array([[math.hypot(trees[i]["x"] - seeds[j]["x"], trees[i]["z"] - seeds[j]["z"]) for j in si] for i in ti])
if len(ti) and len(si):
    n, m = dist.shape
    costs = np.full((n + m, n + m), 100.)
    costs[:n, :m] = np.where(dist <= 5, dist, 100.)
    costs[:n, m:], costs[n:, :m], costs[n:, m:] = 5.01, 5.01, 0
    rows, cols = linear_sum_assignment(costs)
    for r, c in zip(rows, cols, strict=True):
        if r < n and c < m and dist[r, c] <= 5:
            i, j = ti[r], si[c]
            claimed[j], tree_matches[i] = i, [j]

removed = [t for t in S["westGroundTrees"] if t["id"] in P["removed"]["west"]] + [t for t in S["trees"] if t["id"] in P["removed"]["osm"]]
for j, s in enumerate(seeds):
    s["status"] = "matched" if j in claimed else "unmatched crown"
    if j in claimed:
        s["projectId"] = trees[claimed[j]]["reviewId"]
    elif any(math.hypot(s["x"] - t["position"][0], s["z"] - t["position"][2]) < 4 for t in removed):
        s["status"] = "intentional exclusion"
    if s["status"] == "unmatched crown" and s["greenFraction"] < .15:
        s["status"] = "low-color-confidence peak"
for i, t in enumerate(trees):
    if i in tree_matches:
        t["crownIds"] = [seeds[j]["id"] for j in tree_matches[i]]
        offset = min(math.hypot(t["x"] - seeds[j]["x"], t["z"] - seeds[j]["z"]) for j in tree_matches[i])
        t["offsetMeters"] = round(offset, 2)
        t["status"] = "registered crown" if t["declaredCrowns"] else "offset review" if offset > 2.5 else "crown supported"
    else:
        t["status"] = "dense belt review" if t["localHeight95"] >= 3.5 else "weak height support"

root_flags = []
for t in trees:
    pt = Point(t["x"], -t["z"])
    conflicts = [p["id"] for p, g in surfaces if p["kind"] in ("surface", "sports") and g.covers(pt)]
    if conflicts:
        root_flags.append({"id": "R-" + t["reviewId"], "x": t["x"], "z": t["z"],
                           "kind": "root on hard footprint", "treeId": t["reviewId"],
                           "note": "Root center overlaps " + ", ".join(sorted(set(conflicts))) + ". Check for an intentional tree pit before moving it."})
    if buildings.covers(pt):
        root_flags.append({"id": "B-" + t["reviewId"], "x": t["x"], "z": t["z"],
                           "kind": "root under roof projection", "treeId": t["reviewId"],
                           "note": "Root center lies inside a source roof projection; inspect overhang/registration."})
close_pairs = []
for i, a in enumerate(trees):
    for b in trees[i + 1:]:
        distance = math.hypot(a["x"] - b["x"], a["z"] - b["z"])
        if distance < 2:
            close_pairs.append({"a": a["reviewId"], "b": b["reviewId"], "distanceM": round(distance, 2),
                                "x": (a["x"] + b["x"]) / 2, "z": (a["z"] + b["z"]) / 2})

original_missing = {c["id"] for c in OLD["crowns"] if c["status"] == "candidate missing crown"}
resolved = [s["id"] for s in seeds if s["id"] in original_missing and s["status"] == "matched"]
stats = {"scene": coverage_stats(frame), "campus": coverage_stats(campus),
         "projectTrees": len(trees), "crownCandidates": len(seeds),
         "treeStatuses": dict(Counter(t["status"] for t in trees)),
         "crownStatuses": dict(Counter(s["status"] for s in seeds)),
         "campusCrownStatuses": dict(Counter(s["status"] for s in seeds if s["scope"] == "campus")),
         "rootFlags": len(root_flags), "closeRootPairs": len(close_pairs),
         "texturedRoofParts": sum(r["aerialMaterial"] for r in roof_records),
         "resolvedOldCandidates": resolved,
         "historicalCampusAerialPercent": OLD["stats"].get("aerialGroundPercent")}
limitations = [
    "All base ground already has DGM terrain geometry. Purple means aerial material remains outside enumerated custom surface/structure footprints, not missing 3D terrain.",
    "Ground union includes conservative stair/slab projections; excludes paint panel bounds. Small fixtures, opaque shrubs and per-camera occlusion are not measured. Tile joints are ignored.",
    "0.2 m coverage raster; statistics use unsmoothed cells. Display contours remove small slivers and simplify to 0.24 m. DOM1/DGM1 canopy evidence is only 1 m resolution.",
    "Roof exclusions are source roof projections, not cadastral building footprints. Context roofs retain source geometry but mostly use aerial material.",
    "Canopy peaks are not verified trunks, species or missing-tree counts. A root can differ from its apex. Dense belts and low color confidence require review; deliberate swing/gate removals remain excluded.",
    "Crown search covers the full 500 m square. C identifiers preserve baseline peaks at identical source cells; N identifiers are newly scoped peaks. Explicit multi-apex crown groupings are honored before 5 m one-to-one matching.",
    "Imagery/DOM acquisition dates are unconfirmed; retrieval dates are not capture dates. Sources can differ in season or date. No Google imagery is embedded.",
    "Ground coverage differs from the old baseline because the inventory is fuller, paint is excluded and resolution is 0.2 m instead of 0.1 m. Do not interpret that difference as lost model geometry.",
    "This is a material/footprint/canopy audit, not a drainage, structural, collision, accessibility or full facade/interior certification. Audit generation is read-only; separately requested model revisions are documented in the report.",
]
result = {"createdAt": datetime.now(timezone.utc).isoformat(), "extent": EXT, "scope": P["ring"],
          "stats": stats, "regions": regions, "trees": trees, "crowns": seeds,
          "rootFlags": root_flags, "closePairs": close_pairs, "roofs": roof_records,
          "uncovered": [xz_geo(g) for g in uncovered],
          "customSurfaces": xz_geo(coverage.intersection(frame).simplify(.12)),
          "newPath": next(p["polygon"] for p in P["surfaces"] if p["id"] == "table-tennis to runway paving"),
          "limitations": limitations, "sourcesSha256": before,
          "sourceGrid": {"imagePixelM": .2, "canopyCellM": 1, "terrainMeshDivisions": S["terrain"]["divisions"]}}
result["materialFootprints"] = {
    kind: xz_geo(unary_union([g for p, g in surfaces if p["kind"] == kind]).intersection(frame).simplify(.12))
    for kind in ("surface", "sports", "lawn", "soil", "sand", "structure")
}
wb, hb = P["playRegistration"]["woodchipBounds"], P["playRegistration"]["hillBounds"]
gap = [wb[2], max(wb[1], hb[1]) + .6, hb[0], min(wb[3], hb[3])]
result["playRegistration"] = {**P["playRegistration"], "gapBounds": gap,
    "gapHardSurfaceM2": round(hard.intersection(box(gap[0], -gap[3], gap[2], -gap[1])).area, 4),
    "note": "User corrections: woodchips extend 3.3 m east and the western hill skirt is trimmed 2.4 m. The timber S, three crest anchors, tunnel and east hill edge stay registered. The latest annotated request adds a 1.4 m paving link inside the 1.7 m separation; it supersedes the earlier unpaved-gap instruction. Boundaries remain interpreted.",
}
result["tennisBenches"] = P["tennisBenches"]
result["tennisTable"] = P["tennisTable"]
result["southGardenLink"] = P["southGardenLink"]
result["markedFlowerBed"] = P["markedFlowerBed"]
result["markedPlayPaths"] = P["markedPlayPaths"]
assert len(trees) == len({t["id"] for t in trees})
assert all(len(p["polygon"]) >= 3 for p in P["surfaces"])
assert all(math.isclose(v["customM2"] + v["aerialM2"], v["openM2"], abs_tol=.11) for v in (stats["scene"], stats["campus"]))
assert before == hashes(), "Audit changed a protected source"
(OUT / "audit.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
for filename, rows in (("coverage-regions.csv", regions), ("project-trees.csv", trees),
                       ("crown-candidates.csv", seeds), ("root-overlaps.csv", root_flags),
                       ("close-root-pairs.csv", close_pairs)):
    with (OUT / filename).open("w", newline="", encoding="utf-8-sig") as f:
        cols = list(dict.fromkeys(k for row in rows for k in row)) or ["id"]
        writer = csv.DictWriter(f, fieldnames=cols)
        writer.writeheader()
        writer.writerows(rows)

# Standalone figures keep a permanent legend, source credit, metric scale and IDs.
source = Image.open(A / "orthophoto.jpg").convert("RGB")
FONT = "C:/Windows/Fonts/arial.ttf"


def figure(name, bounds, layer):
    width = 2000 if name == "campus-coverage" else 1600
    x0, z0, x1, z1 = bounds
    height = round(width * (z1 - z0) / (x1 - x0))
    crop = tuple(round((q + 250) / RES) for q in bounds)
    image = source.crop(crop).resize((width, height), Image.Resampling.LANCZOS).convert("RGBA")
    overlay = Image.new("RGBA", image.size)
    draw = ImageDraw.Draw(overlay)
    scale = width / (x1 - x0)

    def pt(x, z):
        return (round((x - x0) * scale), round((z - z0) * scale))

    if layer == "coverage":
        mm = remaining[crop[1]:crop[3], crop[0]:crop[2]]
        alpha = Image.fromarray((mm * 105).astype("uint8")).resize(image.size, Image.Resampling.NEAREST)
        purple = Image.new("RGBA", image.size, (166, 78, 217, 0))
        purple.putalpha(alpha)
        overlay.alpha_composite(purple)
        draw = ImageDraw.Draw(overlay)
        for r in regions:
            x, z = r["anchor"]
            if x0 < x < x1 and z0 < z < z1 and (name != "scene-coverage" or r["id"] >= "G12"):
                px, py = pt(x, z)
                draw.rectangle((px - 4, py - 4, px + 53, py + 22), fill=(250, 248, 243, 240))
                draw.text((px, py - 2), r["id"], fill="#312340", font=ImageFont.truetype(FONT, 20))
    else:
        for s in seeds:
            if x0 < s["x"] < x1 and z0 < s["z"] < z1 and s["status"] in ("unmatched crown", "low-color-confidence peak"):
                x, z = pt(s["x"], s["z"])
                r = max(4, s["radius"] * scale)
                col = "#1ca2ff" if s["status"] == "unmatched crown" else "#ddd7c8"
                draw.ellipse((x - r, z - r, x + r, z + r), outline=col, width=3)
                if name == "campus-trees":
                    draw.text((x + 5, z + 4), s["id"], fill=col, stroke_fill="#172e30", stroke_width=2, font=ImageFont.truetype(FONT, 17))
        for t in trees:
            if x0 < t["x"] < x1 and z0 < t["z"] < z1:
                x, z = pt(t["x"], t["z"])
                col = "#39dd70" if t["status"] in ("registered crown", "crown supported") else "#ffbd39" if t["status"] == "offset review" else "#ed3737" if t["status"] == "weak height support" else "#bc80e8"
                draw.ellipse((x - 4, z - 4, x + 4, z + 4), fill=col)
        for flag in root_flags:
            x, z = pt(flag["x"], flag["z"])
            if 0 <= x < width and 0 <= z < height:
                draw.line((x - 7, z - 7, x + 7, z + 7), fill="#ff1b16", width=3)
                draw.line((x - 7, z + 7, x + 7, z - 7), fill="#ff1b16", width=3)
    draw.line([pt(x, z) for x, z in P["ring"]], fill="#ffee82", width=3)
    image = Image.alpha_composite(image, overlay).convert("RGB")
    page = Image.new("RGB", (width, height + 155), "#f6f3eb")
    page.paste(image, (0, 66))
    d = ImageDraw.Draw(page)
    title = "Campus terrain materials" if name == "campus-coverage" else "500 m scene terrain materials" if layer == "coverage" else "Campus canopy / root review" if name == "campus-trees" else "500 m scene canopy review"
    d.text((24, 12), title + "  |  North up", fill="#24343a", font=ImageFont.truetype(FONT, 28))
    legend = "Purple: aerial material remains on DGM terrain | Yellow: school enclosure | G: region in report" if layer == "coverage" else "Ring: unmatched canopy peak | Green dot: supported model | Orange: offset | Purple: belt review | Red: weak/root flag"
    d.text((24, height + 78), legend, fill="#24343a", font=ImageFont.truetype(FONT, 20))
    d.text((24, height + 109), "DOP20 / DOM1 / DGM1 / LoD2: GeoBasis-DE, LVermGeo ST, dl-de/by-2-0 | OSM: ODbL | source capture dates unconfirmed", fill="#34454b", font=ImageFont.truetype(FONT, 17))
    length = 20 if x1 - x0 < 250 else 50
    sx = width - 40 - length * scale
    d.rectangle((sx - 15, 84, width - 20, 136), fill="#f6f3eb")
    d.line((sx, 118, sx + length * scale, 118), fill="#24343a", width=4)
    d.text((sx, 88), f"{length} m", fill="#24343a", font=ImageFont.truetype(FONT, 20))
    page.save(OUT / (name + ".png"))


figure("campus-coverage", [-72, -48, 122, 53], "coverage")
figure("scene-coverage", EXT, "coverage")
figure("campus-trees", [-72, -48, 122, 53], "trees")
figure("scene-trees", EXT, "trees")
print(json.dumps({"stats": stats, "rootFlags": root_flags, "closePairs": close_pairs,
                  "matchedHistoricalIds": len(set(old_ids.values()) & {s['id'] for s in seeds}),
                  "sourcesUnchanged": before == hashes()}, indent=2))
