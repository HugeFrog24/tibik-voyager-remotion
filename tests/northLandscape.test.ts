import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { northLandscapeLayout } from "../src/neighborhood/northLandscapeLayout.ts";
import { campusCoverLayout } from "../src/neighborhood/campusCoverLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { westLandscapeLayout } from "../src/neighborhood/westLandscapeLayout.ts";
import { northBackgroundPaths } from "../src/neighborhood/northBackgroundLayout.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import {
  SCHOOL_NORTH,
  ENTRANCE_PAVING,
} from "../src/neighborhood/schoolNorthLayout.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const digest = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
const before = digest(data),
  layout = northLandscapeLayout(data);
const grassAt = (x: number, z: number) =>
  layout.lawns.some((p) => pointInGroundPolygon(x, z, p.polygon));

test("both north entrance lawns meet the sidewalk without grass over the paving or bicycle pads", () => {
  const point = (x: number, z: number) =>
    [
      SCHOOL_NORTH.origin[0] +
        Math.cos(SCHOOL_NORTH.yaw) * x +
        Math.sin(SCHOOL_NORTH.yaw) * z,
      SCHOOL_NORTH.origin[2] -
        Math.sin(SCHOOL_NORTH.yaw) * x +
        Math.cos(SCHOOL_NORTH.yaw) * z,
    ] as const;
  for (const x of [-16, -14, -12, -8, 8, 12, 16, 20, 24]) {
    for (const d of [0.001, 0.01, 0.1, 0.3])
      assert.ok(
        grassAt(...point(x, ENTRANCE_PAVING.sidewalkBack + d)),
        `bare verge at ${x}, ${d}`,
      );
    assert.equal(
      grassAt(...point(x, ENTRANCE_PAVING.sidewalkBack - 0.001)),
      false,
      `grass on sidewalk at ${x}`,
    );
  }
  for (const x of [-5.35, 5.35])
    assert.equal(grassAt(...point(x, -7)), false, "bike pad must stay clear");
  assert.equal(
    grassAt(...point(0, -8)),
    false,
    "main stair approach must stay clear",
  );
});

test("lawn infill occupies the intended gardens and infield while retaining routes, courts, roofs and play beds", () => {
  for (const [x, z] of [
    [75, 23],
    [27, -15],
    [11, -16],
    [70, -61],
  ])
    assert.ok(grassAt(x, z), `missing lawn ${x},${z}`);
  for (const [x, z] of [
    [84, -9],
    [10, 0],
    [54.6, 0],
    [63, 0],
    [35, 33],
    [58, -100],
  ])
    assert.equal(
      grassAt(x, z),
      false,
      `lawn on retained hard/play geometry ${x},${z}`,
    );
  assert.ok(layout.lawns.filter((p) => p.scope === "campus").length > 100);
  // Refreshed for the enlarged west bed/lawn, connected garden paths,
  // the north path terminating at the newly modeled street sidewalk, and the
  // user's two rectangular western sand borders (original image picks retained).
  // Am Gastronom's curved mouth/access road now also excludes the old lawn.
  // Route clearance and the requested new lawn area have geometric regressions.
  assert.equal(
    digest(westLandscapeLayout(data).grass),
    "a5de72422b8f6c93a654f064e8b4febab5489867492222f627ff7680fa090ce2",
    "west-lawn triangles changed outside the approved garden revision",
  );
});

test("new canopy roots use registered source pixels and source terrain, remain distinct, and leave the central lawn open", () => {
  assert.ok(layout.trees.length >= 70 && layout.shrubs.length >= 1400);
  for (const [i, t] of layout.trees.entries()) {
    const [x, y, z] = t.position;
    assert.equal(y, terrainSurfaceHeight(data, x, z));
    assert.ok(Math.abs((x + 250) * 5 - t.registration.pixel[0]) < 1e-8);
    assert.ok(Math.abs((z + 250) * 5 - t.registration.pixel[1]) < 1e-8);
    assert.ok(
      grassAt(x, z) ||
        northBackgroundPaths().some(
          (p) => p.kind === "soil" && pointInGroundPolygon(x, z, p.polygon),
        ),
      t.id,
    );
    assert.ok(
      !data.trees.some(
        (p) => Math.hypot(p.position[0] - x, p.position[2] - z) < 3,
      ),
    );
    for (const other of layout.trees.slice(i + 1))
      assert.ok(
        Math.hypot(other.position[0] - x, other.position[2] - z) >= 4.2,
        t.id,
      );
  }
  // Source shows a broad open middle lawn, not a fully wooded rectangle.
  assert.ok(
    !layout.shrubs.some(
      (p) =>
        p.position[0] > 45 &&
        p.position[0] < 105 &&
        p.position[2] > -72 &&
        p.position[2] < -58,
    ),
  );
  assert.equal(digest(data), before);
});

test("new turf follows actual terrain triangles and keeps its 2.5mm offset", () => {
  const samples = layout.lawns.filter((_, i) => i % 31 === 0);
  const g = groundSurfaceGeometry(
    data,
    samples.map((p) => ({
      polygon: p.polygon,
      color: "#788056",
      pitch: [1000, 1000],
      gap: 0,
    })),
    0.0025,
  );
  const p = g.getAttribute("position");
  assert.ok(p.count > 100);
  for (let i = 0; i < p.count; i++)
    assert.ok(
      Math.abs(
        p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)) - 0.0025,
      ) < 4e-6,
    );
  g.dispose();
});

test("three additional cover candidates stay separated from the retained lids and lie flush on their terrain grade", () => {
  const covers = campusCoverLayout(data);
  assert.equal(covers.length, 3);
  for (const [i, c] of covers.entries()) {
    const [x, y, z] = c.position;
    assert.equal(y, terrainSurfaceHeight(data, x, z) + c.pavingHeight + 0.006);
    assert.ok(c.normal.every(Number.isFinite));
    assert.equal(c.normal[1], 1);
    for (const [oldX, oldZ] of [
      [9.36, -37.16],
      [-11.8, 13.1],
      [82, 5.4],
    ])
      assert.ok(Math.hypot(x - oldX, z - oldZ) > 1.3);
    for (const d of covers.slice(i + 1))
      assert.ok(
        Math.hypot(x - d.position[0], z - d.position[2]) >
          c.collarRadius + d.collarRadius,
      );
    assert.ok(
      !data.buildings
        .filter((b) => b.id !== "DEST_DESTLIKA0000SG35")
        .some(
          (b) =>
            x > b.bounds[0] &&
            x < b.bounds[2] &&
            z > b.bounds[1] &&
            z < b.bounds[3],
        ),
    );
  }
});

test("vegetation layout is deterministic and original official source assets remain unchanged", () => {
  // Parking may cut turf/shrubs, but never relocate the registered canopy layer.
  assert.equal(
    digest(layout.trees),
    "6404ff160c95a2077d9952302861292627217b655a5615a1db408fa367cb4b46",
  );
  assert.equal(digest(northLandscapeLayout(data)), digest(layout));
  assert.equal(digest(data), before);
  for (const [file, sha] of Object.entries({
    "scene.json":
      "5de82568a404a8c4f466cfda1d76397c5cb47e7bd05208220e1bb597b39d0141",
    "orthophoto.jpg":
      "578d578215eb599657b5da1241ba4dd060030e31c8744f9f1bdf4cc115b7277a",
    "sources/dgm1.tif":
      "d3439e9b7343a2039303ec97e953b6c48e7e5e6f7c054847e514286ac615f31e",
  }))
    assert.equal(
      createHash("sha256")
        .update(readFileSync("public/neighborhood/halle-oebisfelder/" + file))
        .digest("hex"),
      sha,
      file,
    );
});
