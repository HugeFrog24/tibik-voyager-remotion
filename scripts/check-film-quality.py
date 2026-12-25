"""Offline screening of every exported frame and the continuous soundtrack.

Optional analysis dependencies: numpy and opencv-python-headless. This flags
candidates for visual review; it is not a proof that no perceptual flicker exists.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

import numpy as np


def command(args):
    return subprocess.run(args, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout


def align_to(current, neighbour):
    import cv2
    g = lambda a: cv2.cvtColor(a, cv2.COLOR_RGB2GRAY)
    flow = cv2.calcOpticalFlowFarneback(g(current), g(neighbour), None, .5, 4, 21, 4, 7, 1.5, 0)
    y, x = np.indices(current.shape[:2], dtype=np.float32)
    maps = (x + flow[..., 0], y + flow[..., 1])
    valid = (maps[0] >= 2) & (maps[0] < current.shape[1]-2) & (maps[1] >= 2) & (maps[1] < current.shape[0]-2)
    reverse = cv2.calcOpticalFlowFarneback(g(neighbour), g(current), None, .5, 4, 21, 4, 7, 1.5, 0)
    roundtrip = flow + cv2.remap(reverse, *maps, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    valid &= np.linalg.norm(roundtrip, axis=2) < .75
    warped = cv2.remap(neighbour, *maps, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return warped.astype(np.float32), valid, flow


def triplet_metrics(before, current, after):
    import cv2
    prev, va, flow = align_to(current, before)
    nxt, vb, _ = align_to(current, after)
    # Only trust pixels on which the two independently warped neighbours agree.
    # Round-trip checks above compare the SAME frame pair in both directions;
    # past/future flows need not cancel during an accelerating camera dive.
    valid = va & vb & (np.max(np.abs(prev-nxt), axis=2) < 24)
    residual = current.astype(np.float32) - (prev+nxt)/2
    error = np.max(np.abs(residual), axis=2)
    # Subpixel registration uncertainty produces large residuals on a moving
    # high-contrast edge. Retain the raw metric, but separate it from interior
    # flashes by allowing 0.75 analysis-pixel of local RGB gradient error.
    gradients = []
    for channel in range(3):
        plane = current[..., channel].astype(np.float32)
        gx = cv2.Sobel(plane, cv2.CV_32F, 1, 0, ksize=3) / 8
        gy = cv2.Sobel(plane, cv2.CV_32F, 0, 1, ksize=3) / 8
        gradients.append(np.hypot(gx, gy))
    adjusted = np.maximum(0, error - .75*np.max(gradients, axis=0))
    if not valid.any():
        return {"validFraction": 0., "flashFraction": 0., "signedMean": 0., "largestFlashBlob": 0, "motion": 0., "flag": True}
    flashes = valid & (adjusted > 24)
    count, _, stats, _ = cv2.connectedComponentsWithStats(flashes.astype(np.uint8), 8)
    blob = int(stats[1:, cv2.CC_STAT_AREA].max()) if count > 1 else 0
    blob_box = stats[1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA])), :4].astype(int).tolist() if count > 1 else None
    raw_fraction = float((valid & (error > 12)).sum()/valid.sum())
    fraction = float((valid & (adjusted > 12)).sum()/valid.sum())
    signed = float(residual[valid].mean())
    gray = cv2.cvtColor(current, cv2.COLOR_RGB2GRAY)
    textured = cv2.Laplacian(gray, cv2.CV_32F).__abs__() > 5
    speed = np.linalg.norm(flow, axis=2)
    motion = float(np.median(speed[textured])) if textured.any() else 0.
    return {"validFraction": float(valid.mean()), "flashFraction": fraction, "rawEdgeResidualFraction": raw_fraction,
            "signedMean": signed, "largestFlashBlob": blob, "largestFlashBox": blob_box, "motion": motion,
            "flag": bool(valid.mean() < .6 or abs(signed) > 2.0 or fraction > .015 or blob > 80)}


def inspect_video(video, cuts, width=270, height=480):
    info = json.loads(command(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_streams", "-show_frames", "-show_entries",
        "stream=width,height,r_frame_rate,nb_frames:frame=best_effort_timestamp_time", "-of", "json", str(video)]))
    n, d = map(float, info["streams"][0]["r_frame_rate"].split("/")); fps = n/d
    pts = np.array([float(f["best_effort_timestamp_time"]) for f in info["frames"]])
    raw = command(["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"scale={width}:{height}", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"])
    frames = np.frombuffer(raw, np.uint8).reshape((-1, height, width, 3))
    metrics = []
    for i in range(1, len(frames)-1):
        if i in cuts or i+1 in cuts: continue
        metrics.append({"frame": i, **triplet_metrics(frames[i-1], frames[i], frames[i+1])})
    # Native-resolution decoded-frame checksums detect duplicated frames, independent of flow.
    md5 = command(["ffmpeg", "-v", "error", "-i", str(video), "-map", "0:v:0", "-f", "framemd5", "-"]).decode()
    hashes = [line.split(",")[-1].strip() for line in md5.splitlines() if not line.startswith("#") and line.strip()]
    duplicate = [i for i in range(1, len(hashes)) if hashes[i] == hashes[i-1]]
    motion_spikes = []
    for i, row in enumerate(metrics):
        nearby = [r["motion"] for r in metrics[max(0, i-10):i+11] if abs(r["frame"]-row["frame"]) <= 10]
        median = float(np.median(nearby))
        if row["motion"] > max(3.0, median * 3.0): motion_spikes.append(row["frame"])
    return {"stream": info["streams"][0], "decodedFrames": len(frames), "nativeFrameHashes": len(hashes),
        "maxPtsErrorSeconds": float(np.max(np.abs(np.diff(pts) - 1/fps))),
        "duplicateFrames": duplicate, "excludedCuts": cuts, "analysisSize": [width, height],
        "flickerCandidates": [r for r in metrics if r["flag"]], "motionSpikeCandidates": motion_spikes,
        "worstFrames": sorted(metrics, key=lambda r: r["flashFraction"], reverse=True)[:12], "frames": metrics}


def decode_audio(file, filters=None):
    args = ["ffmpeg", "-v", "error", "-i", str(file)]
    if filters: args += ["-af", filters]
    return np.frombuffer(command(args + ["-vn", "-ac", "2", "-ar", "48000", "-f", "f32le", "-"]), np.float32).reshape((-1, 2))


def inspect_audio(video, source, duration, gain=.32, fade_in=.5, fade_out=.5, joins=(6, 12)):
    actual = decode_audio(video)[:round(duration*48000)]
    expected = decode_audio(source, f"atrim=duration={duration},asetpts=PTS-STARTPTS,volume={gain},afade=t=in:st=0:d={fade_in},afade=t=out:st={duration-fade_out}:d={fade_out}")[:len(actual)]
    count = min(len(actual), len(expected)); actual, expected = actual[:count], expected[:count]
    rms = np.sqrt(np.mean(actual[:count//480*480].reshape((-1, 480, 2))**2, axis=(1, 2)))
    interior = rms[round((fade_in+.1)*100):round((duration-fade_out-.1)*100)]
    signal = np.mean(expected.astype(np.float64)**2)
    mse = np.mean((actual.astype(np.float64)-expected)**2)
    results = []
    for time in joins:
        k = round(time*48000)
        local = actual[k-2400:k+2400]
        results.append({"seconds": time, "sampleJump": float(np.max(np.abs(actual[k]-actual[k-1]))),
                        "localMaxSampleStep": float(np.max(np.abs(np.diff(local, axis=0)))),
                        "rmsBefore": float(np.sqrt(np.mean(actual[k-480:k]**2))),
                        "rmsAfter": float(np.sqrt(np.mean(actual[k:k+480]**2)))})
    return {"samples": count, "seconds": count/48000, "peak": float(np.max(np.abs(actual))),
        "interiorMin10msRms": float(interior.min()), "interiorSilent10msWindows": int((interior < 1e-5).sum()),
        "referenceCorrelation": float(np.corrcoef(actual.ravel(), expected.ravel())[0, 1]),
        "referenceSnrDb": float(10*np.log10(signal/max(mse, 1e-30))), "joins": results}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path); parser.add_argument("--source-audio", type=Path, required=True)
    parser.add_argument("--report", type=Path, required=True)
    parser.add_argument("--cuts", default="180"); parser.add_argument("--seconds", type=float, default=15)
    args = parser.parse_args()
    report = {"input": {"video": str(args.video), "videoSha256": hashlib.sha256(args.video.read_bytes()).hexdigest(),
                        "sourceAudio": str(args.source_audio), "sourceAudioSha256": hashlib.sha256(args.source_audio.read_bytes()).hexdigest()},
              "video": inspect_video(args.video, [int(c) for c in args.cuts.split(",") if c]),
              "audio": inspect_audio(args.video, args.source_audio, args.seconds)}
    v, a = report["video"], report["audio"]
    report["automatedScreenPassed"] = (v["decodedFrames"] == round(args.seconds*30) and v["maxPtsErrorSeconds"] < 2e-6
        and not v["duplicateFrames"] and not v["flickerCandidates"] and not v["motionSpikeCandidates"]
        and a["samples"] == round(args.seconds*48000) and a["peak"] < .999 and not a["interiorSilent10msWindows"] and a["referenceCorrelation"] > .9)
    report["limitations"] = "Motion-compensated RGB screening at 270x480 flags candidates, not a perceptual proof. Native decoded hashes/timestamps cover every frame. Fine subpixel shimmer, motion blur preference and audio aesthetics still require visual/listening review."
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({"screenPassed": report["automatedScreenPassed"], "frames": v["decodedFrames"],
        "flickerCandidates": len(v["flickerCandidates"]), "motionSpikes": len(v["motionSpikeCandidates"]), "duplicates": len(v["duplicateFrames"]), "audio": a}, indent=2))
    if not report["automatedScreenPassed"]: raise SystemExit(1)


if __name__ == "__main__": main()
