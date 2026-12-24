from lib.private_evidence import media_config

"""Read-only source footage inventory and timestamped architectural contact sheets.

Original media stays on the user's drive. Outputs are a research cache, not a
photogrammetric survey. Re-run safely to resume an interrupted extraction.
"""

import concurrent.futures
import json
from pathlib import Path

from lib.video_evidence import capture_frame, probe_video
from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(media_config()["turnhalleDirectory"])
OUT = ROOT / "renders/turnhalle-evidence"
OUT.mkdir(parents=True, exist_ok=True)


def inspect(path):
    result, stream, duration = probe_video(path)
    samples = []
    for index, fraction in enumerate((0.10, 0.50, 0.90)):
        seconds = round(duration * fraction, 3)
        target = OUT / f"{path.stem}-{index}-{seconds:.3f}.jpg"
        capture_frame(
            path,
            seconds,
            target,
            pixel_format="yuvj420p",
            replace_empty=True,
            silence_stdout=True,
        )
        samples.append({"seconds": seconds, "file": target.name})
    return {
        "file": path.name,
        "source": str(path),
        "bytes": path.stat().st_size,
        "durationSeconds": duration,
        "containerDurationSeconds": float(result["format"]["duration"]),
        "width": stream["width"],
        "height": stream["height"],
        "frameRate": stream["r_frame_rate"],
        "samples": samples,
    }


with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    records = list(
        pool.map(
            inspect,
            sorted(SOURCE.glob(media_config().get("turnhallePattern", "*.mp4"))),
        )
    )
(OUT / "inventory.json").write_text(json.dumps(records, indent=2), encoding="utf-8")
for page in range((len(records) + 4) // 5):
    sheet = Image.new("RGB", (1440, 5 * 300), "#f2eee6")
    draw = ImageDraw.Draw(sheet)
    for row, record in enumerate(records[page * 5 : (page + 1) * 5]):
        draw.text(
            (8, row * 300 + 5),
            f"{record['file']}  ({record['durationSeconds']:.2f} s)",
            fill="black",
        )
        for col, sample in enumerate(record["samples"]):
            thumb = ImageOps.contain(Image.open(OUT / sample["file"]), (476, 266))
            sheet.paste(thumb, (col * 480 + 2, row * 300 + 28))
            draw.text(
                (col * 480 + 8, row * 300 + 280),
                f"t={sample['seconds']:.3f}s",
                fill="#ac1313",
            )
    sheet.save(OUT / f"overview-{page + 1}.jpg", quality=92)
print(
    f"Inventoried {len(records)} clips / {sum(r['durationSeconds'] for r in records):.1f} seconds; {len(records) * 3} timestamped frames."
)
