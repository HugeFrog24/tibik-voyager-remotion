import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { campusCoverage } from "../src/neighborhood/campusCoverageLayout.ts";
import { campusCoverageInput } from "../scripts/lib/campus-coverage-input.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";

const source = readFileSync("public/neighborhood/halle-oebisfelder/scene.json");
const data: NeighborhoodData = JSON.parse(source.toString());
const contains = (polygons: [number, number][][], x: number, z: number) =>
  polygons.some((p) => pointInGroundPolygon(x, z, p));

test("compiled coverage remains bound to the actual survey and current registered surface owners", () => {
  assert.equal(
    campusCoverage.sourceSha256,
    createHash("sha256").update(source).digest("hex"),
  );
  assert.equal(
    campusCoverage.inputSha256,
    createHash("sha256")
      .update(JSON.stringify(campusCoverageInput(data)))
      .digest("hex"),
  );
});

test("confirmed image-ray gaps have continuous turf or paving, including all four inner courts", () => {
  const grass = [...campusCoverage.campusGrass, ...campusCoverage.northGrass];
  for (const [x, z] of [
    [4.16, -30.04],
    [2.38, -30.7],
    [47.82, 13.68],
    [47.13, 14.15],
    [-25.68, 46.56],
    [-21.85, 47.52],
    [-70.18, 5.38],
    [-71.24, 35.81],
  ])
    assert.ok(contains(grass, x, z), `uncovered audited turf point ${x},${z}`);
  for (const [id, x, z] of [
    ["north-west", 8, -5],
    ["north-east", 25, -4],
    ["south-west", 5, 14],
    ["south-east", 30, 14],
  ] as const)
    assert.ok(
      contains(
        campusCoverage.courtyardPaving
          .filter((p) => p.id === id)
          .map((p) => p.polygon),
        x,
        z,
      ),
      `uncovered inner court ${id}`,
    );
});

test("new surface triangles stay above the actual terrain without competing grass and paving", () => {
  const grass = [...campusCoverage.campusGrass, ...campusCoverage.northGrass];
  const paving = [
    ...campusCoverage.courtyardPaving.map((p) => p.polygon),
    ...campusCoverage.servicePaving,
  ];
  for (const polygon of grass) {
    const x = polygon.reduce((sum, p) => sum + p[0], 0) / polygon.length;
    const z = polygon.reduce((sum, p) => sum + p[1], 0) / polygon.length;
    assert.ok(!contains(paving, x, z), "grass/paving ownership overlap");
  }
  const geometry = groundSurfaceGeometry(
    data,
    grass.map((polygon) => ({
      polygon,
      color: "#7b8559",
      pitch: [1000, 1000],
      gap: 0,
    })),
    0.0015,
  );
  try {
    const p = geometry.getAttribute("position");
    assert.ok(p.count > 0);
    for (let i = 0; i < p.count; i++)
      assert.ok(
        Math.abs(
          p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)) - 0.0015,
        ) < 3e-6,
        "new turf separates from the actual source triangles",
      );
  } finally {
    geometry.dispose();
  }
});

test("bench-grove relief troughs cannot sink under the orthophoto while their peaks remain uneven", () => {
  const geometry = groundSurfaceGeometry(
    data,
    [
      {
        polygon: [
          [3, 29.5],
          [20.6, 29.5],
          [20.6, 36.9],
          [3, 36.9],
        ],
        color: "#807458",
        pitch: [0.6, 0.6],
        gap: 0,
      },
    ],
    0.005,
    0.014,
  );
  try {
    const p = geometry.getAttribute("position"),
      offsets: number[] = [];
    for (let i = 0; i < p.count; i++)
      offsets.push(
        p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)),
      );
    assert.ok(
      Math.min(...offsets) >= 0.001 - 2e-6,
      "soil reveals satellite at a trough",
    );
    assert.ok(Math.max(...offsets) > 0.017, "soil relief was flattened");
  } finally {
    geometry.dispose();
  }
});

test("intentional below-ground geometry retains its requested depth", () => {
  const geometry = groundSurfaceGeometry(
    data,
    [
      {
        polygon: [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
        color: "#111111",
        pitch: [1, 1],
        gap: 0,
      },
    ],
    -0.04,
    0.01,
  );
  try {
    const p = geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++)
      assert.ok(
        p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)) < -0.025,
      );
  } finally {
    geometry.dispose();
  }
});
