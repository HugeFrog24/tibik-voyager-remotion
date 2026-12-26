import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { schoolCourtyardShotCamera } from "../src/neighborhood/schoolCourtyardShotLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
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

test("the south courtyard camera flies on one straight line at constant speed and heading", () => {
  const first = schoolCourtyardShotCamera(data, 0),
    direction = first.target.clone().sub(first.eye).normalize();
  assert.ok(
    direction.x > 0 && Math.abs(direction.z) < 1e-10,
    "face east along the flight",
  );
  const downwardPitch = Math.asin(-direction.y);
  assert.ok(
    downwardPitch > Math.PI / 6 && downwardPitch < Math.PI / 4,
    "sweep the ground obliquely, not as an overhead map",
  );
  let prior = first;
  for (let f = 1; f <= 150; f++) {
    const p = schoolCourtyardShotCamera(data, f / 30);
    assert.equal(p.eye.z, first.eye.z);
    assert.equal(p.eye.y, first.eye.y);
    assert.ok(Math.abs(p.eye.x - prior.eye.x - 76 / 150) < 1e-10);
    assert.ok(
      p.target.clone().sub(p.eye).normalize().distanceTo(direction) < 1e-10,
    );
    assert.equal(p.fov, first.fov);
    assert.ok(p.eye.y - terrainSurfaceHeight(data, p.eye.x, p.eye.z) > 30);
    prior = p;
  }
  assert.deepEqual(schoolCourtyardShotCamera(data, 6), prior);
  schoolCourtyardShotCamera(data, 4);
  assert.deepEqual(schoolCourtyardShotCamera(data, 0), first);
});

test("the straight flyby brings paths, swing, bench grove, timber walkway and hills into the reaction-safe frame", () => {
  const camera = new PerspectiveCamera(78, 1080 / 1920, 0.025, 3000);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  const subjects = [
    [11.5, 33.2, 1],
    [-25.7, 41.4, 1],
    [-15, 28, 0.1],
    [28.2, 31.8, 1],
    [46, 32, 1],
  ];
  const visible = subjects.map(() => 0);
  for (let f = 0; f < 150; f++) {
    const p = schoolCourtyardShotCamera(data, f / 30);
    camera.position.copy(p.eye);
    camera.lookAt(p.target);
    camera.updateMatrixWorld();
    subjects.forEach(([x, z, h], i) => {
      const v = new Vector3(x, terrainSurfaceHeight(data, x, z) + h, z).project(
          camera,
        ),
        sx = (v.x + 1) / 2,
        sy = (1 - v.y) / 2;
      if (
        sx > safe.left &&
        sx < safe.right &&
        sy > safe.top &&
        sy < safe.bottom &&
        v.z < 1
      )
        visible[i]++;
    });
  }
  visible.forEach((frames, i) =>
    assert.ok(frames >= 15, `subject ${i} visible for only ${frames} frames`),
  );
  console.log("Courtyard safe-frame exposure (frames):", visible);
});

test("the new five-second cut follows the drum, keeps the afternoon clock and sun, and adds no bell", () => {
  const shot = schoolFilmShot("courtyard");
  assert.equal(
    shot.at,
    schoolFilmShot("drum").at + schoolFilmShot("drum").seconds,
  );
  assert.equal(shot.seconds, 5);
  assert.equal(
    schoolShotTime("courtyard", 0, 30).toISOString(),
    "2026-05-13T13:25:00.000Z",
  );
  assert.equal(
    schoolShotTime("courtyard", 150, 30).toISOString(),
    "2026-05-13T13:30:00.000Z",
  );
  for (const frame of [0, 75, 149])
    assert.ok(
      solarLighting(
        schoolShotTime("courtyard", frame, 30),
        data.center.lat,
        data.center.lon,
        data.gridNorthConvergenceDegrees,
      ).altitude > 20,
    );
  assert.deepEqual(
    schoolFilmBellEvents(30, 1140, 2).map((e) => e.frame),
    [450],
  );
});
