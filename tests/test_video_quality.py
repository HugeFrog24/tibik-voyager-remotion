import importlib.util
import json
from pathlib import Path
import unittest

import numpy as np

try:
    import cv2
except ImportError:
    cv2 = None

spec = importlib.util.spec_from_file_location("film_quality", Path(__file__).parents[1] / "scripts/check-film-quality.py")
quality = importlib.util.module_from_spec(spec)
spec.loader.exec_module(quality)


@unittest.skipIf(cv2 is None, "Optional optical-flow audit needs opencv-python-headless")
class FilmQualityScreen(unittest.TestCase):
    def setUp(self):
        rng = np.random.default_rng(42)
        self.image = rng.integers(30, 180, (160, 100, 3), dtype=np.uint8)
        self.image = cv2.GaussianBlur(self.image, (5, 5), 1)

    def test_smooth_camera_translation_is_not_a_flash(self):
        before = np.roll(self.image, -1, axis=1)
        after = np.roll(self.image, 1, axis=1)
        self.assertFalse(quality.triplet_metrics(before, self.image, after)["flag"])

    def test_single_frame_global_flash_is_detected(self):
        flash = self.image + 35
        self.assertTrue(quality.triplet_metrics(self.image, flash, self.image)["flag"])

    def test_local_colored_pop_is_detected_even_without_global_luma_change(self):
        flash = self.image.copy(); flash[40:80, 20:60, 0] += 60
        self.assertTrue(quality.triplet_metrics(self.image, flash, self.image)["flag"])

    def test_low_confidence_flags_can_be_serialized_in_a_report(self):
        metrics = quality.triplet_metrics(self.image, np.zeros_like(self.image), self.image)
        self.assertTrue(metrics["flag"])
        self.assertEqual(json.loads(json.dumps(metrics))["flag"], True)

    def test_accelerating_camera_zoom_is_not_a_flash(self):
        h, w = self.image.shape[:2]
        def zoom(scale):
            matrix = np.float32([[scale, 0, (1-scale)*w/2], [0, scale, (1-scale)*h/2]])
            return cv2.warpAffine(self.image, matrix, (w, h), borderMode=cv2.BORDER_REFLECT)
        self.assertFalse(quality.triplet_metrics(zoom(.98), self.image, zoom(1.04))["flag"])


if __name__ == "__main__": unittest.main()
