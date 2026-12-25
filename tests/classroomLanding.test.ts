import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Vector3,
} from "three";
import {
  CLASSROOM_PLATE,
  classroomDoorCamera,
  classroomLandingLayout,
} from "../src/neighborhood/classroomLandingLayout.ts";
import { classroomWorldPoint } from "../src/neighborhood/classroomLayout.ts";
import { SCHOOL_BUILDING_ID } from "../src/neighborhood/schoolRoofLayout.ts";
import { SOCIAL_SAFE_FRAME } from "../src/socialSafeFrame.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const l = classroomLandingLayout(data);

test("landing meets the classroom threshold and its plate fits the retained pier", () => {
  assert.equal(l.floor.left, l.room.width);
  assert.ok(l.door.center - l.door.width / 2 > l.floor.north);
  assert.ok(l.door.center + l.door.width / 2 < l.floor.south);
  assert.ok(l.plateCenter[2] - l.holderWidth / 2 > 0);
  assert.ok(l.plateCenter[2] + l.holderWidth / 2 < l.jambNorth);
  assert.equal(CLASSROOM_PLATE.room, "Raum 306");
  assert.deepEqual(CLASSROOM_PLATE.lines, ["Klasse 10", "und Tibik"]);
});

test("landing remains beneath the actual retained school roof triangles", () => {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(
      data.buildings.find((b) => b.id === SCHOOL_BUILDING_ID)!.roofs,
      3,
    ),
  );
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const mesh = new Mesh(geometry, material);
  mesh.updateMatrixWorld();
  for (const x of [l.floor.left + 0.1, l.floor.right - 0.1])
    for (const z of [0.1, l.floor.south - 0.1]) {
      const p = classroomWorldPoint(l.room, [x, 0, z]);
      const hits = new Raycaster(
        new Vector3(p.x, p.y + 10, p.z),
        new Vector3(0, -1, 0),
      ).intersectObject(mesh);
      assert.ok(hits.length > 0, "landing left the source roof footprint");
      assert.ok(hits[0].point.y - p.y > 2.5);
    }
  geometry.dispose();
  material.dispose();
});

test("door camera turns left while approaching a centered, mobile-readable plate", () => {
  const camera = new PerspectiveCamera(82, 1080 / 1920, 0.025, 100);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - SOCIAL_SAFE_FRAME.centerX) * 1080,
    (0.5 - SOCIAL_SAFE_FRAME.centerY) * 1920,
    1080,
    1920,
  );
  let previous = -Infinity;
  for (let frame = 0; frame < 90; frame++) {
    const view = classroomDoorCamera(data, frame / 30);
    const direction = view.target.clone().sub(view.eye);
    const bearing = Math.atan2(
      direction.dot(l.room.south),
      -direction.dot(l.room.east),
    );
    assert.ok(bearing >= previous - 1e-10, "camera reversed its left turn");
    previous = bearing;
    camera.position.copy(view.eye);
    camera.lookAt(view.target);
    camera.fov = view.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const y of [-1, 1])
      for (const z of [-1, 1]) {
        const p = classroomWorldPoint(l.room, [
          l.plateCenter[0],
          l.plateCenter[1] + (y * CLASSROOM_PLATE.height) / 2,
          l.plateCenter[2] + (z * CLASSROOM_PLATE.width) / 2,
        ]).project(camera);
        assert.ok(
          p.x > 2 * SOCIAL_SAFE_FRAME.left - 1 &&
            p.x < 2 * SOCIAL_SAFE_FRAME.right - 1,
        );
        assert.ok(
          p.y < 1 - 2 * SOCIAL_SAFE_FRAME.top &&
            p.y > 1 - 2 * SOCIAL_SAFE_FRAME.bottom,
        );
      }
    const center = classroomWorldPoint(l.room, l.plateCenter).project(camera);
    assert.ok(Math.abs((center.x + 1) / 2 - SOCIAL_SAFE_FRAME.centerX) < 1e-8);
    assert.ok(Math.abs((1 - center.y) / 2 - SOCIAL_SAFE_FRAME.centerY) < 1e-8);
  }
  assert.ok(
    previous > (2 * Math.PI) / 180,
    "finish facing south of the camera, toward the door",
  );
  const top = classroomWorldPoint(l.room, [
    l.plateCenter[0],
    l.plateCenter[1] + CLASSROOM_PLATE.height / 2,
    l.plateCenter[2],
  ]).project(camera);
  const bottom = classroomWorldPoint(l.room, [
    l.plateCenter[0],
    l.plateCenter[1] - CLASSROOM_PLATE.height / 2,
    l.plateCenter[2],
  ]).project(camera);
  assert.ok(
    ((top.y - bottom.y) * 1920) / 2 > 500,
    "close-up plate must exceed 500 native pixels in height",
  );
});
