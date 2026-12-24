import { CurvePath, LineCurve3, QuadraticBezierCurve3, Vector3 } from "three";
import type { GroundLevelEntrance } from "./schoolEntranceLayout.ts";
export const SCHOOL_GLASS_DOOR_HANDLE_COLOR = "#c52d30";

/** Closed doors have one red D pull on each face of each active leaf. */
export const schoolDoorPullCurves = (entry: GroundLevelEntrance) => {
  const curves: CurvePath<Vector3>[] = [];
  for (const face of [-1, 1])
    for (const leaf of [-1, 1]) {
      const z = -entry.recess + 0.04 + face * 0.075,
        anchorZ = -entry.recess + 0.04;
      const v = (x: number, y: number, d = z) =>
        new Vector3(entry.center + leaf * x, entry.floor + y, d);
      const path = new CurvePath<Vector3>();
      path.add(new LineCurve3(v(0.047, 0.72, anchorZ), v(0.047, 0.72)));
      path.add(new LineCurve3(v(0.047, 0.72), v(0.135, 0.72)));
      path.add(
        new QuadraticBezierCurve3(
          v(0.135, 0.72),
          v(0.18, 0.72),
          v(0.18, 0.765),
        ),
      );
      path.add(new LineCurve3(v(0.18, 0.765), v(0.18, 1.135)));
      path.add(
        new QuadraticBezierCurve3(
          v(0.18, 1.135),
          v(0.18, 1.18),
          v(0.135, 1.18),
        ),
      );
      path.add(new LineCurve3(v(0.135, 1.18), v(0.047, 1.18)));
      path.add(new LineCurve3(v(0.047, 1.18), v(0.047, 1.18, anchorZ)));
      curves.push(path);
    }
  return curves;
};
