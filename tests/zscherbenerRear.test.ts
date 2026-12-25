import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import {
  sealedRearPanels,
  sealedRowAllContextWalls,
} from "../src/neighborhood/zscherbenerRearLayout.ts";
import {
  sealedRowContextWalls,
  sealedRowPanels,
} from "../src/neighborhood/zscherbenerSealedLayout.ts";
import { facadeWallGeometry } from "../src/neighborhood/facadeGeometry.ts";
import { presetHash, readPresetProps } from "./helpers/compositionPresets.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const panels = sealedRearPanels(data);
test("southern profile distinguishes transomed broad sashes, small windows and sealed ground", () => {
  const south = panels.filter((p) => p.profile === "south");
  assert.equal(south.length, 4);
  assert.equal(
    south.flatMap((p) => p.apertures).filter((o) => o.kind === "window").length,
    378,
  );
  assert.equal(
    south.flatMap((p) => p.apertures).filter((o) => o.row === 0).length,
    42,
  );
  for (const p of south) {
    assert.ok(p.normal.z > 0.99);
    assert.equal(p.bays.length, 7);
    for (const o of p.apertures) {
      assert.ok(
        o.x - o.width / 2 > p.bounds.left && o.x + o.width / 2 < p.bounds.right,
      );
      assert.ok(
        o.y - o.height / 2 > p.bounds.bottom &&
          o.y + o.height / 2 < p.bounds.top,
      );
      assert.ok(
        o.row === 0
          ? ["cement", "shutter"].includes(o.kind)
          : o.kind === "window",
      );
      assert.equal(o.transom, o.panes === 3);
    }
    for (const bay of p.bays) {
      const units = p.apertures.filter(
        (o) => o.row === 5 && o.bay === bay.column,
      );
      if ([2, 4].includes(bay.column)) {
        assert.equal(units.length, 2);
        assert.equal(units.filter((o) => o.transom).length, 1);
      }
    }
  }
});

test("west gable has nine true recessed openings, asymmetric piers and a sealed lowest panel", () => {
  const west = panels.find((p) => p.profile === "west")!;
  assert.ok(west.normal.x < -0.99);
  const loggias = west.apertures.filter((o) => o.kind === "loggia");
  assert.equal(loggias.length, 9);
  const width = west.bounds.right - west.bounds.left,
    o = loggias[0];
  assert.ok(o.x - o.width / 2 - west.bounds.left > width * 0.3);
  assert.ok(west.bounds.right - o.x - o.width / 2 < width * 0.1);
  assert.equal(west.apertures.filter((o) => o.kind === "cement").length, 1);
  assert.equal(west.apertures.filter((o) => o.kind === "vent").length, 1);
});

test("rear wall apertures pass rays while sealed lower units retain solid infill", () => {
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  for (const p of panels) {
    const g = facadeWallGeometry(
        p.polygon,
        p.apertures.filter((o) => !["cement", "shutter"].includes(o.kind)),
        0.24,
      ),
      mesh = new Mesh(g, mat);
    mesh.updateMatrixWorld();
    for (const o of p.apertures) {
      const hits = new Raycaster(
        new Vector3(o.x, o.y, 1),
        new Vector3(0, 0, -1),
        0,
        1.5,
      ).intersectObject(mesh);
      assert.equal(
        hits.length > 0,
        ["cement", "shutter"].includes(o.kind),
        `${p.house}/${p.profile}: ${o.row}/${o.bay}`,
      );
    }
    g.dispose();
  }
  mat.dispose();
});

test("source masks union the completed front and new rear in original triangle index space", () => {
  const expectedRear = new Map([
    ["A", [0, 72]],
    ["B", [72]],
    ["F", [36]],
    ["K", [54]],
  ]);
  const old = sealedRowPanels(data),
    before = JSON.stringify(data);
  for (const b of data.buildings) {
    const suffix = [...expectedRear.keys()].find((s) =>
      b.id.endsWith(`SG0${s}`),
    );
    if (!suffix) {
      assert.deepEqual(
        sealedRowAllContextWalls(b, data),
        sealedRowContextWalls(b),
      );
      continue;
    }
    const mask = new Set([
      ...old
        .filter((p) => p.buildingId === b.id)
        .flatMap((p) => p.source.sourceTriangleOffsets),
      ...expectedRear.get(suffix)!.flatMap((i) => [i, i + 9]),
    ]);
    assert.deepEqual(
      sealedRowAllContextWalls(b, data),
      b.walls.filter((_, i) => !mask.has(Math.floor(i / 9) * 9)),
    );
  }
  assert.equal(JSON.stringify(data), before);
});

test("completed north/east implementation, terrain cuts and camera presets remain unchanged", () => {
  const fixture: {
    files: Record<string, string>;
    presets: { id: string; defaultPropsSha256: string }[];
  } = JSON.parse(
    readFileSync("tests/fixtures/zscherbener-front-preservation.json", "utf8"),
  );
  for (const [file, hash] of Object.entries(fixture.files))
    assert.equal(
      createHash("sha256").update(readFileSync(file)).digest("hex"),
      hash,
      file,
    );
  const source = readFileSync("src/Root.tsx", "utf8");
  for (const p of fixture.presets)
    assert.equal(
      presetHash(readPresetProps(source, p.id)),
      p.defaultPropsSha256,
      p.id,
    );
});
