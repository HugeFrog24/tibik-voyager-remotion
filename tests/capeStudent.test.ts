import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Triangle, Vector3 } from "three";
import ts from "typescript";
import {
  CAPE_STUDENT,
  createCapeStudentRig,
  poseCapeStudent,
} from "../src/characters/capeStudentRig.ts";
import {
  CLASSROOM_CAPE_STUDENT as seat,
  CAPE_STUDENT_HAND_RESTS,
} from "../src/neighborhood/classroomCapeStudentLayout.ts";
import {
  classroomDesks,
  classroomRegistration,
  classroomWorldPoint,
} from "../src/neighborhood/classroomLayout.ts";
import { classroomPovLayout } from "../src/neighborhood/classroomPovLayout.ts";
import { classroomStationery } from "../src/neighborhood/classroomStationeryLayout.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const room = classroomRegistration(data),
  desk = classroomDesks(room).find((d) => d.id === seat.deskId)!;
const inDesk = (v: Vector3) =>
  new Vector3(seat.seatOffset - v.z, v.y, seat.seatSide + v.x);
const inWorld = (v: Vector3) =>
  classroomWorldPoint(room, [
    desk.x + Math.cos(desk.yaw) * v.x + Math.sin(desk.yaw) * v.z,
    v.y,
    desk.z - Math.sin(desk.yaw) * v.x + Math.cos(desk.yaw) * v.z,
  ]);

test("the shared cape student has normalized skinning, articulated limbs and head-attached hair", () => {
  const r = createCapeStudentRig();
  try {
    assert.ok(r.mesh.isSkinnedMesh);
    assert.equal(r.skeleton.bones.length, 18);
    assert.equal(r.bones.hairAnchor.parent, r.bones.head);
    assert.equal(r.hair.root.parent, r.bones.hairAnchor);
    assert.ok(r.hair.root.getObjectByName("Hair cap attached to head"));
    const weights = r.mesh.geometry.getAttribute("skinWeight"),
      indices = r.mesh.geometry.getAttribute("skinIndex");
    for (let i = 0; i < weights.count; i++) {
      assert.ok(
        Math.abs(
          weights.getX(i) +
            weights.getY(i) +
            weights.getZ(i) +
            weights.getW(i) -
            1,
        ) < 1e-6,
      );
      for (const index of [
        indices.getX(i),
        indices.getY(i),
        indices.getZ(i),
        indices.getW(i),
      ])
        assert.ok(index >= 0 && index < 18);
    }
    assert.equal(r.mesh.geometry.morphAttributes.position!.length, 4);
    for (const side of ["left", "right"])
      assert.equal(r.bones[`${side}Hand`].parent, r.bones[`${side}Forearm`]);
    poseCapeStudent(r, {});
    assert.ok(Math.abs(r.mesh.boundingBox!.min.y) < 1e-6);
    const standing = r.bones.leftFoot.getWorldPosition(new Vector3());
    poseCapeStudent(r, { seated: true });
    assert.ok(
      r.bones.leftFoot.getWorldPosition(new Vector3()).distanceTo(standing) >
        0.25,
    );
    assert.ok(r.mesh.boundingBox!.min.y > 0.19);
    assert.equal(r.mesh.morphTargetInfluences![0], 1);
  } finally {
    r.dispose();
  }
});

test("seated skinned triangles clear the tabletop, underframe, shelf and chair back at breathing extremes", () => {
  const r = createCapeStudentRig();
  // Shrink physical solids by 0.3mm to distinguish support contact from penetration.
  const box = (c: number[], s: number[]) =>
    new Box3(
      new Vector3(...c.map((v, k) => v - s[k] / 2 + 0.0003)),
      new Vector3(...c.map((v, k) => v + s[k] / 2 - 0.0003)),
    );
  const solids = [
    box([0, 0.745, 0], [0.68, 0.038, 1.04]),
    box([0.01, 0.69, 0], [0.61, 0.05, 0.98]),
    box([-0.03, 0.565, 0], [0.56, 0.022, 0.92]),
    box([-0.305, 0.605, 0], [0.024, 0.08, 0.92]),
    box([seat.seatOffset + 0.205, 0.692, seat.seatSide], [0.025, 0.275, 0.393]),
    box([seat.seatOffset, 0.438, seat.seatSide], [0.38, 0.028, 0.405]),
  ];
  try {
    const count = r.mesh.geometry.getAttribute("position").count,
      index = r.mesh.geometry.index!;
    for (const seconds of [0, 1.05, 2.1, 4.2, 8.9667]) {
      poseCapeStudent(r, {
        seated: true,
        seconds,
        seatHeight: seat.seatTop,
        breathStrength: 4.5,
      });
      const vertices = Array.from({ length: count }, (_, i) =>
        inDesk(r.mesh.getVertexPosition(i, new Vector3())),
      );
      for (let i = 0; i < index.count; i += 3) {
        const triangle = new Triangle(
          vertices[index.getX(i)],
          vertices[index.getX(i + 1)],
          vertices[index.getX(i + 2)],
        );
        for (const [j, solid] of solids.entries())
          assert.ok(
            !solid.intersectsTriangle(triangle),
            `t=${seconds}, triangle=${i / 3}, solid=${j}`,
          );
      }
    }
  } finally {
    r.dispose();
  }
});

test("seated palms and cuffs rest at desktop level, with stationary contact limbs", () => {
  const r = createCapeStudentRig();
  try {
    const palms = r.mesh.geometry.groups
      .filter(
        (g) =>
          r.mesh.material[g.materialIndex!].color.getHexString() === "343943",
      )
      .slice(0, 1);
    assert.ok(palms.length);
    let first: string | undefined;
    for (let f = 0; f < 270; f++) {
      poseCapeStudent(r, { seated: true, seconds: f / 30 });
      const hands = [r.bones.leftHand, r.bones.rightHand].map((b) =>
        b.getWorldPosition(new Vector3()),
      );
      for (const p of hands)
        assert.ok(
          Math.abs(p.y - CAPE_STUDENT.palmRadius - CAPE_STUDENT.desktop) < 1e-8,
        );
      const snapshot = JSON.stringify(hands.map((v) => v.toArray()));
      if (first) assert.equal(snapshot, first);
      else first = snapshot;
    }
  } finally {
    r.dispose();
  }
});

test("rig posing and animated bounds are deterministic after arbitrary standing, seated and wave seeks", () => {
  const r = createCapeStudentRig();
  const snapshot = () => {
    poseCapeStudent(r, { seated: true, seconds: 2.1 });
    return JSON.stringify([
      Array.from(r.skeleton.boneMatrices!),
      r.mesh.morphTargetInfluences,
      r.mesh.boundingBox!.min.toArray(),
      r.mesh.boundingBox!.max.toArray(),
    ]);
  };
  try {
    const a = snapshot();
    for (const seconds of [12, 0, 9, 3])
      poseCapeStudent(r, { seated: false, wave: true, seconds });
    assert.equal(snapshot(), a);
    const skin = r.mesh.geometry.getAttribute("skinWeight");
    assert.ok(skin.count > 5000);
  } finally {
    r.dispose();
  }
});

test("the front-right desk remains P1, with one pencil case and packed stationery outside both hands", () => {
  assert.equal(desk.id, "P1");
  const items = classroomStationery(desk);
  assert.equal(items.filter((p) => p.kind === "case").length, 1);
  for (const p of items) {
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(
      ([x, z]) =>
        new Vector3(
          p.x +
            (Math.cos(p.yaw) * x * p.length) / 2 +
            (Math.sin(p.yaw) * z * p.width) / 2,
          0,
          p.z -
            (Math.sin(p.yaw) * x * p.length) / 2 +
            (Math.cos(p.yaw) * z * p.width) / 2,
        ),
    );
    for (const hand of CAPE_STUDENT_HAND_RESTS) {
      const box = new Box3(
        new Vector3(hand.x - hand.length / 2, -0.01, hand.z - hand.width / 2),
        new Vector3(hand.x + hand.length / 2, 0.01, hand.z + hand.width / 2),
      );
      assert.ok(
        !box.intersectsTriangle(
          new Triangle(corners[0], corners[1], corners[2]),
        ) &&
          !box.intersectsTriangle(
            new Triangle(corners[0], corners[2], corners[3]),
          ),
        p.kind,
      );
    }
  }
  // The head is on the operator's right throughout the existing POV pan.
  const center = inWorld(inDesk(new Vector3(0, 1.05, 0)));
  for (const seconds of [0, 4.5, 8.9667]) {
    const p = classroomPovLayout(data, seconds);
    const direction = p.target.clone().sub(p.eye).normalize(),
      right = new Vector3().crossVectors(direction, new Vector3(0, 1, 0));
    assert.ok(center.clone().sub(p.eye).dot(right) > 1);
  }
});

test("both main part timelines disable every shot's attribution while standalone inspection defaults retain it", () => {
  for (const [file, name, count] of [
    ["src/neighborhood/SchoolMovieTimeline.tsx", "SchoolMovieTimeline", 5],
    [
      "src/neighborhood/SchoolAfternoonTimeline.tsx",
      "SchoolAfternoonTimeline",
      10,
    ],
  ] as const) {
    const source = ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    let shots = 0;
    const visit = (node: ts.Node) => {
      if (
        ts.isVariableDeclaration(node) &&
        node.name.getText(source) === name
      ) {
        const inspect = (n: ts.Node) => {
          if (
            ts.isJsxSelfClosingElement(n) &&
            /Shot$/.test(n.tagName.getText(source))
          ) {
            shots++;
            const prop = n.attributes.properties.find(
              (p) =>
                ts.isJsxAttribute(p) &&
                p.name.getText(source) === "showAttribution",
            ) as ts.JsxAttribute;
            assert.ok(
              prop?.initializer &&
                ts.isJsxExpression(prop.initializer) &&
                prop.initializer.expression?.kind ===
                  ts.SyntaxKind.FalseKeyword,
            );
          }
          ts.forEachChild(n, inspect);
        };
        ts.forEachChild(node, inspect);
      } else ts.forEachChild(node, visit);
    };
    visit(source);
    assert.equal(shots, count);
  }
  const root = readFileSync("src/Root.tsx", "utf8");
  for (const id of [
    "HalleSchoolClassroomPOVShot",
    "HalleSchoolAulaShot",
    "HalleSchoolGymShot",
  ]) {
    const node = root.slice(root.indexOf(`id="${id}"`)).split("/>")[0];
    assert.match(node, /showAttribution:\s*true/);
  }
});
