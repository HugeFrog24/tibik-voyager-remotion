import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BoxGeometry, PerspectiveCamera, Vector3 } from "three";
import {
  CLAWD,
  clawdBodyPoint,
  clawdPose,
  type ClawdPoint,
} from "../src/characters/clawdLayout.ts";
import {
  CLASSROOM_CLAWD as seat,
  CLAWD_HAND_RESTS,
} from "../src/neighborhood/classroomClawdLayout.ts";
import {
  CLASSROOM,
  classroomDesks,
  classroomRegistration,
  classroomWorldPoint,
} from "../src/neighborhood/classroomLayout.ts";
import { classroomStationery } from "../src/neighborhood/classroomStationeryLayout.ts";
import { classroomPovLayout } from "../src/neighborhood/classroomPovLayout.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const room = classroomRegistration(data),
  desks = classroomDesks(room),
  desk = desks.find((p) => p.id === seat.deskId)!;
const rig = clawdPose("seated", seat.armRestHeight);
// Model +Z faces into the teacher's desk; its world face points toward the class.
const deskPoint = (p: ClawdPoint) =>
  new Vector3(seat.seatOffset - p[2], seat.seatTop + p[1], p[0]);
const world = (p: Vector3) =>
  classroomWorldPoint(room, [
    desk.x + Math.cos(desk.yaw) * p.x + Math.sin(desk.yaw) * p.z,
    p.y,
    desk.z - Math.sin(desk.yaw) * p.x + Math.cos(desk.yaw) * p.z,
  ]);
const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`);

test("Clawd retains four separated legs, front-only square eyes and the reference proportions", () => {
  assert.equal(clawdPose("standing").legs.length, 4);
  assert.equal(rig.legs.length, 4);
  for (const pose of [clawdPose("standing"), rig]) {
    assert.equal(pose.arms.length, 2);
    for (let i = 1; i < 4; i++)
      assert.ok(
        pose.legs[i].foot[0] - pose.legs[i - 1].foot[0] > CLAWD.legWidth,
      );
  }
  assert.ok(CLAWD.width / CLAWD.height > 1.3);
  assert.equal(CLAWD.color, "#d97757");
  // Standing feet share one ground plane.
  for (const leg of clawdPose("standing").legs)
    close(leg.foot[1] - leg.footSize[1] / 2, 0);
});

test("breathing deforms the torso smoothly without moving its contact base or drifting on seeks", () => {
  const body = new BoxGeometry(
    CLAWD.width,
    CLAWD.height,
    CLAWD.depth,
    8,
    10,
    4,
  ).translate(0, CLAWD.height / 2, 0);
  const vertices = body.getAttribute("position");
  let maxMovement = 0,
    maxStep = 0;
  const snapshot = (t: number) =>
    Array.from({ length: vertices.count }, (_, i) =>
      clawdBodyPoint([vertices.getX(i), vertices.getY(i), vertices.getZ(i)], t),
    );
  for (let f = 0; f <= 270; f++) {
    const now = snapshot(f / 30),
      next = snapshot((f + 1) / 30);
    now.forEach((v, i) => {
      assert.ok(v.every(Number.isFinite));
      assert.ok(v[1] >= 0 && v[1] <= CLAWD.height + 0.0031);
      maxMovement = Math.max(maxMovement, Math.abs(v[2] - vertices.getZ(i)));
      maxStep = Math.max(
        maxStep,
        new Vector3(...v).distanceTo(new Vector3(...next[i])),
      );
      if (Math.abs(vertices.getY(i)) < 1e-7) {
        close(v[0], vertices.getX(i));
        close(v[1], 0);
        close(v[2], vertices.getZ(i));
      }
    });
  }
  assert.ok(maxMovement > 0.004 && maxMovement < 0.0051);
  assert.ok(maxStep < 0.0002);
  const before = snapshot(1.9);
  for (const t of [9, 0, 5, 1, 200]) snapshot(t);
  assert.deepEqual(snapshot(1.9), before);
  snapshot(0).forEach((v, i) =>
    snapshot(CLAWD.breathSeconds)[i].forEach((n, k) => close(n, v[k])),
  );
  body.dispose();
});

test("Clawd occupies the teacher's swivel chair; body, legs and hands clear the table and backrest", () => {
  assert.equal(desk.id, "T1");
  close(seat.seatTop, 0.42 + 0.05 + 0.004); // Office-chair extrusion and upper bevel.
  for (const leg of rig.legs) {
    close(seat.seatTop + leg.thigh[1] - leg.thighSize[1] / 2, seat.seatTop);
    assert.ok(Math.abs(leg.thigh[0]) - leg.thighSize[0] / 2 < 0.46 / 2 - 0.02);
    assert.ok(leg.foot[1] + seat.seatTop - leg.footSize[1] / 2 > 0.3);
    // Both feet and thighs remain below the desk shelf, with no foot animation.
    assert.ok(seat.seatTop + leg.thigh[1] + leg.thighSize[1] / 2 < 0.554);
  }
  const bodyFront = seat.seatOffset - (CLAWD.depth / 2) * 1.045;
  assert.ok(bodyFront > desk.depth / 2 + 0.07);
  const bodyBack = seat.seatOffset + (CLAWD.depth / 2) * 1.045;
  assert.ok(bodyBack < seat.seatOffset + 0.16 - 0.035);
  for (const arm of rig.arms) {
    close(
      seat.seatTop + arm.hand[1] - CLAWD.armWidth / 2,
      CLASSROOM.desktopTop,
    );
    for (const p of [arm.shoulder, arm.elbow, arm.hand])
      assert.ok(
        seat.seatTop + p[1] - CLAWD.armWidth / 2 >= CLASSROOM.desktopTop - 1e-8,
      );
    const hand = deskPoint(arm.hand);
    assert.ok(
      hand.x + 0.06 < desk.depth / 2 && hand.x - 0.06 > -desk.depth / 2,
    );
    assert.ok(Math.abs(hand.z) + CLAWD.palmWidth / 2 < desk.width / 2);
  }
  // The next table stays clear of the occupied chair/back and torso.
  assert.ok(
    desks.find((d) => d.id === "P5")!.x -
      0.4 -
      (desk.x + seat.seatOffset + 0.25) >
      0.3,
  );
});

test("teacher's Klassenbuch and writing tools respect both contact zones without a pencil case", () => {
  const stationery = classroomStationery(desk);
  assert.equal(stationery.filter((p) => p.kind === "case").length, 0);
  assert.equal(stationery.filter((p) => p.kind === "register").length, 1);
  for (const item of stationery) {
    const xRadius =
      (Math.abs(Math.cos(item.yaw)) * item.length) / 2 +
      (Math.abs(Math.sin(item.yaw)) * item.width) / 2;
    const zRadius =
      (Math.abs(Math.sin(item.yaw)) * item.length) / 2 +
      (Math.abs(Math.cos(item.yaw)) * item.width) / 2;
    for (const rest of CLAWD_HAND_RESTS)
      assert.ok(
        Math.abs(item.x - rest.x) > xRadius + rest.length / 2 ||
          Math.abs(item.z - rest.z) > zRadius + rest.width / 2,
        item.kind,
      );
  }
});

test("Tibik sees Clawd's square eyes facing the class after the opening desk glance", () => {
  const c = new PerspectiveCamera(90, 1080 / 1920, 0.025, 150);
  c.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  const forward = world(deskPoint([0, 0.3, 1]))
    .sub(world(deskPoint([0, 0.3, 0])))
    .normalize();
  const center = world(deskPoint([0, rig.base + 0.2, 0]));
  for (let f = 66; f < 270; f++) {
    const p = classroomPovLayout(data, f / 30);
    c.position.copy(p.eye);
    c.up.set(0, 1, 0);
    c.lookAt(p.target);
    c.rotateZ(p.roll);
    c.updateMatrixWorld();
    assert.ok(
      p.eye.clone().sub(center).dot(forward) > 3,
      "Eyes face toward Tibik",
    );
    for (const local of [
      [-0.28, rig.base + CLAWD.height, -0.11],
      [0.28, rig.base + CLAWD.height, -0.11],
      [0, 0, 0],
      ...rig.arms.map((a) => a.hand),
      [-0.17, rig.base + 0.307, 0.112],
      [0.17, rig.base + 0.307, 0.112],
    ] as ClawdPoint[]) {
      const v = world(deskPoint(local)).project(c),
        x = (v.x + 1) / 2,
        y = (1 - v.y) / 2;
      assert.ok(
        v.z < 1 &&
          x > safe.left &&
          x < safe.right &&
          y > safe.top &&
          y < safe.bottom,
        `${f}: ${x}, ${y}`,
      );
    }
    // Both eyes sit above the teacher's desktop and remain separated on mobile.
    const eyes = [-1, 1].map((side) =>
      world(deskPoint([side * 0.17, rig.base + 0.307, 0.112])).project(c),
    );
    assert.ok(Math.abs(eyes[0].x - eyes[1].x) * 540 > 50);
    assert.ok(
      seat.seatTop + rig.base + 0.307 - 0.067 / 2 > CLASSROOM.desktopTop + 0.03,
    );
  }
});
