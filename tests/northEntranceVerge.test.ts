import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { northLandscapeLayout } from "../src/neighborhood/northLandscapeLayout.ts";
import { northLandscapeExclusions } from "../src/neighborhood/northLandscapeExclusions.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);

test("the marked north bike-stand rectangle has turf without paving, building or existing-lawn overlap", () => {
  const lawns = northLandscapeLayout(data).lawns;
  const infill = lawns.filter(
    (p) => p.id === "north-entrance-bike-verge-infill",
  );
  const other = lawns.filter(
    (p) => p.id !== "north-entrance-bike-verge-infill",
  );
  const cuts = northLandscapeExclusions(data);
  assert.ok(infill.length);
  // Actual image rays at 00:33, including the shared social-safe camera shift.
  for (const [x, z] of [
    [13.908282, -30.619302],
    [13.688388, -31.089787],
    [13.472351, -31.561244],
    [13.744861, -32.128794],
  ])
    assert.ok(
      infill.some((p) => pointInGroundPolygon(x, z, p.polygon)),
      "satellite patch remains exposed",
    );
  for (const p of infill) {
    const x = p.polygon.reduce((sum, v) => sum + v[0], 0) / p.polygon.length;
    const z = p.polygon.reduce((sum, v) => sum + v[1], 0) / p.polygon.length;
    assert.ok(
      !cuts.some((q) => pointInGroundPolygon(x, z, q)),
      "turf over a reserved surface",
    );
    assert.ok(
      !other.some((q) => pointInGroundPolygon(x, z, q.polygon)),
      "coplanar lawn overlap",
    );
  }
  const floor = groundSurfaceGeometry(
    data,
    infill.map((p) => ({
      polygon: p.polygon,
      color: "#7b8559",
      pitch: [1000, 1000],
      gap: 0,
    })),
    0.0025,
  );
  try {
    const positions = floor.getAttribute("position");
    assert.ok(positions.count > 0);
    for (let i = 0; i < positions.count; i++)
      assert.ok(
        Math.abs(
          positions.getY(i) -
            terrainSurfaceHeight(data, positions.getX(i), positions.getZ(i)) -
            0.0025,
        ) < 2e-6,
        "turf leaks below the terrain",
      );
  } finally {
    floor.dispose();
  }
});
