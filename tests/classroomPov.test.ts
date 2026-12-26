import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  CatmullRomCurve3,
  Euler,
  PerspectiveCamera,
  Quaternion,
  Vector3,
} from "three";
import {
  classroomPovLayout,
  CLASSROOM_POV,
} from "../src/neighborhood/classroomPovLayout.ts";
import {
  CLASSROOM,
  classroomWorldPoint,
  classroomBoardZ,
} from "../src/neighborhood/classroomLayout.ts";
import { classroomStationery } from "../src/neighborhood/classroomStationeryLayout.ts";
import { plushFinGeometry } from "../src/frog/plushFinGeometry.ts";
import {
  schoolFilmBellEvents,
  schoolShotTime,
  schoolFilmShot,
} from "../src/neighborhood/schoolFilmSchedule.ts";
import { SCHOOL_BELL_DURATION_SECONDS } from "../src/neighborhood/schoolBellSchedule.ts";
import {
  analogClockAngles,
  formatMovieTime,
} from "../src/neighborhood/movieClock.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const rigQ = new Quaternion().setFromEuler(new Euler(0, -Math.PI / 2, 0));

test("POV has exactly one first-lesson bell at the classroom cut and enough room for its full recording", () => {
  const events = schoolFilmBellEvents(30, 750);
  assert.deepEqual(
    events.map((e) => [e.frame, e.time]),
    [[435, "07:30"]],
  );
  assert.ok(schoolFilmShot("classroom").seconds > SCHOOL_BELL_DURATION_SECONDS);
  const time = schoolShotTime("classroom", 0, 30);
  assert.match(formatMovieTime(time), /07:30:00/);
  assert.ok(Math.abs(analogClockAngles(time).minute + Math.PI) < 1e-10);
});

test("world-anchored padded hands and curved arms clear the desk, stationery and camera throughout the shot", () => {
  const g = plushFinGeometry(),
    vertices = g.getAttribute("position");
  const baseline = classroomPovLayout(data, 0),
    items = classroomStationery(baseline.desk);
  for (let f = 0; f <= 270; f += 3) {
    const p = classroomPovLayout(data, f / 30),
      scale = CLASSROOM_POV.scale;
    const rigToDesk = (v: Vector3) =>
      v
        .multiplyScalar(scale)
        .applyQuaternion(rigQ)
        .add(new Vector3(...p.body));
    const eye = p.eye.clone().sub(p.room.origin);
    const eyeLocal = new Vector3(
      eye.dot(p.room.east),
      eye.y,
      eye.dot(p.room.south),
    );
    const check = (v: Vector3, radius: number) => {
      const onDesk =
        Math.abs(v.x) < p.desk.depth / 2 + radius &&
        Math.abs(v.z) < p.desk.width / 2 + radius;
      if (onDesk)
        assert.ok(
          v.y - radius >= CLASSROOM.desktopTop - 0.0001,
          `desk intersection at ${f}: ${v.toArray()} r${radius}`,
        );
      const inRoom = p.point(v.x, v.y, v.z);
      assert.ok(
        inRoom.distanceTo(eyeLocal) > radius + 0.06,
        "camera touches a rendered arm/hand",
      );
    };
    for (const key of ["left", "right"] as const) {
      const arm = p.arms[key];
      const curve = new CatmullRomCurve3(
        [arm.root, arm.joint, arm.end].map((a) => new Vector3(...a)),
      );
      for (let i = 0; i <= 42; i++) {
        const t = i / 42,
          smooth = Math.max(0, Math.min(1, (t - 0.48) / 0.52));
        const radius =
          0.255 * (1 - 0.63 * smooth * smooth * (3 - 2 * smooth)) * scale;
        check(rigToDesk(curve.getPointAt(t)), radius);
      }
      const q = new Quaternion(...p.handRotations[key]);
      assert.ok(
        new Vector3(...arm.end).distanceTo(
          new Vector3(...baseline.arms[key].end),
        ) < 1e-10,
        "resting wrists must remain fixed on the desk",
      );
      if (f !== 0) continue;
      for (let i = 0; i < vertices.count; i += 8) {
        const v = rigToDesk(
          new Vector3()
            .fromBufferAttribute(vertices, i)
            .applyQuaternion(q)
            .add(new Vector3(...arm.end)),
        );
        check(v, 0);
        for (const item of items) {
          const dx = v.x - item.x,
            dz = v.z - item.z;
          const x = dx * Math.cos(item.yaw) - dz * Math.sin(item.yaw),
            z = dx * Math.sin(item.yaw) + dz * Math.cos(item.yaw);
          assert.ok(
            Math.abs(x) > item.length / 2 + 0.002 ||
              Math.abs(z) > item.width / 2 + 0.002 ||
              v.y > CLASSROOM.desktopTop + item.height + 0.001,
            "hand clips stationery",
          );
        }
      }
    }
  }
  g.dispose();
});

test("seated chalkboard framing and handheld motion remain subtle and random-seek deterministic", () => {
  const camera = new PerspectiveCamera(90, 1080 / 1920, 0.025, 150);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  let first: Vector3 | undefined;
  const reflectionProbe = classroomPovLayout(data, 0).reflectionProbe;
  for (let f = 0; f < 270; f++) {
    const p = classroomPovLayout(data, f / 30);
    assert.deepEqual(
      p.reflectionProbe,
      reflectionProbe,
      "mirror reflection viewpoint must not depend on camera/seek history",
    );
    first ??= p.eye.clone();
    assert.ok(
      p.eye.distanceTo(first) < 0.04,
      "eye position must not drift out of its seat",
    );
    camera.position.copy(p.eye);
    camera.up.set(0, 1, 0);
    camera.lookAt(p.target);
    camera.rotateZ(p.roll);
    camera.updateMatrixWorld();
    if (f < 66) continue; // Intentional desk glance and head lift before watching the board.
    for (const z of [-1.4, 1.4])
      for (const y of [0.83, 2.31]) {
        const v = classroomWorldPoint(p.room, [
          0.05,
          y,
          classroomBoardZ(p.room) + z,
        ]).project(camera);
        const x = (v.x + 1) / 2,
          sy = (1 - v.y) / 2;
        assert.ok(
          x > safe.left && x < safe.right && sy > safe.top && sy < safe.bottom,
          "chalkboard left the safe frame",
        );
      }
  }
  const snapshot = (t: number) =>
    JSON.stringify(classroomPovLayout(data, t), (_, v) =>
      typeof v === "function" ? undefined : v,
    );
  const a = snapshot(0),
    b = snapshot(4);
  for (const t of [9, 1, 7, 0, 4]) snapshot(t);
  assert.equal(snapshot(0), a);
  assert.equal(snapshot(4), b);
});
