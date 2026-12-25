import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from "three";
import { horizontalBasisRotation } from "../src/neighborhood/sceneGeometry.ts";
import {
  attachedWallGeometry,
  katharinenAttachedContextWalls,
  katharinenAttachedPanels,
} from "../src/neighborhood/katharinenAttachedLayout.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const panels = katharinenAttachedPanels(data);
const visible = panels.flatMap((p) =>
  p.apertures.filter((o) => o.display !== false).map((o) => ({ p, o })),
);

test("attached scene sections keep the counted window/screen rhythm distinct from the first sixteen pairs", () => {
  const white = visible.filter(
    ({ p, o }) =>
      p.finish === "white" && (o.kind === "window" || o.kind === "screen"),
  );
  assert.equal(new Set(white.map(({ o }) => o.column)).size, 43);
  assert.equal(white.length, 426); // 43 x 10, four ground windows replaced by two porch entrances.
  assert.equal(white.filter(({ o }) => o.kind === "screen").length, 75);
  assert.equal(
    visible.filter(({ p, o }) => p.finish === "blue" && o.kind === "window")
      .length,
    72,
  );
  for (const { o } of white) {
    assert.equal(o.panes, 2);
    assert.equal(
      o.kind === "screen",
      [2, 5, 8].includes(o.row) && o.column % 9 >= 2 && o.column % 9 <= 6,
    );
  }
  for (const { p, o } of visible.filter(
    ({ o }) => o.kind === "window" || o.kind === "screen",
  )) {
    assert.ok(
      o.y - o.height / 2 >= p.bounds.bottom &&
        o.y + o.height / 2 <= p.bounds.top,
    );
    assert.ok(p.buildingId !== "DEST_DESTLIKA0000SG2W");
  }
});

test("split source faces cannot leave infill across windows or recessed portals", () => {
  const material = new MeshBasicMaterial({ side: DoubleSide });
  try {
    for (const p of panels) {
      const geometry = attachedWallGeometry(p),
        mesh = new Mesh(geometry, material);
      mesh.updateMatrixWorld();
      try {
        for (const o of p.apertures) {
          const l = Math.max(p.bounds.left, o.x - o.width / 2),
            r = Math.min(p.bounds.right, o.x + o.width / 2);
          const b = Math.max(p.bounds.bottom, o.y - o.height / 2),
            t = Math.min(p.bounds.top, o.y + o.height / 2);
          for (const fraction of [0.2, 0.5, 0.8]) {
            const ray = new Raycaster(
              new Vector3(l + (r - l) * fraction, b + (t - b) * fraction, 1),
              new Vector3(0, 0, -1),
              0,
              1.5,
            );
            assert.equal(
              ray.intersectObject(mesh).length,
              0,
              `${p.buildingId}:${p.source.sourceWallIndex} blocked ${o.kind}`,
            );
          }
        }
        assert.ok(geometry.getAttribute("position").count > 0);
      } finally {
        geometry.dispose();
      }
    }
  } finally {
    material.dispose();
  }
});

test("only registered attached faces are replaced; the first pass files and original survey assets remain unchanged", () => {
  const before = JSON.stringify(data);
  for (const building of data.buildings) {
    const changed = katharinenAttachedContextWalls(building);
    const expected = new Set(
      panels
        .filter((p) => p.buildingId === building.id)
        .flatMap((p) => p.source.sourceTriangleOffsets),
    );
    if (!expected.size) {
      assert.equal(changed, building.walls);
      continue;
    }
    assert.deepEqual(
      changed,
      building.walls.filter((_, i) => !expected.has(Math.floor(i / 9) * 9)),
    );
    assert.ok(changed.length > 0, "unrelated walls must remain");
  }
  for (const [file, expected] of [
    [
      "src/neighborhood/KatharinenFacade.tsx",
      "65bf49a50cfd7b5ccdfbc2c7aa873e3b0e6feebc81a97baecf9fddde6b726eac",
    ],
    [
      "src/neighborhood/katharinenLayout.ts",
      "b29fb50ec3ec7d2a32da51d83a27067cf3153114a88ec06b77865c06ba55a48f",
    ],
  ])
    assert.equal(
      createHash("sha256").update(readFileSync(file)).digest("hex"),
      expected,
    );
  assert.equal(JSON.stringify(data), before);
});

test("the two broad entrance passages clear all duplicate LoD part boundaries across their width", () => {
  const material = new MeshBasicMaterial({ side: DoubleSide }),
    meshes: Mesh[] = [],
    geometries: BufferGeometry[] = [];
  try {
    for (const building of data.buildings.filter((b) =>
      /^DEST_DESTLIKA0000SG2[R-V]$/.test(b.id),
    )) {
      const g = new BufferGeometry().setAttribute(
        "position",
        new Float32BufferAttribute(katharinenAttachedContextWalls(building), 3),
      );
      geometries.push(g);
      const mesh = new Mesh(g, material);
      mesh.updateMatrixWorld();
      meshes.push(mesh);
    }
    for (const p of panels) {
      const g = attachedWallGeometry(p),
        mesh = new Mesh(g, material);
      geometries.push(g);
      mesh.position.copy(p.origin);
      mesh.quaternion.copy(horizontalBasisRotation(p.tangent, p.normal));
      mesh.updateMatrixWorld();
      meshes.push(mesh);
    }
    for (const [x, z] of [
      [-45.3, -112.57],
      [-48.55, -237.02],
    ])
      for (const across of [-1.8, 0, 1.8]) {
        const ray = new Raycaster(
          new Vector3(x + 1, 11.3, z + across),
          new Vector3(-1, 0, 0),
          0,
          10,
        );
        assert.equal(
          ray.intersectObjects(meshes).length,
          0,
          "a duplicate source partition closes the entrance",
        );
      }
  } finally {
    for (const g of geometries) g.dispose();
    material.dispose();
  }
});
