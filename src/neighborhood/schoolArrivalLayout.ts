import { Box3, CubicBezierCurve3, Vector3 } from "three";
import { plushWalkRoot } from "../frog/plushWalk.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { ENTRANCE_PAVING, SCHOOL_NORTH } from "./schoolNorthLayout.ts";
import { westGroundHallRegistration } from "./westGroundHallLayout.ts";
import { SCHOOL_BUILDING_ID } from "./schoolRoofLayout.ts";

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
  const roof = new Box3().setFromArray(
    data.buildings.find((b) => b.id === SCHOOL_BUILDING_ID)!.roofs,
  );
  const aerialTarget = roof.getCenter(new Vector3());
  const aerialEye = aerialTarget
    .clone()
    .addScaledVector(outward, 160)
    .addScaledVector(hall.south, 38)
    .setY(roof.max.y + 140);
  return {
    path,
    aerialEye,
    aerialTarget,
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
  // The ten-second edit cuts during steady travel, before the stop ramp or
  // final plants. The full planned route still ends safely short of the door.
  end: 11.6,
  steps: 22,
});

export const schoolArrivalCamera = (
  data: NeighborhoodData,
  seconds: number,
  settings: SchoolArrivalSettings,
) => {
  const { path, ground, aerialEye, aerialTarget } = schoolArrivalLayout(data);
  const root = plushWalkRoot(
    path,
    arrivalWalkSettings(settings.frogScale),
    seconds,
  );
  // Spread the aerial descent across his complete walk. Geometric distance
  // interpolation keeps the visual approach steady rather than rushing the
  // last few metres or reaching the follow position early and waiting.
  const u = Math.max(0, Math.min(1, seconds / 10));
  const eased = u;
  const arc = Math.max(0, Math.min(90, settings.orbitDegrees));
  const azimuth = ((-arc / 2 + arc * eased) * Math.PI) / 180;
  const radius = 5.8 + 0.7 * eased;
  const floor = ground(root.position.x, root.position.z);
  const forward = new Vector3(Math.sin(root.yaw), 0, Math.cos(root.yaw));
  const right = new Vector3(forward.z, 0, -forward.x);
  const eye = root.position
    .clone()
    .addScaledVector(forward, -Math.cos(azimuth) * radius)
    .addScaledVector(right, Math.sin(azimuth) * radius);
  eye.y = floor + 3 + (settings.craneHeight - 3) * eased;
  // Stay behind the walking direction; the wider radius reveals the Schulhof.
  const target = root.position.clone().setY(floor + settings.frogScale * 2.8);
  const wideDistance = aerialEye.distanceTo(aerialTarget);
  const closeDistance = eye.distanceTo(target);
  const distance = wideDistance * Math.pow(closeDistance / wideDistance, u);
  const dive = (wideDistance - distance) / (wideDistance - closeDistance);
  const finalEye = aerialEye.clone().lerp(eye, dive);
  const finalTarget = aerialTarget.clone().lerp(target, dive);
  return {
    eye: finalEye,
    target: finalTarget,
    // A close-up 25mm near plane wastes depth precision at aerial distances,
    // making the millimetre-offset terrain/paving layers fight each other.
    near: Math.max(0.15, Math.min(8, finalEye.distanceTo(finalTarget) / 25)),
  };
};

/** Pedestrian-eye camera on the actual school-side sidewalk, looking southeast. */
export const schoolEstablishCamera = (
  data: NeighborhoodData,
  seconds: number,
  afternoon = false,
) => {
  const u = Math.max(0, Math.min(1, seconds / (afternoon ? 3 : 1.5)));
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
    // Morning: a short 1.2m/s sidewalk walk, already moving at the cut-in.
    // Afternoon keeps its existing camera; the entrance/stair aim is unchanged.
    afternoon ? 16.5 - 0.9 * s : -17.4 + 1.8 * u,
    0,
    (ENTRANCE_PAVING.sidewalkFront + ENTRANCE_PAVING.sidewalkBack) / 2,
  );
  eye.y =
    terrainSurfaceHeight(data, eye.x, eye.z) +
    ENTRANCE_PAVING.surfaceHeight +
    1.65;
  // Aim at the projecting entrance/stair landing, not the wall behind its side return.
  return { eye, target: world(0, 12.9, SCHOOL_NORTH.stairTopZ - 1.2) };
};
