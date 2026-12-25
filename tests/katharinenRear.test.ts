import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import ts from "typescript";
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
  const expected = new Map([
    [
      "HalleKatharinenFacade",
      "24f757ca74430c736206c656b8c5d3db171ffa1c69609761a3e76b579f018d37",
    ],
    [
      "HalleKatharinenStreetView",
      "fe92e3d6db2d311cd956e85db31ad2e4098878bc1dc244cd40091dba38023b25",
    ],
    [
      "HalleKatharinenFlowers",
      "0adc7df0aac63351bceeec76b2bfa31a7549d530aa8955fe20b1aab03f817c7e",
    ],
    [
      "HalleKatharinenService",
      "d7cc0b4be88e0291359923c87487408d659151e30ae2d4587cf7d8aefec7d33e",
    ],
    [
      "HalleKatharinenAttachedFacade",
      "bb3624f02e64afe4659792ae810fa9e0c5aea4c14dca2dd57328aee3c72ee8cb",
    ],
    [
      "HalleKatharinenAttachedEntrance",
      "537909e2eb7a062d1f6ea88cedb7b35080d5158fa52914faa236fe61db36c4c3",
    ],
    [
      "HalleKatharinenAttachedScreens",
      "89552600f548ee2a99cadb7809ca4decefb6f4aaabd14ad7733c7c99914b0e25",
    ],
    [
      "HalleKatharinenAttachedNorth",
      "b12b45d7c50765033c5392313cafcbca0a07bf43ffbad97c9e9e792943ddab90",
    ],
  ]);
  const file = ts.createSourceFile(
    "Root.tsx",
    readFileSync("src/Root.tsx", "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  let found = 0;
  const visit = (node: ts.Node) => {
    if (ts.isJsxSelfClosingElement(node)) {
      const attrs = node.attributes.properties.filter(ts.isJsxAttribute);
      const id = attrs.find((a) => a.name.getText(file) === "id")?.initializer;
      if (id && ts.isStringLiteral(id) && expected.has(id.text)) {
        const props = attrs
          .find((a) => a.name.getText(file) === "defaultProps")!
          .initializer!.getText(file);
        assert.equal(
          createHash("sha256").update(props).digest("hex"),
          expected.get(id.text),
          id.text,
        );
        found++;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  assert.equal(found, 8);
});
