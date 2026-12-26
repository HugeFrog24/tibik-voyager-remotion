import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import { westLandscapeLayout } from "../src/neighborhood/westLandscapeLayout.ts";
import { easternStreetPlan } from "../src/neighborhood/zscherbenerEastStreetLayout.ts";
import { mediMobilGround } from "../src/neighborhood/mediMobilLayout.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);

test("Am Gastronom junction and access road have no overlying west lawn triangles or grass tufts", () => {
  const source = JSON.stringify(data),
    layout = westLandscapeLayout(data),
    street = easternStreetPlan(data);
  const hard = [
    ...street.roads,
    ...street.walks,
    ...street.kerbs,
    ...mediMobilGround(data),
  ];
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const makeMesh = (polygons: [number, number][][]) => {
    const geometry = groundSurfaceGeometry(
      data,
      polygons.map((polygon) => ({
        polygon,
        color: "white",
        pitch: [1000, 1000],
        gap: 0,
      })),
      0.0045,
    );
    const mesh = new Mesh(geometry, material);
    mesh.updateMatrixWorld();
    return mesh;
  };
  const turf = makeMesh(layout.grass),
    original = makeMesh([data.westGrassBoundary]);
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 100);
  let tested = 0,
    positiveControl = 0;
  try {
    // Independent spatial grid: samples actual emitted terrain triangles,
    // including the curved mouth rather than only testing the exclusion helper.
    for (let x = -74.875; x < -60; x += 0.25)
      for (let z = -39.875; z < 55; z += 0.25) {
        if (!hard.some((p) => pointInGroundPolygon(x, z, p.polygon))) continue;
        ray.ray.origin.set(x, 50, z);
        if (ray.intersectObject(original).length) positiveControl++;
        assert.equal(
          ray.intersectObject(turf).length,
          0,
          `grass over street at ${x},${z}`,
        );
        assert.equal(
          layout.isGrass(x, z),
          false,
          `grass blades allowed on street at ${x},${z}`,
        );
        tested++;
      }
    assert.ok(tested > 5000, `only ${tested} street samples`);
    assert.ok(
      positiveControl > 500,
      "original rectangular lawn must expose the regression",
    );
    // The correction must retain nearby real garden ground.
    assert.ok(layout.isGrass(-62, 30));
    ray.ray.origin.set(-62, 50, 30);
    assert.ok(ray.intersectObject(turf).length);
    assert.equal(JSON.stringify(data), source);
    console.log(
      JSON.stringify({
        streetSamples: tested,
        originalLawnOverStreetSamples: positiveControl,
        finalOverlaps: 0,
      }),
    );
  } finally {
    turf.geometry.dispose();
    original.geometry.dispose();
    material.dispose();
  }
});
