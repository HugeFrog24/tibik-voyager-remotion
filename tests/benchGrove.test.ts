import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  BoxGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Raycaster,
  Vector3,
} from "three";
import {
  BENCH_GROVE,
  benchGroveLayout,
} from "../src/neighborhood/benchGroveLayout.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync(
    new URL(
      "../public/neighborhood/halle-oebisfelder/scene.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
test("the grove's north/south tree rows and opposing benches leave an east-west walk-through", () => {
  const m = benchGroveLayout(data),
    c = BENCH_GROVE,
    material = new MeshBasicMaterial();
  assert.equal(m.trees.length, 6);
  for (const t of m.trees) {
    assert.ok(Math.abs(t.position[2] - c.center[1]) > 2.5);
    assert.ok(t.height * 0.5 > 2.7);
  }
  assert.equal(m.benches.length, 4);
  for (const b of m.benches) {
    assert.ok(
      Math.abs(Math.abs(b.yaw) - Math.PI / 6) < 1e-8,
      "bench must follow the hexagonal angle",
    );
    assert.ok(
      b.facing[0] * (c.center[0] - b.center[0]) +
        b.facing[1] * (c.center[1] - b.center[2]) >
        0,
      "bench must face the interior",
    );
  }
  for (const b of m.boxes) {
    const geometry = new BoxGeometry(...b.scale),
      mesh = new Mesh(geometry, material);
    mesh.position.set(...b.position);
    mesh.rotation.y = b.rotationY ?? 0;
    mesh.updateMatrixWorld();
    for (const z of [c.center[1] - 0.9, c.center[1], c.center[1] + 0.9])
      for (const y of [8.8, 9.5, 10.2])
        assert.equal(
          new Raycaster(
            new Vector3(2, y, z),
            new Vector3(1, 0, 0),
            0,
            19,
          ).intersectObject(mesh).length,
          0,
          "bench blocks passage",
        );
    geometry.dispose();
  }
  material.dispose();
});
test("near-ground foliage blocks north/south views while the east-west corridor stays open", () => {
  const m = benchGroveLayout(data),
    c = BENCH_GROVE,
    geometry = new IcosahedronGeometry(1, 2),
    material = new MeshBasicMaterial(),
    mesh = new InstancedMesh(geometry, material, m.foliage.length),
    o = new Object3D();
  m.foliage.forEach((v, i) => {
    o.position.set(...v.position);
    o.scale.set(...v.scale);
    o.rotation.set(0, i * 2.39, 0);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.computeBoundingSphere();
  mesh.updateMatrixWorld();
  for (const x of [5, 7.3, 11.5, 15.7, 18])
    for (const y of [8.8, 9.9, 11.0])
      for (const side of [-1, 1]) {
        const ray = new Raycaster(
          new Vector3(x, y, c.center[1]),
          new Vector3(0, 0, side),
          0,
          4.7,
        );
        assert.ok(
          ray.intersectObject(mesh).length > 0,
          "grove side is see-through",
        );
      }
  for (const z of [c.center[1] - 0.6, c.center[1], c.center[1] + 0.6])
    for (const y of [8.8, 9.5, 10.2])
      assert.equal(
        new Raycaster(
          new Vector3(2, y, z),
          new Vector3(1, 0, 0),
          0,
          19,
        ).intersectObject(mesh).length,
        0,
        "foliage blocks the passage",
      );
  for (const z of [c.center[1] - 1.9, c.center[1] + 1.9])
    for (const side of [-1, 1])
      assert.ok(
        new Raycaster(
          new Vector3(c.center[0], 9.5, z),
          new Vector3(side, 0, 0),
          0,
          11,
        ).intersectObject(mesh).length > 0,
        "pentagon must wrap the ends outside the narrow entry gaps",
      );
  geometry.dispose();
  material.dispose();
  mesh.dispose();
});
