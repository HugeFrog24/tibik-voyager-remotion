import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import { presetHash, readPresetProps } from "./helpers/compositionPresets.ts";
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
import { katharinenContextWalls } from "../src/neighborhood/katharinenLayout.ts";
import {
  KATHARINEN_REAR_BUILDINGS,
  katharinenAllContextWalls,
  katharinenRearLoggias,
  katharinenRearOwnedFaces,
  katharinenRearPanels,
} from "../src/neighborhood/katharinenRearLayout.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const panels = katharinenRearPanels(data);
const visible = panels.flatMap((p) =>
  p.apertures.filter((o) => o.display !== false).map((o) => ({ p, o })),
);

test("rear profiles distinguish paired cages from recessed loggias within the existing sections", () => {
  assert.equal(
    visible.filter(({ p, o }) => p.profile === "paired" && o.kind === "window")
      .length,
    320,
  );
  assert.equal(
    visible.filter(
      ({ p, o }) => p.profile === "connector" && o.kind === "window",
    ).length,
    72,
  );
  assert.equal(
    visible.filter(({ p, o }) => p.profile === "back" && o.kind === "door")
      .length,
    210,
  );
  assert.equal(
    visible.filter(({ p, o }) => p.profile === "back" && o.kind === "window")
      .length,
    430,
  );
  const units = katharinenRearLoggias();
  assert.equal(units.length, 220);
  assert.equal(units.filter((u) => u.partial).length, 10);
  for (const u of units) {
    assert.ok(u.north >= -264.277 && u.south <= -118.988);
    assert.ok(u.floor + u.height + 0.15 <= 37.64);
  }
  for (const { p, o } of visible) {
    assert.ok(
      o.y - o.height / 2 >= p.bounds.bottom - 0.001,
      `${p.profile} below source`,
    );
    assert.ok(
      o.y + o.height / 2 <= p.bounds.top + 0.001,
      `${p.profile} above source`,
    );
  }
});

test("rear apertures are actual holes, including windows crossing source seams", () => {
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
          for (const f of [0.2, 0.5, 0.8]) {
            const ray = new Raycaster(
              new Vector3(l + (r - l) * f, b + (t - b) * f, 1),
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
      } finally {
        geometry.dispose();
      }
    }
  } finally {
    material.dispose();
  }
});

test("combined masks preserve source indexing and both existing through-passages", () => {
  const before = JSON.stringify(data),
    material = new MeshBasicMaterial({ side: DoubleSide });
  const meshes: Mesh[] = [],
    geometries: BufferGeometry[] = [];
  const add = (g: BufferGeometry) => {
    geometries.push(g);
    const m = new Mesh(g, material);
    meshes.push(m);
    return m;
  };
  try {
    for (const b of data.buildings) {
      if (!KATHARINEN_REAR_BUILDINGS.includes(b.id)) {
        assert.equal(katharinenAllContextWalls(b, data), b.walls);
        continue;
      }
      const labels = Array.from({ length: b.walls.length }, (_, i) => i),
        labelled = { ...b, walls: labels };
      const east = new Set(
        b.id.endsWith("W")
          ? katharinenContextWalls(labelled, data)
          : katharinenAttachedContextWalls(labelled),
      );
      const rear = new Set(
        katharinenRearOwnedFaces
          .filter((k) => k.startsWith(b.id + ":"))
          .flatMap((k) => {
            const n = Number(k.split(":")[1]) * 18;
            return [n, n + 9];
          }),
      );
      const remaining = katharinenAllContextWalls(b, data);
      assert.deepEqual(
        remaining,
        b.walls.filter(
          (_, i) => east.has(i) && !rear.has(Math.floor(i / 9) * 9),
        ),
      );
      add(
        new BufferGeometry().setAttribute(
          "position",
          new Float32BufferAttribute(remaining, 3),
        ),
      ).updateMatrixWorld();
    }
    const east = katharinenAttachedPanels(data).filter(
      (p) =>
        !katharinenRearOwnedFaces.includes(
          `${p.buildingId}:${p.source.sourceWallIndex}`,
        ),
    );
    for (const p of [...east, ...panels]) {
      const m = add(attachedWallGeometry(p));
      m.position.copy(p.origin);
      m.quaternion.copy(horizontalBasisRotation(p.tangent, p.normal));
      m.updateMatrixWorld();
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
          14,
        );
        assert.equal(
          ray.intersectObjects(meshes).length,
          0,
          "source partition closes the through-passage",
        );
      }
    assert.equal(JSON.stringify(data), before);
  } finally {
    for (const g of geometries) g.dispose();
    material.dispose();
  }
});

test("completed east facade schedules and all eight camera registrations remain unchanged", () => {
  for (const [file, expected] of [
    [
      "src/neighborhood/KatharinenFacade.tsx",
      "65bf49a50cfd7b5ccdfbc2c7aa873e3b0e6feebc81a97baecf9fddde6b726eac",
    ],
    [
      "src/neighborhood/katharinenLayout.ts",
      "b29fb50ec3ec7d2a32da51d83a27067cf3153114a88ec06b77865c06ba55a48f",
    ],
    [
      "src/neighborhood/katharinenAttachedLayout.ts",
      "143fb7a7ba364b4de8f11b9d858fd4613b4a906796fccc0a70f2577f2b832a95",
    ],
  ])
    assert.equal(
      createHash("sha256").update(readFileSync(file)).digest("hex"),
      expected,
    );
  // Freeze the captured runtime values; inline metadata and JSX formatting may change.
  const expected = new Map([
    [
      "HalleKatharinenFacade",
      "53de790e1e7a31b3999455e11756c045ec161672dcddffa82cbde3221dc67521",
    ],
    [
      "HalleKatharinenStreetView",
      "7fe77d5c68ec5902dd3b66f9d3c2d40c8666375e1e1b36a0bac66bba9d189d4e",
    ],
    [
      "HalleKatharinenFlowers",
      "79336e3752729ccda20466a3d3261f326678ee0c86a2c166d2a9819860c8032c",
    ],
    [
      "HalleKatharinenService",
      "52af4f28d28579d94c464a6f696021ebe871e68f4bc93d5935db0c79cdbadb3d",
    ],
    [
      "HalleKatharinenAttachedFacade",
      "b8a6d8e6b0857c333499ef380fcc276976b9e170193605c10f68007af9e86575",
    ],
    [
      "HalleKatharinenAttachedEntrance",
      "459ec13abef18e4e09bc73aed549ead2c9fb83792ee8cbf0b72de616a7413bf8",
    ],
    [
      "HalleKatharinenAttachedScreens",
      "6c14d981c971345ab934d306918eea468e291a50b0d70e68b60d83e84357b62f",
    ],
    [
      "HalleKatharinenAttachedNorth",
      "0745794c9e142f85f7623c735fe948cd10af7f03a459712d0d33b9b0b982a004",
    ],
  ]);
  const source = readFileSync("src/Root.tsx", "utf8");
  for (const [id, hash] of expected)
    assert.equal(presetHash(readPresetProps(source, id)), hash, id);
  assert.equal(expected.size, 8);
});
