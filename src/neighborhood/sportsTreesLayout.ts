import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { blocksRunningTrack } from "./runningTrackLayout.ts";
import { blocksSportsFieldDetails } from "./sportsFieldDetailsLayout.ts";
import { blocksSportsGoal } from "./sportsGoalsLayout.ts";

/** Aerial crown candidates approved by the user's two sports-field marks.
 * Heights are original 1 m DOM1 minus DGM1 samples from the perimeter audit.
 * Crown centers/radii are interpreted, not a measured trunk survey. */
const crowns = [
  { auditCrownId: "C015", x: 96.5, z: -13.5, height: 10.32, crownRadius: 2.4 },
  { auditCrownId: "C024", x: 97.5, z: 6.5, height: 9.52, crownRadius: 2.2 },
  { auditCrownId: "C030", x: 101.5, z: 17.5, height: 5.33, crownRadius: 2.0 },
  { auditCrownId: "C033", x: 116.5, z: 26.5, height: 5.68, crownRadius: 2.0 },
];

export const sportsTreesLayout = (data: NeighborhoodData) => {
  const existing = [
    ...data.trees,
    ...data.perimeterTrees,
    ...(data.approvedTreeAdditions ?? []),
  ];
  return crowns
    .filter((t) => {
      const buffer = t.crownRadius + 0.35;
      return (
        !blocksRunningTrack(t.x, t.z, buffer) &&
        !blocksSportsFieldDetails(t.x, t.z, buffer) &&
        !blocksSportsGoal(t.x, t.z, buffer) &&
        !existing.some(
          (o) => Math.hypot(o.position[0] - t.x, o.position[2] - t.z) < 3,
        )
      );
    })
    .map((t) => ({
      id: `sports-crown-${t.auditCrownId}`,
      auditCrownId: t.auditCrownId,
      position: [t.x, terrainSurfaceHeight(data, t.x, t.z), t.z] as [
        number,
        number,
        number,
      ],
      height: t.height,
      crownRadius: t.crownRadius,
      heightSource: "DOM1 minus DGM1 at the registered aerial crown candidate",
    }));
};
