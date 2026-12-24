import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  RUNNING_TRACK as C,
  runningTrackLayout,
  trackSample,
  blocksRunningTrack,
} from "../src/neighborhood/runningTrackLayout.ts";
import { perimeterPlantingLayout } from "../src/neighborhood/perimeterPlantingLayout.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";

test("running loop closes with matching lane edges; all four aqua bends have entry, middle and exit paint", () => {
  const m = runningTrackLayout();
  assert.equal(m.parts.length, 8);
  for (let i = 0; i < 8; i++)
    for (const offset of [-C.width / 2, 0, C.width / 2]) {
      const a = trackSample(m.parts[i], 1, offset),
        b = trackSample(m.parts[(i + 1) % 8], 0, offset);
      assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-10);
    }
  for (const p of m.parts.filter((p) => p.kind === "corner")) {
    assert.ok(
      m.surfaces
        .filter((s) => s.part === p.id)
        .every((s) => s.color === C.aqua),
    );
    assert.equal(
      m.paint.filter((s) => s.part === p.id && s.kind === "corner-boundary")
        .length,
      2,
    );
    assert.equal(
      m.paint.filter((s) => s.part === p.id && s.kind === "corner-middle")
        .length,
      1,
    );
  }
  for (const p of m.parts)
    for (const t of [0, 0.5, 1]) {
      const a = trackSample(p, t, -C.width / 2),
        b = trackSample(p, t, C.width / 2);
      assert.ok(
        Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - C.width) < 1e-10,
      );
    }
});

test("modeled track follows the terrain mesh and fits the retained orthophoto anchors", () => {
  const data = JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  ) as NeighborhoodData;
  const m = runningTrackLayout();
  const geometry = groundSurfaceGeometry(
    data,
    m.surfaces.map((p) => ({
      polygon: p.polygon,
      color: p.color,
      pitch: [0.3, 0.3] as const,
      gap: 0,
    })),
    0.003,
  );
  const p = geometry.getAttribute("position");
  assert.ok(p.count > 1000);
  for (let i = 0; i < p.count; i += 113)
    assert.ok(
      Math.abs(
        p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)) - 0.003,
      ) < 2e-5,
    );
  geometry.dispose();
  for (const s of perimeterPlantingLayout(data).shrubs)
    assert.equal(
      blocksRunningTrack(s.position[0], s.position[2], s.radius * 1.2 + 0.1),
      false,
    );
  const report = JSON.parse(
    readFileSync(
      "tests/fixtures/neighborhood/running-track-registration.json",
      "utf8",
    ),
  );
  assert.ok(report.visibleStraightFit.rmsMeters < 0.25);
  assert.ok(
    report.refinement.finalJoinFit.rmsMeters <
      report.refinement.initialJoinFit.rmsMeters,
  );
  assert.deepEqual(report.config, C);
});
