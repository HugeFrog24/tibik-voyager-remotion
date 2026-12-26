import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { schoolLitterBinsLayout } from "../src/neighborhood/schoolLitterBinsLayout.ts";
import { LITTER_BIN_DIMENSIONS } from "../src/neighborhood/litterBinLayout.ts";
import { SPORTS_SIDE_FIXTURES } from "../src/neighborhood/sportsSideFixturesLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { blocksSouthGate } from "../src/neighborhood/schoolGateLayout.ts";
import {
  NEST_SWING_BENCH,
  NEST_SANDBOXES,
} from "../src/neighborhood/nestSwingLayout.ts";
import {
  southPanels,
  southEntrances,
} from "../src/neighborhood/schoolSouthLayout.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import {
  TRANSIT_DIMENSIONS,
  TRANSIT_PARKING,
} from "../src/neighborhood/fordTransitLayout.ts";
import { perimeterFenceRoutes } from "../src/neighborhood/perimeterFenceLayout.ts";
import { WEST_YARD_LANTERN } from "../src/neighborhood/westYardFixtureLayout.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const bins = schoolLitterBinsLayout(data),
  radius = LITTER_BIN_DIMENSIONS.radius;
const distanceToSegment = (
  x: number,
  z: number,
  a: readonly number[],
  b: readonly number[],
) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(
      0,
      Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)),
    );
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
};
test("all seven user markers receive separate terrain-mounted bins, retaining the original sports bin", () => {
  assert.deepEqual(
    bins.map((b) => b.marker),
    [1, 2, 3, 4, 5, 6, 7],
  );
  assert.equal(SPORTS_SIDE_FIXTURES.bin.radius, radius);
  assert.deepEqual(SPORTS_SIDE_FIXTURES.bin.center, [49.25, 8.65]);
  for (const b of bins) {
    const [x, y, z] = b.position;
    assert.equal(y, terrainSurfaceHeight(data, x, z));
    assert.equal(blocksSouthGate(x, z, radius + 0.15), false);
    assert.ok(
      Math.hypot(
        x - SPORTS_SIDE_FIXTURES.bin.center[0],
        z - SPORTS_SIDE_FIXTURES.bin.center[1],
      ) >
        2 * radius,
    );
    for (const other of bins)
      if (other !== b)
        assert.ok(
          Math.hypot(x - other.position[0], z - other.position[2]) > 2 * radius,
        );
    for (const area of NEST_SANDBOXES)
      assert.ok(!pointInGroundPolygon(x, z, area));
    for (const route of perimeterFenceRoutes(data).routes)
      for (let i = 1; i < route.points.length; i++)
        assert.ok(
          distanceToSegment(x, z, route.points[i - 1], route.points[i]) >
            radius + 0.12,
        );
    for (const building of data.buildings)
      for (let i = 0; i < building.roofs.length; i += 9) {
        const p = [0, 3, 6].map(
          (j) =>
            [building.roofs[i + j], building.roofs[i + j + 2]] as [
              number,
              number,
            ],
        );
        const area = Math.abs(
          (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) -
            (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]),
        );
        if (area < 0.02) continue;
        assert.equal(
          pointInGroundPolygon(x, z, p),
          false,
          `${b.id} under a roof`,
        );
        for (let j = 0; j < 3; j++)
          assert.ok(
            distanceToSegment(x, z, p[j], p[(j + 1) % 3]) > radius + 0.12,
          );
      }
  }
});
test("south bins clear all three entrance openings; van and south-bench access stay clear", () => {
  const panel = southPanels(data).find(
    (p) => p.source.profile === "teaching-front",
  )!;
  const entrances = southEntrances(panel, data);
  for (const marker of [2, 3, 4]) {
    const b = bins.find((b) => b.marker === marker)!,
      p = new Vector3(...b.position).sub(panel.origin);
    const along = p.dot(panel.tangent),
      out = p.dot(panel.normal);
    assert.ok(out > radius + 0.25 && out < 1.2);
    for (const e of entrances)
      assert.ok(Math.abs(along - e.center) > e.width / 2 + radius + 0.2);
  }
  const vanBin = bins[0];
  assert.equal(vanBin.position[0], WEST_YARD_LANTERN.center[0]);
  assert.ok(vanBin.position[2] - WEST_YARD_LANTERN.center[1] > .7);
  assert.ok(vanBin.position[2] - radius > TRANSIT_PARKING.center[1] + TRANSIT_DIMENSIONS.widthWithMirrors / 2 + .5,
    "bin must clear the full mirrored van width plus a 50cm parking-approach reserve");
  assert.ok(
    vanBin.position[0] + radius <
      TRANSIT_PARKING.center[0] - TRANSIT_DIMENSIONS.length / 2 - 0.5,
  );
  const benchBin = bins.find((b) => b.marker === 5)!;
  assert.ok(
    benchBin.position[0] + radius <
      NEST_SWING_BENCH.center[0] - NEST_SWING_BENCH.length / 2 - 0.15,
  );
  assert.ok(Math.abs(benchBin.position[2] - NEST_SWING_BENCH.center[1]) < 0.4);
});
