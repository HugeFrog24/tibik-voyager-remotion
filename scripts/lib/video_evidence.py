"""Shared, read-only media probing and timestamp frame capture for evidence tools."""

import json
import subprocess
from pathlib import Path


def probe_video(source):
    metadata = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_format",
                "-show_streams",
                "-of",
                "json",
                str(source),
            ],
            text=True,
        )
    )
    stream = next(s for s in metadata["streams"] if s["codec_type"] == "video")
    duration = float(stream.get("duration", metadata["format"]["duration"]))
    return metadata, stream, duration


def capture_frame(
    source,
    seconds,
    target,
    *,
    pixel_format=None,
    replace_empty=False,
    silence_stdout=False,
):
    target = Path(target)
    if target.exists() and not (replace_empty and target.stat().st_size == 0):
        return
    command = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-ss",
        str(seconds),
        "-i",
        str(source),
        "-frames:v",
        "1",
        "-vf",
        "scale=1280:-2",
    ]
    if pixel_format:
        command.extend(["-pix_fmt", pixel_format])
    command.extend(["-threads", "1", "-q:v", "3", "-y", str(target)])
    subprocess.run(
        command, check=True, stdout=subprocess.DEVNULL if silence_stdout else None
    )
