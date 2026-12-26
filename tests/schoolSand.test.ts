import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  schoolSandPatches,
  sandReliefHeight,
  type SandPatch,
} from "../src/neighborhood/schoolSandLayout.ts";
import { schoolSandGeometry } from "../src/neighborhood/schoolSandGeometry.ts";
import { terrainSurfaceHeight } from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { NEST_SWING } from "../src/neighborhood/nestSwingLayout.ts";
const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const patches = schoolSandPatches();
test("five sand polygons retain their registered borders, smooth real mesh and equipment clearings", () => {
  assert.equal(patches.length, 5);
  for (const p of patches) {
    for (const a of p.polygon)
      assert.ok(Math.abs(sandReliefHeight(p, ...a)) < 1e-9);
    for (const a of p.clearings) assert.equal(sandReliefHeight(p, a.x, a.z), 0);
    const g = schoolSandGeometry(data, [p]),
      v = g.attributes.position,
      n = g.attributes.normal;
    let min = Infinity,
      max = -Infinity;
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        z = v.getZ(i),
        h = v.getY(i) - terrainSurfaceHeight(data, x, z) - p.top;
      assert.ok(
        h >= -2e-6 && h < 0.221,
        "relief below original terrain or implausibly tall",
      );
      assert.ok(Math.abs(h - sandReliefHeight(p, x, z)) < 3e-6);
      assert.ok(n.getY(i) > 0.2, "invalid/inverted sand normal");
      min = Math.min(min, h);
      max = Math.max(max, h);
    }
    assert.ok(max - min > 0.075, `${p.id} still flat`);
    assert.ok(v.count < 100000, "unbounded tessellation");
    g.dispose();
    const center = p.polygon.reduce(
      (s, a) => [
        s[0] + a[0] / p.polygon.length,
        s[1] + a[1] / p.polygon.length,
      ],
      [0, 0],
    );
    if (pointInGroundPolygon(center[0], center[1], p.polygon))
      assert.ok(Number.isFinite(sandReliefHeight(p, center[0], center[1])));
  }
  const swing = patches[2];
  for (let x = -2.6; x <= 2.6; x += 0.1)
    for (let z = -0.8; z <= 0.8; z += 0.1)
      assert.equal(
        sandReliefHeight(
          swing,
          NEST_SWING.center[0] + x,
          NEST_SWING.center[1] + z,
        ),
        0,
        "mound invades swing rider clearance",
      );
});

test("mound field is aperiodic at cell and multi-cell offsets, with unique patterns in all sandboxes", () => {
  const p: SandPatch = {
    id: "aperiodicity probe",
    polygon: [
      [-50, -50],
      [50, -50],
      [50, 50],
      [-50, 50],
    ],
    color: "#b09a74",
    top: 0.045,
    seed: 200,
    clearings: [],
  };
  const correlation = (a: number[], b: number[]) => {
    const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length,
      ma = mean(a),
      mb = mean(b);
    let dot = 0,
      aa = 0,
      bb = 0;
    a.forEach((v, i) => {
      dot += (v - ma) * (b[i] - mb);
      aa += (v - ma) ** 2;
      bb += (b[i] - mb) ** 2;
    });
    return dot / Math.sqrt(aa * bb);
  };
  for (const lag of [0.72, 1.44, 2.88, 5.76])
    for (const axis of [0, 1]) {
      const a: number[] = [],
        b: number[] = [];
      for (let x = -8; x < 8; x += 0.19)
        for (let z = -8; z < 8; z += 0.19) {
          a.push(sandReliefHeight(p, x, z));
          b.push(
            sandReliefHeight(
              p,
              x + (axis === 0 ? lag : 0),
              z + (axis === 1 ? lag : 0),
            ),
          );
        }
      assert.ok(
        Math.abs(correlation(a, b)) < 0.2,
        `repeated mound stamp at ${lag}m axis${axis}`,
      );
    }
  const signatures = patches.map((p) =>
    Array.from({ length: 64 }, (_, i) =>
      sandReliefHeight(
        {
          ...p,
          polygon: [
            [-50, -50],
            [50, -50],
            [50, 50],
            [-50, 50],
          ],
          clearings: [],
          swingClearance: false,
        },
        (i % 8) * 0.23,
        Math.floor(i / 8) * 0.23,
      ).toFixed(7),
    ).join(","),
  );
  assert.equal(new Set(signatures).size, 5);
});
