from lib.private_evidence import private_root

"""Embed the read-only review data and unchanged aerial crop in the conversation map."""

import base64
import io
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
A = private_root() / "neighborhood/references/perimeter-audit"
V = ROOT / "outputs/perimeter-review"
V.mkdir(parents=True, exist_ok=True)
r = json.loads((A / "audit.json").read_text())
im = Image.open(A / "source.jpg")
im.thumbnail((1500, 1000))
b = io.BytesIO()
im.save(b, "JPEG", quality=82)
fallback = Image.open(A / "coverage-labelled.png")
fallback.thumbnail((1400, 1000))
fb = io.BytesIO()
fallback.convert("RGB").save(fb, "JPEG", quality=82)
fragment = (ROOT / "scripts/perimeter-audit-view.html").read_text(encoding="utf-8")
fragment = fragment.replace(
    "__AUDIT_DATA__", json.dumps(r, separators=(",", ":")).replace("<", "\\u003c")
).replace(
    "__AUDIT_IMAGE__",
    json.dumps("data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()),
)
fragment = fragment.replace(
    "__AUDIT_FALLBACK__",
    json.dumps("data:image/jpeg;base64," + base64.b64encode(fb.getvalue()).decode()),
)
target = V / "school-perimeter-review.html"
target.write_text(fragment, encoding="utf-8")
if not (target.stat().st_size < 1000000):
    raise ValueError("Source validation failed: target.stat().st_size < 1000000")
print("Inline view:", target, "bytes", target.stat().st_size)
# Labelled standalone figures with permanent legend and scale for file review.
font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 20)
small = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 16)
for layer in ["coverage", "trees"]:
    src = Image.open(A / (layer + "-review.png")).convert("RGB")
    canvas = Image.new("RGB", (src.width, src.height + 135), "#f1eee5")
    canvas.paste(src, (0, 65))
    d = ImageDraw.Draw(canvas)
    d.text(
        (24, 12),
        "School perimeter audit — "
        + (
            "imagery-backed ground"
            if layer == "coverage"
            else "tree inventory and mismatch candidates"
        ),
        font=font,
        fill="#18262b",
    )
    if layer == "coverage":
        for g in r["regions"]:
            x, z = g["anchor"]
            px = (x - r["extent"][0]) * 10
            py = 65 + (z - r["extent"][1]) * 10
            text = g["id"]
            bb = d.textbbox((px, py), text, font=small)
            d.rectangle((bb[0] - 4, bb[1] - 3, bb[2] + 4, bb[3] + 3), fill="#27313b")
            d.text((px, py), text, font=small, fill="white")
        for f in r.get("roofTextureFlags", []):
            x0, z0, x1, z1 = f["bounds"]
            bb = (
                (x0 - r["extent"][0]) * 10,
                65 + (z0 - r["extent"][1]) * 10,
                (x1 - r["extent"][0]) * 10,
                65 + (z1 - r["extent"][1]) * 10,
            )
            d.rectangle(bb, outline="#f4ae35", width=3)
            d.text(
                (bb[2] + 4, bb[1]),
                f["id"],
                font=small,
                fill="#ffdc89",
                stroke_width=2,
                stroke_fill="#27313b",
            )
        legend = "Magenta: aerial-only ground baseline (~49% of open ground). Numbered zones: see coverage-regions.csv. Not every shaded lawn is an error."
    else:
        legend = "Cyan rings: candidate omissions · orange: offset review · purple: unresolved belt density · red crosses: tall-tree support conflict · green: crown supported"
    d.text((24, src.height + 83), legend, font=small, fill="#18262b")
    d.text(
        (24, src.height + 108),
        "North up · source crop 194 × 101 m · © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0 · OSM enclosure, ODbL · no scene changes",
        font=small,
        fill="#18262b",
    )
    canvas.save(A / (layer + "-labelled.png"))
missing = [c for c in r["crowns"] if c["status"] == "candidate missing crown"]
lines = [
    "# School perimeter audit",
    "",
    "Read-only review of the unchanged DOP20 aerial against current layout footprints and all currently rendered tree sources. Google Maps satellite views were also visually checked across east/south and west/north; no Google imagery is embedded.",
    "",
    "## Findings",
    "",
    "- About **5,828 m² / 49% of open ground** inside the school enclosure still uses the aerial baseline. This includes lawns deliberately left as a baseline, not just missing fixtures. Roof projections are excluded. This is a geometric ground-footprint audit, not a ray-traced visibility result.",
    "- **99 rendered project trees** intersect the campus plus a 5 m review context; **57 independent canopy candidates/groups** were found in the retained DOM/DOP. These are different kinds of counts and must not be subtracted as a tree deficit.",
    "- **25 candidate crown omissions** (18 inside the enclosure and 7 in the 5 m boundary context), **15 possible center offsets**, **63 unresolved belt/density placements**, **6 tall-tree support conflicts**, **15 close crown-supported placements**. Two candidate crowns lie near the explicit user-removed swing-tree location and are excluded from omission flags.",
    "- The six support conflicts are the sketch-guided bench-grove trees. Their 6.4–7.1 m model heights are not supported by the retained local DOM (p95 about 2.1–3.2 m). Low greenery is visible in the photograph; this does not prove that no plants exist.",
    "- The perimeter candidates were originally generated along boundary rows at regular intervals with local height support; they were not individual image-registered trunks. Dense-belt flags are requests to review spacing/count, not proof of extra trees.",
    "- The clearest omission regions are north/north-east planting, the three tree-bearing courtyards, western internal lawn/garden crowns and the internal eastern sports-field row.",
    "- Source context building DEST_DESTLIKA0000SG4F still has an aerial-textured roof material; check whether it remains visible under the adjoining hall roof. The small white angular sports-path fixture remains unidentified/unmodeled.",
    "",
    "## Ground review zones",
    "",
    "| ID | Region | Aerial-backed area in zone (m²) | Review |",
    "|---|---|---:|---|",
]
for g in r["regions"]:
    lines.append(f"| {g['id']} | {g['label']} | {g['aerialAreaM2']} | {g['note']} |")
lines += [
    "",
    "Zones overlap; their areas must not be summed.",
    "",
    "## Candidate crown omissions",
    "",
    "| ID | Local X/Z (m) | Height apex (m) | Scope |",
    "|---|---|---:|---|",
]
for c in missing:
    lines.append(f"| {c['id']} | {c['x']}, {c['z']} | {c['height']} | {c['zone']} |")
lines += [
    "",
    "## Method and limits",
    "",
    "- Exported the current scene filters: OSM, west image registration, perimeter belt, six grove trees and apron tree. Shrubs are not counted as trees. Intentionally removed swing trees and gate-clearance exclusions remain unchanged.",
    "- Compared actual layout polygon footprints plus conservative stair/terrace box projections with the source aerial at 0.1 m rasterization. Sub-decimetre joints are ignored; imagery precision remains 0.2 m. Small fixtures can overlie highlighted ground.",
    "- Independent crown candidates use 1 m DOM minus DGM, roof masking, Gaussian-smoothed local maxima above 4 m, support-area checks and 4 m non-maximum spacing. This can merge real trees, split multi-apex trees, miss young/low trees, and cannot locate exact trunks.",
    "- Global one-to-one matching uses a 5 m maximum center distance. Over 2.5 m is a placement-review flag, not a measured trunk error. Unmatched project trees with height support remain unresolved dense-belt placements. Weak support uses local 95th-percentile height under 3.5 m.",
    "- DOP/DOM acquisition dates are unconfirmed and may differ. Manifest retrieval/copyright year is not a flight date. Shading, leaf state and occlusion prevent definitive absence claims.",
    "- Orthophoto SHA-256: `" + r["sources"]["orthophotoSha256"] + "`.",
    "- Generated with `export-perimeter-audit.mjs`, `audit-school-perimeter.py`, and `build-perimeter-audit-view.py`. No project tree, geometry, gate or source survey asset was moved or changed.",
    "",
    "Full inventories: `.private/neighborhood/references/perimeter-audit/project-trees.csv`, `aerial-crown-candidates.csv`, `coverage-regions.csv`, and `audit.json`.",
]
(ROOT / "SCHOOL_PERIMETER_AUDIT.md").write_text(
    "\n".join(lines) + "\n", encoding="utf-8"
)
print("Wrote labelled figures and audit report.")
