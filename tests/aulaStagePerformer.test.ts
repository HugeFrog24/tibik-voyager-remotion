import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { Vector3, Raycaster, Quaternion } from "three";
import {
  createCapeStudentRig,
  poseCapeStudent,
} from "../src/characters/capeStudentRig.ts";
import {
  aulaRegistration,
  AULA,
  aulaStageCenter,
} from "../src/neighborhood/aulaLayout.ts";
import { aulaStagePerformerPose } from "../src/neighborhood/aulaStagePerformerLayout.ts";
import { aulaStageBeams } from "../src/neighborhood/aulaStageLightingLayout.ts";
import { stageBeamOcclusion } from "../src/neighborhood/stageBeamOcclusion.ts";
const data = JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  ),
  room = aulaRegistration(data);
test("stage briefing steps keep planted shoes fixed, knees forward, microphone gripped and body inside the raised deck", () => {
  const rig = createCapeStudentRig(),
    anchors = new Map<string, Vector3>();
  let planted = 0,
    air = 0,
    minX = Infinity,
    maxX = -Infinity;
  try {
    for (let frame = 0; frame <= 720; frame++) {
      const seconds = frame / 60,
        p = aulaStagePerformerPose(room, seconds);
      rig.mesh.position.copy(p.position);
      rig.mesh.rotation.y = p.yaw;
      rig.mesh.scale.setScalar(p.scale);
      poseCapeStudent(rig, {
        seconds,
        feet: p.feet,
        hands: p.hands,
        dance: p.dance,
        headYaw: p.headYaw,
      });
      minX = Math.min(minX, p.position.x);
      maxX = Math.max(maxX, p.position.x);
      assert.ok(
        p.position.z > AULA.stageFront + 0.8 &&
          p.position.z < room.length - 0.6,
      );
      assert.ok(
        Math.abs(p.position.x - aulaStageCenter(room)) <
          AULA.stageWidth / 2 - 0.8,
      );
      assert.ok(
        p.plants.left.planted || p.plants.right.planted,
        "no supporting foot",
      );
      for (const side of ["left", "right"] as const) {
        const ankle = rig.bones[`${side}Foot`].getWorldPosition(new Vector3()),
          knee = rig.mesh.worldToLocal(
            rig.bones[`${side}Calf`].getWorldPosition(new Vector3()),
          ),
          hip = rig.mesh.worldToLocal(
            rig.bones[`${side}Thigh`].getWorldPosition(new Vector3()),
          ),
          localAnkle = rig.mesh.worldToLocal(ankle.clone());
        assert.ok(
          ankle.distanceTo(p.plants[side].anchor) < 1e-8,
          "foot IK missed anchor",
        );
        assert.ok(
          knee.clone().sub(hip).cross(localAnkle.clone().sub(knee)).x > 0,
          "backward knee",
        );
        assert.ok(
          Math.abs(knee.distanceTo(hip) - 0.25) < 1e-9 &&
            Math.abs(localAnkle.distanceTo(knee) - 0.23) < 1e-9,
        );
        if (p.plants[side].planted) {
          planted++;
          const key = `${side}:${p.plants[side].id}`;
          if (anchors.has(key))
            assert.ok(
              ankle.distanceTo(anchors.get(key)!) < 1e-8,
              "shoe slides",
            );
          else anchors.set(key, ankle.clone());
        } else air++;
        assert.ok(ankle.y >= AULA.stageRise + 0.01 + 0.07 * p.scale - 1e-9);
      }
      const glove = new Vector3(0, -0.035, 0).applyMatrix4(
          rig.bones.rightHand.matrixWorld,
        ),
        grip = p.microphone.position.clone().applyMatrix4(rig.mesh.matrixWorld);
      assert.ok(glove.distanceTo(grip) < 1e-8, "microphone lost glove");
      const g = rig.mesh.geometry,
        skin = g.attributes.skinIndex;
      for (let i = 0; i < skin.count; i++)
        if (/Foot$/.test(rig.skeleton.bones[skin.getX(i)].name))
          assert.ok(
            rig.mesh
              .getVertexPosition(i, new Vector3())
              .applyMatrix4(rig.mesh.matrixWorld).y >
              AULA.stageRise + 0.008 + 0.0019,
            "shoe penetrates the actual raised parquet surface",
          );
    }
  } finally {
    rig.dispose();
  }
  assert.ok(
    maxX - minX > 0.71 && anchors.size > 25 && planted > 800 && air > 400,
  );
});
test("the tracking spotlight ray intersects the actual posed student before reaching the stage floor", () => {
  const rig = createCapeStudentRig();
  let hits = 0;
  try {
    for (let f = 0; f <= 360; f++) {
      const seconds = f / 30,
        p = aulaStagePerformerPose(room, seconds);
      rig.mesh.position.copy(p.position);
      rig.mesh.rotation.y = p.yaw;
      rig.mesh.scale.setScalar(p.scale);
      poseCapeStudent(rig, {
        seconds,
        feet: p.feet,
        hands: p.hands,
        dance: p.dance,
        headYaw: p.headYaw,
      });
      const beam = aulaStageBeams(room, seconds)[1],
        distance = stageBeamOcclusion(beam, rig.mesh);
      if (distance < beam.length - 0.1) hits++;
      assert.ok(distance > 0.5 && distance <= beam.length);
    }
  } finally {
    rig.dispose();
  }
  assert.ok(
    hits > 350,
    `tracking ray missed performer in ${361 - hits} frames`,
  );
});

test("the microphone grille aims into the actual posed face instead of vertically or out toward the audience", () => {
  const rig = createCapeStudentRig();
  try {
    for (let frame = 0; frame <= 720; frame++) {
      const seconds = frame / 60,
        p = aulaStagePerformerPose(room, seconds);
      rig.mesh.position.copy(p.position);
      rig.mesh.rotation.y = p.yaw;
      rig.mesh.scale.setScalar(p.scale);
      poseCapeStudent(rig, {
        seconds,
        feet: p.feet,
        hands: p.hands,
        dance: p.dance,
        headYaw: p.headYaw,
      });
      const localAxis = new Vector3(0, 1, 0).applyQuaternion(
          p.microphone.rotation,
        ),
        ball = p.microphone.position
          .clone()
          .addScaledVector(localAxis, 0.135)
          .applyMatrix4(rig.mesh.matrixWorld),
        axis = localAxis.transformDirection(rig.mesh.matrixWorld),
        mouth = new Vector3(0, -0.06, 0.13).applyMatrix4(
          rig.bones.head.matrixWorld,
        ),
        faceForward = new Vector3(0, 0, 1).applyQuaternion(
          rig.bones.head.getWorldQuaternion(new Quaternion()),
        );
      assert.ok(
        axis.dot(mouth.clone().sub(ball).normalize()) > 0.99,
        "ball points away from mouth",
      );
      assert.ok(Math.abs(axis.y) < 0.76, "microphone is held straight upward");
      assert.ok(
        axis.dot(faceForward) < -0.4,
        "microphone points out into the audience",
      );
      const hit = new Raycaster(ball, axis, 0, 0.5).intersectObject(
        rig.mesh,
        true,
      )[0];
      assert.ok(
        hit && hit.distance > 0.03 * p.scale + 0.012,
        "grille intersects face or misses face",
      );
      assert.equal(
        rig.mesh.material[hit.face!.materialIndex].color.getHexString(),
        "252c3c",
        "microphone ray does not reach the face",
      );
    }
  } finally {
    rig.dispose();
  }
});
