"""Local research inputs and outputs, kept outside the published asset tree."""

import json
import os
from pathlib import Path


def private_root():
    return Path(
        os.environ.get(
            "PRIVATE_EVIDENCE_ROOT", Path(__file__).resolve().parents[2] / ".private"
        )
    )


def media_config():
    return json.loads((private_root() / "config/media.json").read_text())


def public_source_manifest(metadata, assets):
    """Publish credits/calibration, excluding private reference histories and files."""
    keys = [
        "retrievedAt",
        "boundsUTM32",
        "requests",
        "stateAttribution",
        "stateLicense",
        "osmAttribution",
        "osmLicense",
        "noStandardBuildingDimensionsUsed",
        "noStandardDimensionsUsed",
        "standardDimensionExceptions",
        "measurementPriority",
        "limitations",
        "zebraCrossingRefinement",
    ]
    result = {key: metadata[key] for key in keys if key in metadata}
    result["westGroundsReconstruction"] = {
        "sandAerialPolygons": metadata["westGroundsReconstruction"][
            "sandAerialPolygons"
        ]
    }
    result["westGroundsUserCorrections"] = {
        "southSandOffsetLocalXZ": metadata["westGroundsUserCorrections"][
            "southSandOffsetLocalXZ"
        ]
    }
    result["files"] = {
        name: info
        for name, info in metadata["files"].items()
        if (assets / name).is_file() and not name.startswith("references/")
    }
    return result
