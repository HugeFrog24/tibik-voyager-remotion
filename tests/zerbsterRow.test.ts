import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { insideCourtyardPolygon } from "../src/neighborhood/schoolCourtyardLayout.ts";
import {
  zerbsterRowPanels,
  zerbsterRowContextWalls,
  zerbsterRowWallGeometry,
} from "../src/neighborhood/zerbsterRowLayout.ts";

const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
) as NeighborhoodData;
const panels = zerbsterRowPanels(data);
test("Zerbster census: twelve numbered entrances, 180 north windows, 108 stair screens and five balcony levels", () => {
  assert.equal(panels.length, 26);
  const north = panels.filter((p) => p.side === "north"),
    south = panels.filter((p) => p.side === "south");
  assert.equal(north.length, 12);
  assert.equal(south.length, 12);
  const count = (side: typeof panels, kind: string) =>
    side.flatMap((p) => p.apertures).filter((o) => o.kind === kind).length;
  assert.equal(count(north, "entrance"), 12);
  assert.equal(count(north, "window"), 180);
  assert.equal(count(north, "screen"), 108);
  assert.deepEqual(
    north.map((p) => p.entranceNumber).sort((a, b) => a - b),
    Array.from({ length: 12 }, (_, i) => 1 + 2 * i),
  );
  // 120 is the reconstruction schedule; tree-hidden repetitions remain provisional.
  assert.equal(count(south, "balcony"), 120);
  assert.equal(count(south, "window"), 120);
  for (const p of north) assert.ok(p.normal.z < -0.99);
  for (const p of south) assert.ok(p.normal.z > 0.99);
});

test("Zerbster openings fit the measured source polygons, never overlap, and remain below original roofs", () => {
  for (const p of panels)
    for (const [index, o] of p.apertures.entries()) {
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          assert.ok(
            insideCourtyardPolygon(
              o.x + (sx * o.width) / 2,
              o.y + (sy * o.height) / 2,
              p.polygon,
            ),
            `${p.buildingId} ${o.kind} outside source`,
          );
      for (const other of p.apertures.slice(index + 1))
        assert.ok(
          Math.abs(o.x - other.x) >= (o.width + other.width) / 2 ||
            Math.abs(o.y - other.y) >= (o.height + other.height) / 2,
          `${p.buildingId} overlapping apertures`,
        );
    }
});

test("Only selected original triangle pairs are replaced; unrelated buildings, party walls and source arrays stay unchanged", () => {
  const before = JSON.stringify(data);
  for (const b of data.buildings) {
    const retained = zerbsterRowContextWalls(b),
      selected = panels.filter((p) => p.buildingId === b.id);
    if (!selected.length) {
      assert.strictEqual(retained, b.walls);
      continue;
    }
    const offsets = new Set(
      selected.flatMap((p) => p.source.sourceTriangleOffsets),
    );
    assert.equal(b.walls.length - retained.length, selected.length * 18);
    assert.deepEqual(
      retained,
      b.walls.filter((_, i) => !offsets.has(Math.floor(i / 9) * 9)),
    );
    assert.equal(
      selected.filter((p) => p.side === "end").length,
      selected[0].module === 0 || selected[0].module === 11 ? 1 : 0,
    );
  }
  assert.equal(JSON.stringify(data), before);
});

test("Every window, door, vent and stair screen has an actual hole through its replacement source wall", () => {
  const material = new MeshBasicMaterial({ side: DoubleSide }),
    ray = new Raycaster();
  for (const p of panels) {
    const geometry = zerbsterRowWallGeometry(p),
      mesh = new Mesh(geometry, material);
    mesh.updateMatrixWorld();
    for (const o of p.apertures) {
      ray.set(new Vector3(o.x, o.y, 1), new Vector3(0, 0, -1));
      assert.equal(
        ray.intersectObject(mesh).length,
        0,
        `${p.buildingId} ${o.kind} blocked`,
      );
    }
    ray.set(
      new Vector3((p.bounds.left + p.bounds.right) / 2, p.bounds.top - 0.2, 1),
      new Vector3(0, 0, -1),
    );
    assert.ok(ray.intersectObject(mesh).length > 0);
    geometry.dispose();
  }
  material.dispose();
});
