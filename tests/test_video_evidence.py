import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location(
    "video_evidence",
    Path(__file__).resolve().parents[1] / "scripts/lib/video_evidence.py",
)
VIDEO = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(VIDEO)


class VideoEvidenceTests(unittest.TestCase):
    def test_prefers_video_duration_to_longer_audio_container(self):
        data = {
            "streams": [
                {"codec_type": "audio"},
                {"codec_type": "video", "duration": "8.0"},
            ],
            "format": {"duration": "9.5"},
        }
        with patch.object(
            VIDEO.subprocess, "check_output", return_value=json.dumps(data)
        ):
            _, stream, duration = VIDEO.probe_video("example.mp4")
        self.assertEqual(stream["codec_type"], "video")
        self.assertEqual(duration, 8.0)

    def test_capture_preserves_cli_options_and_source_path(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "frame.jpg"
            with patch.object(VIDEO.subprocess, "run") as run:
                VIDEO.capture_frame(
                    "example.mp4",
                    1.25,
                    target,
                    pixel_format="yuvj420p",
                    silence_stdout=True,
                )
            command = run.call_args.args[0]
            self.assertEqual(command[command.index("-i") + 1], "example.mp4")
            self.assertEqual(command[command.index("-ss") + 1], "1.25")
            self.assertIn("yuvj420p", command)
            self.assertTrue(run.call_args.kwargs["check"])

    def test_existing_samples_are_reused_but_empty_samples_can_be_replaced(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "frame.jpg"
            target.write_bytes(b"")
            with patch.object(VIDEO.subprocess, "run") as run:
                VIDEO.capture_frame("example.mp4", 0, target)
                run.assert_not_called()
                VIDEO.capture_frame("example.mp4", 0, target, replace_empty=True)
                run.assert_called_once()
