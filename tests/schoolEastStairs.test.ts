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
  eastPanels,
  gymEntranceStairsLayout,
} from "../src/neighborhood/schoolEastLayout.ts";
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
test("Turnhalle flights have open recesses under their treads while the center block remains solid", () => {
  const panel = eastPanels(data).find((p) => p.source.profile === "gym-hall")!;
  const m = gymEntranceStairsLayout(panel, data),
    material = new MeshBasicMaterial();
  const meshes = m.boxes.map((b) => {
    const mesh = new Mesh(new BoxGeometry(...b.scale), material);
    mesh.position.set(...b.position);
    mesh.rotation.z = b.rotationZ ?? 0;
    mesh.updateMatrixWorld();
    return mesh;
  });
  for (const f of m.flights)
    for (const t of [0.25, 0.5]) {
      const u = f.start + (f.foot - f.start) * t,
        y = m.entry.groundAt(u, 0.95) + 0.25;
      assert.equal(
        new Raycaster(
          new Vector3(u, y, 3),
          new Vector3(0, 0, -1),
          0,
          2.78,
        ).intersectObjects(meshes).length,
        0,
        "solid infill blocks a storage recess",
      );
    }
  assert.ok(
    new Raycaster(
      new Vector3(m.entry.center, m.entry.floor - 0.5, 3),
      new Vector3(0, 0, -1),
      0,
      3,
    ).intersectObjects(meshes).length > 0,
    "center block must remain solid",
  );
  assert.ok(m.boxes.every((b) => b.scale.every((s) => s > 0)));
  meshes.forEach((m) => m.geometry.dispose());
  material.dispose();
});
