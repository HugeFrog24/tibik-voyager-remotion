"""Read-only georeferenced review: actual layout footprints vs unchanged DOP20/DOM1.
Tree crowns are candidates, never a surveyed trunk census or automatic removal list.
"""

import csv
import hashlib
import json
import math
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image, ImageDraw
from rasterio.features import rasterize, shapes
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from scipy.optimize import linear_sum_assignment
from shapely.geometry import Point, Polygon, mapping, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
A = ROOT / "public/neighborhood/halle-oebisfelder"
OUT = ROOT / ".private/neighborhood/references/perimeter-audit"
OUT.mkdir(exist_ok=True)
P = json.loads((ROOT / "renders/perimeter-project-snapshot.json").read_text())
S = json.loads((A / "scene.json").read_text())
ring = Polygon(P["ring"])
scope = ring.buffer(5)
EXT = [-72, -48, 122, 53]
W, H = 1940, 1010
RES = 0.1
transform = from_origin(EXT[0], -EXT[1], RES, RES)


def geo(poly):
    return Polygon([(x, -z) for x, z in poly])


def mask(g):
    return rasterize(
        [(mapping(g), 1)], out_shape=(H, W), transform=transform, fill=0, dtype="uint8"
    ).astype(bool)


scope_geo = geo(list(ring.exterior.coords))
inside = mask(scope_geo)
building_polys = []
for b in S["buildings"]:
    if (
        b["bounds"][0] > EXT[2]
        or b["bounds"][2] < EXT[0]
        or b["bounds"][1] > EXT[3]
        or b["bounds"][3] < EXT[1]
    ):
        continue
    v = b["roofs"]
    for i in range(0, len(v), 9):
        p = geo([(v[i + j], v[i + j + 2]) for j in [0, 3, 6]])
        if p.area > 0.00001:
            building_polys.append(p)
buildings = unary_union(building_polys)
valid = []
for p in P["surfaces"]:
    g = geo(p["polygon"])
    if not g.is_valid:
        g = g.buffer(0)
    if g.area > 0.00001:
        valid.append(g)
coverage = unary_union(valid)
covered = mask(coverage)
roof = mask(buildings)
raw = inside & ~roof & ~covered
# Remove deliberate sub-decimetre joints from review; broad uncovered regions remain.
raw_clean = ndi.binary_opening(raw, iterations=2)
leakpolys = [
    shape(g).simplify(0.12)
    for g, val in shapes(raw_clean.astype("uint8"), mask=raw_clean, transform=transform)
    if val == 1 and shape(g).area >= 1
]

with (
    rasterio.open(A / "sources/dom1.tif") as d,
    rasterio.open(A / "sources/dgm1.tif") as g,
):
    chm = d.read(1) - g.read(1)
    ground = g.read(1)
# Local 1m source grid, +Z south. No resampling claim finer than the source DOM.
grid_x, grid_z = np.meshgrid(np.arange(500) - 249.5, np.arange(500) - 249.5)
grid_transform = from_origin(-250, 250, 1, 1)


def mask1(g):
    return rasterize(
        [(mapping(g), 1)],
        out_shape=(500, 500),
        transform=grid_transform,
        fill=0,
        dtype="uint8",
    ).astype(bool)


roi = mask1(geo(list(scope.exterior.coords)))
buildmask = mask1(buildings.buffer(0.7))
rgb = np.array(
    Image.open(A / "orthophoto.jpg").resize((500, 500), Image.Resampling.BOX)
).astype(float)
green = (rgb[:, :, 1] > rgb[:, :, 0] * 0.97) & (rgb[:, :, 1] > rgb[:, :, 2] * 1.03)
vegetation = (chm > 3) & ~buildmask & roi
smooth = ndi.gaussian_filter(np.maximum(chm, 0), 0.8)
peaks = (smooth == ndi.maximum_filter(smooth, size=5)) & (smooth > 4) & vegetation
seeds = []
for r, c in sorted(zip(*np.where(peaks), strict=True), key=lambda p: -smooth[p]):
    x, z = grid_x[r, c], grid_z[r, c]
    if all(math.hypot(x - a["x"], z - a["z"]) > 4.0 for a in seeds):
        region = (grid_x - x) ** 2 + (grid_z - z) ** 2 < 25
        support = float(vegetation[region].mean())
        if support >= 0.2:
            seeds.append(
                dict(
                    x=float(x),
                    z=float(z),
                    height=round(float(chm[r, c]), 2),
                    support=round(support, 2),
                    greenFraction=round(float(green[region].mean()), 2),
                )
            )
seeds.sort(key=lambda t: (t["z"], t["x"]))
for i, t in enumerate(seeds):
    t["id"] = f"C{i + 1:03}"
    t["radius"] = round(min(5.5, max(2, float(t["height"]) * 0.23)), 1)
trees = [
    dict(t, x=t["position"][0], z=t["position"][2])
    for t in P["trees"]
    if scope.intersects(
        Point(t["position"][0], t["position"][2]).buffer(t["crownRadius"])
    )
]
for i, t in enumerate(trees):
    t["reviewId"] = f"P{i + 1:03}"
for t in trees + seeds:
    t["zone"] = (
        "campus" if ring.covers(Point(t["x"], t["z"])) else "boundary context (5 m)"
    )
cost = np.array(
    [[math.hypot(t["x"] - s["x"], t["z"] - s["z"]) for s in seeds] for t in trees]
)
match = {}
reverse = {}
if len(trees) and len(seeds):
    # Dummy unmatched nodes prevent a distant forced assignment consuming a useful crown.
    n, m = cost.shape
    full = np.full((n + m, n + m), 100.0)
    full[:n, :m] = np.where(cost <= 5, cost, 100.0)
    full[:n, m:] = 5.01
    full[n:, :m] = 5.01
    full[n:, m:] = 0
    rows, cols = linear_sum_assignment(full)
    for i, j in zip(rows, cols, strict=True):
        if i < n and j < m and cost[i, j] <= 5:
            match[i] = j
            reverse[j] = i
for i, t in enumerate(trees):
    dist = (grid_x - t["x"]) ** 2 + (grid_z - t["z"]) ** 2
    disk = dist <= max(2, t["crownRadius"]) ** 2
    t["tallCanopyFraction"] = round(float(vegetation[disk].mean()), 2)
    t["localHeight95"] = round(float(np.percentile(chm[disk], 95)), 2)
    if i in match:
        j = match[i]
        t["crownId"] = seeds[j]["id"]
        t["offsetMeters"] = round(float(cost[i, j]), 2)
        t["status"] = "offset review" if cost[i, j] > 2.5 else "crown supported"
    elif t["localHeight95"] >= 3.5:
        t["status"] = "dense belt / possible duplicate"
    else:
        t["status"] = "weak aerial support"
    t["note"] = "Crown-to-model center comparison; crown apex is not a measured trunk."
for j, s in enumerate(seeds):
    s["nearestProjectMeters"] = (
        round(min(math.hypot(s["x"] - t["x"], s["z"] - t["z"]) for t in trees), 2)
        if trees
        else None
    )
    s["status"] = "matched" if j in reverse else "candidate missing crown"
    if j in reverse:
        s["projectId"] = trees[reverse[j]]["reviewId"]
    # User-removed swing tree remains a deliberate exception, not a reinstatement request.
    removed = [t for t in S["westGroundTrees"] if t["id"] in P["removed"]["west"]] + [
        t for t in S["trees"] if t["id"] in P["removed"]["osm"]
    ]
    if any(
        math.hypot(s["x"] - t["position"][0], s["z"] - t["position"][2]) < 4
        for t in removed
    ):
        s["status"] = "intentional removal vicinity"


def stats():
    return dict(
        scopeAreaM2=round(float(scope_geo.area), 1),
        buildingRoofAreaM2=round(float((roof & inside).sum() * 0.01), 1),
        modeledGroundFootprintM2=round(
            float((covered & inside & ~roof).sum() * 0.01), 1
        ),
        aerialGroundRemainingM2=round(float(raw.sum() * 0.01), 1),
        aerialGroundPercent=round(
            float(raw.sum() / max(1, (inside & ~roof).sum()) * 100), 1
        ),
        renderedTreesInReview=len(trees),
        candidateCrowns=len(seeds),
        treeStatuses={
            k: sum(t["status"] == k for t in trees)
            for k in sorted(set(t["status"] for t in trees))
        },
        crownStatuses={
            k: sum(t["status"] == k for t in seeds)
            for k in sorted(set(t["status"] for t in seeds))
        },
    )


zones = [
    (
        "G01",
        "North entrance lawn strips",
        [-24, -39, 45, -28],
        "Baseline imagery between modeled paving and lavender; remove baked-in shadows/grass photo when refining.",
    ),
    (
        "G02",
        "North-east planting belt",
        [44, -38, 112, -23],
        "Tree belt and ground remain incomplete; compare missing crown markers.",
    ),
    (
        "G03",
        "North-west courtyard",
        [2, -20, 18, -2],
        "Floor/soil/landscape details remain aerial; C014 tree crown missing.",
    ),
    (
        "G04",
        "North-east courtyard",
        [20, -20, 37, -2],
        "Floor and tree planting remain aerial; C017 crown missing.",
    ),
    (
        "G05",
        "South-west courtyard",
        [3, 7, 18, 19],
        "Floor and planting remain aerial; C028 crown missing.",
    ),
    (
        "G06",
        "South-east courtyard",
        [21, 7, 37, 19],
        "Paved garden/fixtures visible in aerial have no equivalent surface layout.",
    ),
    (
        "G07",
        "East connector and frontage",
        [43, 3, 61, 24],
        "Approach and grass pockets outside the narrow modeled frontage remain aerial.",
    ),
    (
        "G08",
        "Sports-field interior",
        [63, -29, 104, 33],
        "Courts, loop, long jump, trampoline and goals are modeled; intervening grass and old baked-in shadows are not.",
    ),
    (
        "G09",
        "Sports perimeter ground",
        [59, -36, 114, 42],
        "3D trees/understorey can cover this ground but do not replace the aerial terrain material.",
    ),
    (
        "G10",
        "South garden and planted verge",
        [-14, 27, 62, 46],
        "Several modeled play fixtures sit over photo-only ground; grove tree height/count needs review.",
    ),
    (
        "G11",
        "West service/Aula corner",
        [-26, -34, -10, 5],
        "Small corner gaps remain beside the modeled terrace/ramp; compare after terrain clipping.",
    ),
]
regions = []
raw_union = unary_union(leakpolys)
for id, label, box, note in zones:
    x0, z0, x1, z1 = box
    g = raw_union.intersection(geo([(x0, z0), (x1, z0), (x1, z1), (x0, z1)]))
    regions.append(
        dict(
            id=id,
            label=label,
            bounds=box,
            anchor=[(x0 + x1) / 2, (z0 + z1) / 2],
            aerialAreaM2=round(g.area, 1),
            note=note,
        )
    )
out = dict(
    sources={
        "orthophoto": "orthophoto.jpg",
        "orthophotoSha256": hashlib.sha256(
            (A / "orthophoto.jpg").read_bytes()
        ).hexdigest(),
        "DOM": "sources/dom1.tif",
        "DGM": "sources/dgm1.tif",
        "imageryAcquisitionDate": "not established; manifest retrieval date is not flight date",
        "pixelSizeMeters": 0.2,
        "heightGridMeters": 1,
        "comparison": "independent image/height crown candidates against filtered rendered project layouts",
        "googleVisualCrossCheck": "Existing Google Maps satellite tab visually reviewed across east/south and west/north on this pass; no Google imagery embedded.",
    },
    extent=EXT,
    scope=P["ring"],
    stats=stats(),
    trees=trees,
    crowns=seeds,
    regions=regions,
    leakPolygons=[mapping(p) for p in leakpolys],
    limitations=[
        P["limitations"],
        "Aerial-only ground includes intentional temporary baseline lawns as well as missing details; flags are review locations, not all errors.",
        "Crowns can merge or have multiple apices. This is a candidate crown inventory, not verified individual trunk counts; small/low or obscured trees can be missed.",
        "DOP/DOM acquisition dates may differ; shadows, season and occlusion prevent absence proof. No tree changes made.",
        "Crown apex displacement above 2.5 m flags possible misplacement, not a surveyed trunk offset.",
        "Ground statistics exclude roof projections and ignore narrow tile joints. Zones overlap and their areas must not be summed.",
        "Context building SG4F still uses the source orthophoto on its roof material; its visibility beneath the adjoining hall roof needs manual review.",
    ],
)
(OUT / "audit.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
out["roofTextureFlags"] = [
    {
        "id": "R01",
        "buildingId": "DEST_DESTLIKA0000SG4F",
        "bounds": [46.055, -1.409, 51.168, 6.094],
        "note": "Source context roof still has the orthophoto material. May be partly covered by the adjoining modeled hall; review visibility.",
    }
]
(OUT / "audit.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
with (OUT / "project-trees.csv").open("w", newline="", encoding="utf-8") as f:
    keys = [
        "reviewId",
        "id",
        "group",
        "zone",
        "x",
        "z",
        "height",
        "crownRadius",
        "status",
        "crownId",
        "offsetMeters",
        "tallCanopyFraction",
        "localHeight95",
    ]
    w = csv.DictWriter(f, keys, extrasaction="ignore")
    w.writeheader()
    w.writerows(trees)
with (OUT / "aerial-crown-candidates.csv").open("w", newline="", encoding="utf-8") as f:
    keys = [
        "id",
        "zone",
        "x",
        "z",
        "height",
        "radius",
        "support",
        "status",
        "projectId",
        "nearestProjectMeters",
    ]
    w = csv.DictWriter(f, keys, extrasaction="ignore")
    w.writeheader()
    w.writerows(seeds)
with (OUT / "coverage-regions.csv").open("w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(
        f, ["id", "label", "bounds", "aerialAreaM2", "note"], extrasaction="ignore"
    )
    w.writeheader()
    w.writerows(regions)
source = (
    Image.open(A / "orthophoto.jpg")
    .crop(tuple(round(1250 + v * 5) for v in EXT))
    .resize((W, H), Image.Resampling.LANCZOS)
    .convert("RGBA")
)
source.convert("RGB").save(OUT / "source.jpg", quality=90)


def pos(x, z):
    return ((x - EXT[0]) * 10, (z - EXT[1]) * 10)


for layer in ["coverage", "trees"]:
    im = source.copy()
    overlay = Image.new("RGBA", im.size)
    d = ImageDraw.Draw(overlay)
    if layer == "coverage":
        ar = np.zeros((H, W, 4), dtype="uint8")
        ar[raw_clean] = [235, 46, 161, 100]
        overlay = Image.fromarray(ar)
        d = ImageDraw.Draw(overlay)
    else:
        for s in seeds:
            if s["status"] == "candidate missing crown":
                x, y = pos(s["x"], s["z"])
                r = s["radius"] * 10
                d.ellipse((x - r, y - r, x + r, y + r), outline="#39e2ff", width=3)
                d.text(
                    (x + 4, y - 15),
                    s["id"],
                    fill="white",
                    stroke_width=2,
                    stroke_fill="#13292c",
                )
        for t in trees:
            x, y = pos(t["x"], t["z"])
            status = t["status"]
            color = {
                "crown supported": "#a0dc7e",
                "offset review": "#ffc04c",
                "dense belt / possible duplicate": "#c794ff",
                "weak aerial support": "#ff655f",
            }[status]
            if status == "weak aerial support":
                d.line((x - 6, y - 6, x + 6, y + 6), fill=color, width=3)
                d.line((x - 6, y + 6, x + 6, y - 6), fill=color, width=3)
            else:
                d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=color)
            if status == "offset review":
                s = next(s for s in seeds if s["id"] == t["crownId"])
                d.line([pos(t["x"], t["z"]), pos(s["x"], s["z"])], fill=color, width=2)
            if status != "crown supported":
                d.text(
                    (x + 5, y + 5),
                    t["reviewId"],
                    fill=color,
                    stroke_width=2,
                    stroke_fill="#182124",
                )
    d.line([pos(*p) for p in P["ring"]], fill="#fff3c6", width=2)
    im = Image.alpha_composite(im, overlay).convert("RGB")
    im.save(OUT / (layer + "-review.png"))
print(json.dumps(out["stats"], indent=2))
print("Review files:", OUT)
