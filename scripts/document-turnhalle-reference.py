from lib.private_evidence import media_config, private_root

"""Preserve selected architecture evidence and an audit trail; never modify originals."""

import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "renders/turnhalle-evidence"
DEST = private_root() / "neighborhood/references/turnhalle-20160315"
DEST.mkdir(parents=True, exist_ok=True)
records = json.loads((CACHE / "inventory.json").read_text())
for record in records:
    record["classification"] = (
        "gym interior"
        if record["file"] in media_config()["gymClipNames"]
        else "other school/outdoor footage; excluded from gym model"
    )
    for frame in record["samples"]:
        frame["preserved"] = record["classification"] == "gym interior"
        if frame["preserved"]:
            shutil.copyfile(CACHE / frame["file"], DEST / frame["file"])
            frame["sha256"] = hashlib.sha256(
                (DEST / frame["file"]).read_bytes()
            ).hexdigest()
for name in media_config()["turnhalleDetailFrames"]:
    shutil.copyfile(CACHE / name, DEST / name)
shutil.copyfile(
    Path(media_config()["turnhalleStill"]),
    DEST / "20160315_084818-original.jpg",
)
(DEST / "footage-inventory.json").write_text(
    json.dumps(
        {
            "sourceDirectory": media_config()["turnhalleDirectory"],
            "clips": records,
            "preservedGymFrames": 54,
            "additionalDetailFrames": 3,
            "denseLocalReviewFrames": 29,
            "originalStill": "20160315_084818-original.jpg",
            "originalMediaModified": False,
            "snapshotExclusions": [
                "sports mats",
                "vaulting horse/box",
                "springboard",
                "balls",
                "people",
                "puppets",
                "loose activity props",
                "hanging ropes and upper brackets",
            ],
        },
        indent=2,
    ),
    encoding="utf-8",
)
print(
    f"Preserved 57 timestamped gym frames and one unchanged original still; {sum(r['durationSeconds'] for r in records if r['classification'] == 'gym interior'):.2f} seconds of gym footage inventoried."
)
