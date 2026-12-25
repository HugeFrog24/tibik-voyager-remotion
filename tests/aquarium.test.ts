import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Line3, Ray, Vector3, PerspectiveCamera } from "three";
import {
  AQUARIUM as tank,
  AQUARIUM_PLANTS,
  aquariumFishPose,
  aquariumBubbles,
  aquariumWaterHeight,
  aquariumShotCamera,
} from "../src/neighborhood/aquariumLayout.ts";
import {
  westHallLayout,
  WEST_HALL,
} from "../src/neighborhood/westHallLayout.ts";
import { aulaWorldPoint } from "../src/neighborhood/aulaLayout.ts";
import { hallwayCameraClearance } from "../src/neighborhood/northHallwayLayout.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
import {
  schoolFilmBellEvents,
  schoolFilmShot,
  schoolShotTime,
} from "../src/neighborhood/schoolFilmSchedule.ts";
import { formatMovieTime } from "../src/neighborhood/movieClock.ts";
import { SCHOOL_BELL_DURATION_SECONDS } from "../src/neighborhood/schoolBellSchedule.ts";
const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);

const segmentDistance = (a: Vector3, b: Vector3, c: Vector3, d: Vector3) => {
  const direction = b.clone().sub(a),
    length = direction.length(),
    closest = new Vector3();
  const ray = new Ray(a, direction.normalize());
  const squared = ray.distanceSqToSegment(c, d, closest);
  return closest.distanceTo(a) <= length
    ? Math.sqrt(squared)
    : new Line3(c, d).closestPointToPoint(b, true, closest).distanceTo(b);
};

test("fish swept capsules remain clear of glass, gravel, waterline, plants and one another over two minutes", () => {
  let minimum = Infinity;
  for (let f = 0; f <= 120 * 120; f++) {
    const time = f / 120,
      fish = Array.from({ length: 8 }, (_, i) => aquariumFishPose(i, time));
    for (let i = 0; i < fish.length; i++) {
      const p = fish[i],
        r = p.radius;
      assert.ok(
        Math.max(Math.abs(p.a.x), Math.abs(p.b.x)) + r < tank.halfX - 0.003,
      );
      assert.ok(
        Math.max(Math.abs(p.a.z), Math.abs(p.b.z)) + r < tank.halfZ - 0.003,
      );
      assert.ok(p.position[1] - r > tank.gravelTop + 0.003);
      assert.ok(p.position[1] + r < tank.waterY - 0.0023 - 0.003);
      for (const plant of AQUARIUM_PLANTS)
        assert.ok(
          Math.min(p.a.x, p.b.x) - r > plant.x + plant.radius + 0.003,
          "swim circuit enters planted rear zone",
        );
      for (let j = 0; j < i; j++) {
        const q = fish[j],
          gap = segmentDistance(p.a, p.b, q.a, q.b) - r - q.radius;
        minimum = Math.min(minimum, gap);
        assert.ok(gap > 0.003, `fish ${i}/${j} at ${time}: ${gap}`);
      }
    }
  }
  assert.ok(minimum > 0.003);
});

test("rooted decorations fit the tank and bubbles stay submerged, clear of plants and glass", () => {
  for (const p of AQUARIUM_PLANTS) {
    assert.ok(Math.abs(p.x) + p.radius < tank.halfX);
    assert.ok(Math.abs(p.z) + p.radius < tank.halfZ);
    assert.equal(p.bottom, tank.gravelTop);
    assert.ok(p.bottom + p.height < tank.waterY - 0.01);
  }
  for (let f = 0; f <= 30 * 120; f++)
    for (const b of aquariumBubbles(f / 120)) {
      const [x, y, z] = b.position;
      assert.ok(
        Math.abs(x) + b.radius < tank.halfX &&
          Math.abs(z) + b.radius < tank.halfZ,
      );
      assert.ok(
        y - b.radius > tank.gravelTop &&
          y + b.radius < aquariumWaterHeight(x, z, f / 120),
      );
      for (const p of AQUARIUM_PLANTS)
        assert.ok(Math.hypot(x - p.x, z - p.z) > p.radius + b.radius);
    }
  assert.notEqual(
    aquariumWaterHeight(0.1, 0.2, 0),
    aquariumWaterHeight(0.1, 0.2, 1),
  );
  assert.notDeepEqual(
    aquariumFishPose(0, 0).position,
    aquariumFishPose(0, 1).position,
  );
  for (const t of [9, 0, 6, 2, 9])
    assert.deepEqual(aquariumFishPose(3, t), aquariumFishPose(3, t));
});

test("portrait camera stays inside the actual hall and presents the tank first and complete Braille board last", () => {
  const h = westHallLayout(data),
    camera = new PerspectiveCamera(80, 1080 / 1920, 0.025, 200);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  let previous: Vector3 | undefined;
  for (let f = 0; f <= 270; f++) {
    const p = aquariumShotCamera(data, f / 30),
      eye = new Vector3(...p.eye);
    assert.ok(
      eye.x > h.west + 0.15 &&
        eye.x < h.east - 0.15 &&
        eye.y > 0.2 &&
        eye.y < WEST_HALL.height - 0.2,
    );
    assert.ok(hallwayCameraClearance(p.eye, h.boxes, 0.15));
    if (previous) assert.ok(eye.distanceTo(previous) < 0.004);
    previous = eye;
    camera.position.copy(aulaWorldPoint(h.r, p.eye));
    camera.lookAt(aulaWorldPoint(h.r, p.target));
    camera.fov = p.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const points =
      f < 30
        ? [0.78, 1.31].flatMap((y) =>
            [-0.8, 0.8].map((z) => [h.west + 0.62, y, WEST_HALL.aquariumZ + z]),
          )
        : f > 240
          ? [
              WEST_HALL.boardY - WEST_HALL.boardHeight / 2,
              WEST_HALL.boardY + WEST_HALL.boardHeight / 2,
            ].flatMap((y) =>
              [-1, 1].map((s) => [
                h.west + 0.065,
                y,
                WEST_HALL.boardZ + (s * WEST_HALL.boardWidth) / 2,
              ]),
            )
          : [];
    for (const v of points) {
      const p = aulaWorldPoint(h.r, v).project(camera),
        x = (p.x + 1) / 2,
        y = (1 - p.y) / 2;
      assert.ok(
        x > safe.left && x < safe.right && y > safe.top && y < safe.bottom,
        `subject outside safe frame at ${f}: ${x},${y}`,
      );
    }
  }
});

test("three-second hook leads to aquarium at 08:15 with a full, single scheduled break bell", () => {
  assert.equal(schoolFilmShot("establish").seconds, 3);
  assert.equal(schoolFilmShot("aquarium").at, 25);
  assert.match(formatMovieTime(schoolShotTime("aquarium", 0, 30)), /08:15:00/);
  assert.deepEqual(
    schoolFilmBellEvents(30, 1020).map((e) => [e.frame, e.time]),
    [
      [480, "07:30"],
      [750, "08:15"],
    ],
  );
  assert.ok(schoolFilmShot("aquarium").seconds > SCHOOL_BELL_DURATION_SECONDS);
});
