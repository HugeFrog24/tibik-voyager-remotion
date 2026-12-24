import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from "three";
import {
  AULA_CELLAR,
  aulaCellarLayout,
  aulaCellarContains,
  cellarPoint,
} from "../src/neighborhood/aulaCellarLayout.ts";
import {
  westPanels,
  aulaTerraceLayout,
} from "../src/neighborhood/schoolWestLayout.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { FAN_BENCH } from "../src/neighborhood/fanBenchLayout.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync(
    new URL(
      "../public/neighborhood/halle-oebisfelder/scene.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
test("cellar steps descend continuously beside the existing upward terrace flight", () => {
  const c = AULA_CELLAR,
    m = aulaCellarLayout(data),
    terrace = aulaTerraceLayout(
      westPanels(data).find((p) => p.source.profile === "aula")!,
      data,
    );
  assert.ok(
    c.outMax < terrace.stairCenterOut - terrace.stairWidth / 2 - 0.2,
    "cellar intersects terrace stairs",
  );
  assert.equal(m.steps.length, 13);
  for (let i = 0; i < m.steps.length; i++) {
    assert.ok(Math.abs(m.steps[i].y - (m.top - (i + 1) * m.rise)) < 1e-8);
    if (i > 0) assert.ok(m.steps[i].u < m.steps[i - 1].u);
  }
  assert.ok(Math.abs(m.steps.at(-1)!.y - m.floor) < 1e-8);
  const benchU = new Vector3(FAN_BENCH.center[0], 0, FAN_BENCH.center[1])
    .sub(m.panel.origin)
    .dot(m.panel.tangent);
  assert.ok(
    Math.abs(m.topU - benchU) < 1e-8,
    "cellar mouth must align with the bench middle",
  );
  assert.ok(
    Math.abs(terrace.stairStartU + terrace.stairRun - benchU) < 1e-8,
    "terrace stair foot must align with cellar mouth",
  );
  for (const [u, out, inside] of [
    [3, 4.2, true],
    [3, 7, false],
    [6, 4.2, false],
    [0, 4.2, false],
  ] as const) {
    const p = cellarPoint(data, u, 0, out);
    assert.equal(aulaCellarContains(data, p.x, p.z), inside);
  }
  assert.ok(m.boxes.every((b) => b.scale.every((s) => s > 0)));
});
test("an opaque cellar leaf closes the doorway and its handle is left when looking down the stairs", () => {
  const m = aulaCellarLayout(data),
    material = new MeshBasicMaterial();
  const meshes = m.boxes.map((b) => {
    const mesh = new Mesh(new BoxGeometry(...b.scale), material);
    mesh.position.set(...b.position);
    mesh.updateMatrixWorld();
    return mesh;
  });
  const hits = new Raycaster(
    new Vector3(0.5, m.floor + 1.1, m.door.out),
    new Vector3(-1, 0, 0),
    0,
    0.5,
  ).intersectObjects(meshes);
  assert.ok(hits.length > 0, "doorway has no solid leaf");
  assert.equal(
    m.boxes[meshes.findIndex((mesh) => mesh === hits[0].object)].color,
    "#707b72",
  );
  assert.ok(m.door.leftHandleOut > m.door.out);
  meshes.forEach((mesh) => mesh.geometry.dispose());
  material.dispose();
});
