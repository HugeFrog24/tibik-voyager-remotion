import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import {
  createCapeStudentRig,
  poseCapeStudent,
} from "../src/characters/capeStudentRig.ts";
import {
  courtyardDrumPose,
  COURTYARD_DRUM as drum,
  courtyardDrumRadius,
  courtyardDrumHeadGeometry,
} from "../src/characters/courtyardDrum.ts";
import { schoolDrumLayout } from "../src/neighborhood/schoolDrumLayout.ts";
import {
  SCHOOL_DRUM_HITS,
  SCHOOL_DRUM_SOUND,
  schoolDrumDance,
  schoolDrumVolume,
} from "../src/schoolDrumBeats.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import {
  westPavingZones,
  pointInGroundPolygon,
} from "../src/neighborhood/schoolWestGroundsLayout.ts";
import {
  FAN_BENCH,
  fanBenchLayout,
} from "../src/neighborhood/fanBenchLayout.ts";
import {
  westPanels,
  westPanelPoint,
  aulaTerraceLayout,
  AULA_TERRACE_FLOOR,
} from "../src/neighborhood/schoolWestLayout.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
import {
  schoolFilmShot,
  schoolShotTime,
  schoolFilmBellEvents,
} from "../src/neighborhood/schoolFilmSchedule.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);

test("the standing white underskirt overlaps the burgundy hem instead of floating below it", () => {
  const rig = createCapeStudentRig();
  try {
    poseCapeStudent(rig, {});
    const g = rig.mesh.geometry,
      index = g.index!,
      skin = g.attributes.skinIndex;
    const white: number[] = [],
      robe: number[] = [];
    for (const group of g.groups) {
      const color =
        rig.mesh.material[group.materialIndex!].color.getHexString();
      for (let i = group.start; i < group.start + group.count; i++) {
        const n = index.getX(i),
          p = rig.mesh.getVertexPosition(n, new Vector3());
        if (skin.getX(n) !== 0 || p.y > 0.4) continue;
        if (color === "eee5d8") white.push(p.y);
        if (color === "793047") robe.push(p.y);
      }
    }
    assert.ok(white.length && robe.length);
    assert.ok(
      Math.max(...white) > Math.min(...robe) + 0.006,
      "underskirt must tuck inside the robe",
    );
    assert.ok(
      Math.min(...white) > Math.min(...robe) - 0.025,
      "white trim hangs too far below the robe",
    );
  } finally {
    rig.dispose();
  }
});
const localToDrum = (p: Vector3, pose: ReturnType<typeof courtyardDrumPose>) =>
  p
    .sub(pose.carryPosition)
    .applyQuaternion(pose.carryRotation.clone().invert());

test("the actual striking glove touches the drumhead on every boom; support palm and planted feet never drift", () => {
  const headGeometry = courtyardDrumHeadGeometry();
  headGeometry.computeBoundingBox();
  const headOffset = drum.length / 2 + headGeometry.boundingBox!.max.y;
  headGeometry.dispose();
  assert.ok(
    Math.abs(courtyardDrumRadius(0) - 0.07975) < 1e-12,
    "keep the narrower hourglass waist",
  );
  assert.equal(courtyardDrumRadius(drum.length / 2), drum.radius);
  assert.equal(courtyardDrumRadius(-drum.length / 2), drum.radius);
  assert.equal(drum.length, 0.56);
  assert.equal(drum.radius, 0.145);
  for (const side of [-1, 1])
    for (let i = 0; i <= 100; i++) {
      const u = i / 100;
      assert.ok(
        Math.abs(
          courtyardDrumRadius(side * drum.length * 0.5 * u) -
            (courtyardDrumRadius(0) * (1 - u) + drum.radius * u),
        ) < 1e-12,
        "drum side has become curved again",
      );
    }
  const rig = createCapeStudentRig(),
    g = rig.mesh.geometry,
    skin = g.attributes.skinIndex;
  const handIds = rig.skeleton.bones.indexOf(rig.bones.rightHand);
  const ids = Array.from({ length: skin.count }, (_, i) => i).filter(
    (i) => skin.getX(i) === handIds,
  );
  try {
    for (let frame = 0; frame < 480; frame++) {
      const t = frame / 120,
        pose = courtyardDrumPose(t);
      poseCapeStudent(rig, {
        seconds: t,
        hands: pose.hands,
        dance: pose.dance,
      });
      for (const side of ["left", "right"] as const) {
        const actual = new Vector3(0, -0.035, 0).applyMatrix4(
          rig.bones[`${side}Hand`].matrixWorld,
        );
        assert.ok(
          actual.distanceTo(new Vector3(...pose.hands[side]!.center)) < 1e-10,
          "unreachable hand",
        );
      }
      const shoulderPoint = rig.bones.leftUpperArm.getWorldPosition(
          new Vector3(),
        ),
        elbowPoint = rig.bones.leftForearm.getWorldPosition(new Vector3()),
        wristPoint = rig.bones.leftHand.getWorldPosition(new Vector3());
      assert.ok(
        Math.abs(shoulderPoint.distanceTo(elbowPoint) - 0.2) < 1e-10,
        "upper arm stretched by clamp",
      );
      assert.ok(
        Math.abs(elbowPoint.distanceTo(wristPoint) - 0.19) < 1e-10,
        "forearm stretched by clamp",
      );
      const elbow = localToDrum(
        rig.bones.leftForearm.getWorldPosition(new Vector3()),
        pose,
      ).sub(drum.center);
      const along = elbow.dot(drum.axis),
        radius = elbow.clone().addScaledVector(drum.axis, -along).length();
      const band =
        (courtyardDrumRadius(-0.1525) + courtyardDrumRadius(-0.1275)) / 2 +
        0.006;
      assert.ok(
        Math.abs(along + 0.14) < 1e-8,
        "clamp at the lower band under the upper arm",
      );
      assert.ok(
        Math.abs(radius - band - 0.038) < 0.001,
        "inner elbow sleeve must touch, rather than hovering away from the barrel",
      );
      assert.ok(
        rig.bones.leftForearm.getWorldPosition(new Vector3()).y <
          rig.bones.leftUpperArm.getWorldPosition(new Vector3()).y,
        "keep the hugging elbow below the shoulder",
      );
      const supportPalm = localToDrum(
        new Vector3(0, -0.035, 0).applyMatrix4(rig.bones.leftHand.matrixWorld),
        pose,
      );
      assert.ok(
        supportPalm.distanceTo(pose.cradle) < 1e-10,
        "support palm must stay attached to the carried drum",
      );
      let headGap = Infinity;
      for (const id of ids) {
        const p = localToDrum(
          rig.mesh.getVertexPosition(id, new Vector3()),
          pose,
        ).sub(drum.center.clone().addScaledVector(drum.axis, headOffset));
        headGap = Math.min(headGap, p.dot(drum.axis));
      }
      assert.ok(headGap >= -1e-7, `glove inside drumhead ${frame}`);
      if (SCHOOL_DRUM_HITS.some((hit) => Math.abs(hit - t) < 1e-8))
        assert.ok(headGap < 0.0001, `missed hit ${frame}`);
      for (const [side, s] of [
        ["left", -1],
        ["right", 1],
      ] as const) {
        const foot = rig.bones[`${side}Foot`].getWorldPosition(new Vector3());
        assert.ok(
          foot.distanceTo(new Vector3(s * 0.085, 0.07, 0)) < 1e-10,
          `foot sliding ${frame}`,
        );
      }
      // Test deformed/skinned vertices, including sleeves, robe and cape, against the barrel.
      for (let i = 0; i < skin.count; i++) {
        const p = localToDrum(
            rig.mesh.getVertexPosition(i, new Vector3()),
            pose,
          ).sub(drum.center),
          along = p.dot(drum.axis);
        if (Math.abs(along) >= drum.length / 2 - 0.014) continue;
        const radius = p.addScaledVector(drum.axis, -along).length();
        for (const band of [-0.14, 0, 0.14]) {
          if (Math.abs(along - band) >= 0.0125) continue;
          const u = (along - band + 0.0125) / 0.025;
          const bandRadius =
            courtyardDrumRadius(band - 0.0125) * (1 - u) +
            courtyardDrumRadius(band + 0.0125) * u +
            0.006;
          assert.ok(
            radius >= bandRadius - 0.0001,
            `body clips gold band ${frame}/${rig.skeleton.bones[skin.getX(i)].name}: ${radius - bandRadius} m at ${along}`,
          );
        }
        assert.ok(
          radius >= courtyardDrumRadius(along) - 0.001,
          `body clips drum ${frame}/${rig.skeleton.bones[skin.getX(i)].name}`,
        );
      }
    }
  } finally {
    rig.dispose();
  }
});

test("each between-beat wind-up lifts the striking hand outward above its shoulder without stretching the arm", () => {
  const rig = createCapeStudentRig();
  try {
    for (let i = 0; i < SCHOOL_DRUM_HITS.length - 1; i++) {
      const t = (SCHOOL_DRUM_HITS[i] + 0.055 + SCHOOL_DRUM_HITS[i + 1]) / 2,
        pose = courtyardDrumPose(t);
      poseCapeStudent(rig, {
        seconds: t,
        hands: pose.hands,
        dance: pose.dance,
      });
      const shoulder = rig.bones.rightUpperArm.getWorldPosition(new Vector3()),
        elbow = rig.bones.rightForearm.getWorldPosition(new Vector3()),
        wrist = rig.bones.rightHand.getWorldPosition(new Vector3());
      const delta = new Vector3(...pose.hands.right!.center)
        .sub(shoulder)
        .applyQuaternion(pose.carryRotation.clone().invert());
      assert.ok(
        delta.y > 0.15 && delta.x > 0.15,
        `small wind-up ${i}: ${delta.toArray()}`,
      );
      assert.ok(
        Math.abs(shoulder.distanceTo(elbow) - 0.2) < 1e-10 &&
          Math.abs(elbow.distanceTo(wrist) - 0.19) < 1e-10,
      );
    }
  } finally {
    rig.dispose();
  }
});

test("hip sway and head accents retain the same six impacts alongside variable knee dips, and posing can seek backwards", () => {
  for (const [i, t] of SCHOOL_DRUM_HITS.entries()) {
    const p = courtyardDrumPose(t),
      d = schoolDrumDance(t);
    assert.ok(p.lift < 1e-10);
    assert.ok(d.headNod > 0.299 && d.headNod < 0.301);
    assert.ok(d.hipOffset[1] < -0.052 && d.hipOffset[1] > -0.11);
    assert.ok(Math.abs(d.hipOffset[0]) > 0.074);
    assert.ok(Math.abs(d.hipRoll) > 0.099);
    assert.ok(Math.abs(d.headTilt) > 0.179);
    assert.equal(Math.sign(d.hipOffset[0]), i % 2 ? -1 : 1);
    assert.ok(d.headNod > schoolDrumDance(t + 0.22).headNod);
  }
  const r = createCapeStudentRig();
  const snapshot = (t: number) => {
    const p = courtyardDrumPose(t);
    poseCapeStudent(r, { seconds: t, hands: p.hands, dance: p.dance });
    return r.skeleton.bones.flatMap((b) => b.matrixWorld.elements);
  };
  try {
    snapshot(SCHOOL_DRUM_HITS[0]);
    const firstHip = r.bones.pelvis.getWorldPosition(new Vector3());
    const accentedHead = r.bones.head.getWorldQuaternion(new Quaternion());
    snapshot(SCHOOL_DRUM_HITS[1]);
    const secondHip = r.bones.pelvis.getWorldPosition(new Vector3());
    assert.ok(
      Math.abs(firstHip.x - secondHip.x) > 0.149,
      "visible 15cm hip sway",
    );
    snapshot((SCHOOL_DRUM_HITS[0] + SCHOOL_DRUM_HITS[1]) / 2);
    assert.ok(
      firstHip.y < r.bones.pelvis.getWorldPosition(new Vector3()).y - 0.027,
    );
    assert.ok(
      accentedHead.angleTo(r.bones.head.getWorldQuaternion(new Quaternion())) >
        0.2,
      "the rendered head must visibly nod, including the neck contribution",
    );
    const before = snapshot(0.9333333333333);
    snapshot(3.9);
    snapshot(0);
    assert.deepEqual(snapshot(0.9333333333333), before);
  } finally {
    r.dispose();
  }
});

test("the north-facing sandbox camera includes the performer, distant right-hand Clawd, fan bench and Aula terrace", () => {
  const panel = westPanels(data).find((p) => p.source.profile === "aula")!,
    terrace = aulaTerraceLayout(panel, data),
    bench = fanBenchLayout(data);
  const c = new PerspectiveCamera(54, 1080 / 1920, 0.025, 3000);
  c.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  const screen = (p: Vector3) => {
    const v = p.clone().project(c);
    return { x: (1 + v.x) / 2, y: (1 - v.y) / 2, z: v.z };
  };
  const inside = (p: Vector3) => {
    const s = screen(p);
    assert.ok(
      s.x > safe.left &&
        s.x < safe.right &&
        s.y > safe.top &&
        s.y < safe.bottom &&
        s.z < 1,
      JSON.stringify(s),
    );
  };
  for (let f = 0; f < 120; f++) {
    const p = schoolDrumLayout(data, f / 30);
    c.fov = p.fov;
    c.updateProjectionMatrix();
    c.position.copy(p.eye);
    c.lookAt(p.target);
    c.updateMatrixWorld();
    assert.ok(
      p.eye.z > p.position.z + 1.4 &&
        p.target.clone().sub(p.eye).normalize().z < -0.6,
      "camera must face north from the sandbox",
    );
    assert.ok(
      westPavingZones().some((z) =>
        pointInGroundPolygon(p.position.x, p.position.z, z.polygon),
      ),
    );
    assert.ok(
      westPavingZones().some((z) =>
        pointInGroundPolygon(p.clawdPosition.x, p.clawdPosition.z, z.polygon),
      ),
    );
    for (const y of f < 30 ? [0, 1.4] : [0.65, 1.4])
      for (const x of [-0.4, 0.4])
        inside(p.position.clone().add(new Vector3(x, y, 0)));
    if (f < 30) {
      for (const x of [-0.55, 0.55])
        for (const y of [0, 0.82])
          inside(p.clawdPosition.clone().add(new Vector3(x, y, 0)));
      assert.ok(
        screen(p.clawdPosition).x > screen(p.position).x + 0.12,
        "Clawd should be on the right",
      );
      assert.ok(
        p.eye.distanceTo(p.clawdPosition) > p.eye.distanceTo(p.position) + 6,
      );
      inside(
        new Vector3(FAN_BENCH.center[0], bench.base + 1, FAN_BENCH.center[1]),
      );
      for (const box of terrace.boxes.filter(
        (b) => b.position[1] > AULA_TERRACE_FLOOR - 0.3,
      ))
        inside(westPanelPoint(panel, ...box.position));
    }
    assert.ok(p.clawdHop >= 0 && p.clawdHop <= (9.81 * 0.58 ** 2) / 8 + 1e-10);
    assert.ok(
      p.clawdPosition.y -
        terrainSurfaceHeight(data, p.clawdPosition.x, p.clawdPosition.z) >=
        0.003,
    );
  }
});

test("drum audio is onset-aligned, has safe levels and uses the same schedule in both exports", () => {
  const b = readFileSync(`public/${SCHOOL_DRUM_SOUND.file}`);
  let at = 12,
    fmt = 0,
    start = 0,
    size = 0;
  while (at < b.length) {
    const n = b.readUInt32LE(at + 4),
      id = b.toString("ascii", at, at + 4);
    if (id === "fmt ") fmt = at + 8;
    if (id === "data") {
      start = at + 8;
      size = n;
      break;
    }
    at += 8 + n + (n % 2);
  }
  const rate = b.readUInt32LE(fmt + 4),
    channels = b.readUInt16LE(fmt + 2);
  assert.equal(b.readUInt16LE(fmt + 14), 16);
  assert.ok(
    Math.abs(size / (rate * channels * 2) - SCHOOL_DRUM_SOUND.seconds) <
      1 / rate,
  );
  let onset = Infinity,
    peak = 0;
  for (let i = 0; i < size / 2; i++) {
    const value = Math.abs(b.readInt16LE(start + i * 2));
    peak = Math.max(peak, value / 32768);
    if (value > 100) onset = Math.min(onset, i / channels / rate);
  }
  assert.ok(onset < 0.006 && peak > 0.3 && peak < 0.95);
  assert.equal(schoolDrumVolume(0.4, 0.4), 0);
  assert.equal(schoolFilmShot("drum").at, 28);
  assert.equal(schoolFilmShot("drum").seconds, 4);
  assert.equal(
    schoolShotTime("drum", 0, 30).toISOString(),
    "2026-05-13T13:20:00.000Z",
  );
  assert.deepEqual(
    schoolFilmBellEvents(30, 990, 2).map((e) => e.frame),
    [420],
  );
});

test("the drum camera dollies in smoothly, with partial optical compensation and a visible subject scale increase", () => {
  const first = schoolDrumLayout(data, 0),
    last = schoolDrumLayout(data, 4),
    anchor = first.position.clone().add(new Vector3(0, 0.9, 0));
  const forward = first.target.clone().sub(first.eye).normalize(),
    depth = (p: typeof first) => anchor.clone().sub(p.eye).dot(forward);
  assert.ok(last.eye.distanceTo(first.eye) > 4.8);
  assert.ok(
    last.eye.distanceTo(last.position.clone().add(new Vector3(0, 1.05, 0))) <
      1.651,
  );
  assert.equal(first.eye.x, -25.7);
  assert.equal(first.eye.z, 38.6);
  assert.equal(first.fov, 54);
  const relativeScale =
    ((Math.tan((first.fov * Math.PI) / 360) /
      Math.tan((last.fov * Math.PI) / 360)) *
      depth(first)) /
    depth(last);
  assert.ok(relativeScale > 2.9);
  let previous = first;
  for (let f = 1; f <= 120; f++) {
    const p = schoolDrumLayout(data, f / 30);
    assert.ok(p.eye.distanceTo(previous.eye) < 0.085);
    assert.ok(p.fov >= previous.fov && p.fov - previous.fov < 0.4);
    assert.ok(p.eye.y - terrainSurfaceHeight(data, p.eye.x, p.eye.z) > 0.95);
    assert.ok(p.eye.distanceTo(anchor) > 1.5);
    assert.ok(p.target.clone().sub(p.eye).normalize().dot(forward) > 0.95);
    previous = p;
  }
  assert.deepEqual(schoolDrumLayout(data, 5), last);
  schoolDrumLayout(data, 3.8);
  assert.deepEqual(schoolDrumLayout(data, 0), first);
});
