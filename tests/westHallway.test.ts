import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  Vector3,
  Triangle,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
} from "three";
import {
  westHallLayout,
  westHallWalkCamera,
  WEST_HALL,
} from "../src/neighborhood/westHallLayout.ts";
import {
  aulaWorldPoint,
  AULA_SERVICE,
  aulaDoors,
} from "../src/neighborhood/aulaLayout.ts";
import { aulaShellWallRemainder } from "../src/neighborhood/aulaShellOpening.ts";
import {
  hallwayCameraClearance,
  northHallwayLayout,
  NORTH_HALLWAY,
} from "../src/neighborhood/northHallwayLayout.ts";
import { toSchoolNorthLocal } from "../src/neighborhood/schoolNorthLayout.ts";
import { SCHOOL_MAIN_FLOOR } from "../src/neighborhood/schoolInteriorDatum.ts";
import {
  serviceDoorPose,
  serviceRoomShell,
  backstageShell,
} from "../src/neighborhood/aulaConnectionLayout.ts";
const data = JSON.parse(
    fs.readFileSync(
      new URL(
        "../public/neighborhood/halle-oebisfelder/scene.json",
        import.meta.url,
      ),
      "utf8",
    ),
  ),
  h = westHallLayout(data),
  r = h.r;
const school = data.buildings.find(
  (b: { id: string }) => b.id === "DEST_DESTLIKA0000SG35",
);

test("west corridor is a level, source-fitted continuation of the north hall and existing Aula openings", () => {
  assert.equal(r.floor, SCHOOL_MAIN_FLOOR);
  assert.ok(Math.abs(r.floor - 10.367) < 1e-10);
  assert.ok(h.width > 3 && h.width < 3.2);
  assert.equal(h.panel.source.sourceWallIndex, 64);
  assert.equal(h.stair.source.sourceWallIndex, 97);
  const gates = aulaDoors(r).filter((d) => d.wall === "east" && d.bottom === 0);
  assert.equal(gates.length, 2);
  for (const d of gates)
    assert.ok(
      hallwayCameraClearance([h.west, d.height / 2, d.u], h.boxes, 0.12),
      "same actual gate apertures through the west-hall skin",
    );
  const main = h.panel.openings.filter(
    (o) => Math.abs(o.y - (SCHOOL_MAIN_FLOOR + 1.55)) < 1e-8,
  );
  assert.equal(main.length, 4);
  for (const w of main) {
    assert.ok(
      w.y - w.height / 2 > r.floor + 0.65 &&
        w.y + w.height / 2 < r.floor + WEST_HALL.height - 0.2,
    );
  }
  assert.ok(
    WEST_HALL.aquariumZ > gates[0].u + gates[0].width / 2 + 1 &&
      WEST_HALL.boardZ < gates[1].u - gates[1].width / 2 - 1,
  );
  assert.ok(WEST_HALL.boardY + WEST_HALL.boardHeight / 2 < WEST_HALL.height);
  assert.ok(
    WEST_HALL.plant.potHeight + WEST_HALL.plant.height < WEST_HALL.height,
  );
  const pose = serviceDoorPose(r, 0);
  assert.ok(
    Math.abs(pose.hinge[0] - (r.width - AULA_SERVICE.room.eastInset + 0.045)) <
      1e-8,
  );
});

test("north-to-west and return routes cross their actual shared portal without walls, source infill or aquarium collisions", () => {
  const wallNumbers: number[] = school.walls.flatMap((_: number, i: number) =>
      i % 9 === 0 ? aulaShellWallRemainder(school.walls, i, r) : [],
    ),
    triangles: Triangle[] = [];
  for (let i = 0; i < wallNumbers.length; i += 9)
    triangles.push(
      new Triangle(
        new Vector3(...wallNumbers.slice(i, i + 3)),
        new Vector3(...wallNumbers.slice(i + 3, i + 6)),
        new Vector3(...wallNumbers.slice(i + 6, i + 9)),
      ),
    );
  const hall = northHallwayLayout(),
    boxes = [
      ...h.boxes,
      ...serviceRoomShell(r),
      ...backstageShell(),
      {
        position: [h.west + 0.32, 0.66, WEST_HALL.aquariumZ] as [
          number,
          number,
          number,
        ],
        scale: [0.61, 1.32, 1.69] as [number, number, number],
        color: "wood",
      },
      {
        // Full pot/crown envelope, including a generous indoor wind allowance.
        position: [h.west + 0.32, 1.03, WEST_HALL.plant.z] as [
          number,
          number,
          number,
        ],
        scale: [0.73, 2.06, 0.73] as [number, number, number],
        color: "green",
      },
      {
        position: [h.west + 0.035, WEST_HALL.boardY, WEST_HALL.boardZ] as [
          number,
          number,
          number,
        ],
        scale: [0.16, WEST_HALL.boardHeight, WEST_HALL.boardWidth] as [
          number,
          number,
          number,
        ],
        color: "red",
      },
    ],
    closest = new Vector3();
  for (const reverse of [false, true]) {
    let last: Vector3 | undefined;
    for (let frame = 0; frame <= 1080; frame++) {
      const camera = westHallWalkCamera(r, frame / 30, reverse),
        p = new Vector3(...camera.eye);
      assert.ok(
        hallwayCameraClearance(p.toArray(), boxes, 0.15),
        `west shell/fixture ${reverse} ${frame}`,
      );
      const world = aulaWorldPoint(r, p.toArray()),
        q = toSchoolNorthLocal(world.x, world.y, world.z);
      assert.ok(
        hallwayCameraClearance(
          [q[0], q[1] - NORTH_HALLWAY.floor, q[2]],
          hall.collisions,
          0.15,
        ),
        `north hall ${reverse} ${frame}`,
      );
      for (const t of triangles)
        assert.ok(
          t.closestPointToPoint(world, closest).distanceTo(world) > 0.15,
          `source ${reverse} ${frame}`,
        );
      if (last)
        assert.ok(last.distanceTo(p) < 0.05, "no teleport at hallway join");
      last = p;
    }
  }
});

test("corridor, staircase and landings fit retained source roof/footprint, with up and down runs in the measured stair bay", () => {
  const mesh = (positions: number[]) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    const m = new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }));
    m.updateMatrixWorld();
    return m;
  };
  const roof = mesh(school.roofs),
    ground = mesh(school.ground);
  for (let z = h.north + 0.25; z < h.back; z += 0.75)
    for (const x of [h.west + 0.12, h.center, h.east - 0.12]) {
      const ceiling = z < h.stairFront ? WEST_HALL.height : h.up + 1.95;
      const up = new Raycaster(
          aulaWorldPoint(r, [x, 50, z]),
          new Vector3(0, -1, 0),
          0,
          100,
        ).intersectObject(roof)[0],
        down = new Raycaster(
          aulaWorldPoint(r, [x, 0.4, z]),
          new Vector3(0, -1, 0),
          0,
          100,
        ).intersectObject(ground)[0];
      assert.ok(up && up.point.y > r.floor + ceiling, `roof at ${x},${z}`);
      assert.ok(
        down && down.point.y < r.floor - 0.15,
        `footprint at ${x},${z}`,
      );
    }
  assert.ok(h.up > 2.8 && h.down < -1.5);
  assert.ok(
    h.flights[0].x > h.center && h.flights[0].y1 > 0,
    "screen-left/east flight ascends from main hall",
  );
  assert.ok(
    h.flights[2].x < h.center && h.flights[2].y1 < 0,
    "screen-right/west flight descends from main hall",
  );
  assert.ok(
    Math.abs(h.left + h.lane / 2 - (h.right - h.lane / 2)) < 1e-8,
    "no gap between adjacent stair lanes",
  );
  const sourcePositions: number[] = school.walls.flatMap(
    (_: number, i: number) =>
      i % 9 === 0 ? aulaShellWallRemainder(school.walls, i, r) : [],
  );
  const openedSource = mesh(sourcePositions);
  for (const height of [-0.8, 1.6, 3.8])
    assert.equal(
      new Raycaster(
        aulaWorldPoint(r, [h.center, height, h.stairFront - 0.4]),
        r.south,
        0,
        0.8,
      ).intersectObject(openedSource).length,
      0,
      "actual stair junction is clear through every duplicate internal source face",
    );
  openedSource.geometry.dispose();
  (openedSource.material as MeshBasicMaterial).dispose();
  assert.ok(
    h.steps.some((s) => s.position[1] > 2.5) &&
      h.steps.some((s) => s.position[1] < -1.5),
  );
  for (const s of h.steps) {
    assert.ok(
      s.position[0] - s.scale[0] / 2 >= h.west &&
        s.position[0] + s.scale[0] / 2 <= h.east,
    );
    assert.ok(
      s.position[2] - s.scale[2] / 2 > h.stairFront - 0.03 &&
        s.position[2] + s.scale[2] / 2 <= h.back + 0.005,
    );
  }
  roof.geometry.dispose();
  ground.geometry.dispose();
  (roof.material as MeshBasicMaterial).dispose();
  (ground.material as MeshBasicMaterial).dispose();
});
