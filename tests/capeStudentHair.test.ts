import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Mesh, Triangle, Vector3 } from "three";
import {
  CAPE_STUDENT,
  createCapeStudentRig,
  poseCapeStudent,
} from "../src/characters/capeStudentRig.ts";
import { readFileSync } from "node:fs";
import { classroomCapeStudentHeadYaw } from "../src/neighborhood/classroomCapeStudentLayout.ts";
import { courtyardDrumPose } from "../src/characters/courtyardDrum.ts";
import {
  classroomRegistration,
  classroomDesks,
  classroomBoardZ,
} from "../src/neighborhood/classroomLayout.ts";
const room = classroomRegistration(
  JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  ),
);
const heading = classroomCapeStudentHeadYaw(
  classroomDesks(room).find((d) => d.id === "P1")!,
  [0.8, classroomBoardZ(room) + 0.42],
);

type Face = { points: Vector3[]; box: Box3; name: string };
const face = (points: Vector3[], name: string): Face => ({
  points,
  box: new Box3().setFromPoints(points),
  name,
});
const size = 0.025;
const cells = (box: Box3) => {
  const keys: string[] = [];
  for (
    let x = Math.floor(box.min.x / size);
    x <= Math.floor(box.max.x / size);
    x++
  )
    for (
      let y = Math.floor(box.min.y / size);
      y <= Math.floor(box.max.y / size);
      y++
    )
      for (
        let z = Math.floor(box.min.z / size);
        z <= Math.floor(box.max.z / size);
        z++
      )
        keys.push(`${x}/${y}/${z}`);
  return keys;
};
// SAT: face normals, all edge cross products, plus in-plane axes for coplanar
// faces. Projecting on normalized axes also permits a conservative 1mm reserve.
const separated = (a: Face, b: Face, margin: number) => {
  const edges = (p: Vector3[]) => [
    p[1].clone().sub(p[0]),
    p[2].clone().sub(p[1]),
    p[0].clone().sub(p[2]),
  ];
  const ae = edges(a.points),
    be = edges(b.points),
    an = new Vector3().crossVectors(ae[0], ae[1]),
    bn = new Vector3().crossVectors(be[0], be[1]);
  const axes = [
    an,
    bn,
    ...ae.flatMap((e) => be.map((f) => new Vector3().crossVectors(e, f))),
    ...ae.map((e) => new Vector3().crossVectors(an, e)),
    ...be.map((e) => new Vector3().crossVectors(bn, e)),
  ];
  for (const axis of axes) {
    if (axis.lengthSq() < 1e-18) continue;
    axis.normalize();
    const ap = a.points.map((p) => p.dot(axis)),
      bp = b.points.map((p) => p.dot(axis));
    if (
      Math.max(...ap) + margin < Math.min(...bp) ||
      Math.max(...bp) + margin < Math.min(...ap)
    )
      return true;
  }
  return false;
};

test("the bob, tuft and twin braid joints inherit the head and seek reproducibly", () => {
  const r = createCapeStudentRig();
  try {
    const cap = r.hair.root.getObjectByName("Hair cap attached to head")!;
    const relative = () =>
      r.bones.head.matrixWorld.clone().invert().multiply(cap.matrixWorld)
        .elements;
    poseCapeStudent(r, { seconds: 0 });
    const rest = [...relative()];
    let joints = 0;
    r.hair.root.traverse((o) => {
      if (o.type === "Bone") joints++;
    });
    assert.equal(joints, 14);
    assert.ok(
      heading > 0.7 && heading < 0.9,
      "Classroom heading turns toward the teacher",
    );
    for (let f = 0; f < 270; f++) {
      poseCapeStudent(r, { seated: true, seconds: f / 30, headYaw: heading });
      relative().forEach((v, i) => assert.ok(Math.abs(v - rest[i]) < 1e-12));
      for (const side of ["left", "right"]) {
        let length = 0;
        for (let i = 1; i < 7; i++)
          length += r.hair.root
            .getObjectByName(`${side}Braid${i}`)!
            .position.length();
        assert.ok(
          length > 0.32 && length < 0.36,
          "Extended plaits preserve their link lengths",
        );
      }
    }
    const snapshot = () => {
      poseCapeStudent(r, { seated: true, seconds: 4.5, headYaw: heading });
      const values: number[] = [];
      r.hair.root.traverse((o) => values.push(...o.matrixWorld.elements));
      return values;
    };
    const before = snapshot();
    for (const t of [20, 1, 7, 0])
      poseCapeStudent(r, { seated: false, wave: true, seconds: t });
    assert.deepEqual(snapshot(), before);
  } finally {
    r.dispose();
  }
});

test("hair triangles retain clearance from the collar, longer cape and seated chair throughout the shot", () => {
  const r = createCapeStudentRig(),
    margin = 0.001;
  const mesh = r.mesh,
    g = mesh.geometry,
    index = g.index!;
  const clothIndices: number[][] = [];
  for (const group of g.groups) {
    const color = mesh.material[group.materialIndex!].color.getHexString();
    if (
      ![
        CAPE_STUDENT.colors.cape,
        CAPE_STUDENT.colors.trim,
        CAPE_STUDENT.colors.white,
      ]
        .map((c) => c.slice(1))
        .includes(color)
    )
      continue;
    for (let i = group.start; i < group.start + group.count; i += 3)
      clothIndices.push([index.getX(i), index.getX(i + 1), index.getX(i + 2)]);
  }
  const hairMeshes: Mesh[] = [];
  r.hair.root.traverse((o) => {
    if (o instanceof Mesh) hairMeshes.push(o);
  });
  const scenarios = [
    ...Array.from({ length: 270 }, (_, f) => ({
      seated: true,
      seconds: f / 30,
    })),
    ...Array.from({ length: 85 }, (_, f) => ({
      seated: false,
      seconds: f / 10,
      wave: f % 2 === 0,
    })),
    ...Array.from({ length: 120 }, (_, f) => ({
      seated: false,
      seconds: f / 30,
      hands: courtyardDrumPose(f / 30).hands,
      dance: courtyardDrumPose(f / 30).dance,
    })),
  ];
  try {
    for (const scenario of scenarios) {
      poseCapeStudent(r, {
        ...scenario,
        headYaw: scenario.seated ? heading : 0,
      });
      const hair: Face[] = [];
      for (const m of hairMeshes) {
        const p = m.geometry.getAttribute("position"),
          i = m.geometry.index!;
        const v = Array.from({ length: p.count }, (_, n) =>
          new Vector3().fromBufferAttribute(p, n).applyMatrix4(m.matrixWorld),
        );
        for (let n = 0; n < i.count; n += 3)
          hair.push(
            face([v[i.getX(n)], v[i.getX(n + 1)], v[i.getX(n + 2)]], m.name),
          );
      }
      const minY = Math.min(...hair.map((f) => f.box.min.y));
      const vertices = Array.from(
        { length: g.getAttribute("position").count },
        (_, i) => mesh.getVertexPosition(i, new Vector3()),
      );
      const cloth = clothIndices
        .map((i) =>
          face(
            i.map((n) => vertices[n]),
            "cloth",
          ),
        )
        .filter((f) => f.box.max.y >= minY - margin);
      const maxClothY = cloth.reduce((n, f) => Math.max(n, f.box.max.y), 0);
      const grid = new Map<string, number[]>();
      for (const [i, t] of cloth.entries())
        for (const key of cells(t.box.clone().expandByScalar(margin))) {
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key)!.push(i);
        }
      const chair = new Box3(
        new Vector3(-0.1965, 0.5545, 0.1925),
        new Vector3(0.1965, 0.8295, 0.2175),
      );
      // Chair is behind model (-Z), unlike the model's positive forward axis.
      chair.min.z = -0.2175;
      chair.max.z = -0.1925;
      for (const h of hair) {
        if (scenario.seated)
          assert.ok(
            !chair.intersectsTriangle(
              new Triangle(...(h.points as [Vector3, Vector3, Vector3])),
            ),
            `chair: ${h.name}, ${scenario.seconds}`,
          );
        if (h.box.min.y > maxClothY + margin) continue;
        const candidates = new Set(
          cells(h.box).flatMap((key) => grid.get(key) ?? []),
        );
        for (const i of candidates) {
          const c = cloth[i];
          if (!c.box.clone().expandByScalar(margin).intersectsBox(h.box))
            continue;
          assert.ok(
            separated(h, c, margin),
            `${scenario.seated ? "seated" : "standing"} t=${scenario.seconds}: ${h.name} near cloth`,
          );
        }
      }
    }
  } finally {
    r.dispose();
  }
});

test("breathing expands the torso and cape together while the hem remains longer", () => {
  const r = createCapeStudentRig();
  try {
    assert.ok(CAPE_STUDENT.capeDrop / 0.335 > 1.3);
    const groups = r.mesh.geometry.groups.filter(
      (g) =>
        r.mesh.material[g.materialIndex!].color.getHexString() === "ed8434",
    );
    const ids = new Set<number>();
    for (const g of groups)
      for (let i = g.start; i < g.start + g.count; i++)
        ids.add(r.mesh.geometry.index!.getX(i));
    const capeBounds = (seconds: number) => {
      poseCapeStudent(r, { seated: true, seconds });
      return new Box3().setFromPoints(
        [...ids].map((i) => r.mesh.getVertexPosition(i, new Vector3())),
      );
    };
    const exhale = capeBounds(0),
      inhale = capeBounds(CAPE_STUDENT.breathSeconds / 2);
    poseCapeStudent(r, { seated: true, seconds: 0 });
    const points = [...ids]
      .map((i) => ({ i, p: r.mesh.getVertexPosition(i, new Vector3()) }))
      .filter((v) => v.p.y > 0.65 && v.p.y < 0.85);
    poseCapeStudent(r, {
      seated: true,
      seconds: CAPE_STUDENT.breathSeconds / 2,
    });
    const middleMovement = Math.max(
      ...points.map(({ i, p }) =>
        p.distanceTo(r.mesh.getVertexPosition(i, new Vector3())),
      ),
    );
    assert.ok(middleMovement > 0.003);
    assert.ok(inhale.max.y > exhale.max.y + 0.0003);
    assert.ok(exhale.min.y < 0.48 && exhale.min.y > 0.46);
    poseCapeStudent(r, { seated: true, seconds: 1 });
    const hands = [r.bones.leftHand, r.bones.rightHand].map((b) =>
      b.getWorldPosition(new Vector3()).toArray(),
    );
    poseCapeStudent(r, { seated: true, seconds: 2.1 });
    assert.deepEqual(
      [r.bones.leftHand, r.bones.rightHand].map((b) =>
        b.getWorldPosition(new Vector3()).toArray(),
      ),
      hands,
    );
  } finally {
    r.dispose();
  }
});
