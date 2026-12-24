import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { blocksSouthGate } from "./schoolGateLayout.ts";
import { NEST_SWING } from "./nestSwingLayout.ts";
import { westLandscapeLayout } from "./westLandscapeLayout.ts";
import { perimeterPlantingLayout } from "./perimeterPlantingLayout.ts";
import { benchGroveLayout } from "./benchGroveLayout.ts";
import { APRON_SHRUB_BED } from "./apronGardenLayout.ts";

/** New approved crown registrations; existing tree arrays and filters stay intact. */
export const approvedTreeAdditionsLayout = (data: NeighborhoodData) => {
  const osm = data.trees.filter(
    (t) =>
      !blocksSouthGate(t.position[0], t.position[2], t.crownRadius) &&
      !NEST_SWING.removedOsmTreeIds.includes(t.id) &&
      !data.westGroundTrees.some(
        (w) =>
          Math.hypot(
            w.position[0] - t.position[0],
            w.position[2] - t.position[2],
          ) < 3,
      ),
  );
  const old = [
    ...osm,
    ...westLandscapeLayout(data).trees,
    ...perimeterPlantingLayout(data).trees,
    ...benchGroveLayout(data).trees,
    { position: [APRON_SHRUB_BED.tree[0], 0, APRON_SHRUB_BED.tree[1]] },
  ];
  return (data.approvedTreeAdditions ?? [])
    .filter(
      (t) =>
        !NEST_SWING.removedTreeIds.includes(t.id) &&
        !blocksSouthGate(t.position[0], t.position[2], t.crownRadius + 0.3) &&
        !old.some(
          (o) =>
            Math.hypot(
              o.position[0] - t.position[0],
              o.position[2] - t.position[2],
            ) < 3,
        ),
    )
    .map((t) => ({
      ...t,
      position: [
        t.position[0],
        terrainSurfaceHeight(data, t.position[0], t.position[2]),
        t.position[2],
      ] as [number, number, number],
    }));
};
