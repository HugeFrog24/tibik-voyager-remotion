import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { classroomPovLayout } from "../src/neighborhood/classroomPovLayout.ts";
import {
  classroomDesks,
  classroomRegistration,
  classroomWorldPoint,
} from "../src/neighborhood/classroomLayout.ts";
import { CLASSROOM_CLAWD } from "../src/neighborhood/classroomClawdLayout.ts";
import { CLASSROOM_CAPE_STUDENT } from "../src/neighborhood/classroomCapeStudentLayout.ts";
import { CLAWD, clawdBodyPoint } from "../src/characters/clawdLayout.ts";
import {
  CAPE_STUDENT,
  createCapeStudentRig,
  poseCapeStudent,
} from "../src/characters/capeStudentRig.ts";
import { aquariumShotCamera } from "../src/neighborhood/aquariumLayout.ts";
import {
  aulaRegistration,
  aulaWorldPoint,
} from "../src/neighborhood/aulaLayout.ts";
import {
  WEST_HALL,
  westHallLayout,
} from "../src/neighborhood/westHallLayout.ts";
import { brailleBoardCell } from "../src/neighborhood/brailleAlphabet.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";

const measuredBoardRise = (seconds: number) =>
  aquariumShotCamera(data, seconds).eye[1] - 1.9;
const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const setup = (fov: number, eye: Vector3, target: Vector3, roll = 0) => {
  const c = new PerspectiveCamera(fov, 1080 / 1920, 0.025, 200);
  c.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  c.position.copy(eye);
  c.lookAt(target);
  c.rotateZ(roll);
  c.updateMatrixWorld();
  return c;
};
test("the classroom starts with an unmistakable desk glance, raises the head smoothly and keeps visible organic motion", () => {
  const first = classroomPovLayout(data, 0),
    settled = classroomPovLayout(data, 2.2);
  const start = first.target.clone().sub(first.eye).normalize(),
    end = settled.target.clone().sub(settled.eye).normalize();
  assert.ok(
    start.y < -0.4 && Math.abs(end.y) < 0.1 && start.angleTo(end) > 0.4,
  );
  assert.equal(classroomPovLayout(data, 0.4).headLift, 0);
  assert.equal(settled.headLift, 1);
  let previous = start,
    maxStep = 0;
  const rolls: number[] = [],
    directions: Vector3[] = [];
  for (let f = 0; f < 270; f++) {
    const p = classroomPovLayout(data, f / 30),
      dir = p.target.clone().sub(p.eye).normalize();
    maxStep = Math.max(maxStep, dir.angleTo(previous));
    previous = dir;
    if (f > 66) {
      rolls.push(p.roll);
      directions.push(dir);
    }
  }
  assert.ok(maxStep < 0.04, "head lift jumps between frames");
  assert.ok(
    Math.max(...rolls) - Math.min(...rolls) > 0.02,
    "roll lost to compression",
  );
  assert.ok(
    directions.some((d) => d.angleTo(directions[0]) > 0.025),
    "remaining shot is static",
  );
});
test("stronger breaths move visible mesh points by at least a mobile pixel while seat and hand anchors stay fixed", () => {
  const room = classroomRegistration(data),
    desks = classroomDesks(room),
    view = classroomPovLayout(data, 4.5),
    camera = setup(view.fov, view.eye, view.target, view.roll);
  const screen = (p: Vector3) => {
    const v = p.project(camera);
    return new Vector3((v.x + 1) * 180, (1 - v.y) * 320, v.z);
  };
  const inWorld = (
    p: Vector3,
    seat: typeof CLASSROOM_CLAWD | typeof CLASSROOM_CAPE_STUDENT,
  ) => {
    const d = desks.find((d) => d.id === seat.deskId)!;
    const v = new Vector3(
      seat.seatOffset - p.z,
      p.y + ("armRestHeight" in seat ? seat.seatTop : 0),
      ("seatSide" in seat ? seat.seatSide : 0) + p.x,
    );
    return classroomWorldPoint(room, [
      d.x + Math.cos(d.yaw) * v.x + Math.sin(d.yaw) * v.z,
      v.y,
      d.z - Math.sin(d.yaw) * v.x + Math.cos(d.yaw) * v.z,
    ]);
  };
  let clawdMovement = 0;
  for (let x = -0.28; x <= 0.28; x += 0.02)
    for (let y = 0.02; y <= 0.4; y += 0.02) {
      const a = screen(
        inWorld(
          new Vector3(...clawdBodyPoint([x, y, 0.11], 0, 4.5)).add(
            new Vector3(0, 0.06, 0),
          ),
          CLASSROOM_CLAWD,
        ),
      );
      const b = screen(
        inWorld(
          new Vector3(
            ...clawdBodyPoint([x, y, 0.11], CLAWD.breathSeconds / 2, 4.5),
          ).add(new Vector3(0, 0.06, 0)),
          CLASSROOM_CLAWD,
        ),
      );
      clawdMovement = Math.max(clawdMovement, Math.hypot(a.x - b.x, a.y - b.y));
    }
  assert.ok(
    clawdMovement > 1,
    `Clawd moves only ${clawdMovement}px at 360x640`,
  );
  const rig = createCapeStudentRig();
  try {
    poseCapeStudent(rig, {
      seated: true,
      seatHeight: CLASSROOM_CAPE_STUDENT.seatTop,
      seconds: 0,
      breathStrength: 4.5,
    });
    const count = rig.mesh.geometry.attributes.position.count,
      points = Array.from({ length: count }, (_, i) =>
        screen(
          inWorld(
            rig.mesh.getVertexPosition(i, new Vector3()),
            CLASSROOM_CAPE_STUDENT,
          ),
        ),
      );
    const hands = [rig.bones.leftHand, rig.bones.rightHand].map((b) =>
      b.getWorldPosition(new Vector3()).toArray(),
    );
    poseCapeStudent(rig, {
      seated: true,
      seatHeight: CLASSROOM_CAPE_STUDENT.seatTop,
      seconds: CAPE_STUDENT.breathSeconds / 2,
      breathStrength: 4.5,
    });
    let capeMovement = 0;
    for (let i = 0; i < count; i++) {
      const a = points[i],
        b = screen(
          inWorld(
            rig.mesh.getVertexPosition(i, new Vector3()),
            CLASSROOM_CAPE_STUDENT,
          ),
        );
      if (a.x > 20 && a.x < 340 && a.y > 90 && a.y < 420)
        capeMovement = Math.max(capeMovement, Math.hypot(a.x - b.x, a.y - b.y));
    }
    assert.ok(
      capeMovement > 1,
      `student moves only ${capeMovement}px at 360x640`,
    );
    assert.deepEqual(
      [rig.bones.leftHand, rig.bones.rightHand].map((b) =>
        b.getWorldPosition(new Vector3()).toArray(),
      ),
      hands,
    );
    console.log("Maximum 360px-wide projected breathing displacement:", {
      clawdMovement,
      capeMovement,
    });
  } finally {
    rig.dispose();
  }
});
test("Braille rise keeps optical magnification constant, reveals real upper-row letters and retains magnified camcorder shake", () => {
  const room = aulaRegistration(data),
    hall = westHallLayout(data),
    fov = aquariumShotCamera(data, 7).fov;
  const shake = (t: number) => {
    const p = aquariumShotCamera(data, t);
    return (
      (Math.hypot(p.yaw, p.pitch) * 960) / Math.tan((p.fov * Math.PI) / 360)
    );
  };
  const rms = (begin: number) =>
    Math.sqrt(
      Array.from({ length: 30 }, (_, f) => shake(begin + f / 30) ** 2).reduce(
        (a, b) => a + b,
        0,
      ) / 30,
    );
  assert.ok(rms(7) > rms(0) * 3, "zoom fails to amplify shake in screen space");
  let step = 0;
  for (let f = 211; f < 270; f++) {
    const t = f / 30,
      p = aquariumShotCamera(data, t);
    assert.equal(p.fov, fov);
    assert.ok(
      p.eye[1] >= aquariumShotCamera(data, t - 1 / 30).eye[1],
      "rise reversed",
    );
    step = Math.max(
      step,
      Math.abs(measuredBoardRise(t) - measuredBoardRise(t - 1 / 30)),
    );
    assert.ok(p.eye[1] < WEST_HALL.height - 0.2, "camera into ceiling");
  }
  assert.ok(step < 0.019 && step > 0.01);
  assert.ok(measuredBoardRise(9) > 0.54);
  const p = aquariumShotCamera(data, 269 / 30),
    camera = setup(
      p.fov,
      aulaWorldPoint(room, p.eye),
      aulaWorldPoint(room, p.target),
    );
  camera.rotateZ(-0);
  camera.rotateY(p.yaw);
  camera.rotateX(p.pitch);
  camera.rotateZ(p.roll);
  camera.updateMatrixWorld();
  for (const i of [10, 11]) {
    const cell = brailleBoardCell(i),
      v = aulaWorldPoint(room, [
        hall.west + 0.11,
        WEST_HALL.boardY + cell.y + 0.09,
        WEST_HALL.boardZ - cell.x - 0.039,
      ]).project(camera);
    assert.ok(
      Math.abs(v.x) < 0.88 && v.y < 0.72 && v.y > -0.3,
      `upper row label ${i} not safely revealed`,
    );
  }
  const angles = Array.from({ length: 60 }, (_, f) =>
    aquariumShotCamera(data, 7 + f / 30),
  );
  for (const key of ["yaw", "pitch", "roll"] as const)
    assert.ok(
      Math.max(...angles.map((p) => p[key])) -
        Math.min(...angles.map((p) => p[key])) >
        0.001,
      `${key} frozen during rise`,
    );
});
