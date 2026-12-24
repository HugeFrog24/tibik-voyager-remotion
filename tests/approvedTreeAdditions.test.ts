import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import { approvedTreeAdditionsLayout } from "../src/neighborhood/approvedTreeAdditionsLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { blocksSouthGate } from "../src/neighborhood/schoolGateLayout.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
const root = "public/neighborhood/halle-oebisfelder/";
const data: NeighborhoodData = JSON.parse(
  readFileSync(root + "scene.json", "utf8"),
);
const additions = approvedTreeAdditionsLayout(data);
test("approved additions cover three courtyard crowns and nine north crowns without speculative split trunks", () => {
  assert.equal(additions.length, 12);
  assert.equal(additions.filter((t) => t.zone.includes("courtyard")).length, 3);
  const ids = additions.flatMap((t) => t.auditCrownIds);
  for (const id of [
    "C014",
    "C017",
    "C028",
    ...Array.from(
      { length: 10 },
      (_, i) => `C${String(i + 1).padStart(3, "0")}`,
    ),
  ])
    assert.ok(ids.includes(id));
  assert.equal(ids.length, 13);
  assert.ok(
    additions.some(
      (t) =>
        t.auditCrownIds.includes("C004") && t.auditCrownIds.includes("C007"),
    ),
  );
  for (let i = 0; i < additions.length; i++)
    for (let j = i + 1; j < additions.length; j++)
      assert.ok(
        Math.hypot(
          additions[i].position[0] - additions[j].position[0],
          additions[i].position[2] - additions[j].position[2],
        ) > 3,
      );
});
test("source canopy heights, terrain contact, courtyard roof clearance and the gate remain consistent", () => {
  const roofs = data.buildings.flatMap((b) => {
    const polys: [number, number][][] = [];
    for (let i = 0; i < b.roofs.length; i += 9) {
      const p = [0, 3, 6].map(
        (j) => [b.roofs[i + j], b.roofs[i + j + 2]] as [number, number],
      );
      const area = Math.abs(
        (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) -
          (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]),
      );
      if (area > 0.02) polys.push(p);
    }
    return polys;
  });
  for (const t of additions) {
    const [x, y, z] = t.position;
    assert.ok(
      Math.abs(t.height - (t.domTopElevation - t.dgmRootElevation)) < 0.011,
    );
    assert.ok(t.height > 3 && t.height < 25 && t.heightSource.includes("DOM1"));
    assert.equal(y, terrainSurfaceHeight(data, x, z));
    assert.equal(blocksSouthGate(x, z, t.crownRadius + 0.3), false);
    let clearance = Infinity;
    for (const p of roofs) {
      assert.equal(pointInGroundPolygon(x, z, p), false);
      for (let i = 0; i < 3; i++) {
        const a = p[i],
          b = p[(i + 1) % 3],
          dx = b[0] - a[0],
          dz = b[1] - a[1];
        const u = Math.max(
          0,
          Math.min(
            1,
            ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz),
          ),
        );
        clearance = Math.min(
          clearance,
          Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz),
        );
      }
    }
    assert.ok(
      clearance > t.crownRadius + 0.3,
      `${t.id} crown/roof clearance ${clearance}`,
    );
  }
  assert.ok(
    additions.find((t) => t.id === "courtyard-ne")!.height < 5,
    "retain the low source canopy, without artistic inflation",
  );
});
test("the source rasters and LoD2 remain byte-identical to the before-addition snapshot", () => {
  const saved = JSON.parse(
    readFileSync(
      "tests/fixtures/neighborhood/courtyard-north-preservation.json",
      "utf8",
    ),
  );
  for (const file of [
    "orthophoto.jpg",
    "sources/buildings-lod2.gml",
    "sources/dom1.tif",
    "sources/dgm1.tif",
  ]) {
    assert.equal(
      createHash("sha256")
        .update(readFileSync(root + file))
        .digest("hex"),
      saved[file].before,
    );
    assert.equal(saved[file].unchanged, true);
  }
});
