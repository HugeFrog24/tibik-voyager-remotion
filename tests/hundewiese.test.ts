import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { hundewieseLayout } from "../src/neighborhood/hundewieseLayout.ts";
import { meadowFlowerGeometry } from "../src/neighborhood/meadowFlowerGeometry.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { blocksRunningTrack } from "../src/neighborhood/runningTrackLayout.ts";
import { blocksSportsFieldDetails } from "../src/neighborhood/sportsFieldDetailsLayout.ts";
import { trampolineTreesLayout } from "../src/neighborhood/trampolineTreesLayout.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const sourceHash = createHash("sha256")
  .update(JSON.stringify(data))
  .digest("hex");
const layout = hundewieseLayout(data);
const edgeDistance = (x: number, z: number) =>
  Math.min(
    ...layout.boundary.slice(1).map((b, i) => {
      const a = layout.boundary[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1];
      const t = Math.max(
        0,
        Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)),
      );
      return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
    }),
  );

test("new planting fits the separate mapped Hundewiese and keeps full crowns/wind envelopes off fences and sports surfaces", () => {
  assert.deepEqual(
    layout.boundary,
    data.perimeterWays.find((p) => p.id === 203934727)!.points,
  );
  assert.ok(layout.trees.length >= 100 && layout.shrubs.length >= 900);
  for (const p of [...layout.trees, ...layout.shrubs, ...layout.flowers]) {
    const [x, y, z] = p.position;
    assert.ok(pointInGroundPolygon(x, z, layout.boundary));
    assert.equal(y, terrainSurfaceHeight(data, x, z));
    const clearance =
      "crownRadius" in p
        ? p.crownRadius + ("shrub" in p ? 0.2 : 0.65)
        : p.radius + 0.19;
    assert.ok(edgeDistance(x, z) > clearance, p.id);
    assert.equal(blocksRunningTrack(x, z, clearance), false, p.id);
    assert.equal(blocksSportsFieldDetails(x, z, clearance), false, p.id);
    for (const b of data.buildings)
      assert.ok(
        x <= b.bounds[0] - clearance ||
          x >= b.bounds[2] + clearance ||
          z <= b.bounds[1] - clearance ||
          z >= b.bounds[3] + clearance,
        p.id,
      );
  }
});

test("new tree roots stay distinct from all retained registrations and source trees/terrain remain untouched", () => {
  const old = [
    ...data.trees,
    ...data.westGroundTrees,
    ...data.perimeterTrees,
    ...(data.approvedTreeAdditions ?? []),
    ...trampolineTreesLayout(data),
  ];
  for (const [i, tree] of layout.trees.entries()) {
    for (const o of old)
      assert.ok(
        Math.hypot(
          tree.position[0] - o.position[0],
          tree.position[2] - o.position[2],
        ) >= 3,
      );
    for (const o of layout.trees.slice(i + 1))
      assert.ok(
        Math.hypot(
          tree.position[0] - o.position[0],
          tree.position[2] - o.position[2],
        ) >= 3.8,
      );
    assert.ok(tree.height >= 8.69 && tree.height <= 13.03);
  }
  assert.equal(
    createHash("sha256").update(JSON.stringify(data)).digest("hex"),
    sourceHash,
  );
});

test("layered planting leaves very few unplanted canopy-envelope gaps in the field interior", () => {
  const plants = [...layout.trees, ...layout.shrubs];
  let total = 0,
    occupied = 0;
  for (let x = 112; x < 192; x += 1.5)
    for (let z = -39; z < 37; z += 1.5) {
      if (
        !pointInGroundPolygon(x, z, layout.boundary) ||
        edgeDistance(x, z) < 1.8
      )
        continue;
      total++;
      if (
        plants.some(
          (p) =>
            Math.hypot(x - p.position[0], z - p.position[2]) < p.crownRadius,
        )
      )
        occupied++;
    }
  assert.ok(
    occupied / total > 0.95,
    `tree/shrub canopy envelopes cover ${occupied}/${total} interior samples`,
  );
});

test("dense flower drifts reproduce exactly, with four forms, seven colors and a broad height distribution", () => {
  assert.ok(layout.flowers.length > 15000);
  const plants = [...layout.trees, ...layout.shrubs, ...layout.flowers];
  assert.equal(new Set(plants.map((p) => p.id)).size, plants.length);
  assert.equal(new Set(layout.flowers.map((f) => f.form)).size, 4);
  assert.equal(new Set(layout.flowers.map((f) => f.color)).size, 7);
  assert.ok(Math.min(...layout.flowers.map((f) => f.height)) < 0.3);
  assert.ok(Math.max(...layout.flowers.map((f) => f.height)) > 1.2);
  assert.deepEqual(
    hundewieseLayout(data),
    layout,
    "no advancing RNG state or time-dependent placement",
  );
  for (const p of plants) assert.ok(p.windScale > 0 && p.windScale <= 1.5);
});

test("flower forms are rooted bounded 3D meshes with per-vertex leaf/flutter anchors and finite normals", () => {
  const profiles: number[] = [];
  for (const form of ["daisy", "cup", "spire", "umbel"] as const) {
    const model = meadowFlowerGeometry(form);
    profiles.push(model.petal.getAttribute("position").count);
    for (const g of Object.values(model)) {
      const p = g.getAttribute("position"),
        n = g.getAttribute("normal"),
        anchors = g.getAttribute("leafAnchor"),
        phase = g.getAttribute("leafPhase");
      assert.equal(anchors.count, p.count);
      assert.equal(phase.count, p.count);
      for (let i = 0; i < p.count; i++) {
        assert.ok(p.getY(i) >= -1e-6 && p.getY(i) <= 1.00001);
        assert.ok(Math.hypot(p.getX(i), p.getZ(i)) <= 1.00001);
        for (const value of [
          n.getX(i),
          n.getY(i),
          n.getZ(i),
          anchors.getY(i),
          phase.getX(i),
        ])
          assert.ok(Number.isFinite(value));
      }
      g.dispose();
    }
  }
  assert.equal(
    new Set(profiles).size,
    4,
    "distinct petal/cluster silhouettes rather than one recolored blob",
  );
});
