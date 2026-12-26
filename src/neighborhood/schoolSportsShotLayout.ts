import { Vector3 } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { eastPanels, eastConnectorEntrance } from "./schoolEastLayout.ts";

/** Anonymous standing-eye-height operator walks from the grade-level eastern
 * corridor exit across its existing paved yard. Keep the rear Zerbster blocks
 * behind the field of view; the Hundewiese remains beyond the sports ground. */
export const schoolSportsShotCamera = (
  data: NeighborhoodData,
  seconds: number,
) => {
  const t = Math.max(0, Math.min(5, seconds)),
    u = t / 5;
  const p = eastPanels(data).find((p) => p.source.profile === "link-south")!;
  const entry = eastConnectorEntrance(p, data);
  const door = p.origin.clone().addScaledVector(p.tangent, entry.center);
  const x = door.x + 1.2 + 5.0 * u,
    z = 11.0 + 0.08 * Math.sin(t * 0.8);
  const eye = new Vector3(
    x,
    terrainSurfaceHeight(data, x, z) + 1.62 + 0.012 * Math.sin(t * 10.4),
    z,
  );
  const target = new Vector3(
    76,
    terrainSurfaceHeight(data, 76, 25) + 0.9,
    25 + u,
  );
  return {
    eye,
    target,
    fov: 78,
    near: 0.3,
    roll: 0.006 * Math.sin(t * 1.7) + 0.003 * Math.sin(t * 4.3 + 0.5),
  };
};
