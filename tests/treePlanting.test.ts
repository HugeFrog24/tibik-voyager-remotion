import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { treeInventory } from "./helpers/treeInventory.ts";
import { checkedPlanting } from "../src/neighborhood/treePlanting.ts";
import { plantedTreePose } from "../src/neighborhood/treeRootCorrections.ts";
import { treePlantingIssue } from "../src/neighborhood/treePlantingSurfaces.ts";
import { treeRootRadius } from "../src/neighborhood/foliageGeometry.ts";
import { decodeFoliageGeometry } from "../src/neighborhood/foliageGeometry.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { terrainSurfaceHeight } from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const source = JSON.stringify(data),
  groups = treeInventory(data),
  all = Object.values(groups).flat();

test("every rendered live tree fits known soil; original survey registrations are untouched", () => {
  assert.deepEqual(
    Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])),
    {
      residential: 5,
      pavilion: 6,
      osm: 37,
      west: 13,
      perimeter: 64,
      approved: 12,
      north: 136,
      sports: 4,
      trampoline: 17,
      hundewiese: 107,
      grove: 6,
      apron: 1,
      pot: 1,
    },
  );
  const final = checkedPlanting(data, all);
  assert.equal(final.length, 409);
  assert.equal(new Set(final.map((t) => t.id)).size, 409);
  assert.deepEqual(
    final.map((t) => treePlantingIssue(data, t)),
    Array(409).fill(null),
  );
  assert.equal(final.filter((t, i) => t !== all[i]).length, 25);
  for (let i = 0; i < final.length; i++)
    if (final[i] !== all[i]) {
      const [x, y, z] = final[i].position;
      assert.equal(y, terrainSurfaceHeight(data, x, z));
      assert.ok(Math.hypot(x - all[i].position[0], z - all[i].position[2]) < 4);
      assert.ok(
        final.every(
          (o) =>
            o.id === final[i].id ||
            Math.hypot(x - o.position[0], z - o.position[2]) >=
              treeRootRadius(final[i].crownRadius) +
                treeRootRadius(o.crownRadius) +
                0.25,
        ),
      );
    }
  const marked = final.find((t) => t.id === "osm-7114172595")!;
  const old = all.find((t) => t.id === marked.id)!;
  assert.ok(
    marked.position[0] > old.position[0] &&
      marked.position[2] < old.position[2],
  );
  assert.equal(JSON.stringify(data), source);
  assert.deepEqual(checkedPlanting(data, all), final);
});

test("paving/asphalt/buildings/unknown terrain and partially overlapping root disks are rejected", () => {
  const tree = (x: number, z: number, r = 2) => ({
    id: "future-tree",
    position: [x, terrainSurfaceHeight(data, x, z), z] as const,
    crownRadius: r,
  });
  for (const [x, z] of [
    [-25.64, 6.81],
    [-25.7, 15],
    [-2.8, -49.3],
    [90, 34],
    [230, 230],
    [0, 0],
  ])
    assert.throws(
      () => checkedPlanting(data, [tree(x, z)]),
      /cannot be planted/,
    );
  // This root centre is on grass, but a large root flare reaches the path.
  assert.equal(treePlantingIssue(data, tree(-24.6, 3.1)), null);
  assert.notEqual(treePlantingIssue(data, tree(-24.6, 3.1, 10)), null);
  assert.throws(
    () =>
      checkedPlanting(data, [{ ...groups.pot[0], position: [-25.7, 10, 15] }]),
    /pot soil/,
  );
  assert.throws(
    () =>
      checkedPlanting(data, [
        { ...tree(-24.6, 3.1), position: [-24.6, 200, 3.1] },
      ]),
    /soil elevation/,
  );
  assert.equal(
    plantedTreePose(data, { ...tree(-25.64, 6.81), shrub: true }).position[0],
    -25.64,
  );
});

test("root clearance envelope contains the actual pinned bark geometry at every LOD", () => {
  const m = JSON.parse(
    readFileSync(
      "public/neighborhood/halle-oebisfelder/foliage/trees.json",
      "utf8",
    ),
  );
  const b = readFileSync(
    "public/neighborhood/halle-oebisfelder/foliage/trees.bin",
  );
  const variants = decodeFoliageGeometry(
    m,
    b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
  );
  for (const v of variants) {
    for (const g of v.bark) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++)
        if (p.getY(i) < 0.008)
          assert.ok(
            Math.hypot(p.getX(i), p.getZ(i)) * 6.8 + 0.08 <=
              treeRootRadius(6.8),
          );
      g.dispose();
    }
    v.leaves.forEach((g) => g.dispose());
  }
});

test("all foliage render sites use the common guarded renderer and catalogue provider", () => {
  const producers: Record<string, number> = {
    "HalleNeighborhoodScene.tsx": 2,
    "HundewiesePlanting.tsx": 1,
    "MediMobilPavilion.tsx": 1,
    "NorthLandscape.tsx": 1,
    "PerimeterPlanting.tsx": 1,
    "ResidentialForecourt.tsx": 1,
    "SchoolApronGarden.tsx": 1,
    "SchoolBenchGrove.tsx": 1,
    "SchoolWestHallway.tsx": 1,
    "SportsTrees.tsx": 1,
    "SportsCornerGarden.tsx": 1,
    "WestLandscape.tsx": 1,
  };
  const found: Record<string, number> = {};
  let providers = 0;
  for (const path of readdirSync("src", { recursive: true })
    .map(String)
    .filter((p) => p.endsWith(".tsx"))) {
    const text = readFileSync(`src/${path}`, "utf8"),
      file = ts.createSourceFile(
        path,
        text,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
    const visit = (n: ts.Node) => {
      if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) {
        const tag = n.tagName.getText(file),
          name = path.replaceAll("\\", "/").split("/").at(-1)!;
        if (tag === "FoliagePlants") found[name] = (found[name] ?? 0) + 1;
        if (tag === "SchoolFoliageProvider") {
          providers++;
          assert.ok(
            n.attributes.properties.some(
              (a) => ts.isJsxAttribute(a) && a.name.getText(file) === "data",
            ),
          );
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(file);
  }
  assert.deepEqual(found, producers);
  assert.equal(providers, 3);
  const renderer = readFileSync("src/neighborhood/SchoolFoliage.tsx", "utf8");
  assert.match(renderer, /return checkedPlanting\(data, candidates\)/);
  assert.match(renderer, /for \(const p of plants\)/);
  assert.match(readFileSync("src/neighborhood/WindConifer.tsx", "utf8"), /checkedPlanting\(data,\s*\[plant\]\)/);
});
