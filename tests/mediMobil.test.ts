import {
  MEDI_MOBIL_IMAGE,
  mediPixel,
} from "../src/neighborhood/mediMobilAnchors.ts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  mediMobilLayout,
  MEDI_MOBIL_ID,
} from "../src/neighborhood/mediMobilLayout.ts";
import { mediMobilRoofGeometry } from "../src/neighborhood/mediMobilRoofGeometry.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { treePlantingIssue } from "../src/neighborhood/treePlantingSurfaces.ts";
const data: NeighborhoodData = JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  ),
  source = JSON.stringify(data),
  layout = mediMobilLayout(data);
test("pavilion roof silhouette fits independent image edge picks and preserves the source footprint", () => {
  const r = layout.registration,
    b = data.buildings.find((b) => b.id === MEDI_MOBIL_ID)!;
  assert.deepEqual(b.bounds, [-115.155, -24.553, -79.591, 10.991]);
  for (const [px, py] of MEDI_MOBIL_IMAGE.roofEdges) {
    const center = mediPixel(r.center),
      radius = Math.hypot(px - center[0], py - center[1]) / 5;
    assert.ok(
      Math.abs(radius - r.roofRadius) < 0.45,
      `roof edge ${px},${py}: ${radius}`,
    );
  }
  assert.equal(r.ribs, 50);
  assert.ok(r.outerRoofY > r.innerRoofY + 0.9);
  const g = mediMobilRoofGeometry(r),
    p = g.attributes.position,
    n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    assert.ok(n.getY(i) > 0.4);
    assert.ok(p.getY(i) >= 12.8 && p.getY(i) <= 14.11);
  }
  g.dispose();
  assert.equal(JSON.stringify(data), source);
});
test("representative parked vehicles retain source image centres, clear one another and have supported tyres", () => {
  const paving = layout.surfaces;
  layout.cars.forEach((car, i) => {
    const [px, py] = MEDI_MOBIL_IMAGE.vehicles[i];
    assert.ok(
      Math.hypot(mediPixel(car.center)[0] - px, mediPixel(car.center)[1] - py) <
        0.001,
    );
    for (let u = 0; u <= 1; u += 0.05)
      for (let v = 0; v <= 1; v += 0.05) {
        const a = car.footprint[0],
          b = car.footprint[1],
          c = car.footprint[3],
          x = a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]),
          z = a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]);
        assert.ok(
          paving.some((p) => pointInGroundPolygon(x, z, p.polygon)),
          `${car.id} off paving ${x},${z}`,
        );
        for (const other of layout.cars)
          if (other !== car)
            assert.ok(
              !pointInGroundPolygon(x, z, other.footprint),
              `${car.id}/${other.id}`,
            );
        assert.ok(
          Math.hypot(
            x - layout.registration.center[0],
            z - layout.registration.center[1],
          ) >
            layout.registration.wallRadius + 0.2,
          `${car.id} in facade`,
        );
      }
    for (const c of car.contacts)
      assert.ok(
        Math.abs(
          c.world[1] -
            terrainSurfaceHeight(data, c.world[0], c.world[2]) -
            0.009,
        ) < 1e-7,
      );
  });
});
test("new pavilion trees and conifer use verified soil and no trunk can occupy the access or parking", () => {
  for (const p of [...layout.plants.filter((p) => !p.shrub), layout.conifer])
    assert.equal(treePlantingIssue(data, p), null, p.id);
  const car = layout.cars[0];
  assert.notEqual(
    treePlantingIssue(data, {
      id: "negative-control-pavilion-car-tree",
      position: car.position,
      crownRadius: 2,
    }),
    null,
  );
});
test("northwest public approach follows the independent aerial diagonal, leaving the western grass unpaved", () => {
  const paved = (x: number, z: number) =>
    layout.surfaces.some((s) => pointInGroundPolygon(x, z, s.polygon));
  assert.ok(paved(-96, -55), "visible diagonal footpath missing");
  assert.equal(
    paved(-112, -39),
    false,
    "an east-west road was incorrectly laid across source grass",
  );
});
test("garden hedge crowns leave the parking apron and gate approach clear", () => {
  for (const p of layout.plants.filter((p) => p.shrub))
    for (let i = 0; i < 24; i++) {
      const x = p.position[0] + Math.cos((i * Math.PI) / 12) * p.crownRadius,
        z = p.position[2] + Math.sin((i * Math.PI) / 12) * p.crownRadius;
      assert.ok(
        !layout.surfaces.some((s) => pointInGroundPolygon(x, z, s.polygon)),
        `${p.id} overlaps paving`,
      );
    }
});
