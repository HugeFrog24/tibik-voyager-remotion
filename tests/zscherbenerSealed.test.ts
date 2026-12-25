import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { terrainSurfaceHeight } from "../src/neighborhood/neighborhoodData.ts";
import { facadeWallGeometry } from "../src/neighborhood/facadeGeometry.ts";
import { terrainOpeningGeometry } from "../src/neighborhood/terrainOpeningGeometry.ts";
import {
  sealedRowContextWalls,
  sealedRowPanels,
  sealedDiamondScreen,
  sealedCellarWells,
} from "../src/neighborhood/zscherbenerSealedLayout.ts";

const SOURCE_FACES = [
  {
    suffix: "A",
    number: 15,
    front: 162,
    offsets: [18, 36, 90, 108, 126, 144, 162, 180, 198],
  },
  {
    suffix: "B",
    number: 14,
    front: 126,
    offsets: [0, 36, 90, 108, 126, 144, 162, 180],
  },
  {
    suffix: "F",
    number: 13,
    front: 180,
    offsets: [18, 54, 90, 108, 126, 144, 162, 180, 198, 216],
  },
  {
    suffix: "K",
    number: 12,
    front: 144,
    offsets: [0, 18, 36, 90, 108, 126, 144, 162, 180, 198],
  },
];
const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const panels = sealedRowPanels(data),
  material = new MeshBasicMaterial({ side: DoubleSide });
const hit = (mesh: Mesh, x: number, y: number) =>
  new Raycaster(
    new Vector3(x, y, 1),
    new Vector3(0, 0, -1),
    0,
    1.5,
  ).intersectObject(mesh).length;

test("sealed row owns only registered north, porch and east-end triangles", () => {
  const before = JSON.stringify(data);
  for (const b of data.buildings) {
    const r = SOURCE_FACES.find((r) => b.id.endsWith(`SG0${r.suffix}`));
    const offsets = r ? r.offsets : b.id.endsWith("SG0E") ? [0, 18, 54] : [];
    const mask = new Set(offsets.flatMap((o) => [o, o + 9]));
    assert.deepEqual(
      sealedRowContextWalls(b),
      b.walls.filter((_, i) => !mask.has(Math.floor(i / 9) * 9)),
      b.id,
    );
  }
  assert.equal(JSON.stringify(data), before);
});

test("ten-row seven-bay rhythm has separate diamond bands and sealed lower units", () => {
  for (const p of panels.filter((p) => p.profile === "north")) {
    assert.equal(p.bays.length, 7);
    assert.ok(p.normal.z < -0.99);
    assert.equal(p.apertures.filter((o) => o.kind === "screen").length, 9);
    for (const o of p.apertures) {
      assert.ok(
        o.x - o.width / 2 > p.bounds.left && o.x + o.width / 2 < p.bounds.right,
      );
      assert.ok(
        o.y - o.height / 2 > p.bounds.bottom &&
          o.y + o.height / 2 < p.bounds.top,
      );
      if (o.kind === "screen")
        assert.ok([2, 5, 8].includes(o.row) && [2, 3, 4].includes(o.bay));
      if (o.row === 0)
        assert.ok(["cement", "shutter", "portal"].includes(o.kind));
    }
    const geometry = facadeWallGeometry(
        p.polygon,
        p.apertures.filter((o) => !["cement", "shutter"].includes(o.kind)),
        0.24,
      ),
      mesh = new Mesh(geometry, material);
    mesh.updateMatrixWorld();
    for (const o of p.apertures) {
      const expected = ["cement", "shutter"].includes(o.kind) ? true : false;
      // The locked main entrance overlaps a sealed central ground unit.
      if (expected && p.house === 13 && o.bay === 3 && o.row === 0) continue;
      assert.equal(
        hit(mesh, o.x, o.y) > 0,
        expected,
        `${p.house}: ${o.kind} ${o.row}/${o.bay}`,
      );
    }
    geometry.dispose();
  }
});

test("diamond lattice has actual holes and retains solid connecting webs", () => {
  const p = panels.find((p) => p.profile === "north")!;
  for (const o of p.apertures.filter(
    (o) => o.kind === "screen" && o.row === 2,
  )) {
    const { geometry, windowX } = sealedDiamondScreen(o),
      mesh = new Mesh(geometry, material);
    mesh.updateMatrixWorld();
    if (o.panes) assert.equal(hit(mesh, windowX, 0.16), 0);
    const columns = o.bay === 3 ? 4 : 9;
    let open = 0;
    for (let i = 0; i < columns; i++)
      for (let row = 0; row < 4; row++)
        if (
          !hit(
            mesh,
            -o.width / 2 + ((i + 0.5) * o.width) / columns,
            -o.height / 2 + ((row + 0.5) * o.height) / 4,
          )
        )
          open++;
    assert.ok(open >= columns * 3);
    assert.ok(hit(mesh, 0, -o.height / 2 + 0.015) > 0);
    geometry.dispose();
  }
});

test("east loggias stay within the retained gable and cellar accesses stay outside porches", () => {
  const east = panels.find((p) => p.profile === "east")!;
  assert.ok(east.normal.x > 0.99);
  assert.equal(east.apertures.length, 9);
  for (const o of east.apertures) {
    assert.equal(o.kind, "loggia");
    assert.ok(
      o.x - o.width / 2 > east.bounds.left &&
        o.x + o.width / 2 < east.bounds.right,
    );
  }
  const wells = sealedCellarWells(data);
  assert.equal(wells.length, 4);
  for (const w of wells) {
    assert.ok(w.floor < w.grade - 1.9);
    assert.ok(
      Math.abs(w.p.normal.dot(w.facade.tangent)) > 0.9999,
      "flight stays parallel to facade",
    );
    assert.equal(w.flight.width, w.width / 2);
    assert.equal(w.flight.start, w.depth / 2);
    assert.ok(w.flight.x + w.flight.width / 2 <= w.width / 2);
    assert.ok(w.width >= 5.8 && w.depth >= 4.7);
    const reg = SOURCE_FACES.find((r) => r.number === w.house)!;
    const b = data.buildings.find((b) => b.id.endsWith(`SG0${reg.suffix}`))!;
    const front = b.walls.slice(reg.front, reg.front + 18);
    const porchEast = Math.max(...front.filter((_, i) => i % 3 === 0));
    assert.ok(Math.min(...w.polygon.map((p) => p[0])) > porchEast + 0.1);
  }
});

const terrainMesh = () => {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    n = data.terrain.divisions;
  for (let r = 0; r <= n; r++)
    for (let c = 0; c <= n; c++) {
      positions.push(
        (c / n - 0.5) * data.sizeMeters,
        data.terrain.heights[r * (n + 1) + c],
        (r / n - 0.5) * data.sizeMeters,
      );
      uv.push(c / n, 1 - r / n);
      if (c < n && r < n) {
        const a = r * (n + 1) + c;
        indices.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
};
test("all cellar wells cut the actual terrain without moving exterior DGM triangles or UVs", () => {
  const source = terrainMesh(),
    wells = sealedCellarWells(data),
    g = terrainOpeningGeometry(
      source,
      wells.map((w) => w.polygon),
    ),
    mesh = new Mesh(g, material);
  mesh.updateMatrixWorld();
  const ray = (x: number, z: number) =>
    new Raycaster(
      new Vector3(x, 30, z),
      new Vector3(0, -1, 0),
      0,
      40,
    ).intersectObject(mesh);
  for (const w of wells) {
    for (const v of [0.5, 2.4, 4.4]) {
      const q = w.world(w.center, v);
      assert.equal(ray(q.x, q.z).length, 0, `cellar ${w.house}, depth ${v}`);
    }
    for (const side of [-1, 1]) {
      const q = w.world(w.center + side * (w.width / 2 + 0.4), 2.3),
        hits = ray(q.x, q.z);
      assert.ok(hits.length > 0);
      assert.ok(
        Math.abs(hits[0].point.y - terrainSurfaceHeight(data, q.x, q.z)) < 1e-5,
      );
    }
  }
  const old = source.getAttribute("position"),
    position = g.getAttribute("position"),
    uv = g.getAttribute("uv");
  assert.equal(g.getAttribute("normal").count, position.count);
  assert.ok(Array.from(g.getAttribute("normal").array).every(Number.isFinite));
  for (let i = 0; i < old.count; i++)
    for (let j = 0; j < 3; j++)
      assert.equal(position.array[i * 3 + j], old.array[i * 3 + j]);
  for (let i = old.count; i < position.count; i++) {
    assert.ok(
      Math.abs(uv.getX(i) - (position.getX(i) / data.sizeMeters + 0.5)) < 1e-6,
    );
    assert.ok(
      Math.abs(uv.getY(i) - (0.5 - position.getZ(i) / data.sizeMeters)) < 1e-6,
    );
    assert.ok(
      Math.abs(
        position.getY(i) -
          terrainSurfaceHeight(data, position.getX(i), position.getZ(i)),
      ) < 1e-5,
    );
  }
  const projectedArea = (geometry: BufferGeometry) => {
    const index = geometry.getIndex()!,
      p = geometry.getAttribute("position");
    let area = 0;
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i),
        b = index.getX(i + 1),
        c = index.getX(i + 2);
      area +=
        Math.abs(
          (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a)) -
            (p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)),
        ) / 2;
    }
    return area;
  };
  assert.ok(
    Math.abs(
      projectedArea(source) -
        projectedArea(g) -
        wells.reduce((a, w) => a + w.width * w.depth, 0),
    ) < 0.001,
    "no terrain removed outside the four footprints",
  );
  source.dispose();
  g.dispose();
});
