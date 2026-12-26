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
  aquariumShotFocus,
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
import {
  brailleBoardCell,
  brailleBoardDots,
} from "../src/neighborhood/brailleAlphabet.ts";
const measuredBoardRise = (seconds: number) =>
  aquariumShotCamera(data, seconds).eye[1] - 1.9;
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

test("fixed-position handheld macro zoom frames the opening pair, tracked fish and final R/S/T letter detail", () => {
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
  const firstEye = aquariumShotCamera(data, 0).eye;
  const poses: ReturnType<typeof aquariumShotCamera>[] = [];
  for (let f = 0; f <= 270; f++) {
    const p = aquariumShotCamera(data, f / 30),
      eye = new Vector3(...p.eye);
    poses.push(p);
    assert.equal(p.eye[0], firstEye[0]);
    assert.equal(p.eye[2], firstEye[2]);
    assert.ok(
      p.eye[1] >= firstEye[1] && p.eye[1] <= firstEye[1] + 0.55 + 1e-12,
      "only the late board rise may translate the camera",
    );
    assert.ok(p.fov >= 15.5 - 1e-10 && p.fov <= 116 + 1e-10);
    if (f && f <= 114) assert.ok(p.fov <= poses[f - 1].fov + 1e-10);
    assert.ok(
      eye.x > h.west + 0.15 &&
        eye.x < h.east - 0.15 &&
        eye.y > 0.2 &&
        eye.y < WEST_HALL.height - 0.2,
    );
    assert.ok(hallwayCameraClearance(p.eye, h.boxes, 0.15));
    camera.position.copy(aulaWorldPoint(h.r, p.eye));
    camera.lookAt(aulaWorldPoint(h.r, p.target));
    camera.rotateY(p.yaw);
    camera.rotateX(p.pitch);
    camera.rotateZ(p.roll);
    camera.fov = p.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const tankPoints = [
      ...[0.78, 1.31].flatMap((y) =>
        [-0.8, 0.8].map((z) => [h.west + 0.62, y, WEST_HALL.aquariumZ + z]),
      ),
    ];
    const boardPoints = [
      ...[
        WEST_HALL.boardY - WEST_HALL.boardHeight / 2,
        WEST_HALL.boardY + WEST_HALL.boardHeight / 2,
      ].flatMap((y) =>
        [-1, 1].map((s) => [
          h.west + 0.065,
          y,
          WEST_HALL.boardZ + (s * WEST_HALL.boardWidth) / 2,
        ]),
      ),
    ];
    const hero = aquariumFishPose(0, f / 30 + schoolFilmShot("aquarium").at);
    const fishPoints = [hero.a, hero.b].flatMap((point) =>
      [-1, 1].flatMap((x) =>
        [-1, 1].flatMap((y) =>
          [-1, 1].map((z) => [
            h.west + 0.32 + point.x + x * hero.radius,
            point.y + y * hero.radius,
            WEST_HALL.aquariumZ + point.z + z * hero.radius,
          ]),
        ),
      ),
    );
    const detailPoints = [17, 18, 19].flatMap((i) => {
      const cell = brailleBoardCell(i);
      return [
        ...brailleBoardDots(i).flatMap((dot) =>
          [-1, 1].flatMap((y) =>
            [-1, 1].map((z) => [
              h.west + 0.11,
              WEST_HALL.boardY + dot.position[1] + y * WEST_HALL.brailleRadius,
              WEST_HALL.boardZ - dot.position[0] + z * WEST_HALL.brailleRadius,
            ]),
          ),
        ),
        ...[-0.045, 0.045].flatMap((y) =>
          [-0.04, 0.04].map((z) => [
            h.west + 0.095,
            WEST_HALL.boardY + cell.labelY + y,
            WEST_HALL.boardZ - cell.labelX + z,
          ]),
        ),
      ];
    });
    const points =
      f < 15
        ? [...tankPoints, ...boardPoints]
        : f >= 60 && f <= 114
          ? fishPoints
          : f >= 204
            ? detailPoints.map((v) => [
                v[0],
                v[1] + measuredBoardRise(f / 30),
                v[2],
              ])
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
  for (const axis of ["yaw", "pitch", "roll"] as const) {
    const angles = poses.map((p) => p[axis]);
    assert.ok(
      Math.max(...angles) - Math.min(...angles) >
        (axis === "roll" ? 0.008 : 0.002),
    );
    assert.ok(angles.every((a) => Math.abs(a) < 0.02));
    assert.ok(
      angles.slice(1).every((a, i) => Math.abs(a - angles[i]) < 0.0025),
    );
    const highPass = angles
      .slice(2, -2)
      .map((a, i) => a - angles.slice(i, i + 5).reduce((s, n) => s + n, 0) / 5);
    const tremorRms = Math.sqrt(
      highPass.reduce((s, n) => s + n * n, 0) / highPass.length,
    );
    assert.ok(
      tremorRms > 0.00005 && tremorRms < 0.0006,
      "retain uneven handheld motion without the former rapid chatter",
    );
  }
  for (const f of [269, 0, 163, 40])
    assert.deepEqual(aquariumShotCamera(data, f / 30), poses[f]);
  assert.equal(poses[0].fov, 116);
  assert.equal(poses[0].eye[2], 6.2, "operator must stand 1.2m farther north");
  const referenceEye = new Vector3(poses[0].eye[0], 1.9, 7.4),
    newEye = new Vector3(...poses[0].eye),
    fishStop = new Vector3(...poses[102].target),
    boardStop = new Vector3(...poses[210].target).sub(new Vector3(0, 0.06, 0)),
    fishDistanceRatio =
      referenceEye.distanceTo(fishStop) / newEye.distanceTo(fishStop),
    boardDistanceRatio =
      referenceEye.distanceTo(boardStop) / newEye.distanceTo(boardStop);
  assert.ok(
    Math.atan2(fishStop.z - newEye.z, newEye.x - fishStop.x) > 0.3,
    "still too frontal to the tank",
  );
  assert.ok(
    Math.abs(
      Math.tan((poses[102].fov * Math.PI) / 360) -
        Math.tan((36 * Math.PI) / 360) * fishDistanceRatio,
    ) < 1e-10,
  );
  assert.ok(
    Math.abs(
      Math.tan((poses[240].fov * Math.PI) / 360) -
        (Math.tan((18 * Math.PI) / 360) / 0.9) * boardDistanceRatio,
    ) < 1e-10,
  );
  const oldFishMagnification = 0.9 / Math.tan((14 * Math.PI) / 360);
  const newFishMagnification = 1 / Math.tan((poses[102].fov * Math.PI) / 360);
  assert.ok(
    (newFishMagnification / oldFishMagnification) * fishDistanceRatio < 0.43,
    "fish should occupy less than half their earlier apparent size",
  );
  for (let f = 1; f <= 102; f++) {
    const step = Math.abs(
      Math.log(
        Math.tan((poses[f].fov * Math.PI) / 360) /
          Math.tan((poses[f - 1].fov * Math.PI) / 360),
      ),
    );
    assert.ok(step < 0.04, "tank zoom must ease gently over 2.8 seconds");
  }
  assert.ok(
    poses[60].fov > 36,
    "do not rush to the final tank zoom at two seconds",
  );
});

test("lens focus holds the near fish, pulls smoothly in scene metres, then holds the farther board", () => {
  const h = westHallLayout(data),
    distance = (t: number, x: number, y: number, z: number) =>
      new Vector3(...aquariumShotCamera(data, t).eye).distanceTo(
        new Vector3(x, y, z),
      ),
    near = (t: number) => {
      const p = aquariumFishPose(0, t + schoolFilmShot("aquarium").at).position;
      return distance(
        t,
        h.west + 0.32 + p[0],
        p[1],
        WEST_HALL.aquariumZ + p[2],
      );
    },
    far = (t: number) =>
      distance(
        t,
        h.west + 0.11,
        WEST_HALL.boardY +
          brailleBoardCell(18).y -
          0.078 +
          measuredBoardRise(t),
        WEST_HALL.boardZ - brailleBoardCell(18).x - 0.039,
      );
  assert.ok(far(0) - near(0) > 0.8);
  for (const t of [0, 1, 2, 3.8])
    assert.equal(aquariumShotFocus(data, t).distance, near(t));
  for (const t of [6.8, 7, 8, 9])
    assert.equal(aquariumShotFocus(data, t).distance, far(t));
  let previous = near(0);
  for (let f = 0; f <= 270; f++) {
    const focus = aquariumShotFocus(data, f / 30);
    assert.ok(Math.abs(focus.distance - previous) < 0.04);
    assert.ok(focus.distance >= near(f / 30) && focus.distance <= far(f / 30));
    assert.ok(focus.range >= 0.18 && focus.range <= 0.8);
    previous = focus.distance;
  }
  assert.ok(
    aquariumShotFocus(data, 3.8 + 1 / 30).distance - near(3.8 + 1 / 30) <
      0.0001,
  );
  assert.ok(
    far(6.8 - 1 / 30) - aquariumShotFocus(data, 6.8 - 1 / 30).distance < 0.0001,
  );
});

test("three-second hook leads to a silent aquarium break at 08:15, retaining only the classroom bell", () => {
  assert.equal(schoolFilmShot("establish").seconds, 3);
  assert.equal(schoolFilmShot("aquarium").at, 25);
  assert.match(formatMovieTime(schoolShotTime("aquarium", 0, 30)), /08:15:00/);
  assert.deepEqual(
    schoolFilmBellEvents(30, 1020).map((e) => [e.frame, e.time]),
    [[480, "07:30"]],
  );
  assert.ok(schoolFilmShot("aquarium").seconds > SCHOOL_BELL_DURATION_SECONDS);
});
