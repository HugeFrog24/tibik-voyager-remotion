import { westGroundHallCamera } from "../src/neighborhood/westGroundHallCamera.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  Vector3,
  Triangle,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  DoubleSide,
  Raycaster,
} from "three";
import {
  westGroundHallRegistration,
  westGroundHallLayout,
  westGroundWallRemainder,
  WEST_GROUND_BOUNDARY_OFFSETS,
  WEST_GROUND_HALL as G,
} from "../src/neighborhood/westGroundHallLayout.ts";
import { westHallLayout } from "../src/neighborhood/westHallLayout.ts";
import { aulaShellWallRemainder } from "../src/neighborhood/aulaShellOpening.ts";
import { aulaWorldPoint } from "../src/neighborhood/aulaLayout.ts";
import { hallwayCameraClearance } from "../src/neighborhood/northHallwayLayout.ts";
import { TRANSIT_PARKING } from "../src/neighborhood/fordTransitLayout.ts";

const data = JSON.parse(
  fs.readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const r = westGroundHallRegistration(data),
  h = westHallLayout(data),
  m = westGroundHallLayout(data);
const school = data.buildings.find(
  (b: { id: string }) => b.id === "DEST_DESTLIKA0000SG35",
);
const mesh = (p: number[]) => {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p, 3));
  const o = new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }));
  o.updateMatrixWorld();
  return o;
};
test("EG corridor uses actual opposing and south exits, anchored to the van and existing stair bay", () => {
  assert.ok(r.south.z > 0.99 && r.east.x > 0.99);
  assert.ok(r.width > 3.2 && r.width < 3.6 && r.length > 25 && r.length < 27);
  assert.equal(r.outer.source.sourceWallIndex, 2);
  assert.equal(r.inner.source.sourceWallIndex, 3);
  assert.equal(r.southPanel.source.sourceWallIndex, 72);
  for (const p of [r.westPoint, r.eastPoint, r.southDoor.point])
    assert.ok(
      Math.abs(r.planeAt(p.x, p.z) - p.y) < 1e-10,
      "shared threshold height",
    );
  assert.ok(Math.abs(r.westPoint.y - r.eastPoint.y) < 0.006);
  const van = r.local(
    new Vector3(
      TRANSIT_PARKING.center[0],
      r.origin.y,
      TRANSIT_PARKING.center[1],
    ),
  );
  assert.ok(
    van.x < 0 && van.z > r.local(r.westPoint).z,
    "van is in west yard, south of the entrance",
  );
  assert.ok(
    r.teacherZ < r.local(r.westPoint).z && r.hortZ > r.local(r.westPoint).z,
  );
  assert.ok(r.teacherWest < -7 && r.surfaces.length === 5);
  const exit = r.local(r.southDoor.point);
  assert.ok(
    exit.x - r.southDoor.entry.width / 2 > -0.2 &&
      exit.x + r.southDoor.entry.width / 2 < r.width + 0.1,
  );
  assert.ok(
    r.width - G.benchDepth * 2 > 2.4,
    "benches leave a central passage to south doors",
  );
  const lower = aulaWorldPoint(h.r, [h.center, h.down, h.back - 0.08]);
  assert.ok(
    Math.abs(lower.y - (r.planeAt(lower.x, lower.z) + G.finish)) < 1e-9,
    "same lower landing floor",
  );
  assert.ok(
    h.flights[2].y1 === h.down && h.flights[2].z1 === h.turn,
    "down flight exits south into lower corridor",
  );
});

test("new hallway, teacher room and open branch stubs fit under retained source roofs and within the school footprint", () => {
  const roof = mesh(school.roofs),
    ground = mesh(school.ground);
  for (const a of r.surfaces)
    for (let x = a.x0 + 0.18; x < a.x1 - 0.12; x += 0.6)
      for (let z = a.z0 + 0.18; z < a.z1 - 0.12; z += 0.6) {
        const p = r.world(x, r.floorAt(x, z), z);
        const top = new Raycaster(
          new Vector3(p.x, 50, p.z),
          new Vector3(0, -1, 0),
          0,
          100,
        ).intersectObject(roof)[0];
        const bottom = new Raycaster(
          new Vector3(p.x, p.y + 0.1, p.z),
          new Vector3(0, -1, 0),
          0,
          100,
        ).intersectObject(ground)[0];
        assert.ok(top && top.point.y > p.y + G.height, `roof at ${x},${z}`);
        assert.ok(
          bottom && bottom.point.y < p.y,
          `source footprint at ${x},${z}`,
        );
      }
  roof.geometry.dispose();
  ground.geometry.dispose();
});

test("stairs and both corridor walkthrough directions remain continuous and clear of all source boundaries and new walls", () => {
  const before = JSON.stringify(school),
    positions: number[] = [];
  for (let i = 0; i < school.walls.length; i += 9) {
    const output = westGroundWallRemainder(school.walls, i, r);
    if (!(WEST_GROUND_BOUNDARY_OFFSETS as readonly number[]).includes(i)) {
      assert.deepEqual(
        output,
        school.walls.slice(i, i + 9),
        "only registered internal faces may change",
      );
      positions.push(...aulaShellWallRemainder(school.walls, i, h.r));
    } else positions.push(...output);
  }
  const triangles: Triangle[] = [];
  for (let i = 0; i < positions.length; i += 9)
    triangles.push(
      new Triangle(
        new Vector3(...positions.slice(i, i + 3)),
        new Vector3(...positions.slice(i + 3, i + 6)),
        new Vector3(...positions.slice(i + 6, i + 9)),
      ),
    );
  const closest = new Vector3();
  for (const view of ["walk", "return"] as const) {
    let last: Vector3 | undefined;
    for (let frame = 0; frame <= G.walkDuration * 30; frame++) {
      const { eye } = westGroundHallCamera(data, view, frame / 30),
        local = r.local(eye),
        a = eye.clone().sub(h.r.origin);
      const upper = [a.dot(h.r.east), a.y, a.dot(h.r.south)];
      assert.ok(
        hallwayCameraClearance(
          local.toArray(),
          [...m.boxes, ...m.furniture],
          0.14,
        ),
        `EG wall ${view} ${frame}`,
      );
      assert.ok(
        hallwayCameraClearance(upper, h.boxes, 0.14),
        `upper wall ${view} ${frame}`,
      );
      for (const t of triangles) {
        t.closestPointToPoint(eye, closest);
        assert.ok(
          closest.distanceTo(eye) > 0.13,
          `source infill ${view} ${frame}: ${closest.toArray()}`,
        );
      }
      if (local.z > 0.1)
        assert.ok(
          eye.y < r.origin.y + r.floorAt(local.x, local.z) + G.height - 0.25,
          "headroom",
        );
      if (last) assert.ok(last.distanceTo(eye) < 0.04, "no teleport");
      last = eye;
    }
  }
  assert.equal(
    JSON.stringify(school),
    before,
    "source survey arrays preserved",
  );
});
