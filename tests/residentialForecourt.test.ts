import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { residentialForecourtLayout } from "../src/neighborhood/residentialForecourtLayout.ts";
import { RESIDENTIAL_CAR_ANCHORS } from "../src/neighborhood/residentialForecourtAnchors.ts";
import { easternStreetPlan } from "../src/neighborhood/zscherbenerEastStreetLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { treePlantingIssue } from "../src/neighborhood/treePlantingSurfaces.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const layout = residentialForecourtLayout(data),
  plan = easternStreetPlan(data);
test("independent DOP pixel vehicle anchors fit within 0.6m; full mirror envelopes stay on concrete with an open aisle", () => {
  const parking = plan.roads.find((p) => p.id === "frontage-parking-apron")!;
  layout.cars.forEach((car, i) => {
    const [px, py] = RESIDENTIAL_CAR_ANCHORS[i];
    assert.ok(
      Math.hypot(
        car.center[0] - (px / 5 - 250),
        car.center[1] - (py / 5 - 250),
      ) < 0.6,
    );
    for (const [x, z] of car.footprint) {
      assert.ok(
        pointInGroundPolygon(x, z, parking.polygon),
        `${car.id} off parking ${x},${z}`,
      );
      assert.ok(z < 62.8, `${car.id} blocks the access aisle`);
      for (const other of layout.cars)
        if (other !== car)
          assert.ok(
            !pointInGroundPolygon(x, z, other.footprint),
            `${car.id}/${other.id}`,
          );
    }
    for (const c of car.contacts) {
      assert.ok(
        Math.abs(
          c.world[1] -
            terrainSurfaceHeight(data, c.world[0], c.world[2]) -
            0.002,
        ) < 1e-7,
      );
      assert.ok(Math.abs(c.suspension) < 0.025);
    }
  });
});
test("three independently geolocated Street View camera roots land in the access route", () => {
  for (const [x, z] of [
    [51.234, 65.451],
    [100.262, 65.288],
    [163.518, 65.248],
  ])
    assert.ok(
      plan.roads.some((p) => pointInGroundPolygon(x, z, p.polygon)),
      `${x},${z}`,
    );
  for (const p of plan.roads.filter(
    (p) =>
      p.id === "residential-frontage-lane" || p.id === "frontage-parking-apron",
  )) {
    assert.ok(p.polygon.every(([, z]) => z <= 66));
    assert.ok(p.gap > 0.01, "jointed panels rather than asphalt");
  }
  assert.ok(
    !plan.marks.some((p) => /parking|frontage/.test(p.id) && p.kind !== "edge"),
    "no invented stall paint",
  );
});
test("new median trees pass the central soil-only gate and shrub crowns stay off paving", () => {
  assert.equal(layout.plants.filter((p) => !p.shrub).length, 5);
  for (const p of layout.plants) {
    if (!p.shrub) assert.equal(treePlantingIssue(data, p), null, p.id);
    else
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
        const x = p.position[0] + Math.cos(a) * p.crownRadius,
          z = p.position[2] + Math.sin(a) * p.crownRadius;
        assert.ok(pointInGroundPolygon(x, z, layout.soil), p.id);
        assert.ok(
          ![...plan.roads, ...plan.walks].some((s) =>
            pointInGroundPolygon(x, z, s.polygon),
          ),
          p.id,
        );
      }
  }
  const car = layout.cars[0];
  assert.notEqual(
    treePlantingIssue(data, {
      id: "negative-control-car-park-tree",
      position: [
        car.center[0],
        terrainSurfaceHeight(data, ...car.center),
        car.center[1],
      ],
      crownRadius: 2,
    }),
    null,
  );
});
