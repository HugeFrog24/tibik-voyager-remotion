import { Vector3 } from "three";
import { SCHOOL_DRUM_HITS } from "../schoolDrumBeats.ts";
import { clawdHopPose } from "../characters/clawdHop.ts";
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
  const clawdPosition = new Vector3(-20, 0, 24.5);
  const groundAtYaw = (yaw: number, offsetX: number, offsetZ: number) => {
    let ground = -Infinity;
    for (const x of [-0.28, 0.28])
      for (const z of [-0.11, 0.11]) {
        const p = new Vector3(x * 1.35, 0, z * 1.35)
          .applyAxisAngle(new Vector3(0, 1, 0), yaw)
          .add(clawdPosition)
          .add(new Vector3(offsetX, 0, offsetZ));
        ground = Math.max(ground, terrainSurfaceHeight(data, p.x, p.z) + 0.004);
      }
    return ground;
  };
  const hop = clawdHopPose(t, SCHOOL_DRUM_HITS, groundAtYaw);
  const clawdYaw = hop.yaw,
    clawdHop = hop.hop;
  clawdPosition.y = hop.height;
  clawdPosition.x += hop.x;
  clawdPosition.z += hop.z;
  const eye = new Vector3(
    -25.7,
    terrainSurfaceHeight(data, -25.7, 38.6) + 1.65,
    38.6,
  );
  const target = new Vector3(-19.4, position.y + 0.85, 10.5);
  const anchor = position.clone().add(new Vector3(0, 1.05, 0));
  const progress = (t / 4) ** 3 * (10 - 15 * (t / 4) + 6 * (t / 4) ** 2);
  // Keep the approved opening exactly. End at conversational distance, framing
  // the face, hands and drum, while the lens opens enough to retain the gesture.
  const finish = anchor
    .clone()
    .add(eye.clone().sub(anchor).normalize().multiplyScalar(1.65));
  eye.lerp(finish, progress);
  target.lerp(anchor.clone().add(new Vector3(-0.07, 0, 0)), progress);
  const fov =
    (2 *
      Math.atan(Math.tan((27 * Math.PI) / 180) * (1 + 0.32 * progress)) *
      180) /
    Math.PI;
  return {
    position,
    clawdPosition,
    clawdYaw,
    clawdHop,
    clawdBounce: hop.bounce,
    yaw: -0.18,
    eye,
    target,
    fov,
  };
};
