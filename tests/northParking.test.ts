import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Raycaster,
  Vector3,
} from "three";
import { parkingVehicleMaterials } from "../src/neighborhood/parkingVehicleMaterials.ts";
import {
  northParkingLayout,
  northParkingGroundLayout,
} from "../src/neighborhood/northParkingLayout.ts";
import { PARKING_VEHICLE_SPECS } from "../src/neighborhood/parkingVehicleSpecs.ts";
import { parkingVehicleGeometry } from "../src/neighborhood/parkingVehicleGeometry.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const cars = northParkingLayout(data),
  surfaces = northParkingGroundLayout();

test("all eighty independently fitted tyre contacts touch actual DGM triangles", () => {
  for (const car of cars) {
    assert.ok(
      Math.abs(car.rearAxle - car.frontAxle - car.spec.wheelbase) < 1e-10,
    );
    for (const c of car.contacts) {
      assert.ok(
        Math.abs(c.suspension) < 0.025,
        car.id + " implausible suspension",
      );
      assert.ok(
        Math.abs(
          c.world[1] -
            terrainSurfaceHeight(data, c.world[0], c.world[2]) -
            0.004,
        ) < 1e-7,
        car.id + " floating wheel",
      );
    }
  }
});

test("padded mirror envelopes are on paving, clear each other and keep the eastern turning area empty", () => {
  for (const c of cars) {
    for (
      let x = -c.spec.mirrorWidth / 2 - 0.05;
      x <= c.spec.mirrorWidth / 2 + 0.05;
      x += 0.12
    )
      for (
        let z = -c.spec.length / 2 - 0.05;
        z <= c.spec.length / 2 + 0.05;
        z += 0.12
      ) {
        const u =
            (x + c.spec.mirrorWidth / 2 + 0.05) / (c.spec.mirrorWidth + 0.1),
          v = (z + c.spec.length / 2 + 0.05) / (c.spec.length + 0.1);
        const a = c.footprint[0],
          b = c.footprint[1],
          d = c.footprint[3];
        const q: [number, number] = [
          a[0] + u * (b[0] - a[0]) + v * (d[0] - a[0]),
          a[1] + u * (b[1] - a[1]) + v * (d[1] - a[1]),
        ];
        assert.ok(
          surfaces.some((s) => pointInGroundPolygon(...q, s.polygon)),
          c.id + " off paving " + q,
        );
        assert.ok(q[0] < 120, "blocked turning area");
        for (const other of cars)
          if (c !== other)
            assert.ok(
              !pointInGroundPolygon(...q, other.footprint),
              c.id + " intersects " + other.id,
            );
      }
  }
});

test("every shared vehicle body has open glazing apertures and wheel arches, not opaque backing", () => {
  const material = new MeshBasicMaterial({ side: DoubleSide });
  for (const spec of PARKING_VEHICLE_SPECS) {
    const g = parkingVehicleGeometry(spec),
      paint = new Mesh(g.body.paint, material),
      glass = new Mesh(g.body.glass, material);
    const bounds = g.body.paint!.boundingBox!;
    assert.ok(
      Math.abs(bounds.max.z - bounds.min.z - spec.length) < 1e-5,
      spec.id + " body length",
    );
    assert.ok(
      Math.abs(bounds.max.x - bounds.min.x - spec.mirrorWidth) < 1e-5,
      spec.id + " mirror span",
    );
    assert.ok(
      Math.abs(bounds.max.y - spec.height) < 1e-5,
      spec.id + " roof height",
    );
    const pos = g.body.paint!.getAttribute("position"),
      normal = g.body.paint!.getAttribute("normal");
    for (let i = 0; i < pos.count; i++)
      if (
        pos.getY(i) > spec.height - 0.02 &&
        Math.abs(pos.getX(i)) < spec.width * 0.25
      )
        assert.ok(
          normal.getY(i) > 0.85,
          spec.id + " inward roof normal/self-shadow acne",
        );
    paint.updateMatrixWorld();
    glass.updateMatrixWorld();
    for (const pane of g.windows) {
      const points = pane.map((p) => new Vector3(...p));
      const center = points
        .reduce((s, p) => s.add(p), new Vector3())
        .multiplyScalar(1 / points.length);
      const normal = points[1]
        .clone()
        .sub(points[0])
        .cross(points[2].clone().sub(points[0]))
        .normalize();
      const ray = new Raycaster(
        center.clone().addScaledVector(normal, 0.075),
        normal.clone().negate(),
        0,
        0.15,
      );
      assert.ok(ray.intersectObject(glass).length, spec.id + " missing glass");
      assert.equal(
        ray.intersectObject(paint).length,
        0,
        spec.id + " opaque window backing",
      );
    }
    for (const axle of [
      -spec.length / 2 + spec.frontOverhang,
      -spec.length / 2 + spec.frontOverhang + spec.wheelbase,
    ]) {
      const ray = new Raycaster(
        new Vector3(spec.width / 2 + 0.08, spec.wheelRadius, axle),
        new Vector3(-1, 0, 0),
        0,
        0.2,
      );
      assert.equal(
        ray.intersectObject(paint).length,
        0,
        spec.id + " solid wheel arch",
      );
    }
    for (const mesh of [...Object.values(g.body), ...Object.values(g.wheel)])
      mesh?.dispose();
  }
  material.dispose();
});

test("vehicle panes and mirrors participate in the existing physical reflection capture, with parked lamps unlit", () => {
  const m = parkingVehicleMaterials();
  assert.ok(
    m.glass instanceof MeshPhysicalMaterial &&
      m.glass.transmission === 1 &&
      m.glass.ior === 1.52,
  );
  assert.equal(m.glass.transparent, false);
  assert.equal(m.glass.side, DoubleSide);
  assert.ok(
    m.mirror instanceof MeshPhysicalMaterial &&
      m.mirror.userData.reflectionSurface,
  );
  for (const key of ["red", "amber", "white"] as const)
    assert.equal(m[key].emissive.getHex(), 0);
  Object.values(m).forEach((m) => m.dispose());
});

test("manufacturer-based size classes retain meaningful differences and the fleet is reproducible", () => {
  assert.equal(
    PARKING_VEHICLE_SPECS.find((s) => s.id === "bmw3")!.wheelbase,
    2.81,
  );
  assert.equal(PARKING_VEHICLE_SPECS.find((s) => s.id === "up")!.length, 3.54);
  assert.ok(
    PARKING_VEHICLE_SPECS.find((s) => s.id === "transit")!.length > 5.2,
  );
  assert.ok(new Set(cars.map((c) => c.model)).size === 7);
  assert.ok(new Set(cars.map((c) => c.color)).size >= 15);
  assert.deepEqual(northParkingLayout(data), cars);
  assert.ok(cars.every((c) => /^DEMO \d{2}$/.test(c.plate)));
});
