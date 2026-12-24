import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import {
  sportsCornerGardenLayout,
  SPORTS_CORNER_GARDEN,
} from "../src/neighborhood/sportsCornerGardenLayout.ts";
import {
  terrainSurfaceHeight,
  neighborhoodCamera,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { schoolCirculationLayout } from "../src/neighborhood/schoolCirculationLayout.ts";
import { blocksRunningTrack } from "../src/neighborhood/runningTrackLayout.ts";
import { schoolLitterBinsLayout } from "../src/neighborhood/schoolLitterBinsLayout.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const garden = sportsCornerGardenLayout(data);
const segmentDistance = (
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
test("the two east-facing timber benches occupy the marked pocket with all feet at grade", () => {
  assert.equal(garden.benches.length, 2);
  const camera = new PerspectiveCamera(40, 1920 / 1080, 0.1, 1000),
    view = neighborhoodCamera(0, 125, 26, 33, false, [74.4, 8.6, -8.5]);
  camera.position.set(...view.position);
  camera.lookAt(...view.target);
  camera.updateMatrixWorld();
  for (const bench of garden.benches) {
    const [x, y, z] = bench.center,
      p = new Vector3(x, y + 0.45, z).project(camera);
    const sx = 236.4 + ((p.x + 1) * 600.7) / 2,
      sy = 176.4 + ((1 - p.y) * 338.2) / 2;
    assert.ok(sx > 765.33 && sx < 844 && sy > 278 && sy < 307.34);
    const seat = bench.boxes.filter(
      (b) => b.material === "wood" && b.scale[1] === 0.055,
    );
    const back = bench.boxes.filter(
      (b) => b.material === "wood" && b.scale[1] === 0.098,
    );
    assert.ok(
      seat.every((b) => b.scale[2] === SPORTS_CORNER_GARDEN.benchLength),
    );
    assert.ok(
      back.every(
        (b) => b.position[0] < Math.min(...seat.map((s) => s.position[0])),
      ),
    );
    const legs = bench.boxes.filter(
      (b) => b.scale[0] === 0.055 && b.scale[2] === 0.055,
    );
    assert.equal(legs.length, 4);
    for (const leg of legs)
      assert.ok(
        Math.abs(
          leg.position[1] -
            leg.scale[1] / 2 -
            terrainSurfaceHeight(data, leg.position[0], leg.position[2]),
        ) < 1e-8,
      );
  }
});
test("the dense layered shrub bed and benches clear paths, track, building and existing bin", () => {
  assert.ok(garden.bushes.length >= 20);
  assert.ok(
    garden.bushes.some((p) => p.height < 0.8) &&
      garden.bushes.some((p) => p.height > 1.4),
  );
  const bins = schoolLitterBinsLayout(data);
  const items = [
    ...garden.bushes.map((p) => ({
      x: p.position[0],
      z: p.position[2],
      r: p.crownRadius + 0.1,
    })),
    ...garden.benches.map((b) => ({ x: b.center[0], z: b.center[2], r: 1.0 })),
  ];
  for (const item of items) {
    assert.equal(blocksRunningTrack(item.x, item.z, item.r), false);
    for (const route of schoolCirculationLayout(data).routes)
      assert.ok(
        segmentDistance(item.x, item.z, route.a, route.b) >
          route.width / 2 + item.r,
      );
    for (const bin of bins)
      assert.ok(
        Math.hypot(item.x - bin.position[0], item.z - bin.position[2]) >
          item.r + 0.3,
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
        assert.equal(pointInGroundPolygon(item.x, item.z, p), false);
        for (let j = 0; j < 3; j++)
          assert.ok(
            segmentDistance(item.x, item.z, p[j], p[(j + 1) % 3]) > item.r,
          );
      }
  }
  for (const p of garden.bushes) {
    assert.equal(
      p.position[1],
      terrainSurfaceHeight(data, p.position[0], p.position[2]),
    );
    assert.ok(pointInGroundPolygon(p.position[0], p.position[2], garden.soil));
    assert.ok(
      garden.bushes.some(
        (q) =>
          q !== p &&
          Math.hypot(
            p.position[0] - q.position[0],
            p.position[2] - q.position[2],
          ) <
            p.crownRadius + q.crownRadius,
      ),
    );
    for (const bench of garden.benches) {
      const dx = Math.max(0, Math.abs(p.position[0] - bench.center[0]) - 0.31),
        dz = Math.max(0, Math.abs(p.position[2] - bench.center[2]) - 0.9);
      assert.ok(Math.hypot(dx, dz) > p.crownRadius + 0.1);
    }
  }
});
