import { CubicBezierCurve3, Vector3 } from "three";
import { plushWalkRoot } from "../frog/plushWalk.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { ENTRANCE_PAVING, SCHOOL_NORTH } from "./schoolNorthLayout.ts";
import { westGroundHallRegistration } from "./westGroundHallLayout.ts";

export type SchoolArrivalSettings = {
  frogScale: number;
  craneHeight: number;
  orbitDegrees: number;
};
const layouts = new WeakMap<NeighborhoodData, ReturnType<typeof makeLayout>>();
const makeLayout = (data: NeighborhoodData) => {
  const hall = westGroundHallRegistration(data);
  const outward = hall.outer.normal.clone().setY(0).normalize();
  const at = (out: number, along = 0) =>
    hall.westPoint
      .clone()
      .addScaledVector(outward, out)
      .addScaledVector(hall.south, along)
      .setY(0);
  // Existing paved west apron -> 1.7m before the actual EG entrance. This shot
  // approaches the school; it does not invent a door-opening or stair sequence.
  const path = new CubicBezierCurve3(
    at(7.3, -0.15),
    at(6, -0.5),
    at(4, 0.1),
    at(1.7),
  );
  path.arcLengthDivisions = 2048;
  path.updateArcLengths();
  return {
    path,
    entrance: hall.westPoint,
    ground: (x: number, z: number) => terrainSurfaceHeight(data, x, z) + 0.003,
  };
};
export const schoolArrivalLayout = (data: NeighborhoodData) => {
  let layout = layouts.get(data);
  if (!layout) {
    layout = makeLayout(data);
    layouts.set(data, layout);
  }
  return layout;
};
export const arrivalWalkSettings = (scale: number) => ({
  scale,
  start: 0.35,
  end: 9.35,
  steps: 18,
});

export const schoolArrivalCamera = (
  data: NeighborhoodData,
  seconds: number,
  settings: SchoolArrivalSettings,
) => {
  const { path, ground } = schoolArrivalLayout(data);
  const root = plushWalkRoot(
    path,
    arrivalWalkSettings(settings.frogScale),
    seconds,
  );
  const u = Math.max(0, Math.min(1, seconds / 10));
  const eased = u * u * (3 - 2 * u);
  const azimuth = ((-35 + settings.orbitDegrees * eased) * Math.PI) / 180;
  const radius = 3.8 + 1.0 * eased;
  const floor = ground(root.position.x, root.position.z);
  const eye = root.position
    .clone()
    .add(
      new Vector3(
        Math.cos(azimuth) * radius,
        floor + 1.8 + (settings.craneHeight - 1.8) * eased,
        Math.sin(azimuth) * radius,
      ),
    );
  // Remain locked to the actor while gradually revealing the school behind him.
  const target = root.position.clone().setY(floor + settings.frogScale * 2.8);
  return { eye, target };
};

/** Pedestrian-eye camera on the actual school-side sidewalk, looking southeast. */
export const schoolEstablishCamera = (
  data: NeighborhoodData,
  seconds: number,
) => {
  const u = Math.max(0, Math.min(1, seconds / 6));
  const s = u * u * (3 - 2 * u);
  const world = (x: number, y: number, z: number) =>
    new Vector3(
      SCHOOL_NORTH.origin[0] +
        Math.cos(SCHOOL_NORTH.yaw) * x +
        Math.sin(SCHOOL_NORTH.yaw) * z,
      y,
      SCHOOL_NORTH.origin[2] -
        Math.sin(SCHOOL_NORTH.yaw) * x +
        Math.cos(SCHOOL_NORTH.yaw) * z,
    );
  const eye = world(
    -16.5 + 0.9 * s,
    0,
    (ENTRANCE_PAVING.sidewalkFront + ENTRANCE_PAVING.sidewalkBack) / 2,
  );
  eye.y =
    terrainSurfaceHeight(data, eye.x, eye.z) +
    ENTRANCE_PAVING.surfaceHeight +
    1.65;
  return { eye, target: world(0, 13.4, SCHOOL_NORTH.wallZ) };
};
