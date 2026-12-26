import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  ShapeUtils,
  Vector2,
  Vector3,
} from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { easternStreetGeometries } from "../src/neighborhood/easternStreetGeometry.ts";
import {
  easternStreetLamps,
  easternStreetPlan,
  streetWalkOffset,
} from "../src/neighborhood/zscherbenerEastStreetLayout.ts";
import { streetLampsLayout } from "../src/neighborhood/zscherbenerStreetLayout.ts";
import { zebraCrossingLayout } from "../src/neighborhood/zebraCrossingLayout.ts";
type Point = readonly [number, number];
const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const plan = easternStreetPlan(data);
const inside = (p: Point, poly: readonly Point[]) => {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      odd = !odd;
  }
  return odd;
};
const triangulate = (poly: readonly Point[]) =>
  ShapeUtils.triangulateShape(
    poly.map(([x, z]) => new Vector2(x, z)),
    [],
  ).map((t) => t.map((i) => poly[i]));
// SAT tests positive-area intersection of convex source/render triangles;
// touching street/footprint edges are not treated as an interior collision.
const overlaps = (a: readonly Point[], b: readonly Point[]) =>
  ![a, b].some((poly) =>
    poly.some((p, i) => {
      const q = poly[(i + 1) % poly.length],
        nx = q[1] - p[1],
        nz = p[0] - q[0],
        n = Math.hypot(nx, nz);
      if (n < 1e-8) return false;
      const aa = a.map(([x, z]) => (x * nx + z * nz) / n),
        bb = b.map(([x, z]) => (x * nx + z * nz) / n);
      return (
        Math.max(...aa) <= Math.min(...bb) + 1e-5 ||
        Math.max(...bb) <= Math.min(...aa) + 1e-5
      );
    }),
  );

test("rendered road stays continuous through the retained street chain, zebra and eastern junction", () => {
  const g = easternStreetGeometries(data, plan),
    material = new MeshBasicMaterial({ side: DoubleSide }),
    mesh = new Mesh(g.roads, material);
  mesh.updateMatrixWorld();
  const axis = [159845921, 1279374831, 1279374832].flatMap((id, i) =>
    data.paths
      .find((p) => p.id === id)!
      .points.slice(i ? 1 : 0)
      .map(([x, , z]) => [x, z]),
  );
  for (let x = -75.5; x < 213.5; x += 4) {
    const i = axis.findIndex(
        (b, i) => i > 0 && axis[i - 1][0] <= x && b[0] >= x,
      ),
      a = axis[i - 1],
      b = axis[i];
    const z = a[1] + ((x - a[0]) * (b[1] - a[1])) / (b[0] - a[0]);
    for (const v of [-3.35, 0, 3.35]) {
      const hits = new Raycaster(
        new Vector3(x, 40, z + v),
        new Vector3(0, -1, 0),
      ).intersectObject(mesh);
      assert.ok(hits.length, `continuous road at ${x}/${v}`);
      assert.ok(
        Math.abs(
          hits[0].point.y - terrainSurfaceHeight(data, x, z + v) - 0.002,
        ) < 3e-6,
      );
    }
  }
  for (const p of [
    [-66.2, 45],
    [-45.6, 63],
    [19.9, 59],
    [36.3, 61],
    [200.9, 22],
    [110, 64.5],
  ] as Point[])
    assert.ok(
      plan.roads.some((s) => inside(p, s.polygon)),
      `connected side road ${p}`,
    );
  Object.values(g).forEach((r) => r.dispose());
  material.dispose();
});

test("asphalt, sidewalks and curb returns do not overlap any retained building footprint", () => {
  for (const surface of [...plan.roads, ...plan.walks, ...plan.kerbs]) {
    const xs = surface.polygon.map((p) => p[0]),
      zs = surface.polygon.map((p) => p[1]);
    const bounds = [
      Math.min(...xs),
      Math.min(...zs),
      Math.max(...xs),
      Math.max(...zs),
    ];
    const triangles = triangulate(surface.polygon);
    for (const building of data.buildings) {
      const b = building.bounds;
      if (
        bounds[2] <= b[0] ||
        bounds[0] >= b[2] ||
        bounds[3] <= b[1] ||
        bounds[1] >= b[3]
      )
        continue;
      for (let i = 0; i < building.ground.length; i += 9) {
        const source = [0, 3, 6].map(
          (k): Point => [building.ground[i + k], building.ground[i + k + 2]],
        );
        assert.ok(
          triangles.every((t) => !overlaps(t, source)),
          `${surface.id} / ${building.id}`,
        );
      }
    }
  }
});

test("every shallow surface follows source DGM triangles, with low kerbs at the zebra and school car gate", () => {
  const g = easternStreetGeometries(data, plan);
  for (const key of ["roads", "walks", "kerbs", "paint", "repairs"] as const) {
    const p = g[key].getAttribute("position");
    assert.ok(p.count > 100);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        offset =
          key === "roads"
            ? 0.002
            : key === "paint"
              ? 0.009
              : streetWalkOffset(x) + (key === "repairs" ? 0.001 : 0);
      assert.ok(
        Math.abs(p.getY(i) - terrainSurfaceHeight(data, x, z) - offset) < 3e-6,
        `${key} terrain contact`,
      );
    }
  }
  for (const x of [-23.5, -22.1, -20.5, -17, -15.5, -14])
    assert.ok(
      streetWalkOffset(x) < 0.00801,
      "no raised curb across the accessible crossing/drive",
    );
  Object.values(g).forEach((r) => r.dispose());
});

test("seven eastern lanterns sit on sidewalks clear of the original nine fixtures and face the carriageway", () => {
  const lamps = easternStreetLamps(data),
    old = streetLampsLayout(data);
  assert.equal(lamps.length, 7);
  assert.equal(new Set([...lamps, ...old].map((l) => l.id)).size, 16);
  for (const l of lamps) {
    const [x, y, z] = l.position;
    assert.ok(
      plan.walks.some((s) => inside([x, z], s.polygon)),
      l.id,
    );
    assert.ok(!plan.roads.some((s) => inside([x, z], s.polygon)), l.id);
    assert.equal(y, terrainSurfaceHeight(data, x, z) + streetWalkOffset(x));
    for (const p of old)
      assert.ok(Math.hypot(x - p.center[0], z - p.center[1]) > 3);
    assert.ok(
      plan.roads.some((s) =>
        inside(
          [x + l.toward[0] * (l.arm + 0.5), z + l.toward[1] * (l.arm + 0.5)],
          s.polygon,
        ),
      ),
      `${l.id} head reaches the street`,
    );
  }
});

test("continued paint remains off all seven original zebra stripes; covers and drains stay within the road", () => {
  const stripes = zebraCrossingLayout(data).stripes;
  assert.equal(stripes.length, 7);
  for (const mark of plan.marks) {
    for (const a of triangulate(mark.polygon))
      for (const stripe of stripes)
        for (const b of triangulate(stripe))
          assert.ok(!overlaps(a, b), mark.id);
  }
  for (const fixture of [...plan.covers, ...plan.drains])
    assert.ok(plan.roads.some((s) => inside(fixture.center, s.polygon)));
});

test("the completed western signal assemblies retain the previous pass byte for byte", () => {
  const frozen: { files: Record<string, string> } = JSON.parse(
    readFileSync("tests/fixtures/zscherbener-east-preservation.json", "utf8"),
  );
  for (const [path, hash] of Object.entries(frozen.files))
    assert.equal(
      createHash("sha256").update(readFileSync(path)).digest("hex"),
      hash,
      path,
    );
});
