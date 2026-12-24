from lib.private_evidence import private_root

"""Read-only classroom footage sampling; originals remain on the media drive."""

import concurrent.futures
import hashlib
import json
from pathlib import Path

from lib.video_evidence import capture_frame, probe_video
from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = private_root() / "neighborhood/references/classroom"
OUT.mkdir(parents=True, exist_ok=True)
SOURCES = json.loads((private_root() / "config/classroom-sources.json").read_text())


def inspect(source):
    filename, timestamps = source
    path = Path(filename)
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    _, video, duration = probe_video(path)
    samples = []
    for t in timestamps:
        if not (t < duration):
            raise ValueError("Source validation failed: t < duration")
        file = f"{path.stem}-{t:06.3f}s.jpg"
        target = OUT / file
        capture_frame(path, t, target)
        samples.append(
            {
                "seconds": t,
                "file": file,
                "sha256": hashlib.sha256(target.read_bytes()).hexdigest(),
            }
        )
    # Source integrity is checked after extraction too.
    if not (digest == hashlib.sha256(path.read_bytes()).hexdigest()):
        raise ValueError(
            "Source validation failed: digest == hashlib.sha256(path.read_bytes()).hexdigest()"
        )
    return {
        "source": filename,
        "file": path.name,
        "bytes": path.stat().st_size,
        "sha256": digest,
        "durationSeconds": duration,
        "width": video["width"],
        "height": video["height"],
        "frameRate": video["r_frame_rate"],
        "samples": samples,
        "audioReviewed": False,
    }


with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    clips = list(pool.map(inspect, SOURCES))
(OUT / "footage-inventory.json").write_text(
    json.dumps(
        {
            "method": "Video Understanding frame review, then FFmpeg timestamp samples. Geometry is interpreted; no camera calibration or photogrammetric survey.",
            "clips": clips,
        },
        indent=2,
    ),
    encoding="utf-8",
)
for index, clip in enumerate(clips):
    samples = clip["samples"]
    sheet = Image.new("RGB", (1280, ((len(samples) + 1) // 2) * 395), "#ece8df")
    draw = ImageDraw.Draw(sheet)
    for i, sample in enumerate(samples):
        im = Image.open(OUT / sample["file"])
        # Handheld 3GP is physically rolled; this is only an analysis thumbnail.
        if index == 4 and sample["seconds"] >= 3:
            im = im.transpose(Image.Transpose.ROTATE_270)
        thumb = ImageOps.contain(im, (630, 354))
        x, y = (i % 2) * 640, (i // 2) * 395
        sheet.paste(thumb, (x + (640 - thumb.width) // 2, y + 28))
        draw.text(
            (x + 8, y + 5), f"{clip['file']} / {sample['seconds']:.3f}s", fill="#292d2c"
        )
    sheet.save(OUT / f"contact-{index + 1}.jpg", quality=91)
print(
    f"Preserved {sum(len(c['samples']) for c in clips)} timestamped frames from {len(clips)} clips; source hashes verified unchanged."
)
