import { Vector3 } from "three";
import {
  schoolArrivalCamera,
  type SchoolArrivalSettings,
} from "./schoolArrivalLayout.ts";
import type { NeighborhoodData } from "./neighborhoodData.ts";

/** Eight choreographed world-space passes, registered once to crossing marks.
 * Flight paths remain level at cloud altitude; they never follow the diving
 * camera down to the school. Broad stylized wings read large at close range. */
export const arrivalCrowLayout = (
  data: NeighborhoodData,
  settings: SchoolArrivalSettings,
  seconds: number,
) =>
  [0.65, 0.9, 1.15, 1.4, 1.65, 1.9, 2.15, 2.4].map((crossing, i) => {
    const c = schoolArrivalCamera(data, crossing, settings),
      forward = c.target.clone().sub(c.eye).normalize(),
      right = new Vector3()
        .crossVectors(forward, new Vector3(0, 1, 0))
        .normalize(),
      distance = 18 + (i % 3) * 3;
    const center = c.eye.clone().addScaledVector(forward, distance);
    center.y = Math.max(64, Math.min(130, center.y));
    const velocity = right
      .clone()
      .multiplyScalar((i % 2 ? -1 : 1) * (9 + (i % 3) * 2.3))
      .addScaledVector(
        forward.clone().setY(0).normalize(),
        i % 3 === 0 ? 3 : -2,
      );
    const dt = seconds - crossing,
      phase = i * 2.399963,
      position = center.clone().addScaledVector(velocity, dt);
    position.y += 0.55 * (Math.sin(dt * 1.3 + phase) - Math.sin(phase));
    return {
      position,
      yaw: Math.atan2(velocity.x, velocity.z),
      pitch: -Math.atan2(
        0.715 * Math.cos(dt * 1.3 + phase),
        Math.hypot(velocity.x, velocity.z),
      ),
      roll: 0.1 * Math.sin(seconds * 0.8 + phase),
      phase,
      wingbeat: 2.9 + (i % 3) * 0.17,
      scale: 0.9 + (i % 3) * 0.08,
      crossing,
    };
  });
