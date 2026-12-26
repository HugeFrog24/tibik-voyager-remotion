import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  BackSide,
  DoubleSide,
  Euler,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Raycaster,
  Vector3,
} from "three";
import { parkingVehicleGeometry } from "../src/neighborhood/parkingVehicleGeometry.ts";
import {
  parkingVehicleMaterials,
  parkingVehiclePaint,
  VEHICLE_PANEL_SHADOW_SIDE,
} from "../src/neighborhood/parkingVehicleMaterials.ts";
import { PARKING_VEHICLE_SPECS } from "../src/neighborhood/parkingVehicleSpecs.ts";
import { northParkingLayout } from "../src/neighborhood/northParkingLayout.ts";
import { residentialForecourtLayout } from "../src/neighborhood/residentialForecourtLayout.ts";
import { mediMobilLayout } from "../src/neighborhood/mediMobilLayout.ts";
import { solarLighting } from "../src/neighborhood/solarLighting.ts";
import { glazingApertureReturns } from "../src/neighborhood/glazingReturns.ts";
import {
  transitBodyGeometry,
  transitPassengerDoor,
} from "../src/neighborhood/fordTransitGeometry.ts";
import {
  transitPlacement,
  TRANSIT_PARKING,
} from "../src/neighborhood/fordTransitLayout.ts";
import { transitGlassPanes } from "../src/neighborhood/transitGlassShadow.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);

test("all 37 placed shared vehicles seal opaque pane edges under oblique morning/noon/afternoon light", () => {
  const cars = [
    ...northParkingLayout(data),
    ...residentialForecourtLayout(data).cars,
    ...mediMobilLayout(data).cars,
  ];
  assert.equal(cars.length, 37);
  const sunlight = ["05:21", "11:00", "13:40"].map(
    (time) =>
      new Vector3(
        ...solarLighting(
          new Date(`2026-05-13T${time}:00Z`),
          data.center.lat,
          data.center.lon,
        ).direction,
      ),
  );
  const prototypes = new Map(
    PARKING_VEHICLE_SPECS.map((s) => [s.id, parkingVehicleGeometry(s)]),
  );
  const materials = parkingVehicleMaterials();
  let probes = 0,
    unoccludedControls = 0,
    glassEdgePaths = 0;
  const misses: string[] = [];
  for (const car of cars) {
    const model = prototypes.get(car.model)!,
      paint = parkingVehiclePaint(car.color);
    assert.equal(paint.shadowSide, DoubleSide, car.id);
    const world = new Matrix4().compose(
      new Vector3(...car.position),
      new Quaternion(...car.quaternion),
      new Vector3(1, 1, 1),
    );
    const parts = (["paint", "rubber", "trim"] as const).map((key) => {
      const material = key === "paint" ? paint : materials[key];
      assert.equal(
        material.shadowSide ?? material.side,
        VEHICLE_PANEL_SHADOW_SIDE,
      );
      const mesh = new Mesh(model.body[key], material);
      mesh.applyMatrix4(world);
      mesh.updateMatrixWorld();
      return mesh;
    });
    const glassOnlyControl = new Mesh(model.body.glass, materials.glass);
    glassOnlyControl.applyMatrix4(world);
    glassOnlyControl.updateMatrixWorld();
    for (const [pi, raw] of model.windows.entries()) {
      const pane = raw.map((p) => new Vector3(...p).applyMatrix4(world));
      const centre = pane
        .reduce((a, p) => a.add(p), new Vector3())
        .divideScalar(pane.length);
      const n = pane[1]
        .clone()
        .sub(pane[0])
        .cross(pane[2].clone().sub(pane[0]))
        .normalize();
      for (const sun of sunlight) {
        if (Math.abs(sun.dot(n)) < 0.15) continue;
        for (let e = 0; e < pane.length; e++) {
          const a = pane[e],
            b = pane[(e + 1) % pane.length];
          const out = b.clone().sub(a).cross(n).normalize();
          if (out.dot(a.clone().lerp(b, 0.5).sub(centre)) < 0) out.negate();
          for (const t of [0.1, 0.25, 0.5, 0.75, 0.9])
            for (const mm of [0.5, 2, 6]) {
              const q = a
                .clone()
                .lerp(b, t)
                .addScaledVector(out, mm / 1000);
              // Cast in the SAME direction as the light's shadow camera. Glass
              // is excluded: an opaque-glass fallback cannot hide an open rim.
              const ray = new Raycaster(
                q.clone().addScaledVector(sun, 0.2),
                sun.clone().negate(),
                0,
                0.4,
              );
              // A pane stands 1.5 mm proud of its frame. Oblique rays can meet
              // that real glass before reaching a point outside its projected
              // outline. Those are transmission paths, not opaque rim failures.
              if (ray.intersectObject(glassOnlyControl).length) {
                glassEdgePaths++;
                continue;
              }
              probes++;
              if (!ray.intersectObjects(parts, false).length)
                misses.push(`${car.id}/${pi}/${e}/${t}/${mm}`);
              if (!ray.intersectObject(glassOnlyControl).length)
                unoccludedControls++;
            }
        }
      }
    }
    paint.dispose();
  }
  console.log(
    JSON.stringify({
      fleet: cars.length + 1,
      sharedCars: cars.length,
      prototypes: prototypes.size,
      sunDirections: sunlight.length,
      opaqueRimProbes: probes,
      glassEdgePaths,
      misses: misses.length,
      removedRimControls: unoccludedControls,
    }),
  );
  assert.ok(probes > 20000);
  assert.deepEqual(
    misses,
    [],
    "opaque rims must not admit light around their glass",
  );
  assert.equal(unoccludedControls, probes);
  for (const model of prototypes.values())
    for (const g of [
      ...Object.values(model.body),
      ...Object.values(model.wheel),
    ])
      g?.dispose();
  Object.values(materials).forEach((m) => m.dispose());
});

test("aperture return detector covers all eight prototypes and catches displaced glass", () => {
  for (const spec of PARKING_VEHICLE_SPECS) {
    const model = parkingVehicleGeometry(spec);
    const current = glazingApertureReturns(model.body.paint!, model.windows);
    assert.equal(
      current.userData.apertureReturnSegments,
      0,
      `${spec.id}: shared rims are already coplanar`,
    );
    const moved = model.windows.map((raw) => {
      const p = raw.map((v) => new Vector3(...v));
      const normal = p[1]
        .clone()
        .sub(p[0])
        .cross(p[2].clone().sub(p[0]))
        .normalize();
      return p.map(
        (v) =>
          v.addScaledVector(normal, 0.03).toArray() as [number, number, number],
      );
    });
    const control = glazingApertureReturns(model.body.paint!, moved);
    assert.ok(
      control.userData.apertureReturnSegments > 0,
      `${spec.id}: must detect a real 30 mm depth separation`,
    );
    current.dispose();
    control.dispose();
    for (const g of [
      ...Object.values(model.body),
      ...Object.values(model.wheel),
    ])
      g?.dispose();
  }
});

test("bespoke Transit solid opposite wall blocks afternoon sunlight; old back-face-only policy fails", () => {
  const placement = transitPlacement(data),
    body = transitBodyGeometry(placement.frontAxle, placement.rearAxle);
  const world = new Matrix4()
    .makeTranslation(
      TRANSIT_PARKING.center[0],
      placement.base,
      TRANSIT_PARKING.center[1],
    )
    .multiply(new Matrix4().makeRotationY(TRANSIT_PARKING.yaw))
    .multiply(
      new Matrix4().makeRotationFromEuler(
        new Euler(placement.pitch, 0, placement.roll),
      ),
    );
  const panes = transitGlassPanes(data);
  const sun = new Vector3(
    -0.565533061738406,
    0.7147642397887891,
    0.4114419006371842,
  );
  const material = new MeshBasicMaterial({ side: VEHICLE_PANEL_SHADOW_SIDE });
  const mesh = new Mesh(body, material);
  mesh.applyMatrix4(world);
  mesh.updateMatrixWorld();
  const pane = panes[3],
    centre = pane
      .reduce((a, p) => a.add(p), new Vector3())
      .divideScalar(pane.length);
  let oldMisses = 0;
  for (const dx of [-0.05, 0, 0.05])
    for (const dz of [-0.05, 0, 0.05]) {
      const point = centre.clone().add(new Vector3(dx, 0, dz));
      const ray = new Raycaster(
        point.clone().addScaledVector(sun, 6),
        sun.clone().negate(),
        0,
        6.01,
      );
      material.side = VEHICLE_PANEL_SHADOW_SIDE;
      assert.ok(
        ray.intersectObject(mesh).length,
        "solid wall must occlude the light path",
      );
      material.side = BackSide;
      if (!ray.intersectObject(mesh).length) oldMisses++;
    }
  assert.equal(
    oldMisses,
    9,
    "positive control must reproduce the reported light leak",
  );
  const localPanes = panes.map((p) =>
    p.map(
      (v) =>
        v.clone().applyMatrix4(world.clone().invert()).toArray() as [
          number,
          number,
          number,
        ],
    ),
  );
  const returns = glazingApertureReturns(body, localPanes);
  assert.ok(returns.userData.apertureReturnSegments > 0);
  const source = readFileSync("src/neighborhood/FordTransit.tsx", "utf8");
  assert.match(source, /shadowSide=\{VEHICLE_PANEL_SHADOW_SIDE\}/);
  assert.match(source, /geometry=\{model\.returns\}/);
  assert.ok(transitPassengerDoor().glass.length === 8);
  body.dispose();
  returns.dispose();
  material.dispose();
});
