import { Line3, Vector3 } from "three";
import { terrainSurfaceHeight, type NeighborhoodData } from "./neighborhoodData.ts";
import { perimeterFenceRoutes } from "./perimeterFenceLayout.ts";
import { blocksRunningTrack } from "./runningTrackLayout.ts";
import { blocksSportsFieldDetails } from "./sportsFieldDetailsLayout.ts";
import { blocksSportsGoal } from "./sportsGoalsLayout.ts";
import { sportsTreesLayout } from "./sportsTreesLayout.ts";

// First two groups use the 5 x 5 m DOM1–DGM1 peak around each interpreted
// candidate. The eastern field is explicitly new planting: its heights borrow
// nearby canopy references (122,-12 = 8.69 m; 129,-11.5 = 13.03 m), not the
// low vegetation height measured at those new root positions.
const groups = [
  { id: "north", trees: [
    [97.6,-9.8,9.63,2.4], [101.3,-10.7,8.33,1.6],
    [100.6,-15,9.47,2.25], [97,-17.4,9.01,1.6],
  ] },
  { id: "south", trees: [
    [101.4,5.8,8.9,2.0], [100.4,10,9.03,2.4],
    [96.3,11.3,8.45,2.25], [97.7,15.2,3.68,1.7],
  ] },
  { id: "east", trees: [
    [123,-20,8.69,3.5], [127,-16.5,13.03,4.0], [132,-20,8.69,3.8],
    [136,-16,13.03,3.7], [129,-11.5,13.03,3.8], [122,-12,8.69,3.4],
    [135,-9.5,8.69,3.3], [140,-22,13.03,3.9], [141,-13,8.69,3.6],
  ] },
];

export const trampolineTreesLayout = (data: NeighborhoodData) => {
  const fences = perimeterFenceRoutes(data).routes.flatMap(r =>
    r.points.slice(1).map((b, i) => new Line3(
      new Vector3(r.points[i][0], 0, r.points[i][1]), new Vector3(b[0], 0, b[1]),
    )),
  );
  const existing = [...data.trees, ...data.westGroundTrees, ...data.perimeterTrees,
    ...(data.approvedTreeAdditions ?? []), ...sportsTreesLayout(data)];
  const candidates = groups.flatMap(group => group.trees.map(([x,z,height,crownRadius], i) => ({
    id: `trampoline-${group.id}-${i + 1}`, group: group.id,
    position: [x, terrainSurfaceHeight(data, x, z), z] as [number,number,number],
    height, crownRadius,
    heightSource: group.id === "east"
      ? "User-requested planting; height from nearby DOM1–DGM1 canopy references, not this root"
      : "5 x 5 m DOM1–DGM1 neighborhood peak; interpreted root and crown",
  })));
  return candidates.filter(t => {
    const [x,,z] = t.position, clearance = t.crownRadius + .65;
    if (blocksRunningTrack(x,z,clearance) || blocksSportsFieldDetails(x,z,clearance) || blocksSportsGoal(x,z,clearance)) return false;
    const p = new Vector3(x,0,z), closest = new Vector3();
    if (fences.some(f => f.closestPointToPoint(p,true,closest).distanceTo(p) <= clearance)) return false;
    if (data.buildings.some(b => x > b.bounds[0]-clearance && x < b.bounds[2]+clearance && z > b.bounds[1]-clearance && z < b.bounds[3]+clearance)) return false;
    return existing.every(o => Math.hypot(x-o.position[0],z-o.position[2]) >= 3);
  });
};
