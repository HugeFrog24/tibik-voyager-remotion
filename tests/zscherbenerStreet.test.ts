import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { terrainSurfaceHeight } from "../src/neighborhood/neighborhoodData.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import {
  streetLampsLayout,
  zscherbenerStreetPaint,
} from "../src/neighborhood/zscherbenerStreetLayout.ts";
import { readPresetProps, presetHash } from "./helpers/compositionPresets.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const insideBuilding = (x: number, z: number) =>
  data.buildings.some(
    (b) =>
      x > b.bounds[0] && x < b.bounds[2] && z > b.bounds[1] && z < b.bounds[3],
  );
const roadDistance = (x: number, z: number) => {
  const points = data.paths.find((p) => p.id === 159845921)!.points;
  return Math.min(
    ...points.slice(1).map((b, i) => {
      const a = points[i],
        dx = b[0] - a[0],
        dz = b[2] - a[2];
      const t = Math.max(
        0,
        Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)),
      );
      return Math.hypot(x - a[0] - t * dx, z - a[2] - t * dz);
    }),
  );
};

test("nine curb-registered lamps keep their street/rear designs and ground contact outside buildings", () => {
  const lamps = streetLampsLayout(data);
  assert.equal(lamps.length, 9);
  assert.equal(new Set(lamps.map((l) => l.id)).size, 9);
  assert.deepEqual(
    lamps.filter((l) => l.kind !== "street").map((l) => l.kind),
    ["compact", "old-green"],
  );
  for (const l of lamps) {
    const [x, y, z] = l.position;
    assert.equal(y, terrainSurfaceHeight(data, x, z));
    assert.ok(!insideBuilding(x, z), l.id);
    const reach = l.arm + 0.5;
    assert.ok(
      !insideBuilding(x + l.toward[0] * reach, z + l.toward[1] * reach),
      `${l.id} head`,
    );
    assert.ok(l.height > 4 && l.height < 10);
    if (l.id.startsWith("main")) {
      assert.deepEqual(l.toward, [0, 1]);
      assert.ok(roadDistance(x, z) > 4.9 && roadDistance(x, z) < 5.2);
    }
  }
});

test("main-road stop/guide lines remain distinct from the existing zebra and unmarked access roads", () => {
  const p = zscherbenerStreetPaint();
  assert.equal(p.filter((p) => p.kind === "stop").length, 2);
  assert.equal(p.filter((p) => p.kind === "crossing-guide").length, 16);
  assert.equal(p.filter((p) => p.kind === "parking").length, 30);
  for (const q of p) {
    for (const [x, z] of q.polygon) {
      assert.ok(!insideBuilding(x, z), q.id);
      if (q.kind !== "parking") {
        assert.ok(roadDistance(x, z) < 3.86, q.id);
        assert.ok(x < -25.7, "existing zebra kept clear");
      } else assert.ok(x >= -179.1 && x <= -165.8 && z >= 99.6 && z < 104.5);
    }
    if (q.kind === "center")
      assert.ok(q.polygon.every(([x]) => x < -189 || x > -175));
  }
});

test("thin road paint follows actual source terrain triangles at every rendered vertex", () => {
  const g = groundSurfaceGeometry(
    data,
    zscherbenerStreetPaint().map((p) => ({
      polygon: p.polygon,
      color: "#ddd9c8",
      pitch: [1000, 1000],
      gap: 0,
    })),
    0.008,
  );
  const p = g.getAttribute("position");
  assert.ok(p.count > 300);
  for (let i = 0; i < p.count; i++)
    assert.ok(
      Math.abs(
        p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)) - 0.008,
      ) < 2e-6,
    );
  g.dispose();
});

test("all completed building faces, terrain cuts, eastern zebra and ten building presets retain the previous pass", () => {
  const f: {
    files: Record<string, string>;
    presets: { id: string; defaultPropsSha256: string }[];
  } = JSON.parse(
    readFileSync("tests/fixtures/zscherbener-street-preservation.json", "utf8"),
  );
  for (const [path, hash] of Object.entries(f.files))
    assert.equal(
      createHash("sha256").update(readFileSync(path)).digest("hex"),
      hash,
      path,
    );
  const root = readFileSync("src/Root.tsx", "utf8");
  assert.equal(
    f.presets.filter((p) => p.id.startsWith("HalleZscherbener12To15")).length,
    10,
  );
  for (const p of f.presets)
    assert.equal(
      presetHash(readPresetProps(root, p.id)),
      p.defaultPropsSha256,
      p.id,
    );
});
