import { Matrix4, Quaternion, Vector3 } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { PARKING_VEHICLE_SPECS } from "./parkingVehicleSpecs.ts";
import type { GroundPoint } from "./sceneTypes.ts";
export type ParkedVehicleSite = {
  id: string;
  model: string;
  center: readonly [number, number];
  yaw: number;
  color: string;
};
export const parkedVehiclePoint = (
  center: readonly [number, number],
  yaw: number,
  x: number,
  z: number,
): GroundPoint => [
  center[0] + Math.cos(yaw) * x + Math.sin(yaw) * z,
  center[1] - Math.sin(yaw) * x + Math.cos(yaw) * z,
];

/** Fit a body plane to the four source-terrain tyre contacts. Independent small
 * suspension offsets then keep every tyre on the actual DGM triangles. */
export const parkedVehicleLayout = (
  data: NeighborhoodData,
  sites: readonly ParkedVehicleSite[],
  surfaceOffset = 0.004,
) =>
  sites.map((car) => {
    const spec = PARKING_VEHICLE_SPECS.find((s) => s.id === car.model)!;
    const front = -spec.length / 2 + spec.frontOverhang,
      rear = front + spec.wheelbase;
    const feet = [-1, 1].flatMap((side) =>
      [front, rear].map((z) => ({ x: (side * spec.track) / 2, z })),
    );
    const heights = feet.map((p) => {
      const [x, z] = parkedVehiclePoint(car.center, car.yaw, p.x, p.z);
      return terrainSurfaceHeight(data, x, z) + surfaceOffset;
    });
    const gx =
      (heights[2] + heights[3] - (heights[0] + heights[1])) / (2 * spec.track);
    const gz =
      (heights[1] + heights[3] - (heights[0] + heights[2])) /
      (2 * spec.wheelbase);
    const cx = Math.cos(car.yaw),
      sz = Math.sin(car.yaw);
    const up = new Vector3(
      -(gx * cx + gz * sz),
      1,
      -(-gx * sz + gz * cx),
    ).normalize();
    const forward = new Vector3(
      sz,
      (gx * cx + gz * sz) * sz + (-gx * sz + gz * cx) * cx,
      cx,
    ).normalize();
    const right = up.clone().cross(forward).normalize();
    forward.crossVectors(right, up).normalize();
    const quaternion = new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(right, up, forward),
    );
    const base =
      heights.reduce((s, n) => s + n, 0) / 4 - (gz * (front + rear)) / 2;
    const position: [number, number, number] = [
      car.center[0],
      base,
      car.center[1],
    ];
    const contacts = feet.map((p) => {
      let suspension = 0;
      const world = new Vector3();
      for (let i = 0; i < 3; i++) {
        world
          .set(p.x, suspension, p.z)
          .applyQuaternion(quaternion)
          .add(new Vector3(...position));
        suspension +=
          (terrainSurfaceHeight(data, world.x, world.z) +
            surfaceOffset -
            world.y) /
          up.y;
      }
      world
        .set(p.x, suspension, p.z)
        .applyQuaternion(quaternion)
        .add(new Vector3(...position));
      return {
        ...p,
        suspension,
        world: world.toArray() as [number, number, number],
      };
    });
    const footprint = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, z]) =>
      parkedVehiclePoint(
        car.center,
        car.yaw,
        x * (spec.mirrorWidth / 2 + 0.05),
        z * (spec.length / 2 + 0.05),
      ),
    );
    return {
      ...car,
      spec,
      frontAxle: front,
      rearAxle: rear,
      position,
      quaternion: quaternion.toArray(),
      contacts,
      footprint,
      plate: `DEMO ${car.id.slice(1)}`,
    };
  });
