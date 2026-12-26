import { Vector3 } from "three";
import { COURTYARD_DRUM, courtyardDrumPose } from "./courtyardDrum.ts";

/** Local, stateless impact wisps. Each puff is born at the actual carried
 * drumhead on its hit frame, then drifts independently instead of following
 * the dancing drum. No new audio events or changes to the beat schedule. */
export const drumImpactPuffs = (seconds: number) =>
  COURTYARD_DRUM.hits.flatMap((hit, event) => {
    const age = seconds - hit,
      life = 0.42;
    if (age <= 0 || age >= life) return [];
    const impact = courtyardDrumPose(hit),
      u = age / life;
    const normal = COURTYARD_DRUM.axis
      .clone()
      .applyQuaternion(impact.carryRotation);
    const origin = impact.head
      .clone()
      .applyQuaternion(impact.carryRotation)
      .add(impact.carryPosition);
    const tangent = new Vector3(0, 1, 0).cross(normal).normalize();
    const across = normal.clone().cross(tangent).normalize();
    return Array.from({ length: 7 }, (_, i) => {
      const angle = i * 2.399963 + event * 1.7;
      const radial = (0.1 + 0.18 * u) * (0.55 + (i % 3) * 0.2);
      return {
        position: origin
          .clone()
          .addScaledVector(normal, 0.1 + 0.18 * u)
          .addScaledVector(tangent, Math.cos(angle) * radial)
          .addScaledVector(across, Math.sin(angle) * radial)
          .add(new Vector3(0, 0.07 * u, 0)),
        radius: (0.09 + 0.1 * u) * (0.8 + (i % 3) * 0.15),
        opacity: 0.3 * (1 - Math.exp(-30 * u)) * (1 - u) ** 1.4,
        key: `${event}:${i}`,
      };
    });
  });
