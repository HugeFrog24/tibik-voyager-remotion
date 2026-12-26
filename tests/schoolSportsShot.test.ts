import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  Box3,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Frustum,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Vector3,
} from "three";
import { schoolSportsShotCamera } from "../src/neighborhood/schoolSportsShotLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { schoolEastYardLayout } from "../src/neighborhood/schoolEastYardLayout.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { sportsGoalsLayout } from "../src/neighborhood/sportsGoalsLayout.ts";
import {
  schoolFilmShot,
  schoolShotTime,
  schoolFilmBellEvents,
} from "../src/neighborhood/schoolFilmSchedule.ts";
import { solarLighting } from "../src/neighborhood/solarLighting.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const cameraAt = (seconds: number) => {
  const p = schoolSportsShotCamera(data, seconds),
    camera = new PerspectiveCamera(p.fov, 1080 / 1920, p.near, 3000);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  camera.position.copy(p.eye);
  camera.lookAt(p.target);
  camera.rotateZ(p.roll);
  camera.updateMatrixWorld();
  return camera;
};
test("anonymous east exit POV walks at eye height on the actual paved yard with continuous seekable motion", () => {
  const polygon = schoolEastYardLayout(data).field,
    first = schoolSportsShotCamera(data, 0);
  let prior = first;
  const walls = new BufferGeometry().setAttribute(
    "position",
    new Float32BufferAttribute(
      data.buildings.flatMap((b) => b.walls),
      3,
    ),
  );
  const material = new MeshBasicMaterial({ side: DoubleSide }),
    mesh = new Mesh(walls, material);
  mesh.updateMatrixWorld();
  try {
    for (let f = 0; f <= 300; f++) {
      const p = schoolSportsShotCamera(data, f / 60);
      assert.ok(
        pointInGroundPolygon(p.eye.x, p.eye.z, polygon),
        `off paving at ${f}`,
      );
      assert.ok(
        Math.abs(
          p.eye.y - terrainSurfaceHeight(data, p.eye.x, p.eye.z) - 1.62,
        ) <= 0.012001,
      );
      assert.ok(
        Math.abs(p.eye.distanceTo(prior.eye)) < 0.021,
        `operator jump ${f}`,
      );
      for (const direction of [
        new Vector3(1, 0, 0),
        new Vector3(-1, 0, 0),
        new Vector3(0, 0, 1),
        new Vector3(0, 0, -1),
      ])
        assert.equal(
          new Raycaster(p.eye, direction, 0, 0.35).intersectObject(mesh).length,
          0,
          "operator too close to source wall",
        );
      prior = p;
    }
  } finally {
    walls.dispose();
    material.dispose();
  }
  assert.ok(schoolSportsShotCamera(data, 5).eye.distanceTo(first.eye) > 4.99);
  assert.deepEqual(schoolSportsShotCamera(data, -1), first);
  assert.deepEqual(
    schoolSportsShotCamera(data, 20),
    schoolSportsShotCamera(data, 5),
  );
  schoolSportsShotCamera(data, 4);
  assert.deepEqual(schoolSportsShotCamera(data, 0), first);
});
test("front goals and track are framed while the unfinished Zerbster block stays outside the camera", () => {
  const unbuilt = data.buildings.find((b) => b.id === "DEST_DESTLIKA0000SG1z")!;
  const box = new Box3().setFromArray([...unbuilt.walls, ...unbuilt.roofs]);
  const goals = sportsGoalsLayout(data);
  let goalFrames = 0;
  for (let f = 0; f < 150; f++) {
    const camera = cameraAt(f / 30),
      frustum = new Frustum().setFromProjectionMatrix(
        new Matrix4().multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
    assert.ok(
      !frustum.intersectsBox(box),
      `unbuilt Zerbster block in frame ${f}`,
    );
    const visible = goals.some((g) =>
      g.frame.every((b) =>
        [b.a, b.b].every((p) => {
          const v = new Vector3(...p).project(camera);
          return Math.abs(v.x) < 0.93 && v.y > -0.3 && v.y < 0.72 && v.z < 1;
        }),
      ),
    );
    if (visible) goalFrames++;
  }
  assert.ok(goalFrames >= 120, `${goalFrames} goal exposure frames`);
});

test("the Sportplatz follows the flyby at 15:30 with shared clock/sun and no extra bell", () => {
  const sports = schoolFilmShot("sports"),
    prior = schoolFilmShot("courtyard");
  assert.equal(sports.at, prior.at + prior.seconds);
  assert.equal(sports.at, 37);
  assert.equal(sports.seconds, 5);
  assert.equal(
    schoolShotTime("sports", 0, 30).toISOString(),
    "2026-05-13T13:30:00.000Z",
  );
  assert.equal(
    schoolShotTime("sports", 150, 30).toISOString(),
    "2026-05-13T13:35:00.000Z",
  );
  assert.deepEqual(
    schoolShotTime("sports", 0, 30),
    schoolShotTime("courtyard", 150, 30),
  );
  const lights = [0, 75, 149].map((f) =>
    solarLighting(
      schoolShotTime("sports", f, 30),
      data.center.lat,
      data.center.lon,
      data.gridNorthConvergenceDegrees,
    ),
  );
  assert.ok(lights.every((l) => l.altitude > 20 && l.directIntensity > 0));
  assert.ok(
    new Vector3(...lights[0].direction).angleTo(
      new Vector3(...lights[2].direction),
    ) < 0.03,
    "sun must advance smoothly over five story minutes",
  );
  assert.deepEqual(
    schoolFilmBellEvents(30, 1290, 2).map((e) => e.frame),
    [420],
  );
});
