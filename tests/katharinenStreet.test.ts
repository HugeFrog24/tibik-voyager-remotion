import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { katharinenStreetLayout } from "../src/neighborhood/katharinenStreetLayout.ts";
import { katharinenLayout } from "../src/neighborhood/katharinenLayout.ts";
import { northLandscapeLayout } from "../src/neighborhood/northLandscapeLayout.ts";
import {
  westPavingZones,
  pointInGroundPolygon as inside,
} from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
test("the junction covers the retained road alignment and joins both frontage and courtyard sidewalks", () => {
  const street = katharinenStreetLayout(data),
    k = katharinenLayout(data);
  for (const [x, z] of [
    [-27, -65],
    [-27, -50],
    [-27, -39],
    [-14, -42],
  ])
    assert.ok(inside(x, z, street.road));
  for (const [x, z] of [
    [-30.5, -35.5],
    [-31, -36],
    [-32, -40],
  ])
    assert.ok(street.walks.some((p) => inside(x, z, p)));
  const paths = westPavingZones();
  assert.ok(
    paths.some((p) => inside(-30.47, -35.0, p.polygon)),
    "courtyard approach no longer reaches sidewalk",
  );
  assert.equal(
    paths.some((p) => inside(-29.8, -38.8, p.polygon)),
    false,
    "old approach projects into carriageway",
  );
  for (const cover of k.covers)
    assert.ok(inside(cover.position[0], cover.position[2], k.apron));
  assert.equal(
    k.covers.length,
    2,
    "retain the two reference frontage covers without duplicates",
  );
  const geometry = groundSurfaceGeometry(
    data,
    [{ polygon: street.road, color: "#62676c", pitch: [1000, 1000], gap: 0 }],
    0.002,
  );
  try {
    const p = geometry.getAttribute("position");
    assert.ok(p.count > 100);
    for (let i = 0; i < p.count; i++)
      assert.ok(
        Math.abs(
          p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)) - 0.002,
        ) < 2e-6,
        "asphalt leaves source terrain",
      );
  } finally {
    geometry.dispose();
  }
});
test("new street surfaces have no lawn overlay while the planted corner remains grass", () => {
  const street = katharinenStreetLayout(data),
    lawns = northLandscapeLayout(data).lawns;
  let samples = 0;
  for (let x = -35.17; x < 10; x += 1.3)
    for (let z = -85.13; z < -34; z += 1.3)
      if (
        [street.road, street.parking, ...street.walks].some((p) =>
          inside(x, z, p),
        )
      ) {
        samples++;
        assert.equal(
          lawns.some((p) => inside(x, z, p.polygon)),
          false,
          `grass on street ${x},${z}`,
        );
      }
  assert.ok(samples > 200);
  assert.equal(
    inside(-17, -52, street.road),
    false,
    "asphalt must not fill the planted island",
  );
});
