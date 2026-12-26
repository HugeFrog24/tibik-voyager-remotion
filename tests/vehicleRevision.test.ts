import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from "three";
import {
  TRANSIT_DIMENSIONS as D,
  transitPlacement,
} from "../src/neighborhood/fordTransitLayout.ts";
import {
  transitBodyGeometry,
  transitPassengerDoor,
} from "../src/neighborhood/fordTransitGeometry.ts";
import { transitFittingsLayout } from "../src/neighborhood/fordTransitFittings.ts";
import { vehicleWindowGasket } from "../src/neighborhood/vehicleWindowGasket.ts";
import { parkingVehicleGeometry } from "../src/neighborhood/parkingVehicleGeometry.ts";
import { PARKING_VEHICLE_SPECS } from "../src/neighborhood/parkingVehicleSpecs.ts";
import {
  neighborhoodCamera,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { readPresetProps } from "./helpers/compositionPresets.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const material = new MeshBasicMaterial({ side: DoubleSide });

test("the Ford low roof is lower by316mm while tyres, axle registration and arch clearance stay physical", () => {
  assert.equal(D.height, 2.047);
  assert.equal(D.wheelRadius, 0.335);
  assert.equal(D.wheelbase, 3.3);
  const p = transitPlacement(data),
    body = transitBodyGeometry(p.frontAxle, p.rearAxle);
  body.computeBoundingBox();
  assert.ok(Math.abs(body.boundingBox!.max.y - 2.047) < 1e-6);
  assert.ok(
    Math.abs(p.frontAxle + 1.682) < 1e-9 && Math.abs(p.rearAxle - 1.618) < 1e-9,
  );
  const mesh = new Mesh(body, material),
    door = new Mesh(new BufferGeometry(), material);
  mesh.updateMatrixWorld();
  const points = transitPassengerDoor().skin;
  // Test actual opaque body plus the lower sliding-door skin against tyre circles.
  const vertices = points
    .slice(1, -1)
    .flatMap((q, i) => [points[0], q, points[i + 2]])
    .flat();
  door.geometry.setAttribute(
    "position",
    new Float32BufferAttribute(vertices, 3),
  );
  door.updateMatrixWorld();
  for (const axle of [p.frontAxle, p.rearAxle])
    for (const side of [-1, 1])
      for (let i = 0; i < 48; i++) {
        const t = (i * Math.PI) / 24;
        const y: number = D.wheelRadius + Math.sin(t) * (D.wheelRadius + 0.003);
        const z: number = axle + Math.cos(t) * (D.wheelRadius + 0.003);
        assert.equal(
          new Raycaster(
            new Vector3(side * 1.1, y, z),
            new Vector3(-side, 0, 0),
            0,
            0.3,
          ).intersectObjects([mesh, door]).length,
          0,
          "metal intersects unchanged tyre",
        );
      }
  body.dispose();
  door.geometry.dispose();
});

test("front skins and rear lenses lie outside the actual Ford body; mirrors face rearwards", () => {
  const p = transitPlacement(data),
    body = transitBodyGeometry(p.frontAxle, p.rearAxle),
    mesh = new Mesh(body, material);
  mesh.updateMatrixWorld();
  const fittings = transitFittingsLayout(body);
  for (const f of fittings.front) {
    const a = f.geometry.getAttribute("position");
    for (let i = 0; i < a.count; i++) {
      const q = new Vector3().fromBufferAttribute(a, i);
      const hit = new Raycaster(
        q.clone().add(new Vector3(0, 0, -0.003)),
        new Vector3(0, 0, 1),
        0,
        0.1,
      ).intersectObject(mesh)[0];
      assert.ok(hit && hit.distance > 0.0079, f.name + " buried in paint");
    }
  }
  for (const f of fittings.blocks.filter((f) =>
    /lens|reversing|stop lamp/.test(f.name),
  )) {
    const origin = new Vector3(...f.position).add(
      new Vector3(0, 0, f.size[2] / 2 + 0.003),
    );
    const hit = new Raycaster(
      origin,
      new Vector3(0, 0, -1),
      0,
      0.3,
    ).intersectObject(mesh)[0];
    assert.ok(hit && hit.distance > 0.02, f.name + " hidden behind rear shell");
  }
  for (const side of ["left", "right"]) {
    const mirror = fittings.blocks.find(
        (f) => f.name === side + " rear-facing mirror glass",
      )!,
      housing = fittings.blocks.find(
        (f) => f.name === side + " exterior mirror housing",
      )!;
    assert.ok(
      mirror.size[2] < 0.005 &&
        mirror.position[2] - mirror.size[2] / 2 >
          housing.position[2] + housing.size[2] / 2,
    );
  }
  fittings.front.forEach((f) => f.geometry.dispose());
  body.dispose();
});

test("all fleet window seals are flush planar bands without bowed spline corners", () => {
  for (const spec of PARKING_VEHICLE_SPECS) {
    const model = parkingVehicleGeometry(spec);
    for (const pane of model.windows) {
      const points = pane.map((p) => new Vector3(...p));
      const normal = points[1]
        .clone()
        .sub(points[0])
        .cross(points[2].clone().sub(points[0]))
        .normalize();
      const center = points
        .reduce((s, p) => s.add(p), new Vector3())
        .multiplyScalar(1 / points.length);
      const seal = vehicleWindowGasket(pane, 0.01),
        a = seal.getAttribute("position"),
        n = seal.getAttribute("normal");
      for (let i = 0; i < a.count; i++) {
        const q = new Vector3().fromBufferAttribute(a, i),
          d = Math.abs(q.clone().sub(points[0]).dot(normal));
        assert.ok(d <= 0.001501, spec.id + " slim closed seal");
        const normalAlignment = Math.abs(
          new Vector3().fromBufferAttribute(n, i).dot(normal),
        );
        assert.ok(
          normalAlignment > 0.9999 || normalAlignment < 0.0001,
          spec.id + " round bead normal",
        );
        const distance = Math.min(
          ...points.map((p, j) => {
            const b = points[(j + 1) % points.length],
              edge = b.clone().sub(p),
              t = Math.max(
                0,
                Math.min(1, q.clone().sub(p).dot(edge) / edge.lengthSq()),
              );
            return q.distanceTo(p.clone().addScaledVector(edge, t));
          }),
        );
        assert.ok(distance < 0.03, spec.id + " seal bows beyond corner");
      }
      const mesh = new Mesh(seal, material);
      mesh.updateMatrixWorld();
      for (const q of points) {
        const sample = center.clone().lerp(q, 0.8);
        assert.equal(
          new Raycaster(
            sample.clone().addScaledVector(normal, 0.1),
            normal.clone().negate(),
            0,
            0.2,
          ).intersectObject(mesh).length,
          0,
          "seal blocks glass",
        );
      }
      seal.dispose();
    }
    const paint = new Mesh(model.body.paint, material);
    paint.updateMatrixWorld();
    const hit = new Raycaster(
      new Vector3(0, spec.height - 0.055, -spec.length / 2 - 1),
      new Vector3(0, 0, 1),
      0,
      spec.length + 2,
    ).intersectObject(paint)[0];
    const expected = -spec.length * (spec.style === "van" ? 0.23 : 0.085);
    assert.ok(
      hit && Math.abs(hit.point.z - expected) < 1e-5,
      spec.id + " missing roof header after slim trim",
    );
    [...Object.values(model.body), ...Object.values(model.wheel)].forEach((g) =>
      g?.dispose(),
    );
  }
});

test("new front and side inspection sightlines clear retained school walls", () => {
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new Float32BufferAttribute(
      data.buildings.flatMap((b) => b.walls),
      3,
    ),
  );
  const walls = new Mesh(g, material);
  walls.updateMatrixWorld();
  const source = readFileSync("src/Root.tsx", "utf8");
  for (const id of ["HalleSchoolWestVanFront", "HalleSchoolWestVanSide"]) {
    const p = readPresetProps(source, id) as Record<string, number>;
    const camera = neighborhoodCamera(
      0,
      p.azimuth,
      p.altitude,
      p.distance,
      false,
      [p.focusX, p.targetHeight, p.focusZ],
    );
    const eye = new Vector3(...camera.position),
      target = new Vector3(...camera.target),
      dir = target.clone().sub(eye);
    assert.equal(
      new Raycaster(
        eye,
        dir.clone().normalize(),
        0,
        dir.length(),
      ).intersectObject(walls).length,
      0,
      id + " inside/behind wall",
    );
  }
  g.dispose();
});
