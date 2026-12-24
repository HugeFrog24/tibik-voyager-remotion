import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import {
  neighborhoodCamera,
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { sportsSideFixturesLayout } from "../src/neighborhood/sportsSideFixturesLayout.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import {
  RED_GRAVEL_COURT,
  SPORTS_TABLE_PAD,
} from "../src/neighborhood/schoolSportsLayout.ts";
import { blocksRunningTrack } from "../src/neighborhood/runningTrackLayout.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const model = sportsSideFixturesLayout(data);
const screen = (
  point: readonly number[],
  view: [number, number, number, number, number, number],
) => {
  const [az, alt, dist, x, z, y] = view,
    c = new PerspectiveCamera(40, 1920 / 1080, 0.1, 1000);
  const v = neighborhoodCamera(0, az, alt, dist, false, [x, y, z]);
  c.position.set(...v.position);
  c.lookAt(...v.target);
  c.updateMatrixWorld();
  const p = new Vector3(...point).project(c);
  return [236.4 + ((p.x + 1) * 600.7) / 2, 176.4 + ((1 - p.y) * 338.2) / 2];
};
test("the new fixtures project into the user's selected areas, with bin left of bench", () => {
  const view: [number, number, number, number, number, number] = [
    110, 14, 12, 70.7, 2.8, 8.9,
  ];
  const bin = screen(
    model.bin.position.map((v, i) => v + (i === 1 ? 0.4 : 0)),
    view,
  );
  const bench = screen(
    model.bench.center.map((v, i) => v + (i === 1 ? 0.4 : 0)),
    view,
  );
  assert.ok(bin[0] < bench[0]);
  for (const p of [bin, bench])
    assert.ok(p[0] > 535.33 && p[0] < 602 && p[1] > 222.66 && p[1] < 237.34);
  assert.ok(
    model.bin.position[2] > model.bench.center[2] + 0.9 + model.bin.radius,
  );
  assert.equal(model.bin.position[0], model.bench.center[0]);
  const wood = model.bench.boxes.filter((b) => b.material === "wood");
  const seat = wood.filter((b) => b.scale[1] === 0.055),
    back = wood.filter((b) => b.scale[1] === 0.098);
  assert.ok(seat.every((b) => b.scale[2] === 1.8));
  assert.ok(
    back.every(
      (b) => b.position[0] < Math.min(...seat.map((s) => s.position[0])),
    ),
    "backrest must be west of the seat so occupants face east",
  );
  const lid = screen(model.cover.position, [125, 26, 33, 74.4, -8.5, 8.6]);
  assert.ok(lid[0] > 344.66 && lid[0] < 388 && lid[1] > 320 && lid[1] < 345.34);
  const [x, , z] = model.cover.position;
  assert.ok(pointInGroundPolygon(x, z, RED_GRAVEL_COURT.field));
  assert.ok(!pointInGroundPolygon(x, z, SPORTS_TABLE_PAD));
  assert.ok(!blocksRunningTrack(x, z, model.cover.collarRadius));
});
test("bench feet contact measured terrain and the cover follows its grade without a plinth", () => {
  const legs = model.bench.boxes.filter(
    (b) => b.scale[0] === 0.055 && b.scale[2] === 0.055,
  );
  assert.equal(legs.length, 4);
  for (const b of legs)
    assert.ok(
      Math.abs(
        b.position[1] -
          b.scale[1] / 2 -
          terrainSurfaceHeight(data, b.position[0], b.position[2]),
      ) < 1e-8,
    );
  const cover = model.cover,
    q = new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      new Vector3(...cover.normal).normalize(),
    );
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2,
      p = new Vector3(
        Math.cos(a) * cover.collarRadius,
        0,
        Math.sin(a) * cover.collarRadius,
      )
        .applyQuaternion(q)
        .add(new Vector3(...cover.position));
    assert.ok(Math.abs(p.y - terrainSurfaceHeight(data, p.x, p.z)) < 0.02);
  }
});
