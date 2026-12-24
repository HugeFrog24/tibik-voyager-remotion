"""Register original mural photographs and blend source pixels; no generative fill.

The two high-resolution details do not cover every outer edge. The complete
2019 facade photograph supplies those areas and the measured panel boundary.
Run with scripts/neighborhood-requirements.txt in the geodata environment.
"""

import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, PngImagePlugin

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public/neighborhood/halle-oebisfelder"
OUTPUT_SIZE = (3900, 1800)  # Exactly 13:6, matching the 6.5 m × 3 m panel.
REGISTRATION_SIZE = (1300, 600)
PHOTO_QUAD = [[1356, 822], [2108, 833], [2102, 1167], [1351, 1163]]


def match(source, target):
    detector = cv2.SIFT_create(nfeatures=12000)
    a, da = detector.detectAndCompute(cv2.cvtColor(source, cv2.COLOR_BGR2GRAY), None)
    b, db = detector.detectAndCompute(cv2.cvtColor(target, cv2.COLOR_BGR2GRAY), None)
    pairs = cv2.BFMatcher().knnMatch(da, db, k=2)
    good = [m for m, n in pairs if m.distance < 0.72 * n.distance]
    if len(good) < 20:
        raise ValueError(f"Insufficient distinct matches: {len(good)}")
    source_points = np.float32([a[m.queryIdx].pt for m in good])
    target_points = np.float32([b[m.trainIdx].pt for m in good])
    transform, accepted = cv2.findHomography(
        source_points, target_points, cv2.RANSAC, 2.5, maxIters=10000, confidence=0.999
    )
    if transform is None or int(accepted.sum()) < 20:
        raise ValueError("Could not establish a reliable photographic registration")
    error = np.linalg.norm(
        cv2.perspectiveTransform(source_points[:, None], transform)[:, 0]
        - target_points,
        axis=1,
    )
    median = float(np.median(error[accepted[:, 0] > 0]))
    if median > 1.5:
        raise ValueError(f"Registration error too large: {median} pixels")
    return transform, {
        "matches": len(good),
        "inliers": int(accepted.sum()),
        "medianInlierErrorPixels": round(median, 4),
        "matrix": transform.tolist(),
    }


def warp(image, transform):
    pixels = cv2.warpPerspective(image, transform, OUTPUT_SIZE, flags=cv2.INTER_CUBIC)
    mask = cv2.warpPerspective(
        np.full(image.shape[:2], 255, np.uint8),
        transform,
        OUTPUT_SIZE,
        flags=cv2.INTER_NEAREST,
    )
    return pixels.astype(np.float32), mask


def main():
    cv2.setRNGSeed(20261222)
    cv2.setNumThreads(1)
    paths = {
        "left": ROOT / ".private/neighborhood/references/mural-left-detail.png",
        "right": ROOT / ".private/neighborhood/references/mural-right-detail.png",
        "completeReference": ROOT / ".private/neighborhood/north-facade-reference.jpg",
    }
    images = {name: cv2.imread(str(path)) for name, path in paths.items()}
    if any(image is None for image in images.values()):
        raise ValueError("One or more original photographs are missing")
    rw, rh = REGISTRATION_SIZE
    reference_transform = cv2.getPerspectiveTransform(
        np.float32(PHOTO_QUAD),
        np.float32([[0, 0], [rw - 1, 0], [rw - 1, rh - 1], [0, rh - 1]]),
    )
    reference_small = cv2.warpPerspective(
        images["completeReference"], reference_transform, REGISTRATION_SIZE
    )
    right_to_reference, right_stats = match(images["right"], reference_small)
    left_to_right, overlap_stats = match(images["left"], images["right"])
    ow, oh = OUTPUT_SIZE
    scale = np.diag([(ow - 1) / (rw - 1), (oh - 1) / (rh - 1), 1.0])
    right_transform = scale @ right_to_reference
    left_transform = right_transform @ left_to_right
    base, _ = warp(images["completeReference"], scale @ reference_transform)
    left, lm = warp(images["left"], left_transform)
    right, rm = warp(images["right"], right_transform)
    overlap = (lm > 0) & (rm > 0)
    if overlap.sum() < 5000:
        raise ValueError("Insufficient overlapping source pixels")

    # A bounded uniform channel correction equalizes exposures without repainting.
    left_offset = np.clip(np.median((right - left)[overlap], axis=0), -18, 18)
    left = np.clip(left + left_offset, 0, 255)
    weights = [
        np.minimum(cv2.distanceTransform(m, cv2.DIST_L2, 5) / 42, 1) for m in [lm, rm]
    ]
    total = weights[0] + weights[1]
    detail = (
        left * weights[0][:, :, None] + right * weights[1][:, :, None]
    ) / np.maximum(total[:, :, None], 1e-6)
    interior = total > 1.2
    base_offset = np.clip(np.median((detail - base)[interior], axis=0), -28, 28)
    base = np.clip(base + base_offset, 0, 255)
    alpha = np.minimum(total, 1)[:, :, None]
    result = np.clip(detail * alpha + base * (1 - alpha), 0, 255).astype(np.uint8)
    output = ASSETS / "mural-stitched.png"
    info = PngImagePlugin.PngInfo()
    info.add_text(
        "Description",
        "Der Lebensbaum: registered photographic composite for a 6.5 x 3 m panel; original source pixels, no generative fill.",
    )
    info.add_text(
        "Sources",
        "Two user-supplied mural details; complete facade photo by Catatine / Wikimedia Commons, CC BY-SA 4.0.",
    )
    Image.fromarray(cv2.cvtColor(result, cv2.COLOR_BGR2RGB)).save(
        output, pnginfo=info, compress_level=6
    )
    report = {
        "method": "SIFT / RANSAC homography, bounded exposure offsets, feather blend; original photographs only",
        "generativeEditingUsed": False,
        "output": output.name,
        "pixels": [ow, oh],
        "physicalSizeMeters": [6.5, 3.0],
        "completeReferenceQuadPixels": PHOTO_QUAD,
        "rightToCompleteReference": right_stats,
        "leftToRight": overlap_stats,
        "leftTransformOutputPixels": left_transform.tolist(),
        "rightTransformOutputPixels": right_transform.tolist(),
        "highResolutionCoverageFraction": round(float(((lm > 0) | (rm > 0)).mean()), 6),
        "leftExposureOffsetBGR": left_offset.tolist(),
        "completeReferenceExposureOffsetBGR": base_offset.tolist(),
        "sources": {
            str(path.relative_to(ASSETS)).replace("\\", "/"): hashlib.sha256(
                path.read_bytes()
            ).hexdigest()
            for path in paths.values()
        },
        "outputSha256": hashlib.sha256(output.read_bytes()).hexdigest(),
    }
    (ROOT / ".private/neighborhood/mural-stitch.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )
    print(
        json.dumps(
            {
                "output": str(output),
                "size": [ow, oh],
                "overlap": overlap_stats,
                "rightReferenceInliers": right_stats["inliers"],
                "detailCoverage": report["highResolutionCoverageFraction"],
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
