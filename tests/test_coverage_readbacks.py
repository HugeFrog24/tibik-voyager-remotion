import importlib.util
from pathlib import Path
import unittest
import numpy as np

spec = importlib.util.spec_from_file_location("coverage_readbacks", Path(__file__).parents[1] / "scripts/review-coverage-readbacks.py")
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class CoverageReadbacksTest(unittest.TestCase):
    def test_existing_red_objects_are_not_coverage_holes(self):
        control = np.array([[[210, 12, 8], [90, 8, 4]]], dtype=np.uint8)
        self.assertFalse(audit.coverage_mask(control, control).any())

    def test_bright_dark_and_cloud_veiled_markers_are_visible(self):
        control = np.array([[[120, 130, 100], [35, 40, 30], [120, 130, 100]]], dtype=np.uint8)
        marked = np.array([[[230, 0, 0], [80, 0, 0], [155, 110, 110]]], dtype=np.uint8)
        self.assertTrue(audit.coverage_mask(control, marked).all())

    def test_no_unsigned_wrap_or_single_pixel_suppression(self):
        control = np.full((3, 3, 3), 255, dtype=np.uint8)
        marked = control.copy()
        marked[1, 1] = [170, 2, 1]
        mask = audit.coverage_mask(control, marked)
        self.assertEqual(int(mask.sum()), 1)
        self.assertEqual(audit.regions(mask), [{"box": [1, 1, 1, 1], "pixels": 1}])


if __name__ == "__main__":
    unittest.main()
