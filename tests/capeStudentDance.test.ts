import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Matrix4, PerspectiveCamera, Vector3 } from "three";
import {
  createCapeStudentRig,
  poseCapeStudent,
} from "../src/characters/capeStudentRig.ts";
import { courtyardDrumPose } from "../src/characters/courtyardDrum.ts";
import { schoolDrumLayout } from "../src/neighborhood/schoolDrumLayout.ts";
import { SCHOOL_DRUM_HITS } from "../src/schoolDrumBeats.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
import { face, cells, separated } from "./helpers/triangleClearance.ts";

test("rendered leg and skirt triangles stay separated throughout the dance, including between output frames", () => {
  const rig = createCapeStudentRig(),
    g = rig.mesh.geometry,
    index = g.index!,
    skin = g.attributes.skinIndex;
  const cloth: number[][] = [],
    legs: number[][] = [];
  for (const group of g.groups) {
    const color = rig.mesh.material[group.materialIndex!].color.getHexString();
    const skirtGroup =
      ["793047", "eee5d8"].includes(color) &&
      Array.from({ length: group.count }, (_, i) =>
        index.getX(group.start + i),
      ).every(
        (id) => skin.getX(id) === 0 && g.attributes.position.getY(id) < 0.61,
      );
    for (let i = group.start; i < group.start + group.count; i += 3) {
      const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      if (skirtGroup) cloth.push(ids);
      if (
        ids.every((id) =>
          /^(left|right)(Thigh|Calf|Foot)$/.test(
            rig.skeleton.bones[skin.getX(id)].name,
          ),
        )
      )
        legs.push(ids);
    }
  }
  assert.ok(cloth.length > 500 && legs.length > 500);
  const used = [...new Set([...cloth, ...legs].flat())],
    margin = 0.001;
  try {
    for (let frame = 0; frame <= 480; frame++) {
      const t = frame / 120,
        pose = courtyardDrumPose(t);
      poseCapeStudent(rig, {
        seconds: t,
        hands: pose.hands,
        dance: pose.dance,
      });
      const vertices = new Map(
        used.map((i) => [i, rig.mesh.getVertexPosition(i, new Vector3())]),
      );
      const garment = cloth.map((ids) =>
        face(
          ids.map((i) => vertices.get(i)!),
          "skirt",
        ),
      );
      const grid = new Map<string, number[]>();
      for (const [i, p] of garment.entries())
        for (const key of cells(p.box.clone().expandByScalar(margin))) {
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key)!.push(i);
        }
      for (const ids of legs) {
        const leg = face(
          ids.map((i) => vertices.get(i)!),
          "leg",
        );
        const candidates = new Set(
          cells(leg.box).flatMap((key) => grid.get(key) ?? []),
        );
        for (const i of candidates) {
          const c = garment[i];
          if (!c.box.clone().expandByScalar(margin).intersectsBox(leg.box))
            continue;
          assert.ok(
            separated(leg, c, margin),
            `leg/skirt contact at t=${t}, leg ${ids}, skirt ${cloth[i]}`,
          );
        }
      }
    }
  } finally {
    rig.dispose();
  }
});

test("the head visibly leans on alternate booms in the final portrait camera", () => {
  const data = JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  );
  const rig = createCapeStudentRig(),
    camera = new PerspectiveCamera(54, 1080 / 1920, 0.025, 3000);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  try {
    const lean = SCHOOL_DRUM_HITS.map((t) => {
      const pose = courtyardDrumPose(t),
        layout = schoolDrumLayout(data, t);
      poseCapeStudent(rig, {
        seconds: t,
        hands: pose.hands,
        dance: pose.dance,
      });
      const world = new Matrix4()
        .makeRotationY(layout.yaw)
        .setPosition(layout.position);
      const head = world.clone().multiply(rig.bones.head.matrixWorld);
      camera.fov = layout.fov;
      camera.updateProjectionMatrix();
      camera.position.copy(layout.eye);
      camera.lookAt(layout.target);
      camera.updateMatrixWorld();
      const a = new Vector3(0, 0, 0).applyMatrix4(head).project(camera);
      const b = new Vector3(0, 0.25, 0).applyMatrix4(head).project(camera);
      return Math.atan2((b.x - a.x) * 1080, (b.y - a.y) * 1920);
    });
    lean.forEach((v, i) => {
      assert.ok(Math.abs(v) > 0.24, `head stayed upright at boom ${i}: ${v}`);
      if (i) assert.ok(v * lean[i - 1] < 0, "head lean must alternate");
    });
    console.log(
      "Screen head lean degrees:",
      lean.map((v) => ((v * 180) / Math.PI).toFixed(2)).join(", "),
    );
  } finally {
    rig.dispose();
  }
});

test("the drummer head keeps rocking between impacts instead of remaining upright", () => {
  const rig = createCapeStudentRig();
  try {
    let movingFrames = 0;
    for (let f = 1; f < 120; f++) {
      const p = courtyardDrumPose(f / 30);
      poseCapeStudent(rig, { seconds: f / 30, hands: p.hands, dance: p.dance });
      const up = new Vector3(0, 1, 0).transformDirection(
        rig.bones.head.matrixWorld,
      );
      if (up.angleTo(new Vector3(0, 1, 0)) > 0.12) movingFrames++;
    }
    assert.ok(
      movingFrames > 100,
      `head substantially inclined in only ${movingFrames} frames`,
    );
  } finally {
    rig.dispose();
  }
});
