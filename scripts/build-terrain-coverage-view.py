"""Build the fresh audit report and an embedded, local-coordinate review map."""

import base64
import io
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "outputs/terrain-review"
SOURCE = ROOT / "public/neighborhood/halle-oebisfelder/orthophoto.jpg"
D = json.loads((OUT / "audit.json").read_text())
stats = D["stats"]
findings = [
    {"id": "F01", "x": 96.9, "z": 33.6, "title": "Three roots on the running loop", "priority": "Inspect first",
     "note": "T065/T066/T067 overlap the rendered south track surface. Review the interpreted perimeter planting against the track; these are root-center intersections, not overhead canopy overlap."},
    {"id": "F02", "x": -59.55, "z": -.68, "title": "Paving around two west-side tree roots", "priority": "Inspect first",
     "note": "T023 and T033 have strong crown evidence but roots land on custom paving. Check tree-pit cutouts and the paving footprint before relocating supported trees."},
    {"id": "F03", "x": 19.5, "z": -8, "title": "Four courtyard ground surfaces", "priority": "Material refinement",
     "note": "G03–G06 remain mostly aerial-backed (92–95% of open ground). Build source-fitted soil, lawn and paving patches; preserve every courtyard opening. Newly added courtyard trees are now matched."},
    {"id": "F04", "x": 12, "z": -33, "title": "North lawns and planting belt", "priority": "Material refinement",
     "note": "G01/G02 contain substantial aerial ground between existing paths and beds. A grass/soil pass would reduce baked shadows under the deterministic moving sun."},
    {"id": "F05", "x": 79, "z": 19, "title": "Sports grass and south planting", "priority": "Material refinement",
     "note": "The track, courts and new link are modeled; broad grass remains photographic. Prioritize a cutout lawn surface that respects the sports, jump and play boundaries."},
    {"id": "F06", "x": -40.5, "z": -1.5, "title": "Six west-campus crown candidates", "priority": "Evidence review",
     "note": "C012/C018/C019/C021/C022/C027 remain unmatched inside the campus. They are canopy peaks, not six verified missing trunks; inspect neighboring broad crowns before adding trees."},
    {"id": "F07", "x": 11.5, "z": 33.2, "title": "Sketch grove height mismatch", "priority": "Evidence review",
     "note": "Six user-sketch trees are about 6.4–7.1 m high while local DOM−DGM p95 is about 2.1–3.2 m. Check the intended current planting and source age; do not auto-delete them."},
    {"id": "F08", "x": 88, "z": -83, "title": "Context material coverage", "priority": "Context refinement",
     "note": f"{stats['texturedRoofParts']} source building parts retain aerial roof material. Most context lawns/roads also remain photographic; detailed facades do not imply modeled approaches or roof finishes."},
    {"id": "F09", "x": 109.37, "z": 35.158, "title": "Close perimeter-tree pair", "priority": "Evidence review",
     "note": "T055/T114 are 1.87 m apart. They come from the interpreted perimeter belt; check whether both are intended trunks or one touching crown group."},
    {"id": "F10", "x": 37.5, "z": 32, "title": "Play-area boundaries corrected", "priority": "Revised; review fit",
     "note": D["playRegistration"]["note"]},
    {"id": "F11", "x": -57.2, "z": -10.8, "title": "Two northwest tennis benches added", "priority": "Revised; review fit",
     "note": "Two timber benches form a northwest corner arrangement: west-edge bench faces east and north-edge bench faces south. The user later enlarged the table to an interpreted 3.70 x 2.05 m footprint. Count follows the user photo; dimensions and poses are interpreted."},
    {"id": "F12", "x": -23.7, "z": -1.6, "title": "Raised brick flower bed relocated", "priority": "Revised; review fit",
     "note": "A four-sided raised flower bed is fitted inside the user's revised grass pocket between the terrace and garden path, with no overlap of either footprint. Red brick, pale coping, dark soil and flowers match the north-west beds. Approximate 0.6 m height and fitted edges remain interpreted."},
    {"id": "F13", "x": 38.35, "z": 37.3, "title": "Marked play-area paving and crosses added", "priority": "Revised; review fit",
     "note": "A south return joins the existing gate approach and three north-south links join the frontage. Terrain-following gray slabs, muted brick edges and six pale intersection crosses share the Schulhof theme. The center 1.4 m link fits between the woodchips and hill skirt, as explicitly requested in the latest sketch."},
]
D["findings"] = findings


def compact(value):
    if isinstance(value, float):
        return round(value, 3)
    if isinstance(value, list):
        return [compact(v) for v in value]
    if isinstance(value, dict):
        return {k: compact(v) for k, v in value.items()}
    return value


def data_url(im, size, quality):
    im = im.copy()
    im.thumbnail(size, Image.Resampling.LANCZOS)
    b = io.BytesIO()
    im.save(b, "JPEG", quality=quality, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


im = Image.open(SOURCE).convert("RGB")
campus_bounds = [-72, -48, 122, 53]
campus = im.crop(tuple(round((v + 250) * 5) for v in campus_bounds))
images = {"full": data_url(im, (1200, 1200), 52),
          "campus": data_url(campus, (1200, 800), 72)}
fragment = (ROOT / "scripts/terrain-coverage-view.html").read_text(encoding="utf-8")
fragment = fragment.replace("__TERRAIN_DATA__", json.dumps(compact(D), separators=(",", ":")).replace("<", "\\u003c"))
fragment = fragment.replace("__TERRAIN_IMAGES__", json.dumps(images))
target = OUT / "terrain-coverage-review.html"
target.write_text(fragment, encoding="utf-8")
assert target.stat().st_size < 1_000_000, target.stat().st_size

# Source registration comparison: old bounds dashed, revised bounds solid.
bounds = [18, 22, 61, 44]
zoom = im.crop(tuple(round((v + 250) * 5) for v in bounds)).resize((1720, 880), Image.Resampling.LANCZOS)
draw = ImageDraw.Draw(zoom)
font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 23)
pt = lambda x, z: ((x - 18) * 40, (z - 22) * 40)
for box_bounds, color, label in ((D["playRegistration"]["woodchipBounds"], "#1cffff", "Woodchips: east edge +3.3 m"),
                                  (D["playRegistration"]["hillBounds"], "#fff676", "Hills: west edge +2.4 m")):
    x0, z0, x1, z1 = box_bounds
    draw.rectangle((*pt(x0, z0), *pt(x1, z1)), outline=color, width=4)
    draw.text(pt(x0, 36.3), label, fill=color, font=font, stroke_width=1, stroke_fill="#24302e")
for old_x, z0, z1, color in ((34.2, 27.8, 35.8, "#1cffff"), (36.8, 28.7, 35.3, "#fff676")):
    for z in range(round(z0 * 40), round(z1 * 40), 20):
        x, y = pt(old_x, z / 40)
        draw.line((x, y, x, y + 10), fill=color, width=2)
draw.line((*pt(37.5, 32), *pt(39.2, 32)), fill="#ffb347", width=5)
draw.text(pt(34.8, 32.4), "1.4 m paved link", fill="#ffb347", font=font, stroke_width=1, stroke_fill="#24302e")
for path in D["markedPlayPaths"]:
    points = [pt(x,z) for x,z in path["polygon"]]
    draw.line(points + [points[0]], fill="#80b6e0", width=3)
canvas = Image.new("RGB", (1720, 990), "#f6f3eb")
canvas.paste(zoom, (0, 55))
d = ImageDraw.Draw(canvas)
d.text((18, 12), "South play area | revised source registration | solid: current; dashed: previous | north up", fill="#24343a", font=font)
d.text((18, 948), "GeoBasis-DE / LVermGeo ST, dl-de/by-2-0 | interpreted edges; source pixels retained unchanged", fill="#24343a", font=font)
canvas.save(OUT / "south-play-registration.png")

report = ["# Terrain coverage and refinement review", "", f"Generated {D['createdAt']}. Local frame: +X east, +Z south; EPSG:25832 registration.", "",
          "The audit covers the full 500 × 500 m scene and separates the school enclosure from context. Every baseline ground cell already has DGM terrain geometry. Aerial-backed means the source image is still the ground material outside enumerated custom surface/structure footprints; it does not mean absent 3D terrain.", "",
          "## Current coverage", "", "| Scope | Open ground | Custom material / structure footprint | Aerial-backed ground | Aerial share |", "|---|---:|---:|---:|---:|"]
for name, key in (("School enclosure", "campus"), ("Full scene", "scene")):
    s = stats[key]
    report.append(f"| {name} | {s['openM2']:,.1f} m² | {s['customM2']:,.1f} m² | {s['aerialM2']:,.1f} m² | {s['aerialPercent']}% |")
report += ["", "The former 49% campus figure is a historical baseline, not a directly comparable measurement. This pass adds omitted ground patches, excludes paint-panel bounds and rasterizes at 0.2 m rather than 0.1 m. Regions below overlap; their areas must not be added together.", "",
           "## Refinement priorities", ""]
for f in findings:
    report += [f"### {f['id']} — {f['title']}", "", f"{f['priority']}. {f['note']}", ""]
report += ["## Canopy review", "", f"{stats['projectTrees']} rendered trees are compared with {stats['crownCandidates']} height-surface peaks across the 500 m crop. These are candidate crown groups, not a trunk census.", "",
           f"Recent additions now match {len(stats['resolvedOldCandidates'])} formerly unmatched baseline peaks, represented by 16 added trees because C004/C007 share one broad crown. Six unmatched peaks remain inside the school enclosure, plus two within 5 m of its boundary. Two deliberate-removal vicinities remain excluded.", "",
           "Rendered-tree statuses: " + "; ".join(f"{v} {k}" for k, v in stats["treeStatuses"].items()) + ".", "",
           "Eight weak-support flags comprise six user-sketch grove trees on campus and two OSM trees in the wider context. Unmatched context crowns are a scope/completeness inventory, not an instruction to plant hundreds of new trees. Low-color-confidence peaks are displayed separately.", "",
           "## Ground regions", "", "| ID | Region | Aerial-backed open ground | Share |", "|---|---|---:|---:|"]
for r in D["regions"]:
    report.append(f"| {r['id']} | {r['name']} | {r['aerialM2']:,.1f} m² | {r['aerialPercent']}% |")
report += ["", "## Changes made during review", "",
           "The user corrected two local play-area boundaries: the hill west edge moved from X 36.8 to 39.2 m; the woodchip east edge moved from X 34.2 to 37.5 m. The 1.7 m separation now contains the latest explicitly requested 1.4 m paving link. Three north-south links, a south return and six pale cross motifs share the Schulhof palette and follow DGM triangles. The timber S, crest anchors, tunnel and east hill edge remain registered. Two photo-confirmed benches were added at the northwest table-tennis platform; their exact pose is interpreted. The raised brick flower bed was fitted back into the revised grass pocket between the terrace and garden path, clear of their footprints.", "",
           "All other flags remain review suggestions. The original source scene, orthophoto, DOM and DGM files were checked byte-for-byte unchanged during audit generation.", "",
           "## Method and limits", ""]
report += ["- " + s for s in D["limitations"]]
report += ["", "## Outputs and reproduction", "",
           "Figures: campus-coverage.png, scene-coverage.png, campus-trees.png, scene-trees.png, south-play-registration.png. Raw inventory: audit.json, coverage-regions.csv, project-trees.csv, crown-candidates.csv, root-overlaps.csv, close-root-pairs.csv. Interactive map: terrain-coverage-review.html.", "",
           "Run `node scripts/export-perimeter-audit.mjs`, then `renders/geo-venv/Scripts/python.exe scripts/audit-terrain-coverage.py`, then `renders/geo-venv/Scripts/python.exe scripts/build-terrain-coverage-view.py`. The historical audit is optional and is never overwritten.", "",
           "Source imagery/height/buildings: © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0. School enclosure/context tree registrations: © OpenStreetMap contributors, ODbL. Original capture dates are not established.", "",
           "Source SHA-256 at generation:", "", "```json", json.dumps(D["sourcesSha256"], indent=2), "```", ""]
(OUT / "terrain-coverage-report.md").write_text("\n".join(report), encoding="utf-8")
(OUT / "findings.json").write_text(json.dumps(findings, indent=2), encoding="utf-8")
print(json.dumps({"mapBytes": target.stat().st_size, "report": str(OUT / 'terrain-coverage-report.md')}))
