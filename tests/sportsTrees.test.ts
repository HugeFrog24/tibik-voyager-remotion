import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { terrainSurfaceHeight } from "../src/neighborhood/neighborhoodData.ts";
import { sportsTreesLayout } from "../src/neighborhood/sportsTreesLayout.ts";
import { sportsLayout } from "../src/neighborhood/schoolSportsLayout.ts";
import { blocksRunningTrack } from "../src/neighborhood/runningTrackLayout.ts";
import { blocksSportsFieldDetails } from "../src/neighborhood/sportsFieldDetailsLayout.ts";
import { blocksSportsGoal } from "../src/neighborhood/sportsGoalsLayout.ts";
import { trampolineTreesLayout } from "../src/neighborhood/trampolineTreesLayout.ts";
import { perimeterFenceRoutes } from "../src/neighborhood/perimeterFenceLayout.ts";

const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
) as NeighborhoodData;
test("three dense trampoline planting groups retain full crown/wind clearance from sports surfaces and every fence", () => {
  const trees = trampolineTreesLayout(data);
  assert.equal(trees.length, 17, "a requested tree was silently dropped by a changed clearance filter");
  assert.deepEqual(["north","south","east"].map(g => trees.filter(t => t.group === g).length), [4,4,9]);
  assert.equal(new Set(trees.map(t => t.id)).size, trees.length);
  const fences = perimeterFenceRoutes(data).routes.flatMap(r => r.points.slice(1).map((b,i) => [r.points[i], b]));
  for (const tree of trees) {
    const [x,y,z] = tree.position, radius = tree.crownRadius + .65;
    assert.equal(y, terrainSurfaceHeight(data,x,z));
    assert.equal(blocksRunningTrack(x,z,radius), false);
    assert.equal(blocksSportsFieldDetails(x,z,radius), false);
    assert.equal(blocksSportsGoal(x,z,radius), false);
    for (const [a,b] of fences) {
      const dx=b[0]-a[0], dz=b[1]-a[1];
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
      assert.ok(Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)>radius, "crown/wind envelope reaches a fence");
    }
    for (const other of [...trees, ...sportsTreesLayout(data), ...data.trees, ...data.perimeterTrees]) {
      if (other.id === tree.id) continue;
      assert.ok(Math.hypot(x-other.position[0],z-other.position[2])>=3, "duplicate or intersecting trunk position");
    }
  }
});

test("four source-supported sports crowns retain ground contact and full crown/wind clearance from sports equipment and the new path", () => {
  const trees = sportsTreesLayout(data),
    path = sportsLayout(data).runwayPath;
  assert.deepEqual(
    trees.map((t) => t.auditCrownId),
    ["C015", "C024", "C030", "C033"],
  );
  assert.deepEqual(
    trees.map((t) => t.height),
    [10.32, 9.52, 5.33, 5.68],
  );
  for (const t of trees) {
    const [x, y, z] = t.position,
      r = t.crownRadius + 0.35;
    assert.equal(y, terrainSurfaceHeight(data, x, z));
    assert.equal(blocksRunningTrack(x, z, r), false);
    assert.equal(blocksSportsFieldDetails(x, z, r), false);
    assert.equal(blocksSportsGoal(x, z, r), false);
    for (let n = 0; n < path.length; n++) {
      const a = path[n],
        b = path[(n + 1) % path.length],
        dx = b[0] - a[0],
        dz = b[1] - a[1];
      const u = Math.max(
        0,
        Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)),
      );
      assert.ok(
        Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) > r,
        "crown overhangs paved connection",
      );
    }
    for (const old of [
      ...data.trees,
      ...data.perimeterTrees,
      ...(data.approvedTreeAdditions ?? []),
    ])
      assert.ok(
        Math.hypot(x - old.position[0], z - old.position[2]) >= 3,
        "duplicate existing root",
      );
  }
});
