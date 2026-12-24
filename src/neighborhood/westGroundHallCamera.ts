import { Vector3 } from "three";
import type { NeighborhoodData } from "./neighborhoodData.ts";
import {
  westGroundHallRegistration,
  WEST_GROUND_HALL,
  type GroundHallView,
} from "./westGroundHallLayout.ts";
import { aulaWorldPoint } from "./aulaLayout.ts";
import { distancePathPosition } from "./aulaConnectionLayout.ts";
import { westHallLayout } from "./westHallLayout.ts";

export const westGroundHallCamera = (
  data: NeighborhoodData,
  view: GroundHallView,
  seconds = 0,
) => {
  const r = westGroundHallRegistration(data),
    w = r.width,
    l = r.length;
  const eye = (x: number, z: number) => r.world(x, r.floorAt(x, z) + 1.62, z);
  if (view === "entrances")
    return {
      eye: eye(w - 0.55, 10.5),
      target: r.westPoint.clone().add(new Vector3(0, 1.15, 0)),
    };
  if (view === "south")
    return { eye: eye(w / 2, l - 7), target: r.world(w / 2, 1.3, l) };
  if (view === "walk" || view === "return") {
    const a = r.aula,
      h = westHallLayout(data),
      downX = h.left,
      front = h.front,
      turn = h.turn;
    const end = r.local(aulaWorldPoint(a, [downX, 0, turn]));
    const points = [
      aulaWorldPoint(a, [downX, 1.62, 13.7]),
      aulaWorldPoint(a, [downX, 1.62, front]),
      eye(end.x, end.z),
      eye(w / 2, 1.1),
      eye(w / 2, l - 2.0),
    ];
    if (view === "return") points.reverse();
    const total = points
        .slice(1)
        .reduce((s, p, i) => s + p.distanceTo(points[i]), 0),
      d =
        total *
        Math.max(0, Math.min(1, seconds / WEST_GROUND_HALL.walkDuration));
    const position = distancePathPosition(points, d),
      target = distancePathPosition(points, Math.min(total, d + 1));
    if (target.distanceTo(position) < 0.01)
      target
        .copy(position)
        .add(position.clone().sub(distancePathPosition(points, total - 0.8)));
    return { eye: position, target };
  }
  return { eye: eye(w / 2, 1.0), target: r.world(w / 2, 1.3, l - 1) };
};
