import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
  LONG_JUMP as J,
  FIELD_TRAMPOLINE as T,
  sportsFieldDetailsLayout,
  jumpWorld,
  trampolineWorld,
  blocksSportsFieldDetails,
} from "../src/neighborhood/sportsFieldDetailsLayout.ts";
import { blocksRunningTrack } from "../src/neighborhood/runningTrackLayout.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import {
  RED_GRAVEL_COURT,
  BASKET_COURT,
} from "../src/neighborhood/schoolSportsLayout.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { perimeterPlantingLayout } from "../src/neighborhood/perimeterPlantingLayout.ts";
import {
  SPORTS_GOALS,
  sportsGoalsLayout,
  blocksSportsGoal,
} from "../src/neighborhood/sportsGoalsLayout.ts";
const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
) as NeighborhoodData;

test("opposing soccer goals match the marked southern field and keep the opening clear", () => {
  const goals = sportsGoalsLayout(data),
    c = SPORTS_GOALS;
  assert.equal(goals.length, 2);
  assert.ok(Math.hypot(goals[0].center[0] - 68, goals[0].center[1] - 20) < 0.1);
  assert.ok(
    Math.hypot(goals[1].center[0] - 94, goals[1].center[1] - 19.2) < 0.1,
  );
  assert.ok(goals[0].facing === 1 && goals[1].facing === -1);
  for (const g of goals) {
    assert.ok(g.net.length > 100);
    for (const bar of [...g.frame, ...g.net])
      for (const p of [bar.a, bar.b]) {
        assert.equal(blocksRunningTrack(p[0], p[2], 0.2), false);
        assert.equal(blocksSportsFieldDetails(p[0], p[2], 0.2), false);
        assert.ok(p[1] >= terrainSurfaceHeight(data, p[0], p[2]) - 1e-8);
      }
    // At goal plane, vertical posts and overhead beam leave a full open mouth.
    const [x, z] = g.center;
    assert.equal(blocksRunningTrack(x, z, c.width / 2), false);
  }
  for (const s of perimeterPlantingLayout(data).shrubs)
    assert.equal(
      blocksSportsGoal(s.position[0], s.position[2], s.radius * 1.2 + 0.1),
      false,
    );
});

test("long jump connects at its north pit without a curb and fits source-image anchors", () => {
  const m = sportsFieldDetailsLayout(),
    join = J.pitLength / 2;
  for (const u of [
    J.runwayOffset - J.runwayWidth / 2 + 0.01,
    J.runwayOffset,
    J.runwayOffset + J.runwayWidth / 2 - 0.01,
  ]) {
    const p = jumpWorld([u, join]);
    assert.ok(
      Math.abs(
        (p[0] - J.pitCenter[0]) * Math.sin(J.angle) * -1 +
          (p[1] - J.pitCenter[1]) * Math.cos(J.angle) -
          join,
      ) < 1e-10,
    );
    for (const border of m.pitBorder)
      assert.equal(
        pointInGroundPolygon(...jumpWorld([u, join + 0.02]), border),
        false,
      );
  }
  assert.ok(
    Math.abs(
      Math.hypot(
        m.runway[0][0] - m.runway[3][0],
        m.runway[0][1] - m.runway[3][1],
      ) - J.runwayLength,
    ) < 1e-10,
  );
  const finish = m.runwaySurfaces[0].polygon;
  assert.ok(
    Math.abs(
      Math.hypot(finish[0][0] - finish[3][0], finish[0][1] - finish[3][1]) - 5,
    ) < 1e-10,
  );
  assert.deepEqual(
    m.runwaySurfaces[0].polygon[2],
    m.runwaySurfaces[1].polygon[1],
  );
  const report = JSON.parse(
    readFileSync(
      "tests/fixtures/neighborhood/sports-field-details-registration.json",
      "utf8",
    ),
  );
  assert.deepEqual(report.longJump, J);
  assert.deepEqual(report.trampoline, T);
  assert.ok(report.anchorFit.rmsMeters < 0.25);
  assert.ok(report.anchorFit.maxMeters < 0.4);
  const g = groundSurfaceGeometry(
    data,
    [m.runway, m.pit, ...m.paint].map((polygon) => ({
      polygon,
      color: "#fff",
      pitch: [50, 50],
      gap: 0,
    })),
    0.003,
  );
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i += 17)
    assert.ok(
      Math.abs(
        p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)) - 0.003,
      ) < 2e-5,
    );
  g.dispose();
});

test("field additions clear loop and courts; trampoline has a dense real mesh and low border", () => {
  const m = sportsFieldDetailsLayout();
  for (const polygon of [m.runway, m.pit, m.trampoline.footprint])
    for (const [x, z] of polygon) {
      assert.equal(blocksRunningTrack(x, z, 0.2), false);
      assert.equal(pointInGroundPolygon(x, z, RED_GRAVEL_COURT.field), false);
      assert.ok(x > BASKET_COURT.east);
    }
  assert.ok(T.borderHeight < 0.04 && T.bedHeight < T.borderHeight);
  assert.ok(m.trampoline.meshX.length > 250 && m.trampoline.meshZ.length > 450);
  const g = groundSurfaceGeometry(
    data,
    [...m.trampoline.meshX, ...m.trampoline.meshZ].map((polygon) => ({
      polygon,
      color: T.mesh,
      pitch: [50, 50],
      gap: 0,
    })),
    T.bedHeight,
  );
  const mat = new MeshBasicMaterial({ side: DoubleSide }),
    mesh = new Mesh(g, mat);
  const w = (T.width - 2 * T.borderWidth) / m.trampoline.meshX.length;
  const l = (T.length - 2 * T.borderWidth) / m.trampoline.meshZ.length;
  const startX = -T.width / 2 + T.borderWidth,
    startZ = -T.length / 2 + T.borderWidth;
  const hit = (u: number, v: number) => {
    const [x, z] = trampolineWorld([u, v]);
    return (
      new Raycaster(
        new Vector3(x, terrainSurfaceHeight(data, x, z) + 1, z),
        new Vector3(0, -1, 0),
      ).intersectObject(mesh).length > 0
    );
  };
  assert.equal(
    hit(startX + 100.5 * w, startZ + 150 * l),
    true,
    "black strand must exist",
  );
  assert.equal(
    hit(startX + 100 * w, startZ + 150 * l),
    false,
    "mesh aperture must remain open",
  );
  for (const s of perimeterPlantingLayout(data).shrubs)
    assert.equal(
      blocksSportsFieldDetails(
        s.position[0],
        s.position[2],
        s.radius * 1.2 + 0.1,
      ),
      false,
    );
  g.dispose();
  mat.dispose();
});
