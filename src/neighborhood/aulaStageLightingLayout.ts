import { Vector3 } from "three";
import { AULA, aulaStageCenter, type AulaRegistration } from "./aulaLayout.ts";
import { aulaStagePerformerRoot } from "./aulaStagePerformerLayout.ts";

/** Three existing rail heads, aiming forward into the stage, never back into
 * the audience. No colored ambient or room-wide wash. */
export const aulaStageBeams = (r: AulaRegistration, seconds: number) =>
  [4, 5, 6].map((fixture, i) => {
    const source = new Vector3(
      1.2 + (fixture * (r.width - 2.4)) / 9,
      4.13,
      AULA.stageFront - 0.55,
    );
    const target = new Vector3(
      aulaStageCenter(r) +
        (i - 1) * 0.95 +
        0.48 * Math.sin(seconds * 0.85 + i * 2.1),
      AULA.stageRise + 0.007,
      Math.min(
        r.length - 0.72,
        AULA.stageFront + 1.5 + 0.16 * Math.sin(seconds * 0.6 + i),
      ),
    );
    if (i === 1) {
      const chest = aulaStagePerformerRoot(r, seconds).add(
        new Vector3(0, 0.92 * 1.2, 0),
      );
      const ray = chest.sub(source);
      target
        .copy(source)
        .addScaledVector(ray, (source.y - AULA.stageRise - 0.007) / -ray.y);
    }
    const direction = target.clone().sub(source).normalize(),
      length = target.distanceTo(source);
    return {
      fixture,
      source,
      target,
      direction,
      length,
      angle: 0.075,
      color: ["#16e7ff", "#ff27cd", "#a390ff"][i],
    };
  });
