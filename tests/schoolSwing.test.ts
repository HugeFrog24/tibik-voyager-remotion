import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Line3, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { computeFrogJoints } from "../src/frog/plushPose.ts";
import {
  plushFinGeometry,
  plushFootPoints,
} from "../src/frog/plushFinGeometry.ts";
import { plushSeatedSupportPoints } from "../src/frog/plushSeated.ts";
import { plushLimbGeometry } from "../src/frog/plushLimbGeometry.ts";
import {
  schoolSwingPose,
  schoolSwingPendulum,
  schoolSwingCamera,
} from "../src/neighborhood/schoolSwingMotion.ts";
import {
  NEST_SWING,
  nestSwingLayout,
} from "../src/neighborhood/nestSwingLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import {
  schoolShotTime,
  schoolFilmBellEvents,
  schoolFilmShot,
} from "../src/neighborhood/schoolFilmSchedule.ts";
import { solarLighting } from "../src/neighborhood/solarLighting.ts";
import { schoolBellEnvelope } from "../src/schoolFilmAudio.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
import {
  schoolSandPatches,
  sandReliefHeight,
} from "../src/neighborhood/schoolSandLayout.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const poses = Array.from({ length: 240 }, (_, frame) =>
  schoolSwingPose(data, frame / 30),
);
const swingSeatSurface = poses[0].seatSurface;
const sand = schoolSandPatches()[2];
const support = plushSeatedSupportPoints();
const g = plushFinGeometry(),
  vertices = g.attributes.position;
const fins = Array.from({ length: vertices.count }, (_, i) =>
  new Vector3().fromBufferAttribute(vertices, i),
);
g.dispose();
const sideNames = ["left", "right"] as const;
const inSeat = (p: Vector3, pose: (typeof poses)[number]) =>
  p
    .multiplyScalar(pose.scale)
    .applyQuaternion(pose.bodyRotation)
    .add(pose.body);
const pointDistance = (point: Vector3, line: Line3) =>
  line.closestPointToPoint(point, true, new Vector3()).distanceTo(point);
const seatBar = (bar: { a: number[]; b: number[] }, base: number) =>
  new Line3(
    ...([bar.a, bar.b].map((p) =>
      new Vector3(...p).sub(
        new Vector3(NEST_SWING.center[0], base, NEST_SWING.center[1]),
      ),
    ) as [Vector3, Vector3]),
  );

test("both padded palms stay on the same side ropes at every frame, with exact IK reach and no mesh penetration", () => {
  let worstGap = 0,
    worstAnchorError = 0;
  for (const [frame, pose] of poses.entries()) {
    const joints = computeFrogJoints("rest", frame / 30, pose.targets, true);
    for (const grip of pose.grips) {
      const joint = grip.side === "left" ? joints.leftArm : joints.rightArm;
      const wrist = inSeat(new Vector3(...joint.end), pose);
      const baseline = poses[0].grips.find((p) => p.side === grip.side)!;
      worstAnchorError = Math.max(
        worstAnchorError,
        wrist.distanceTo(baseline.wrist),
      );
      assert.ok(
        wrist.distanceTo(grip.wrist) < 1e-10,
        `unreachable ${grip.side} hand at ${frame}`,
      );
      const rotation = pose.bodyRotation
        .clone()
        .multiply(new Quaternion(...pose.handRotations[grip.side]));
      const rope = seatBar(pose.red[grip.bar], pose.base);
      let minimum = Infinity;
      for (const p of fins)
        minimum = Math.min(
          minimum,
          pointDistance(
            p
              .clone()
              .multiplyScalar(pose.scale)
              .applyQuaternion(rotation)
              .add(wrist),
            rope,
          ),
        );
      // The cylinder slightly tapers: 24 mm outer radius is conservative everywhere.
      assert.ok(minimum >= 0.024 - 1e-7, `palm clips rope at ${frame}`);
      worstGap = Math.max(worstGap, minimum - 0.024);
      assert.ok(minimum - 0.024 < 0.002, `palm loses rope at ${frame}`);
    }
  }
  assert.ok(worstAnchorError < 1e-10, "grip slides along the rope");
  console.log(
    `Swing palms: all 240 frames; anchor drift ${(worstAnchorError * 1000).toExponential(2)} mm, maximum surface gap ${(worstGap * 1000).toFixed(3)} mm`,
  );
});

test("pelvis, seated thigh buffers and actual feet remain supported by the basket without sliding", () => {
  const feet = plushFootPoints(poses[0].scale, Math.PI / 2);
  for (const [frame, pose] of poses.entries()) {
    let min = Infinity;
    for (const point of support) {
      const p = inSeat(point.clone(), pose);
      const clearance = p.y - swingSeatSurface(p.x, p.z);
      assert.ok(clearance > -1e-7, `pelvis/thigh below net at ${frame}`);
      min = Math.min(min, clearance);
    }
    assert.ok(min < 1e-7, `floating pelvis at ${frame}`);
    assert.equal(pose.body.x, 0);
    assert.equal(pose.body.z, 0);
    const joints = computeFrogJoints("rest", frame / 30, pose.targets, true);
    for (const [i, side] of sideNames.entries()) {
      const leg = side === "left" ? joints.leftLeg : joints.rightLeg;
      const ankle = inSeat(new Vector3(...leg.end), pose);
      assert.ok(
        ankle.distanceTo(poses[0].ankles[i]) < 1e-10,
        `foot sliding at ${frame}`,
      );
      let footGap = Infinity;
      for (const point of feet) {
        const p = point.clone().add(ankle);
        const clearance = p.y - swingSeatSurface(p.x, p.z);
        assert.ok(clearance > -1e-7, `foot through basket at ${frame}`);
        footGap = Math.min(footGap, clearance);
      }
      assert.ok(footGap < 1e-7);
    }
  }
});

test("rendered limb buffers clear the basket, frame and ropes; suspension joins remain fixed-length", () => {
  const model = nestSwingLayout(data);
  for (const [frame, pose] of poses.entries()) {
    const joints = computeFrogJoints("rest", frame / 30, pose.targets, true);
    const toWorld = (p: number[]) =>
      pose.seatToWorld(
        new Vector3(...p).sub(
          new Vector3(NEST_SWING.center[0], pose.base, NEST_SWING.center[1]),
        ),
      );
    for (const chain of model.chains) {
      const a = toWorld(chain.a),
        b = toWorld(chain.b);
      assert.ok(
        a.distanceTo(new Vector3(...chain.a)) < 1e-10,
        "top chain anchor moved",
      );
      assert.ok(
        Math.abs(
          a.distanceTo(b) -
            new Vector3(...chain.a).distanceTo(new Vector3(...chain.b)),
        ) < 1e-10,
      );
      assert.ok(
        model.red.some((sling) => toWorld(sling.a).distanceTo(b) < 1e-10),
        "chain/slings separate",
      );
    }
    for (const limb of [
      joints.leftArm,
      joints.rightArm,
      joints.leftLeg,
      joints.rightLeg,
    ]) {
      const arm = limb === joints.leftArm || limb === joints.rightArm;
      const mesh = plushLimbGeometry(
          limb.root,
          limb.joint,
          limb.end,
          arm ? 0.255 : 0.29,
        ),
        p = mesh.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const seat = inSeat(new Vector3().fromBufferAttribute(p, i), pose),
          world = pose.seatToWorld(seat);
        assert.ok(
          seat.y >= swingSeatSurface(seat.x, seat.z) - 0.001,
          `limb through net at ${frame}`,
        );
        assert.ok(
          world.y - terrainSurfaceHeight(data, world.x, world.z) > 0.15,
        );
        if (pointInGroundPolygon(world.x, world.z, sand.polygon))
          assert.ok(
            world.y -
              terrainSurfaceHeight(data, world.x, world.z) -
              sand.top -
              sandReliefHeight(sand, world.x, world.z) >
              0.1,
            "limb clips new sand relief",
          );
        for (const bar of model.wood)
          assert.ok(
            pointDistance(
              world,
              new Line3(new Vector3(...bar.a), new Vector3(...bar.b)),
            ) >
              bar.radius + 0.005,
            `limb clips frame at ${frame}`,
          );
        for (const rope of model.red)
          assert.ok(
            pointDistance(seat, seatBar(rope, pose.base)) > rope.radius,
            `limb clips red rope at ${frame}`,
          );
      }
      mesh.dispose();
    }
  }
});

test("swing motion is seekable, smooth and gravitational; the closer front camera keeps Tibik within portrait reserves", () => {
  const camera = new PerspectiveCamera(48, 1080 / 1920, 0.025, 3000);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  const sample = schoolSwingPose(data, 2.3);
  schoolSwingPose(data, 7.9);
  assert.deepEqual(schoolSwingPose(data, 2.3).targets, sample.targets);
  for (const [frame, pose] of poses.entries()) {
    const t = frame / 30,
      view = schoolSwingCamera(data, t);
    camera.position.copy(view.eye);
    camera.lookAt(view.target);
    camera.updateMatrixWorld();
    assert.ok(
      view.eye.x > NEST_SWING.center[0] + 7 &&
        Math.abs(view.eye.z - NEST_SWING.center[1]) < 3,
    );
    assert.ok(
      view.eye.y - terrainSurfaceHeight(data, view.eye.x, view.eye.z) > 1.5,
    );
    const points = [
      new Vector3(0, 3.1, 0),
      ...support,
      ...pose.grips.map((p) => new Vector3(...pose.targets[`${p.side}Hand`])),
    ];
    for (const p of points) {
      const v = pose.seatToWorld(inSeat(p.clone(), pose)).project(camera),
        x = (1 + v.x) / 2,
        y = (1 - v.y) / 2;
      assert.ok(
        v.z < 1 &&
          x > safe.left &&
          x < safe.right &&
          y > safe.top &&
          y < safe.bottom,
        `Tibik cropped ${frame}`,
      );
    }
    if (frame > 0) {
      const prev = poses[frame - 1];
      assert.ok(
        Math.abs(pose.angle - prev.angle) < 0.025,
        "angle discontinuity",
      );
      assert.ok(
        Math.abs(pose.speed - prev.speed) < 0.05,
        "velocity discontinuity",
      );
    }
    const h = 0.0001,
      state = schoolSwingPendulum(t + h);
    assert.ok(Math.abs((state.angle - pose.angle) / h - pose.speed) < 0.001);
  }
  assert.ok(
    poses.some((p) => p.angle > 0.2) && poses.some((p) => p.angle < -0.2),
  );
});

test("Part 2 swing starts at 20 seconds / 15:10, shares scheduled sunlight, and adds no bell", () => {
  assert.equal(schoolFilmShot("swing").at, 20);
  assert.equal(schoolFilmShot("swing").seconds, 8);
  assert.equal(
    schoolShotTime("swing", 0, 30).toISOString(),
    "2026-05-13T13:10:00.000Z",
  );
  assert.equal(
    schoolShotTime("swing", 240, 30).toISOString(),
    "2026-05-13T13:20:00.000Z",
  );
  assert.deepEqual(
    schoolFilmBellEvents(30, 870, 2).map((b) => b.frame),
    [420],
  );
  assert.equal(
    schoolBellEnvelope(29 - 15).fadeOut,
    0,
    "full preceding gym bell tail should survive the cut",
  );
  const start = solarLighting(
    schoolShotTime("swing", 0, 30),
    data.center.lat,
    data.center.lon,
  );
  const end = solarLighting(
    schoolShotTime("swing", 239, 30),
    data.center.lat,
    data.center.lon,
  );
  assert.ok(start.altitude > 30 && start.altitude > end.altitude);
});
