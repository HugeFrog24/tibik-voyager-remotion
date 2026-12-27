"""Read paired lossless frame pixels; keep raw masks and individually reviewable regions."""
import argparse
import json
from html import escape
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw


def coverage_mask(control, marked):
    a, b = control.astype(np.int16), marked.astype(np.int16)
    dominance = b[:, :, 0] - np.maximum(b[:, :, 1], b[:, :, 2])
    prior = a[:, :, 0] - np.maximum(a[:, :, 1], a[:, :, 2])
    return ((b[:, :, 0] >= 55) & (dominance >= 24) &
            (dominance - prior >= 18) & (np.abs(b - a).max(2) >= 16))


def regions(mask):
    count, _, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), 8)
    return [{"box": row[:4].tolist(), "pixels": int(row[4])}
            for row in stats[1:count]]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--directory", default="outputs/coverage-readback")
    args = parser.parse_args()
    root = Path(args.directory)
    plan = json.loads((root / "render.json").read_text())
    masks = root / "masks"
    crops = root / "regions"
    masks.mkdir(exist_ok=True)
    crops.mkdir(exist_ok=True)
    all_frames, findings = [], []
    for shot in plan["shots"]:
        peaks = {}
        for normal_frame in range(shot["first"], shot["last"] + 1, plan["stride"]):
            index = normal_frame // plan["stride"]
            name = f"{index:04d}.png"
            control = np.array(Image.open(root / "control" / name).convert("RGB"))
            marked = np.array(Image.open(root / "red" / name).convert("RGB"))
            assert control.shape == marked.shape == (640, 360, 3)
            mask = coverage_mask(control, marked)
            Image.fromarray(mask.astype(np.uint8) * 255).save(masks / name)
            components = regions(mask)
            all_frames.append({"frame": normal_frame, "seconds": normal_frame / 30,
                               "shot": shot["id"], "pixels": int(mask.sum()),
                               "components": components})
            # Screen zones preserve separate review targets even when distant
            # context joins a nearby patch into one large connected component.
            for y in range(4):
                for x in range(3):
                    x0, y0, x1, y1 = x * 120, y * 160, (x + 1) * 120, (y + 1) * 160
                    pixels = int(mask[y0:y1, x0:x1].sum())
                    key = (x, y)
                    if pixels:
                        previous = peaks.get(key)
                        if previous is None or pixels > previous["peakPixels"]:
                            peaks[key] = {"frame": normal_frame, "seconds": normal_frame / 30,
                                          "peakPixels": pixels, "box": [x0, y0, 120, 160],
                                          "samples": previous["samples"] + 1 if previous else 1}
                        else:
                            previous["samples"] += 1
        for (x, y), peak in sorted(peaks.items()):
            ident = f"{shot['id']}-{x}-{y}"
            index = peak["frame"] // plan["stride"]
            box = (x * 120, y * 160, (x + 1) * 120, (y + 1) * 160)
            pair = Image.new("RGB", (240, 182), "#16232b")
            draw = ImageDraw.Draw(pair)
            for i, mode in enumerate(["control", "red"]):
                pair.paste(Image.open(root / mode / f"{index:04d}.png").crop(box), (120 * i, 22))
            draw.text((3, 5), f"{ident} {peak['seconds']:.2f}s", fill="white")
            pair.save(crops / f"{ident}.png")
            findings.append({"id": ident, "shot": shot["id"], **peak,
                             "crop": f"regions/{ident}.png",
                             "controlFrame": f"control/{index:04d}.png",
                             "markedFrame": f"red/{index:04d}.png",
                             "judgment": "pending-manual-review"})
    for shot in plan["shots"]:
        rows = [f for f in findings if f["shot"] == shot["id"]]
        if not rows:
            continue
        sheet = Image.new("RGB", (720, 182 * ((len(rows) + 2) // 3)), "#16232b")
        for i, row in enumerate(rows):
            sheet.paste(Image.open(root / row["crop"]), ((i % 3) * 240, (i // 3) * 182))
        sheet.save(root / f"review-{shot['id']}.png")
    judgments_file = root / "judgments.json"
    judgments = json.loads(judgments_file.read_text()) if judgments_file.exists() else {}
    for row in findings:
        if row["id"] in judgments:
            row["judgment"] = judgments[row["id"]]
    report = {"dimensions": [360, 640], "sampleFps": plan["fps"], "framesRead": len(all_frames),
              "thresholds": {"minimumRed": 55, "redDominance": 24, "newDominance": 18, "minimumPixelDelta": 16},
              "framesWithMarkers": sum(r["pixels"] > 0 for r in all_frames),
              "regions": findings, "frames": all_frames,
              "limitations": plan["limitations"] + " All mask pixels, including single pixels, are retained. Screen-zone peaks group manual review; they are not distinct physical holes. Low-resolution/tone-mapped sampling can miss subpixel or very faint surfaces."}
    (root / "readbacks.json").write_text(json.dumps(report, indent=2))
    cards = []
    for row in findings:
        cards.append(f'<article><h3>{escape(row["id"])} · {row["seconds"]:.2f}s</h3>'
                     f'<img src="{row["crop"]}" width="480" alt="Control and red comparison">'
                     f'<p>{row["peakPixels"]} peak pixels; {row["samples"]} positive samples.</p>'
                     f'<p>{escape(json.dumps(row["judgment"], ensure_ascii=False))}</p>'
                     f'<a href="{row["controlFrame"]}">Whole control frame</a> · '
                     f'<a href="{row["markedFrame"]}">Whole marked frame</a></article>')
    (root / "review.html").write_text('<!doctype html><meta charset="utf-8"><title>Coverage readback review</title>'
                                     '<style>body{background:#15232b;color:#f5f2df;font:17px sans-serif;max-width:1100px;margin:2rem auto}a{color:#8ed8ff}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(450px,1fr));gap:1rem}article{padding:1rem;background:#253841}img{max-width:100%;height:auto}</style>'
                                     '<h1>Satellite coverage audit</h1><p>Control on the left; red-marked source imagery on the right. '
                                     'Screen zones are review groups, not counts of physical holes.</p>'
                                     f'<p>{escape(report["limitations"])}</p><p><a href="red.mp4">Red proxy movie</a> · '
                                     '<a href="control.mp4">Control proxy movie</a> · <a href="readbacks.json">Raw readbacks</a></p>'
                                     '<main>' + ''.join(cards) + '</main>', encoding="utf-8")
    print(json.dumps({key: report[key] for key in ["framesRead", "framesWithMarkers"]} | {"reviewRegions": len(findings)}))


if __name__ == "__main__":
    main()
