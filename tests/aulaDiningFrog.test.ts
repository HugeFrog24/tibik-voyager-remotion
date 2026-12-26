import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Euler, Quaternion, Vector3, SphereGeometry } from "three";
import { schoolFilmShot } from "../src/neighborhood/schoolFilmSchedule.ts";
import { headRotationAt } from "../src/frog/headMotion.ts";
import { aulaDiningFrogPose } from "../src/neighborhood/aulaDiningFrogPose.ts";
import {
  aulaRegistration,
  aulaDining,
} from "../src/neighborhood/aulaLayout.ts";
import { schoolAulaShotCamera } from "../src/neighborhood/schoolAulaShotLayout.ts";
import { plushSeatedSupportPoints } from "../src/frog/plushSeated.ts";
import {
  plushFinGeometry,
  plushFootPoints,
} from "../src/frog/plushFinGeometry.ts";
import { plushLimbGeometry } from "../src/frog/plushLimbGeometry.ts";
import { computeFrogJoints } from "../src/frog/plushPose.ts";

const r = aulaRegistration(
  JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  ),
);
const support = plushSeatedSupportPoints(),
  g = plushFinGeometry(),
  a = g.attributes.position;
const fins = Array.from({ length: a.count }, (_, i) =>
  new Vector3().fromBufferAttribute(a, i),
);
g.dispose();
const poses = Array.from({ length: 240 }, (_, f) =>
  aulaDiningFrogPose(r, schoolFilmShot("aula").at + f / 30),
);

test("the handheld lens leaves breathing room around Tibik's actual posed head surface", () => {
  const geometry = new SphereGeometry(1, 48, 32),
    points = geometry.attributes.position;
  let minimum = Infinity,
    maximum = 0;
  for (let f = 0; f < 240; f += 3) {
    const time = schoolFilmShot("aula").at + f / 30,
      p = aulaDiningFrogPose(r, time),
      eye = new Vector3(...schoolAulaShotCamera(r, f / 30).eye),
      rotation = new Euler(...headRotationAt(time));
    let gap = Infinity;
    for (let i = 0; i < points.count; i++) {
      const v = new Vector3()
        .fromBufferAttribute(points, i)
        .multiply(new Vector3(1.32, 0.9, 0.98))
        .add(new Vector3(0, 0.38, 0.28))
        .applyEuler(rotation)
        .add(new Vector3(0, 1.48, 0.02))
        .multiplyScalar(p.scale)
        .applyQuaternion(p.rotation)
        .add(p.position);
      gap = Math.min(gap, v.distanceTo(eye));
    }
    minimum = Math.min(minimum, gap);
    maximum = Math.max(maximum, gap);
    assert.ok(gap > 0.65 && gap < 1.05, `cheek clearance ${gap}m at ${f}`);
    assert.ok(eye.y > 0.7685 + 0.5, "lens clears tabletop and props");
  }
  geometry.dispose();
  console.log("Aula cheek lens clearance:", { minimum, maximum });
});

test("moving the Aula operator preserves the prior pan directions, timing and lens exactly", () => {
  const baseline: {
    samples: {
      frame: number;
      fov: number;
      direction: [number, number, number];
    }[];
  } = JSON.parse(readFileSync("tests/fixtures/aula-dining-pan.json", "utf8"));
  for (const sample of baseline.samples) {
    const p = schoolAulaShotCamera(r, sample.frame / 30),
      direction = new Vector3(...p.target)
        .sub(new Vector3(...p.eye))
        .normalize();
    assert.ok(
      direction.distanceTo(new Vector3(...sample.direction)) < 1e-12,
      `pan changed at ${sample.frame}`,
    );
    assert.equal(p.fov, sample.fov);
  }
});

test("Tibik occupies an existing chair at the table closest to the Aula camera, with animated breathing and feet", () => {
  const eye = new Vector3(...schoolAulaShotCamera(r, 0).eye);
  const nearest = aulaDining(r).tables.sort(
    (a, b) =>
      eye.distanceTo(new Vector3(a.x, 0.75, a.z)) -
      eye.distanceTo(new Vector3(b.x, 0.75, b.z)),
  )[0];
  assert.equal(poses[0].table.id, nearest.id);
  assert.ok(
    Math.max(...poses.map((p) => p.scale)) -
      Math.min(...poses.map((p) => p.scale)) >
      0.001,
  );
  assert.ok(poses[0].ankles[0].distanceTo(poses[90].ankles[0]) > 0.01);
  assert.deepEqual(aulaDiningFrogPose(r, schoolFilmShot("aula").at), poses[0]);
});

test("seat support and tabletop palms remain attached; all limbs reach and dangling feet clear furniture and floor", () => {
  for (const [frame, p] of poses.entries()) {
    const world = (v: Vector3) =>
      v.multiplyScalar(p.scale).applyQuaternion(p.rotation).add(p.position);
    const inChair = (v: Vector3) =>
      v
        .clone()
        .sub(new Vector3(p.chair.x, 0, p.chair.z))
        .applyAxisAngle(new Vector3(0, 1, 0), -p.chair.yaw);
    const inTable = (v: Vector3) =>
      v
        .clone()
        .sub(new Vector3(p.table.x, 0, p.table.z))
        .applyAxisAngle(new Vector3(0, 1, 0), -p.table.yaw);
    const inBox = (v: Vector3, c: number[], h: number[]) =>
      Math.abs(v.x - c[0]) < h[0] - 0.0001 &&
      Math.abs(v.y - c[1]) < h[1] - 0.0001 &&
      Math.abs(v.z - c[2]) < h[2] - 0.0001;
    const clear = (v: Vector3, label: string) => {
      assert.ok(v.y >= 0.012, `${label} through parquet ${frame}`);
      const t = inTable(v),
        c = inChair(v);
      assert.ok(
        !inBox(
          t,
          [0, 0.746, 0],
          [p.table.width / 2, 0.0225, p.table.length / 2],
        ),
        `${label} through tabletop ${frame}`,
      );
      assert.ok(
        !inBox(c, [0, 0.692, -0.205], [0.1965, 0.1375, 0.0125]),
        `${label} through backrest ${frame}`,
      );
      assert.ok(
        !inBox(c, [0, 0.438, 0], [0.2025, 0.014, 0.19]),
        `${label} through chair seat ${frame}`,
      );
      for (const side of [-1, 1])
        for (const [z, top] of [
          [0.22, 0.385],
          [-0.218, 0.7],
        ]) {
          const dy = Math.max(0.0735 - c.y, 0, c.y - top);
          assert.ok(
            Math.hypot(c.x - side * 0.17, c.z - z, dy) > 0.0113,
            `${label} through chair tube ${frame}`,
          );
        }
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          assert.ok(
            !inBox(
              t,
              [
                x * (p.table.width / 2 - 0.1),
                0.36,
                z * (p.table.length / 2 - 0.16),
              ],
              [0.0225, 0.36, 0.0225],
            ),
            `${label} through table leg ${frame}`,
          );
    };
    let seatGap = Infinity;
    for (const point of support) {
      const v = world(point.clone()),
        c = inChair(v);
      if (Math.abs(c.x) < 0.405 / 2 && Math.abs(c.z) < 0.38 / 2) {
        assert.ok(v.y >= 0.452 - 1e-8, `body inside seat ${frame}`);
        seatGap = Math.min(seatGap, v.y - 0.452);
      }
      clear(v, "torso/thigh");
    }
    assert.ok(seatGap < 1e-8, `floating pelvis ${frame}`);
    const joints = computeFrogJoints("rest", 3 + frame / 30, p.targets, true);
    for (const [i, side] of (["left", "right"] as const).entries()) {
      const arm = joints[`${side}Arm`],
        leg = joints[`${side}Leg`];
      const wrist = world(new Vector3(...arm.end)),
        ankle = world(new Vector3(...leg.end));
      assert.ok(
        wrist.distanceTo(p.hands[i]) < 1e-8,
        `unreachable palm ${frame}`,
      );
      assert.ok(
        ankle.distanceTo(p.ankles[i]) < 1e-8,
        `unreachable ankle ${frame}`,
      );
      const handQ = p.rotation
        .clone()
        .multiply(new Quaternion(...p.handRotations[side]));
      let palmGap = Infinity;
      for (const v of fins) {
        const q = v
          .clone()
          .multiplyScalar(p.scale)
          .applyQuaternion(handQ)
          .add(wrist);
        clear(q, "palm");
        palmGap = Math.min(palmGap, q.y - 0.7685);
      }
      assert.ok(Math.abs(palmGap) < 1e-7, `palm loses table ${frame}`);
      assert.ok(
        wrist.distanceTo(poses[0].hands[i]) < 0.001,
        `hand slides ${frame}`,
      );
      const footQ = p.rotation
        .clone()
        .multiply(new Quaternion(...p.footRotations[side]))
        .multiply(new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0)));
      for (const v of plushFootPoints(p.scale, 0)) {
        const q = v.applyQuaternion(footQ).add(ankle);
        clear(q, "foot");
        assert.ok(q.y > 0.08, `dangling foot scrapes floor ${frame}`);
      }
      for (const limb of [arm, leg]) {
        const geo = plushLimbGeometry(
            limb.root,
            limb.joint,
            limb.end,
            limb === arm ? 0.255 : 0.29,
          ),
          pos = geo.attributes.position;
        for (let n = 0; n < pos.count; n++)
          clear(
            world(new Vector3().fromBufferAttribute(pos, n)),
            limb === arm ? "arm" : "leg",
          );
        geo.dispose();
      }
    }
  }
});
