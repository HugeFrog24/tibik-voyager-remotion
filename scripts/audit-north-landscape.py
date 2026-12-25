"""Reproducible DOP20/DOM/DGM registration review. Run export-perimeter-audit.mjs first.

Requires Pillow, numpy, rasterio, shapely in the project's GIS environment.
Outputs stay in ignored outputs/. Google pixels are neither fetched nor embedded.
"""
import hashlib
import json
import math
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
A = ROOT / "public/neighborhood/halle-oebisfelder"
OUT = ROOT / "outputs/zerbster-landscape-review"
OUT.mkdir(parents=True, exist_ok=True)
P = json.loads((ROOT / "renders/perimeter-project-snapshot.json").read_text())
N = P["northLandscape"]
S = json.loads((A / "scene.json").read_text())
FONT = ImageFont.load_default(size=17)
SMALL = ImageFont.load_default(size=13)
SOURCE = Image.open(A / "orthophoto.jpg").convert("RGB")


def polygon(points):
    return Polygon(points).buffer(0)


def union(items):
    return unary_union([polygon(p) for p in items])


lawns = union(p["polygon"] for p in N["lawns"])
campus = polygon(P["ring"])
old_hard = union(p["polygon"] for p in P["surfaces"]
                 if p["kind"] in ("surface", "sports", "sand", "soil", "structure"))
old_lawn = union(p["polygon"] for p in P["surfaces"]
                 if p["kind"] == "lawn" and not p["id"].startswith("north landscape "))
roofs = union([[b["roofs"][i+j], b["roofs"][i+j+2]] for j in (0, 3, 6)]
              for b in S["buildings"] for i in range(0, len(b["roofs"]), 9))
roof_guard = roofs.buffer(.7)
overlap = lawns.intersection(old_hard.union(roofs).union(old_lawn)).area
assert overlap < 1e-5, f"New lawn overlaps retained hard/play/soil/roof geometry: {overlap}m2"

with rasterio.open(A / "sources/dom1.tif") as f:
    dom = f.read(1)
with rasterio.open(A / "sources/dgm1.tif") as f:
    dgm = f.read(1)
chm = dom-dgm
rgb = np.asarray(SOURCE.resize((500, 500), Image.Resampling.BOX)).astype(float)
source_cells = []
for r in range(103, 207):
    for c in range(225, 443):
        x, z = c-249.5, r-249.5
        red, green, blue = rgb[r, c]
        if chm[r, c] > 3 and green > red*.97 and green > blue*1.05 and not roof_guard.contains(Point(x, z)):
            source_cells.append((x, z))
old_trees = [t for t in P["trees"] if t["group"] != "Zerbster DOP20/DOM canopy registrations"]


def canopy_support(trees):
    return sum(any(math.hypot(x-t["position"][0], z-t["position"][2]) <= t["crownRadius"]
                   for t in trees) for x, z in source_cells)


measured = [t for t in N["trees"] if not t["registration"].get("interpretedHeight")]
height_errors = [abs(float(chm[int(t["position"][2]+250), int(t["position"][0]+250)])-t["height"])
                 for t in measured]
pixel_errors = [math.hypot((t["position"][0]+250)*5-t["registration"]["pixel"][0],
                           (t["position"][2]+250)*5-t["registration"]["pixel"][1]) for t in N["trees"]]
before = canopy_support(old_trees)
after = canopy_support(old_trees+N["trees"])
stats = {
    "newTrees": len(N["trees"]), "newShrubs": len(N["shrubs"]),
    "sourceHeightCells": len(measured),
    "apexRegistrations": sum(not t["registration"].get("infill") for t in measured),
    "densifyingCanopyCells": sum(bool(t["registration"].get("infill")) for t in measured), "borrowedSaplingHeights": len(N["trees"])-len(measured),
    "newLawnM2": round(lawns.area, 2),
    "campusNewLawnM2": round(lawns.intersection(campus).difference(old_lawn).area, 2),
    "contextNewLawnM2": round(lawns.difference(campus).difference(old_lawn).area, 2),
    "retainedSurfaceOverlapM2": round(overlap, 8),
    "sourceCanopyCellsM2": len(source_cells),
    "canopyEnvelopeSupportBeforePercent": round(100*before/len(source_cells), 2),
    "canopyEnvelopeSupportAfterPercent": round(100*after/len(source_cells), 2),
    "maxSourceHeightCellRoundingM": round(max(height_errors), 4),
    "maxTraceRoundTripPixels": max(pixel_errors),
    "newRoundCoverCandidates": P["campusCovers"],
    "unchangedSourceSha256": {name: hashlib.sha256((A/name).read_bytes()).hexdigest()
                             for name in ("scene.json", "orthophoto.jpg", "sources/dom1.tif", "sources/dgm1.tif")},
}


def draw_geometries(draw, geom, xy, fill=None, outline=None, width=1):
    if geom.is_empty:
        return
    if geom.geom_type == "Polygon":
        points = [xy(x, z) for x, z in geom.exterior.coords]
        if fill:
            draw.polygon(points, fill=fill)
        if outline:
            draw.line(points, fill=outline, width=width)
        for hole in geom.interiors:
            draw.line([xy(x, z) for x, z in hole.coords], fill=outline or (250,250,250,255), width=width)
    elif hasattr(geom, "geoms"):
        for g in geom.geoms:
            draw_geometries(draw, g, xy, fill, outline, width)


def panel(bounds, overlay, title):
    x0,z0,x1,z1 = bounds
    px = tuple(round((q+250)*5) for q in bounds)
    image = SOURCE.crop(px).convert("RGBA")
    xy = lambda x,z: ((x-x0)*5, (z-z0)*5)
    if overlay:
        layer = Image.new("RGBA", image.size)
        d = ImageDraw.Draw(layer)
        draw_geometries(d, lawns.intersection(box(*bounds)), xy, (100,220,85,58), (150,255,90,210))
        for t in N["trees"]:
            x,_,z = t["position"]
            if x0 <= x <= x1 and z0 <= z <= z1:
                u,v=xy(x,z);rad=t["crownRadius"]*5
                d.ellipse((u-rad,v-rad,u+rad,v+rad), outline=(255,209,55,230), width=2)
                d.ellipse((u-2,v-2,u+2,v+2), fill=(255,240,100,255))
                d.text((u+2,v+2),t["registration"]["id"],font=SMALL,fill="white",stroke_width=1,stroke_fill="black")
        for i,p in enumerate(P["campusCovers"],1):
            u,v=xy(*p["center"]);d.ellipse((u-5,v-5,u+5,v+5),outline="cyan",width=2)
            d.text((u+6,v-8),f"M{i}",fill="cyan",font=FONT,stroke_width=1,stroke_fill="black")
        image=Image.alpha_composite(image,layer)
    result=Image.new("RGB",(image.width,image.height+42),"#17232b")
    result.paste(image.convert("RGB"),(0,42));ImageDraw.Draw(result).text((12,10),title,fill="white",font=FONT)
    return result


north=(-30,-150,198,-39)
grounds=(-67,-43,116,47)
panels=[panel(north,False,"DOP20 source · north up · 0.20m/pixel"),panel(north,True,"Registered additions · yellow canopy envelopes · green lawns"),
        panel(grounds,False,"DOP20 source · school and sports grounds"),panel(grounds,True,"Campus additions · cyan M1-M3: interpreted round covers")]
width=max(p.width for p in panels); top=max(p.height for p in panels[:2]);bottom=max(p.height for p in panels[2:])
sheet=Image.new("RGB",(width*2+30,top+bottom+120),"#17232b")
for p,(x,y) in zip(panels,[(0,0),(width+30,0),(0,top+20),(width+30,top+20)],strict=True):sheet.paste(p,(x,y))
d=ImageDraw.Draw(sheet)
d.text((12,top+bottom+35),"© GeoBasis-DE / LVermGeo ST · dl-de/by-2-0 · pixel-to-model trace review; canopy centres are not surveyed trunks.",font=FONT,fill="white")
d.text((12,top+bottom+65),"Envelope support is a 1m DOM-DGM mask comparison, not visible-leaf coverage or an independent positional survey.",font=FONT,fill="white")
sheet.save(OUT/"registration-overview.png")

# Source close-ups deliberately retain native pixels: enlargement adds no detail.
cards=Image.new("RGB",(1500,560),"#17232b");d=ImageDraw.Draw(cards)
for i,p in enumerate(P["campusCovers"]):
    x,z=p["center"];bounds=[x-6,z-6,x+6,z+6]
    px=tuple(round((q+250)*5) for q in bounds)
    crop=SOURCE.crop(px).resize((480,480),Image.Resampling.NEAREST)
    dc=ImageDraw.Draw(crop);dc.ellipse((228,228,252,252),outline="cyan",width=2)
    dc.ellipse((192,192,288,288),outline="orange",width=2)
    cards.paste(crop,(i*500,35));d.text((i*500+5,7),f"M{i+1} {x:.1f}, {z:.1f}m",font=FONT,fill="white")
d.text((5,529),"Low-contrast DOP20 crops; round lids corroborated in navigated Google satellite. Orange = +/-1.2m interpretation allowance.",font=FONT,fill="white")
cards.save(OUT/"cover-source-closeups.png")

ledger=[
    ("NW",[-67,-43,0,4],"North entrance/service, Aula terrace, west woodland; shaded portions unresolved"),
    ("W",[-67,4,0,47],"Tennis platform, play pads, west yard paths; existing cover retained"),
    ("N",[0,-43,49,-22],"Entrance stairs/sidewalk and gardens; new M1 east of stairs"),
    ("C",[0,-22,49,25],"All four courtyards and roofs; no confident additional lid identified"),
    ("S",[0,25,61,47],"South apron/play/garden strips; deep tree shadows unresolved"),
    ("NE",[49,-43,116,-8],"North track curve, perimeter and basketball apron"),
    ("E",[49,-8,116,20],"Gym approach, gravel court, tennis platform; existing gravel cover retained"),
    ("SE",[49,20,116,47],"Track southwest bend and south perimeter; new M2/M3 pair"),
]
for label,bounds,note in ledger:
    crop=panel(bounds,True,label+" · "+note[:90]);crop.save(OUT/("sweep-"+label+".png"))
stats["inspectionLedger"]=[dict(id=a,bounds=b,note=c) for a,b,c in ledger]
stats["limitations"]=[
    "DOP20 is 20cm/pixel; DOM/DGM is 1m. Canopy positions are source apex registrations, not surveyed trunks. Species and radii are interpreted.",
    "Trace roundtrip is an arithmetic consistency check, not independent evidence of as-built accuracy. Source canopy support uses envelope disks, not actual rendered leaf pixels.",
    "Dense shrub distribution is synthesized within traced belts. Five row-tree heights borrow 3.2m; mixed-date/weak DOM returns do not support individual measurements.",
    "New round covers are medium-confidence satellite interpretations. Exact size/type and drain connectivity are unverified; ±1.2m positions. Deep shade/occluded ground prevents an exhaustive cover census.",
    "Google satellite was navigated for corroboration only; no Google imagery is embedded. The source crops retain native DOP20 resolution despite enlargement.",
]
(OUT/"alignment.json").write_text(json.dumps(stats,indent=2),encoding="utf-8")
report=f"""# Northern landscape and campus review

Added **{stats['newTrees']} trees**, **{stats['newShrubs']} shrubs**, and **{stats['campusNewLawnM2']:,.1f}m²** of campus lawn infill plus **{stats['contextNewLawnM2']:,.1f}m²** of northern context lawn. The broad lawn behind Zerbster Str. 1–23 stays open; dense planting follows the visible canopy belts.

## Reviewable evidence

- [Source and registration overlay](registration-overview.png): north-up DOP20 beside identical-scale registered footprints.
- [Cover source close-ups](cover-source-closeups.png): native source pixels with interpreted centres and uncertainty rings.
- Eight `sweep-*.png` sectors cover the school grounds, four courtyards and perimeter. See the inspection ledger in [alignment.json](alignment.json).
- Rendered inspection views: [north overview](north-overview.png), [north map](north-map.png), [campus map](campus-map.png), [track covers](track-covers.png), [north cover](north-cover.png).

## Measured checks

| Check | Result |
|---|---:|
| New lawn overlap with retained paving, sport, play, soil and roof footprints | {overlap:.8f}m² |
| Source canopy cells within tree-envelope disks, before → after | {stats['canopyEnvelopeSupportBeforePercent']}% → {stats['canopyEnvelopeSupportAfterPercent']}% |
| New trees tied to source DOM–DGM height cells | {len(measured)} |
| Borrowed small-tree heights | {stats['borrowedSaplingHeights']} |
| Largest source height-cell rounding | {stats['maxSourceHeightCellRoundingM']:.4f}m |
| Pixel/coordinate trace roundtrip | {stats['maxTraceRoundTripPixels']:.6f}px |

The last check proves coordinate conversion consistency only. The overlay and source-height samples supply the source correlation. Envelope coverage is not visible-leaf coverage or a verified tree census.

Three interpreted round covers were added: M1 on the north sidewalk east of the stairs; M2/M3 diagonally beside the southwest track bend. The previous entrance, west-yard and gravel-field covers remain. Satellite positions have a +/-1.2m interpretation allowance; exact types and drainage connections are unverified. Shadowed areas remain unresolved.

Original scene, DOP20, DOM1 and DGM1 SHA-256 values are retained in `alignment.json`. Original west-lawn triangles and all 165 earlier composition defaults are also checked separately by regression tests.

Reproduce: `node scripts/export-perimeter-audit.mjs`, then run `scripts/audit-north-landscape.py` in the GIS environment. Google satellite was inspected through the browser; it is not embedded in this report.

© GeoBasis-DE / LVermGeo ST · dl-de/by-2-0.
"""
(OUT/"review.md").write_text(report,encoding="utf-8")
print(json.dumps({k:v for k,v in stats.items() if k not in ("newRoundCoverCandidates","inspectionLedger","limitations","unchangedSourceSha256")}))
