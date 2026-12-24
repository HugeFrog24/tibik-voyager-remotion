import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Triangle,
  Vector3,
} from "three";
import {
  AULA_SERVICE,
  aulaRegistration,
  aulaWorldPoint,
} from "../src/neighborhood/aulaLayout.ts";
import { AULA_KITCHEN } from "../src/neighborhood/aulaKitchenLayout.ts";
import {
  SERVICE_CONNECTION,
  aulaHallPoint,
  backstageShell,
  serviceConnectionCamera,
  serviceConnectionLayout,
  serviceDoorPose,
  serviceFloorSurface,
  serviceRoomShell,
  serviceWalkDoorOpen,
} from "../src/neighborhood/aulaConnectionLayout.ts";
import {
  hallwayCameraClearance,
  northHallwayLayout,
  NORTH_HALLWAY,
  NORTH_SERVICE_PORTAL,
} from "../src/neighborhood/northHallwayLayout.ts";
import { toSchoolNorthLocal } from "../src/neighborhood/schoolNorthLayout.ts";
import type { FacadeBox } from "../src/neighborhood/sceneTypes.ts";
import { aulaShellWallRemainder } from "../src/neighborhood/aulaShellOpening.ts";
const data = JSON.parse(
  fs.readFileSync(
    new URL(
      "../public/neighborhood/halle-oebisfelder/scene.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const r = aulaRegistration(data),
  source: number[] = data.buildings
    .filter((b: { id: string }) => b.id === "DEST_DESTLIKA0000SG35")
    .flatMap((b: { walls: number[] }) => b.walls);
const sourceWalls = source.flatMap((_, i) =>
  i % 9 === 0 ? aulaShellWallRemainder(source, i, r) : [],
);
const triangles: Triangle[] = [];
for (let i = 0; i < sourceWalls.length; i += 9)
  triangles.push(
    new Triangle(
      new Vector3(...sourceWalls.slice(i, i + 3)),
      new Vector3(...sourceWalls.slice(i + 3, i + 6)),
      new Vector3(...sourceWalls.slice(i + 6, i + 9)),
    ),
  );

test("one continuous bidirectional route passes the existing flur, shared opening and backstage without wall or furniture collisions", () => {
  const c = serviceConnectionLayout(r),
    boxes: FacadeBox[] = [
      ...serviceRoomShell(r),
      ...backstageShell(),
      ...c.walls,
    ];
  for (const q of [AULA_KITCHEN.wash, AULA_KITCHEN.trays])
    boxes.push({
      position: [q.x, q.height / 2, q.z],
      scale: [q.width, q.height, q.length],
      color: "gray",
    });
  const f = AULA_KITCHEN.fridge;
  boxes.push({
    position: [f.x, f.height / 2, f.z],
    scale: [f.depth, f.height, f.width],
    color: "white",
  });
  const hall = northHallwayLayout(),
    closest = new Vector3();
  for (const reverse of [false, true]) {
    let last: Vector3 | undefined;
    for (let frame = 0; frame <= 1080; frame++) {
      const seconds = frame / 30,
        camera = serviceConnectionCamera(r, seconds, reverse),
        p = new Vector3(...camera.eye);
      assert.ok(
        hallwayCameraClearance(p.toArray(), boxes, 0.15),
        `room/passage collision ${reverse} ${frame} ${p.toArray()}`,
      );
      const world = aulaWorldPoint(r, p.toArray()),
        hallP = toSchoolNorthLocal(world.x, world.y, world.z);
      const localHall = [hallP[0], hallP[1] - NORTH_HALLWAY.floor, hallP[2]];
      assert.ok(
        hallwayCameraClearance(localHall, hall.collisions, 0.15),
        `north hallway collision ${reverse} ${frame}`,
      );
      for (const triangle of triangles)
        assert.ok(
          triangle.closestPointToPoint(world, closest).distanceTo(world) > 0.15,
          `retained source wall ${reverse} ${frame}`,
        );
      const pose = serviceDoorPose(r, serviceWalkDoorOpen(r, seconds, reverse));
      const leaf = {
        position: [
          pose.hinge[0] + (Math.sin(pose.angle) * pose.width) / 2,
          pose.height / 2,
          pose.hinge[2] + (Math.cos(pose.angle) * pose.width) / 2,
        ] as [number, number, number],
        scale: [0.055, pose.height - 0.015, pose.width] as [
          number,
          number,
          number,
        ],
        rotationY: pose.angle,
        color: SERVICE_CONNECTION.doorColor,
      };
      assert.ok(
        hallwayCameraClearance(p.toArray(), [leaf], 0.15),
        `shared door swing ${reverse} ${frame}`,
      );
      if (last)
        assert.ok(
          last.distanceTo(p) < 0.05,
          "no teleport/camera jump at joins",
        );
      last = p;
    }
  }
});

test("marked hallway end door, service entry and all common floor surfaces meet in one world coordinate system", () => {
  const c = serviceConnectionLayout(r),
    d = AULA_SERVICE.corridorDoor;
  assert.ok(
    d.z - d.width / 2 > AULA_SERVICE.room.back &&
      d.z + d.width / 2 < AULA_SERVICE.room.front,
  );
  assert.equal(
    serviceFloorSurface(r, c.east),
    0.006,
    "matches kitchen tile top",
  );
  const p = aulaHallPoint(r, [NORTH_SERVICE_PORTAL.x, 0, NORTH_HALLWAY.south]);
  assert.ok(
    Math.abs(serviceFloorSurface(r, 15.75) - (p.y + 0.006)) < 1e-10,
    "matches existing corridor tile top",
  );
  assert.ok(Math.abs(c.hallLeft.z - c.hallRight.z) > 1.03);
  assert.equal(serviceDoorPose(r, 0).hinge[0], c.east + 0.045);
  const room = serviceRoomShell(r),
    eye = new Vector3(c.east - 0.5, 1.0, d.z);
  // The actual rendered shell is clear across the east aperture at body height.
  for (let x = eye.x; x < c.east + 0.25; x += 0.025)
    assert.ok(hallwayCameraClearance([x, 1, d.z], room, 0.15));
});

test("backstage and service passage remain under the retained school roof and above its ground footprint", () => {
  const school = data.buildings.find(
    (b: { id: string }) => b.id === "DEST_DESTLIKA0000SG35",
  );
  const mesh = (positions: number[]) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    const m = new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }));
    m.updateMatrixWorld();
    return m;
  };
  const roof = mesh(school.roofs),
    ground = mesh(school.ground),
    b = AULA_KITCHEN.backstage,
    c = serviceConnectionLayout(r);
  const points = [
    ...[b.west, b.east].flatMap((x) => [b.back, b.front].map((z) => [x, z])),
    ...[c.east, c.farEast].flatMap((x) =>
      [c.north, c.south].map((z) => [x, z]),
    ),
  ];
  for (const [x, z] of points) {
    const top = new Raycaster(
      aulaWorldPoint(r, [x, 50, z]),
      new Vector3(0, -1, 0),
      0,
      100,
    ).intersectObject(roof)[0];
    const bottom = new Raycaster(
      aulaWorldPoint(r, [x, 0.5, z]),
      new Vector3(0, -1, 0),
      0,
      100,
    ).intersectObject(ground)[0];
    assert.ok(top && top.point.y > r.floor + 2.35, `roof at ${x},${z}`);
    assert.ok(bottom && bottom.point.y < r.floor - 0.5, `ground at ${x},${z}`);
  }
  roof.geometry.dispose();
  ground.geometry.dispose();
  (roof.material as MeshBasicMaterial).dispose();
  (ground.material as MeshBasicMaterial).dispose();
});
