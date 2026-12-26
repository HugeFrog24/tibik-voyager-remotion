import { Vector3 } from "three";
import { SCHOOL_DRUM_HITS } from "../schoolDrumBeats.ts";
import { ballisticJumpHeight } from "../earthPhysics.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";

export const schoolDrumLayout = (data: NeighborhoodData, seconds: number) => {
  const position = new Vector3(
    -24.4,
    terrainSurfaceHeight(data, -24.4, 32.1) + 0.004,
    32.1,
  );
  const t = Math.max(0, Math.min(4, seconds));
  const hit = SCHOOL_DRUM_HITS.filter((h) => h <= t).at(-1);
  const index = hit === undefined ? 0 : SCHOOL_DRUM_HITS.indexOf(hit) + 1;
  const u = hit === undefined ? 0 : Math.min(1, (t - hit) / 0.46);
  const ease = u ** 3 * (10 - 15 * u + 6 * u * u);
  const clawdYaw = hit === undefined ? 0 : ((index - 1 + ease) * Math.PI) / 2;
  const clawdHop = ballisticJumpHeight(u * 0.46, 0.46);
  const clawdPosition = new Vector3(-20, 0, 24.5);
  const groundAtYaw = (yaw: number) => {
    let ground = -Infinity;
    for (const x of [-0.28, 0.28])
      for (const z of [-0.11, 0.11]) {
        const p = new Vector3(x * 1.35, 0, z * 1.35)
          .applyAxisAngle(new Vector3(0, 1, 0), yaw)
          .add(clawdPosition);
        ground = Math.max(ground, terrainSurfaceHeight(data, p.x, p.z) + 0.004);
      }
    return ground;
  };
  // Solve launch/landing heights once per quarter-turn, rather than following
  // the uneven terrain as the airborne footprint rotates. y'' remains -g.
  const start = groundAtYaw(
    hit === undefined ? 0 : ((index - 1) * Math.PI) / 2,
  );
  const finish = groundAtYaw(hit === undefined ? 0 : (index * Math.PI) / 2);
  const base = start + (finish - start) * u;
  clawdPosition.y = base + clawdHop;
  const eye = new Vector3(
    -25.7,
    terrainSurfaceHeight(data, -25.7, 38.6) + 1.65,
    38.6,
  );
  const target = new Vector3(-19.4, position.y + 0.85, 10.5);
  const forward = target.clone().sub(eye).normalize();
  const anchor = position.clone().add(new Vector3(0, 0.9, 0));
  const depth = anchor.sub(eye).dot(forward);
  const progress = (t / 4) ** 3 * (10 - 15 * (t / 4) + 6 * (t / 4) ** 2);
  // Dolly along the optical axis. Approach 40%, but reduce focal length only
  // 8%: the student grows about 53% while the courtyard perspective recedes.
  const travel = forward.multiplyScalar(depth * 0.4 * progress);
  eye.add(travel);
  target.add(travel);
  // Reframe slightly downward so the larger full-body figure clears reaction panels.
  target.y -= 0.6 * progress;
  const fov =
    (2 *
      Math.atan(Math.tan((27 * Math.PI) / 180) / (1 - 0.08 * progress)) *
      180) /
    Math.PI;
  return {
    position,
    clawdPosition,
    clawdYaw,
    clawdHop,
    yaw: -0.18,
    eye,
    target,
    fov,
  };
};
