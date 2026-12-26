import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { PerspectiveCamera, Vector3 } from "three";
import { clawdBlink } from "../src/characters/clawdBlink.ts";
import { clawdPose, CLAWD } from "../src/characters/clawdLayout.ts";
import { classroomClawdTeaching } from "../src/neighborhood/classroomClawdTeachingLayout.ts";
import { CLASSROOM_CLAWD as seat } from "../src/neighborhood/classroomClawdLayout.ts";
import {
  classroomRegistration,
  classroomDesks,
  classroomBoardZ,
  classroomWorldPoint,
  CLASSROOM,
} from "../src/neighborhood/classroomLayout.ts";
import { classroomPovLayout } from "../src/neighborhood/classroomPovLayout.ts";
import {
  aulaRegistration,
  AULA,
  aulaStageCenter,
  aulaAudience,
  aulaDining,
} from "../src/neighborhood/aulaLayout.ts";
import { aulaStageBeams } from "../src/neighborhood/aulaStageLightingLayout.ts";
import {
  COURTYARD_DRUM,
  courtyardDrumPose,
} from "../src/characters/courtyardDrum.ts";
import { drumImpactPuffs } from "../src/characters/drumImpactLayout.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const near = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`);

test("shared Clawd blinks use varied plausible intervals and exact seek replay", () => {
  const starts: number[] = [];
  let was = false;
  for (let f = 0; f < 3600; f++) {
    const b = clawdBlink(f / 60);
    assert.ok(b >= 0 && b <= 1);
    if (b > 0 && !was) starts.push(f / 60);
    was = b > 0;
  }
  const gaps = starts.slice(1).map((s, i) => s - starts[i]);
  assert.ok(gaps.every((n) => n >= 2.99 && n <= 5.63));
  assert.ok(Math.max(...gaps) - Math.min(...gaps) > 1.5);
  near(clawdBlink(1.13), 1);
  near(clawdBlink(1.4), 0);
  for (const t of [0, 1.08, 1.13, 1.2, 3, 7, 22, 59, 600]) {
    const a = clawdBlink(t);
    clawdBlink(200);
    near(clawdBlink(t), a);
  }
  const src = readFileSync("src/characters/Clawd.tsx", "utf8");
  assert.match(src, /clawdBlink\(timeSeconds\)/);
});

test("teacher pointer stays held, reaches the real board and clears body/table/chair", () => {
  const room = classroomRegistration(data),
    desk = classroomDesks(room).find((d) => d.id === seat.deskId)!;
  const p = classroomClawdTeaching(room),
    rest = clawdPose("seated", seat.armRestHeight),
    rig = clawdPose("seated", seat.armRestHeight, p.armTargets);
  assert.deepEqual(rest.arms[0], rig.arms[0]);
  near(
    seat.seatTop + rig.arms[0].hand[1] - CLAWD.armWidth / 2,
    CLASSROOM.desktopTop,
  );
  const v = (p: readonly number[]) =>
    new Vector3(...(p as [number, number, number]));
  const raised = rig.arms[1];
  near(v(raised.hand).distanceTo(p.grip), 0);
  near(
    v(raised.shoulder).distanceTo(v(raised.elbow)),
    v(rest.arms[1].shoulder).distanceTo(v(rest.arms[1].elbow)),
  );
  near(
    v(raised.hand).distanceTo(v(raised.elbow)),
    v(rest.arms[1].hand).distanceTo(v(rest.arms[1].elbow)),
  );
  const inRoom = (a: Vector3) =>
    new Vector3(seat.seatOffset - a.z, seat.seatTop + a.y, a.x)
      .applyAxisAngle(new Vector3(0, 1, 0), desk.yaw)
      .add(new Vector3(desk.x, 0, desk.z));
  const tip = inRoom(p.tip);
  near(tip.x, 0.135);
  near(tip.y, 1.56);
  assert.ok(
    tip.z > classroomBoardZ(room) - 1.25 &&
      tip.z < classroomBoardZ(room) - 0.05,
  );
  for (let i = 0; i <= 100; i++) {
    const a = p.end.clone().lerp(p.tip, i / 100);
    assert.ok(a.x > 0.33, "pointer crosses breathing body");
    assert.ok(inRoom(a).y > 1.0, "pointer crosses desk/backrest");
  }
  const c = new PerspectiveCamera(90, 1080 / 1920, 0.025, 150);
  c.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  const boardXs: number[] = [];
  for (let f = 66; f < 270; f++) {
    const view = classroomPovLayout(data, f / 30);
    c.position.copy(view.eye);
    c.up.set(0, 1, 0);
    c.lookAt(view.target);
    c.rotateZ(view.roll);
    c.updateMatrixWorld();
    const project = (a: Vector3) =>
      classroomWorldPoint(room, inRoom(a).toArray()).project(c);
    const a = project(p.grip),
      b = project(p.tip);
    assert.ok([a, b].every((q) => q.x > -1 && q.x < 1 && q.y > -1 && q.y < 1));
    assert.ok(
      Math.hypot((a.x - b.x) * 180, (a.y - b.y) * 320) > 30,
      "yellow cue too small at mobile width",
    );
    boardXs.push(b.x * 180);
  }
  assert.ok(
    Math.max(...boardXs) - Math.min(...boardXs) > 45,
    "post-lift sweep too subtle again",
  );
});

test("teacher pointer makes coordinated rigid-length moves and holds each explanation point still", () => {
  const room = classroomRegistration(data),
    rest = clawdPose("seated", seat.armRestHeight),
    length = classroomClawdTeaching(room).tip.distanceTo(
      classroomClawdTeaching(room).end,
    );
  let minY = Infinity,
    maxY = -Infinity;
  for (let f = 0; f <= 1080; f++) {
    const p = classroomClawdTeaching(room, f / 120),
      arm = clawdPose("seated", seat.armRestHeight, p.armTargets).arms[1],
      v = (a: readonly number[]) =>
        new Vector3(...(a as [number, number, number]));
    near(p.tip.distanceTo(p.end), length);
    near(v(arm.hand).distanceTo(p.grip), 0);
    near(
      v(arm.shoulder).distanceTo(v(arm.elbow)),
      v(rest.arms[1].shoulder).distanceTo(v(rest.arms[1].elbow)),
    );
    near(
      v(arm.hand).distanceTo(v(arm.elbow)),
      v(rest.arms[1].hand).distanceTo(v(rest.arms[1].elbow)),
    );
    minY = Math.min(minY, p.tip.y);
    maxY = Math.max(maxY, p.tip.y);
    for (let i = 0; i <= 30; i++)
      assert.ok(
        p.end.clone().lerp(p.tip, i / 30).x > 0.3,
        "pointer enters torso",
      );
  }
  assert.ok(maxY - minY > 0.67);
  const heldTips = [];
  for (const [a, b] of [
    [0, 1.9],
    [2.9, 4.15],
    [5.2, 6.8],
    [7.8, 9],
  ]) {
    assert.ok(
      classroomClawdTeaching(room, a).tip.distanceTo(
        classroomClawdTeaching(room, b).tip,
      ) < 1e-10,
      "pointer drifts during hold",
    );
    heldTips.push(classroomClawdTeaching(room, (a + b) / 2).tip);
  }
  assert.equal(heldTips.length, 4, "four visible explanation points");
  for (let i = 0; i < heldTips.length; i++)
    for (const other of heldTips.slice(i + 1))
      assert.ok(heldTips[i].distanceTo(other) > 0.1, "duplicate explanation pose");
});

test("the pointer itself sweeps visibly at mobile size with the camera held fixed", () => {
  assert.match(
    readFileSync("src/neighborhood/SchoolClassroomPOVShot.tsx", "utf8"),
    /<ClassroomInterior[^>]*\bteaching\b/,
    "the actual film POV must enable the teacher animation",
  );
  const room = classroomRegistration(data),
    desk = classroomDesks(room).find((d) => d.id === seat.deskId)!,
    view = classroomPovLayout(data, 4),
    camera = new PerspectiveCamera(90, 1080 / 1920, 0.025, 150);
  camera.position.copy(view.eye);
  camera.lookAt(view.target);
  camera.updateMatrixWorld();
  const project = (seconds: number) => {
    const tip = classroomClawdTeaching(room, seconds).tip,
      inRoom = new Vector3(seat.seatOffset - tip.z, seat.seatTop + tip.y, tip.x)
        .applyAxisAngle(new Vector3(0, 1, 0), desk.yaw)
        .add(new Vector3(desk.x, 0, desk.z)),
      p = classroomWorldPoint(room, inRoom.toArray()).project(camera);
    return new Vector3(p.x * 180, p.y * 320, 0);
  };
  const high = project(2.9), low = project(5.2);
  assert.ok(high.distanceTo(low) > 58, "gesture too small on a 360px-wide screen");
  assert.ok(Math.abs(high.y - low.y) > 38, "vertical sweep barely moves");
  assert.ok(Math.abs(high.x - low.x) > 43, "horizontal sweep barely moves");
});

test("moving colored cone footprints remain strictly inside the stage and away from audience/dining", () => {
  const r = aulaRegistration(data),
    cx = aulaStageCenter(r),
    positions: number[][] = [[], [], []];
  const maxAudience = Math.max(
    ...aulaAudience(r).map((c) => c.z + 0.35),
    ...aulaDining(r).tables.map((t) => t.z + t.length / 2),
  );
  for (let f = 0; f <= 720; f++)
    for (const [i, b] of aulaStageBeams(r, f / 60).entries()) {
      assert.ok(b.source.z - 0.04 > maxAudience + 0.5);
      positions[i].push(b.target.x);
      const tangent = new Vector3(0, 1, 0).cross(b.direction).normalize(),
        across = b.direction.clone().cross(tangent).normalize();
      for (let n = 0; n < 64; n++) {
        const a = (n * Math.PI) / 32,
          dir = b.direction
            .clone()
            .addScaledVector(tangent, Math.tan(b.angle) * Math.cos(a))
            .addScaledVector(across, Math.tan(b.angle) * Math.sin(a));
        assert.ok(dir.z > 0, "cone points toward audience");
        const q = b.source
          .clone()
          .addScaledVector(dir, (AULA.stageRise + 0.002 - b.source.y) / dir.y);
        assert.ok(
          q.x > cx - AULA.stageWidth / 2 + 0.12 &&
            q.x < cx + AULA.stageWidth / 2 - 0.12,
        );
        assert.ok(q.z > AULA.stageFront + 0.2 && q.z < r.length - 0.12);
      }
    }
  assert.ok(
    positions.every((xs) => Math.max(...xs) - Math.min(...xs) > 0.5),
    "fixtures fail to sway",
  );
  const scene = readFileSync("src/neighborhood/AulaScene.tsx", "utf8");
  assert.match(scene, /stageBeams=\{Boolean\(aulaShot\)\}/);
  assert.match(
    scene,
    /stageBeamTimeOffset=\{aulaShot === "balcony" \? 8 : 0\}/,
  );
  assert.match(
    readFileSync("src/neighborhood/AulaStageBeam.tsx", "utf8"),
    /layers.set\(1\)/,
  );
});

test("drum jolts keep exact impacts/contact holds and puffs occur only after those contacts", () => {
  for (const [i, hit] of COURTYARD_DRUM.hits.entries()) {
    for (const dt of [0, 0.02, 0.054])
      near(courtyardDrumPose(hit + dt).lift, 0);
    const begin = hit + 0.055,
      next = COURTYARD_DRUM.hits[i + 1] ?? 4.3;
    near(courtyardDrumPose((begin + next) / 2).lift, 0.3);
    const a = courtyardDrumPose(begin + (next - begin) * 0.15).lift / 0.3,
      b = courtyardDrumPose(begin + (next - begin) * 0.35).lift / 0.3;
    assert.ok(a < 0.03 && b > 0.97, "wind-up has not become a sharp jolt");
    const puffs = drumImpactPuffs(hit + 0.06);
    assert.equal(puffs.length, 7);
    assert.ok(
      puffs.every((p) => p.opacity > 0 && p.opacity < 0.3 && p.radius > 0.08),
    );
    assert.equal(drumImpactPuffs(hit + 0.44).length, 0);
    assert.deepEqual(drumImpactPuffs(hit + 0.06), puffs);
  }
  assert.equal(drumImpactPuffs(0).length, 0);
});
