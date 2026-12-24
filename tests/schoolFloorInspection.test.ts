import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  horizontalWallSection,
  schoolFloorInspection,
  floorPlanFrustum,
  floorInspectionLayers,
  type SchoolInspectionFloor,
} from "../src/neighborhood/schoolFloorInspection.ts";
import { SCHOOL_BUILDING_ID } from "../src/neighborhood/schoolRoofLayout.ts";
import { CLASSROOM } from "../src/neighborhood/classroomLayout.ts";
const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);

test("horizontal section intersects source triangles without flattening or mutating the source", () => {
  const walls = [0, 0, 0, 4, 0, 0, 4, 3, 0, 0, 0, 0, 4, 3, 0, 0, 3, 0];
  const original = [...walls];
  const cuts = horizontalWallSection(walls, 1.2);
  assert.equal(cuts.length, 2);
  assert.ok(
    cuts.every(([a, z, b, w]) => z === 0 && w === 0 && a >= 0 && b <= 4),
  );
  assert.ok(
    Math.abs(
      cuts.reduce((s, [a, z, b, w]) => s + Math.hypot(b - a, w - z), 0) - 4,
    ) < 1e-8,
  );
  assert.deepEqual(walls, original);
  assert.equal(horizontalWallSection(walls, 4).length, 0);
});

test("six consistent north-up frames cover the entire school, preserving the registered source and open courtyards", () => {
  const source = data.buildings.find(
    (b: { id: string }) => b.id === SCHOOL_BUILDING_ID,
  );
  const before = JSON.stringify(source);
  for (const level of [-1, 0, 1, 2, 3, 4] as SchoolInspectionFloor[]) {
    const plan = schoolFloorInspection(data, level),
      f = floorPlanFrustum(plan.bounds, 1920 / 1600);
    assert.equal(plan.footprint.length, source.ground.length);
    for (let i = 0; i < plan.footprint.length; i += 3) {
      assert.equal(plan.footprint[i], source.ground[i]);
      assert.equal(plan.footprint[i + 2], source.ground[i + 2]);
      assert.equal(plan.footprint[i + 1], plan.band.bottom + 0.008);
      assert.ok(Math.abs(plan.footprint[i] - f.x) < f.width / 2 - 3);
      assert.ok(Math.abs(plan.footprint[i + 2] - f.z) < f.height / 2 - 3);
    }
    assert.ok(plan.band.top > plan.band.bottom);
    if (level === 3 || level === -1)
      assert.equal(
        plan.section.length,
        0,
        "no invented upper/cellar wall schedule",
      );
  }
  assert.equal(JSON.stringify(source), before);
});

test("corrected floor names isolate main hallways on 1OG and rooftop classroom on 4OG without relocating geometry", () => {
  assert.equal(floorInspectionLayers(1).main, true);
  assert.equal(floorInspectionLayers(1).gym, true);
  assert.equal(floorInspectionLayers(0).gym, false);
  assert.equal(floorInspectionLayers(0).groundHall, true);
  assert.equal(floorInspectionLayers(0).main, false);
  assert.equal(floorInspectionLayers(4).classroom, true);
  assert.equal(floorInspectionLayers(2).classroom, false);
  assert.equal(
    floorInspectionLayers(0).west,
    true,
    "descending from 1OG reaches the lower/EG landing",
  );
  assert.equal(
    floorInspectionLayers(-1).west,
    false,
    "that landing must not be mislabeled as cellar",
  );
  assert.ok(CLASSROOM.floor.startsWith("4."));
  const first = schoolFloorInspection(data, 1),
    second = schoolFloorInspection(data, 2),
    fourth = schoolFloorInspection(data, 4);
  assert.ok(
    first.band.bottom < first.aula.floor &&
      first.band.top < first.aula.floor + first.aula.balcony,
  );
  assert.ok(second.band.bottom > first.aula.floor + 2.5);
  assert.ok(
    fourth.band.bottom < fourth.classroom.floor &&
      fourth.band.top > fourth.classroom.floor + 1.5,
  );
  assert.ok(
    Math.abs(fourth.classroom.floor - 14.469) < 1e-8,
    "floor label correction does not move source-fitted classroom",
  );
  assert.ok(Object.values(floorInspectionLayers(3)).every((v) => !v));
});
