import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  BoxGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from "three";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import {
  westPanels,
  westEntrance,
} from "../src/neighborhood/schoolWestLayout.ts";
import {
  southPanels,
  southEntrances,
} from "../src/neighborhood/schoolSouthLayout.ts";
import {
  courtyardPanels,
  courtyardEntrance,
} from "../src/neighborhood/schoolCourtyardLayout.ts";
import {
  SCHOOL_ENTRANCE,
  schoolEntranceJoinery,
  schoolEntranceDetails,
  schoolEntranceLights,
} from "../src/neighborhood/schoolEntranceLayout.ts";
import {
  SCHOOL_GLASS_DOOR_HANDLE_COLOR,
  schoolDoorPullCurves,
} from "../src/neighborhood/schoolDoorHardware.ts";
import { schoolNorthLayout } from "../src/neighborhood/schoolNorthLayout.ts";
import { northAlternativeEntranceLayout } from "../src/neighborhood/northAlternativeEntranceLayout.ts";
import { aulaCellarLayout } from "../src/neighborhood/aulaCellarLayout.ts";
import {
  northSideAccessLayout,
  sideRampClippingPlanes,
} from "../src/neighborhood/northSideAccessLayout.ts";

const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
) as NeighborhoodData;
const inventory = JSON.parse(
  readFileSync("SCHOOL_ENTRANCE_INVENTORY.json", "utf8"),
);
const entrances = () => [
  ...westPanels(data)
    .filter((p) => p.source.profile === "link-entry")
    .map((p) => ({ p, e: westEntrance(p, data) })),
  ...southPanels(data)
    .filter((p) => p.source.profile === "teaching-front")
    .flatMap((p) => southEntrances(p, data).map((e) => ({ p, e }))),
  ...courtyardPanels(data.schoolCourtyardFacades, data).flatMap((p) => {
    const e = courtyardEntrance(p, data);
    return e ? [{ p, e }] : [];
  }),
];

test("all twelve inventoried entrances keep their locations and opening dimensions with the new nine-light layout", () => {
  const entries = entrances();
  assert.equal(entries.length, 12);
  const opaque = new MeshBasicMaterial({ side: DoubleSide });
  for (let i = 0; i < entries.length; i++) {
    const { p, e } = entries[i],
      before = inventory.records[i];
    assert.equal(p.source.sourceWallIndex, before.sourceWall);
    assert.equal(e.width, before.width);
    assert.equal(e.height, before.height);
    assert.equal(e.floor, before.floor);
    assert.equal(e.recess, before.recess);
    const world = p.origin
      .clone()
      .addScaledVector(p.tangent, e.center)
      .addScaledVector(p.normal, -e.recess);
    assert.ok(
      Math.hypot(
        world.x - before.worldCenterXZ[0],
        world.z - before.worldCenterXZ[1],
      ) < 1e-8,
    );
    const o = p.openings.find(
      (o) =>
        o.layout === "entrance-three-over-four" &&
        Math.abs(o.x - e.center) < 1e-6,
    );
    assert.ok(o);
    const lights = schoolEntranceLights(e),
      j = schoolEntranceJoinery(e);
    assert.equal(lights.length, 9);
    assert.equal(lights.filter((l) => l.role === "transom").length, 3);
    assert.equal(lights.filter((l) => l.role === "sidelight").length, 2);
    const middle = lights.find(
      (l) => l.role === "transom" && l.x === e.center,
    )!;
    assert.equal(middle.width, e.width * SCHOOL_ENTRANCE.paneFractions[1] * 2);
    const frames = [...j.frames, ...schoolEntranceDetails(e)].map((b) => {
      const m = new Mesh(new BoxGeometry(...b.scale), opaque);
      m.position.set(...b.position);
      m.updateMatrixWorld();
      return m;
    });
    // Rays must pass through all nine lights and the former side-light rails.
    const samples = lights.map((l) => [l.x, l.y]);
    for (const l of lights.filter((l) => l.role === "sidelight"))
      for (const h of [0.34, 0.78, 1.05]) samples.push([l.x, e.floor + h]);
    for (const [x, y] of samples)
      assert.equal(
        new Raycaster(
          new Vector3(x, y, 0.4),
          new Vector3(0, 0, -1),
          0,
          0.8,
        ).intersectObjects(frames).length,
        0,
        "opaque frame or old kickplate across glass",
      );
    frames.forEach((m) => m.geometry.dispose());
  }
  opaque.dispose();
});

test("paired curved red pulls are on both door faces and north glass entries share the red finish", () => {
  for (const { e } of entrances()) {
    const paths = schoolDoorPullCurves(e);
    assert.equal(paths.length, 4);
    for (const path of paths) {
      const points = path.getPoints(80);
      assert.ok(
        points.every(
          (p) =>
            Number.isFinite(p.x) &&
            Number.isFinite(p.y) &&
            Number.isFinite(p.z),
        ),
      );
      assert.ok(points.every((p) => Math.abs(p.x - e.center) < 0.2));
      assert.ok(
        Math.max(...points.map((p) => p.y)) -
          Math.min(...points.map((p) => p.y)) >
          0.45,
      );
    }
  }
  assert.equal(
    schoolNorthLayout().details.filter(
      (b) => b.color === SCHOOL_GLASS_DOOR_HANDLE_COLOR,
    ).length,
    6,
  );
  assert.equal(
    northAlternativeEntranceLayout(data).boxes.filter(
      (b) => b.color === SCHOOL_GLASS_DOOR_HANDLE_COLOR,
    ).length,
    6,
  );
});

test("excluded solid cellar and north-ramp geometry retains its reviewed baseline", () => {
  // The original inventory remains historical evidence. Source-byte equality
  // cannot survive export cleanup or shared helpers, so freeze their evaluated
  // geometry, clipping planes and sampled ramp transforms instead.
  const baseline = JSON.parse(
    readFileSync("tests/fixtures/serviceDoorGeometry.json", "utf8"),
  );
  assert.deepEqual(
    baseline.originalSources,
    inventory.protectedServiceDoorFiles,
  );
  const ramp = northSideAccessLayout(data);
  const values = {
    cellar: aulaCellarLayout(data),
    ramp,
    clipping: sideRampClippingPlanes(data),
    samples: Array.from({ length: 121 }, (_, i) => {
      const out = i / 10;
      return [
        ramp.height(true, out),
        ramp.height(false, out),
        ramp.world(-2.95, out),
        ramp.world(-0.9, out),
      ];
    }),
  };
  for (const [name, value] of Object.entries(values))
    assert.equal(
      createHash("sha256").update(JSON.stringify(value)).digest("hex"),
      baseline.geometry[name],
      name,
    );
});
