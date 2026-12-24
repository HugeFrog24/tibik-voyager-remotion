import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { schoolCirculationLayout } from "../src/neighborhood/schoolCirculationLayout.ts";
import { pathRectangle } from "../src/neighborhood/schoolPathTheme.ts";
import { SOUTH_CAR_GATE } from "../src/neighborhood/schoolGateLayout.ts";
import { perimeterFenceRoutes } from "../src/neighborhood/perimeterFenceLayout.ts";
import { ZEBRA_CROSSING } from "../src/neighborhood/zebraCrossingLayout.ts";
import {
  NEST_SANDBOXES,
  NEST_SWING_BENCH,
} from "../src/neighborhood/nestSwingLayout.ts";

const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
) as NeighborhoodData;
test("straight driveway and gate flare clear both sandboxes, timber edging and the bench", () => {
  const { routes, gateApron } = schoolCirculationLayout(data),
    drive = routes.find((r) => r.id === "south gate approach")!;
  assert.equal(drive.a[0], drive.b[0]);
  const polygons = [pathRectangle(drive.a, drive.b, drive.width), gateApron];
  const bench = NEST_SWING_BENCH;
  const obstacles = [
    ...NEST_SANDBOXES.map((p) => ({
      x0: Math.min(...p.map((v) => v[0])) - 0.08,
      x1: Math.max(...p.map((v) => v[0])) + 0.08,
      z0: Math.min(...p.map((v) => v[1])) - 0.08,
      z1: Math.max(...p.map((v) => v[1])) + 0.08,
    })),
    {
      x0: bench.center[0] - bench.length / 2,
      x1: bench.center[0] + bench.length / 2,
      z0: bench.center[1] - 0.3,
      z1: bench.center[1] + 0.3,
    },
  ];
  // Sample each longitudinal slice against the actual fixed-object extents.
  for (const p of polygons)
    for (let z = SOUTH_CAR_GATE.approachNorthZ; z <= 47; z += 0.025) {
      const intersections: number[] = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i],
          b = p[(i + 1) % p.length];
        if ((a[1] <= z && b[1] > z) || (b[1] <= z && a[1] > z))
          intersections.push(
            a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]),
          );
      }
      if (intersections.length < 2) continue;
      const left = Math.min(...intersections),
        right = Math.max(...intersections);
      for (const o of obstacles)
        if (z >= o.z0 && z <= o.z1)
          assert.ok(
            right < o.x0 || left > o.x1,
            `drive intersects fixed object at Z ${z}`,
          );
    }
});

test("relocated gate and driveway stay east of the crossing and meet the mapped fence",()=>{
  const c=SOUTH_CAR_GATE,gate=perimeterFenceRoutes(data).routes.find(r=>r.id==='school south car gate')!.points;
  const crossEast=ZEBRA_CROSSING.center[0]+ZEBRA_CROSSING.stripeLength/2;
  assert.ok(c.driveCenterX-c.driveWidth/2>crossEast+2);
  assert.ok(Math.min(...gate.map(p=>p[0]))>crossEast+2);
  assert.ok(Math.abs((gate[0][0]+gate[1][0])/2-c.centerX)<1e-10);
  assert.ok(Math.abs(gate[0][1]-45)<.5&&Math.abs(gate[1][1]-45)<.5);
  const {routes}=schoolCirculationLayout(data),drive=routes.find(r=>r.id==='south gate approach')!;
  assert.equal(drive.b[1],27.6); // Joins the retained yard cross-path, no grass gap.
  assert.equal(c.driveCenterX,c.centerX);
});
