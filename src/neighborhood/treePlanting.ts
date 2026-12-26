import type { NeighborhoodData } from "./neighborhoodData.ts";
import { plantedTreePose } from "./treeRootCorrections.ts";
import { treePlantingIssue } from "./treePlantingSurfaces.ts";
type Plant = {
  id: string;
  position: readonly [number, number, number];
  crownRadius: number;
  shrub?: boolean;
};

/** Central renderer gate; all current tree sources go through this function. */
export const checkedPlanting = <T extends Plant>(
  data: NeighborhoodData,
  plants: T[],
): T[] =>
  plants.map((p) => {
    if (p.shrub) return p;
    const tree = plantedTreePose(data, p),
      issue = treePlantingIssue(data, tree);
    if (issue)
      throw Error(
        `Tree ${tree.id} cannot be planted at ${tree.position.join(", ")}: ${issue}`,
      );
    return tree;
  });
