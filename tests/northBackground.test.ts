import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  NORTH_BACKGROUND_REGION,
  northBackgroundLayout,
} from "../src/neighborhood/northBackgroundLayout.ts";
import { northLandscapeLayout } from "../src/neighborhood/northLandscapeLayout.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import { treePlantingIssue } from "../src/neighborhood/treePlantingSurfaces.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const original = JSON.stringify(data),
  layout = northBackgroundLayout(data);
const roofAt = (x: number, z: number) =>
  data.buildings.some((b) => {
    if (
      x < b.bounds[0] - 1 ||
      x > b.bounds[2] + 1 ||
      z < b.bounds[1] - 1 ||
      z > b.bounds[3] + 1
    )
      return false;
    for (let i = 0; i < b.roofs.length; i += 9)
      if (
        pointInGroundPolygon(x, z, [
          [b.roofs[i], b.roofs[i + 2]],
          [b.roofs[i + 3], b.roofs[i + 5]],
          [b.roofs[i + 6], b.roofs[i + 8]],
        ])
      )
        return true;
    return false;
  });

test("the northern strip has one ground owner, with no lawn/path overlap or uncovered seams", () => {
  const surfaces = [...layout.lawns, ...layout.surfaces.map((p) => p.polygon)];
  let samples = 0;
  for (let z = -152.913; z < -109.4; z += 0.31)
    for (let x = 136.123; x < 166; x += 0.31) {
      if (!pointInGroundPolygon(x, z, NORTH_BACKGROUND_REGION)) continue;
      const count = surfaces.filter((p) =>
        pointInGroundPolygon(x, z, p),
      ).length;
      assert.equal(
        count,
        roofAt(x, z) ? 0 : 1,
        `surface ownership at ${x},${z}`,
      );
      samples++;
    }
  assert.ok(samples > 12000);
  assert.equal(JSON.stringify(data), original, "source survey arrays changed");
});

test("formal paths connect to the western branch, diagonal shortcut and retained street join", () => {
  const paved = layout.paths.filter((p) => p.kind === "paved"),
    soil = layout.paths.find((p) => p.kind === "soil")!;
  for (const [x, z] of [
    [144.4, -147.6],
    [145.45, -136.9],
    [146.76, -101.85],
    [163.2, -109.5],
  ])
    assert.ok(
      paved.some((p) => pointInGroundPolygon(x, z, p.polygon)),
      `open path join ${x},${z}`,
    );
  assert.ok(pointInGroundPolygon(145.45, -136.9, soil.polygon));
  assert.ok(pointInGroundPolygon(158.1, -119.5, soil.polygon));
  const grass = northLandscapeLayout(data).lawns;
  assert.ok(
    grass.some((p) => pointInGroundPolygon(159.7, -126, p.polygon)),
    "former bare corridor stays uncovered",
  );
  assert.ok(
    !grass.some((p) => pointInGroundPolygon(144.5, -145, p.polygon)),
    "grass across formal paving",
  );
});

test("new strip surfaces follow source terrain triangles and face upward", () => {
  const geometry = groundSurfaceGeometry(
    data,
    [...layout.lawns, ...layout.surfaces.map((p) => p.polygon)].map(
      (polygon) => ({
        polygon,
        color: "#999988",
        pitch: [1000, 1000],
        gap: 0,
      }),
    ),
    0.003,
  );
  const p = geometry.getAttribute("position"),
    n = geometry.getAttribute("normal");
  assert.ok(p.count > 300);
  for (let i = 0; i < p.count; i++) {
    assert.ok(
      Math.abs(
        p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)) - 0.003,
      ) < 0.000002,
    );
    assert.ok(n.getY(i) > 0.9);
  }
  geometry.dispose();
});

test("the common tree gate rejects the new paved path and permits grass/worn soil", () => {
  const at = (x: number, z: number) =>
    treePlantingIssue(data, {
      id: "north-strip-regression-probe",
      crownRadius: 2,
      position: [x, terrainSurfaceHeight(data, x, z), z],
    });
  assert.notEqual(at(144.4, -145), null, "tree allowed on new pavement");
  assert.equal(
    at(158.1, -119.5),
    null,
    "worn soil incorrectly treated as asphalt",
  );
  assert.equal(at(159.7, -126), null, "new lawn missing from soil catalogue");
});
