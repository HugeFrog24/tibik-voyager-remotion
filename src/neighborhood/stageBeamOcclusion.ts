import { Matrix4, Raycaster, type Object3D } from "three";
import type { aulaStageBeams } from "./aulaStageLightingLayout.ts";
/** Actual posed-mesh raycast, not an actor bounding-box approximation. */
export const stageBeamOcclusion = (
  beam: ReturnType<typeof aulaStageBeams>[number],
  occluder: Object3D,
  world = new Matrix4(),
) => {
  occluder.updateWorldMatrix(true, true);
  const ray = new Raycaster(
    beam.source.clone().applyMatrix4(world),
    beam.direction.clone().transformDirection(world),
    0.08,
    beam.length,
  );
  const hit = ray.intersectObject(occluder, true)[0];
  return hit ? Math.min(beam.length, hit.distance) : beam.length;
};
