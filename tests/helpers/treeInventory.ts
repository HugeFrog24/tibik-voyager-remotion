import type { NeighborhoodData } from "../../src/neighborhood/neighborhoodData.ts";
import { terrainSurfaceHeight } from "../../src/neighborhood/neighborhoodData.ts";
import { blocksSouthGate } from "../../src/neighborhood/schoolGateLayout.ts";
import { NEST_SWING } from "../../src/neighborhood/nestSwingLayout.ts";
import { westLandscapeLayout } from "../../src/neighborhood/westLandscapeLayout.ts";
import { perimeterPlantingLayout } from "../../src/neighborhood/perimeterPlantingLayout.ts";
import { approvedTreeAdditionsLayout } from "../../src/neighborhood/approvedTreeAdditionsLayout.ts";
import { northLandscapeLayout } from "../../src/neighborhood/northLandscapeLayout.ts";
import { sportsTreesLayout } from "../../src/neighborhood/sportsTreesLayout.ts";
import { trampolineTreesLayout } from "../../src/neighborhood/trampolineTreesLayout.ts";
import { hundewieseLayout } from "../../src/neighborhood/hundewieseLayout.ts";
import { benchGroveLayout } from "../../src/neighborhood/benchGroveLayout.ts";
import { APRON_SHRUB_BED as B } from "../../src/neighborhood/apronGardenLayout.ts";
import {
  westHallLayout,
  WEST_HALL,
} from "../../src/neighborhood/westHallLayout.ts";
import { aulaWorldPoint } from "../../src/neighborhood/aulaLayout.ts";
import { residentialForecourtLayout } from "../../src/neighborhood/residentialForecourtLayout.ts";
import { mediMobilLayout } from "../../src/neighborhood/mediMobilLayout.ts";

/** Includes every live trunk producer, after each producer's existing filters.
 * SportsCornerGarden produces shrubs only; the fan bench is a cut dead stump. */
export const treeInventory = (d: NeighborhoodData) => {
  const h = westHallLayout(d);
  const pavilion = mediMobilLayout(d);
  return {
    residential: residentialForecourtLayout(d).plants.filter((p) => !p.shrub),
    pavilion: [...pavilion.plants.filter((p) => !p.shrub), pavilion.conifer],
    osm: d.trees
      .filter(
        (t) =>
          !blocksSouthGate(t.position[0], t.position[2], t.crownRadius) &&
          !NEST_SWING.removedOsmTreeIds.includes(t.id) &&
          !d.westGroundTrees.some(
            (w) =>
              Math.hypot(
                w.position[0] - t.position[0],
                w.position[2] - t.position[2],
              ) < 3,
          ),
      )
      .map((t) => ({ ...t, id: `osm-${t.id}` })),
    west: westLandscapeLayout(d).trees.map((t) => ({
      ...t,
      id: `west-${t.id}`,
    })),
    perimeter: perimeterPlantingLayout(d).trees.map((t) => ({
      ...t,
      id: `perimeter-${t.id}`,
    })),
    approved: approvedTreeAdditionsLayout(d),
    north: northLandscapeLayout(d).trees,
    sports: sportsTreesLayout(d),
    trampoline: trampolineTreesLayout(d),
    hundewiese: hundewieseLayout(d).trees,
    grove: benchGroveLayout(d).trees.map((t, i) => ({
      ...t,
      id: `grove-tree-${i}`,
      crownRadius: 2.8,
    })),
    apron: [
      {
        id: "apron-tree",
        position: [
          B.tree[0],
          terrainSurfaceHeight(d, ...B.tree),
          B.tree[1],
        ] as const,
        height: B.treeHeight,
        crownRadius: 2.1,
      },
    ],
    pot: [
      {
        id: "west-hall-potted-ficus",
        position: aulaWorldPoint(h.r, [
          h.west + 0.32,
          WEST_HALL.plant.potHeight - 0.02,
          WEST_HALL.plant.z,
        ]).toArray() as [number, number, number],
        height: WEST_HALL.plant.height,
        crownRadius: WEST_HALL.plant.crownRadius,
      },
    ],
  };
};
