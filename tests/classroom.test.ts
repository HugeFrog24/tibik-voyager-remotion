import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Raycaster,
  Vector3,
} from "three";
import {
  CLASSROOM,
  CLASSROOM_CHAIR,
  CLASSROOM_BRAILLER,
  classroomBayAt,
  classroomBoardZ,
  classroomCameras,
  classroomCeilingAt,
  classroomDesks,
  classroomDoors,
  classroomRegistration,
  classroomStorage,
  classroomWorldPoint,
  classroomDeskFootprint,
  classroomSink,
  classroomSouthJoinery,
} from "../src/neighborhood/classroomLayout.ts";
import { classroomFitReport } from "../scripts/lib/classroomFit.ts";
import { courtyardPanels } from "../src/neighborhood/schoolCourtyardLayout.ts";
import { classroomBayWallRemainder } from "../src/neighborhood/classroomShellOpening.ts";
import { classroomClearanceReport } from "../scripts/lib/classroomClearances.ts";

const data = JSON.parse(
  fs.readFileSync(
    new URL(
      "../public/neighborhood/halle-oebisfelder/scene.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const r = classroomRegistration(data);
test("rooftop classroom follows marked middle-block glazing and stays below retained roof", () => {
  assert.equal(CLASSROOM.floor, "4. OG · Dachgeschoss");
  const p = courtyardPanels(data.schoolCourtyardFacades, data).find(
    (p) => p.source.sourceWallIndex === 77,
  )!;
  assert.ok(
    r.origin.x > 8 && r.origin.x < 12 && r.origin.z > -0.2 && r.origin.z < 0.1,
  );
  assert.ok(r.width > 6.8 && r.width < 7.3 && r.depth > 6.8 && r.depth < 7.2);
  assert.ok(classroomBayAt(r) > 1.4 && classroomBayAt(r) < 1.7);
  assert.ok(Math.abs(r.floor - 14.469) < 1e-8);
  assert.ok(Math.abs(r.east.dot(r.south)) < 1e-10);
  assert.ok(
    new Vector3()
      .crossVectors(r.east, new Vector3(0, 1, 0))
      .distanceTo(r.south) < 1e-10,
  );
  for (const win of r.windows) {
    const world = classroomWorldPoint(r, [
      win.x,
      win.bottom,
      r.depth + CLASSROOM.inset,
    ]);
    assert.ok(Math.abs(world.clone().sub(p.origin).dot(p.normal)) < 1e-8);
    assert.ok(
      p.openings.some((o) => Math.abs(o.y - o.height / 2 - world.y) < 1e-8),
    );
    assert.ok(win.x - win.width / 2 > 0 && win.x + win.width / 2 < r.width);
    assert.ok(win.bottom + win.height < r.ceilingSouth);
  }
  assert.ok(r.ceilingNorth > 2.5 && r.ceilingNorth < 2.8);
  assert.ok(
    r.northGlassBottom > r.ceilingNorth && r.northGlassBottom < r.ceilingHigh,
  );
  const door = classroomDoors(r).find((d) => d.wall === "east")!;
  assert.ok(door.center + door.width / 2 < classroomBayAt(r, r.width));
  assert.ok(classroomCeilingAt(r, door.center, r.width) > door.height + 0.4);
});

test("door left-hand locations, cabinet, and nonuniform table trace have clear physical footprints", () => {
  const doors = classroomDoors(r),
    store = classroomStorage(r);
  assert.equal(doors.length, 2);
  assert.ok(doors.find((d) => d.wall === "west")!.center > r.depth * 0.75);
  assert.ok(doors.find((d) => d.wall === "east")!.center < r.depth * 0.25);
  const desks = classroomDesks(r);
  const footprints = desks.map(classroomDeskFootprint);
  const overlap = (
    a: { x: number; z: number; w: number; h: number },
    b: { x: number; z: number; w: number; h: number },
  ) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 &&
    Math.abs(a.z - b.z) < (a.h + b.h) / 2;
  for (const f of footprints) {
    assert.ok(
      f.x - f.w / 2 > 0.25 && f.x + f.w / 2 < r.width - 0.1,
      f.id + " wall clearance",
    );
    assert.ok(
      f.z - f.h / 2 > 0.25 && f.z + f.h / 2 < r.depth - 0.1,
      f.id + " wall clearance",
    );
    assert.ok(
      !overlap(f, {
        x: store.x,
        z: store.z + store.width / 2,
        w: store.depth,
        h: store.width,
      }),
      f.id + " cabinet clearance",
    );
    for (const door of doors)
      assert.ok(
        !overlap(f, {
          x: door.wall === "west" ? 0.42 : r.width - 0.42,
          z: door.center,
          w: 0.84,
          h: door.width + 0.16,
        }),
        f.id + " door clearance",
      );
    for (const other of footprints)
      if (f !== other) assert.ok(!overlap(f, other), `${f.id}/${other.id}`);
  }
  for (const d of desks.filter((d) => d.kind === "pupil"))
    assert.ok(
      Math.abs(d.yaw) < (5 * Math.PI) / 180,
      "pupils face west with the requested slight yaw skew",
    );
  assert.notEqual(
    desks[0].z,
    desks[2].z,
    "not a generic repeated rectangular grid",
  );
  for (const view of ["east", "west", "windows"] as const) {
    const { eye } = classroomCameras(r, view);
    assert.ok(
      eye[0] > 0.25 &&
        eye[0] < r.width - 0.25 &&
        eye[2] > 0.25 &&
        eye[2] < r.depth - 0.25,
    );
    assert.ok(eye[1] < classroomCeilingAt(r, eye[2]) - 0.5);
  }
});

test("user revisions put teacher chair west of east-facing desk, fill P7 gap and keep washbasin clear", () => {
  const desks = classroomDesks(r),
    teacher = desks.find((d) => d.id === "T1")!,
    p7 = desks.find((d) => d.id === "P7")!,
    sink = classroomSink();
  assert.equal(teacher.kind, "teacher");
  assert.ok(Math.abs(teacher.yaw - Math.PI) < (5 * Math.PI) / 180);
  const teacherBackX =
    teacher.x +
    (CLASSROOM_CHAIR.seatOffset + CLASSROOM_CHAIR.backReach) *
      Math.cos(teacher.yaw);
  assert.ok(
    teacherBackX > 0.35 && teacherBackX < teacher.x,
    "teacher chair clears the board ledge and faces the pupils",
  );
  assert.equal(p7.kind, "pupil");
  assert.equal(p7.x, desks.find((d) => d.id === "P2")!.x);
  assert.equal(p7.z, desks.find((d) => d.id === "P4")!.z);
  assert.equal(desks.filter((d) => d.kind === "pupil").length, 7);
  assert.equal(sink.wall, "west");
  assert.equal(sink.yaw, 0);
  assert.equal(sink.groupX, 0);
  assert.equal(sink.x, sink.localX);
  assert.equal(sink.z, sink.localZ);
  assert.ok(sink.x - sink.width / 2 > 0 && sink.z - sink.depth / 2 > 0);
  assert.ok(
    sink.z + sink.depth / 2 < classroomBoardZ(r) - 2.2 + 0.05,
    "sink stops north of west utilities",
  );
  assert.ok(
    sink.z - sink.mirrorWidth / 2 > 0.12,
    "west-wall mirror clears north corner and retained utility plates",
  );
  assert.ok(
    sink.mirrorBottom > sink.rimHeight + 0.25 &&
      sink.mirrorBottom + sink.mirrorHeight < r.northGlassBottom,
  );
});

test("all eight south units share exact world joinery and clear opaque backing in both viewing directions", () => {
  const fit = classroomFitReport(data),
    parts = classroomSouthJoinery(r);
  assert.equal(fit.southWindowUnits, 8);
  assert.ok(fit.maxJoineryErrorMeters < 1e-9);
  assert.ok(fit.withinRoofEnvelope);
  assert.ok(fit.minCeilingClearanceMeters > 0.1);
  assert.ok(fit.northBoundaryInsideSource);
  assert.equal(fit.roofSamples.length, 30);
  assert.deepEqual(
    [...new Set(fit.roofSamples.map((s) => s.zone))],
    ["low", "high"],
  );
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const rotation = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(r.east, new Vector3(0, 1, 0), r.south),
  );
  const trim = [...parts.frames, ...parts.details].map((box) => {
    const m = new Mesh(new BoxGeometry(...box.scale), material);
    m.position.copy(classroomWorldPoint(r, box.position));
    m.quaternion.copy(rotation);
    m.updateMatrixWorld();
    return m;
  });
  const building = data.buildings.find(
    (b: { id: string }) => b.id === "DEST_DESTLIKA0000SG35",
  )!;
  const source: number[] = [];
  for (let i = 0; i < building.walls.length; i += 9)
    if (!r.southFacade.source.sourceTriangleOffsets.includes(i))
      source.push(...building.walls.slice(i, i + 9));
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(source, 3));
  const backing = new Mesh(g, material);
  backing.updateMatrixWorld();
  for (const point of fit.paneCentersWorld)
    for (const direction of [-1, 1]) {
      const center = new Vector3(...point),
        normal = r.south.clone().multiplyScalar(direction);
      const ray = new Raycaster(
        center.clone().addScaledVector(normal, 0.4),
        normal.negate(),
        0,
        0.8,
      );
      assert.equal(
        ray.intersectObjects([...trim, backing]).length,
        0,
        "pane center is clear from inside and outside",
      );
    }
  for (const mesh of [...trim, backing]) mesh.geometry.dispose();
  material.dispose();
});

test("bay connection is actually open in retained school walls, without removing other rooms or floors", () => {
  const source = data.buildings.find(
    (b: { id: string }) => b.id === "DEST_DESTLIKA0000SG35",
  ).walls;
  const before = JSON.stringify(source);
  const positions: number[] = [];
  for (let i = 0; i < source.length; i += 9)
    positions.push(...classroomBayWallRemainder(source, i, r));
  assert.equal(
    JSON.stringify(source),
    before,
    "source survey arrays are not mutated",
  );
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const mesh = new Mesh(geometry, material);
  mesh.updateMatrixWorld();
  const probe = (x: number, y: number) => {
    const z = classroomBayAt(r, x),
      start = classroomWorldPoint(r, [x, y, z - 0.24]);
    return new Raycaster(start, r.south, 0, 0.48).intersectObject(mesh).length;
  };
  for (const x of [0.25, r.width / 2, r.width - 0.25])
    for (const y of [0.15, 1.2, 2.4])
      assert.equal(probe(x, y), 0, `open passage at ${x}/${y}`);
  assert.ok(probe(-0.5, 1.2) > 0, "adjacent room wall remains");
  assert.ok(
    probe(r.width + 0.5, 1.2) > 0,
    "opposite adjacent room wall remains",
  );
  assert.ok(probe(r.width / 2, -0.5) > 0, "lower storey faces remain");
  geometry.dispose();
  material.dispose();
});

test("all nine chairs have rearward travel; tight pupil rows retain half a metre behind chair backs", () => {
  const clearance = classroomClearanceReport(r);
  assert.equal(classroomDesks(r).length, 11);
  assert.equal(clearance.chairs.length, 9);
  assert.ok(clearance.allChairsCanPullBack);
  assert.ok(clearance.minPupilChairBackClearanceMeters >= 0.4999);
  assert.ok(clearance.minPupilRemainingAfterPullbackMeters >= 0.2499);
  for (const chair of clearance.chairs) {
    assert.ok(chair.seatTuckedUnderDesktopMeters > 0.07);
    assert.ok(chair.remainingAfterPullbackMeters > 0.04);
  }
});

test("long north-bay braille desk faces south, fits its equipment and clears the entry and north wall", () => {
  const desks = classroomDesks(r),
    desk = desks.find((d) => d.id === "B1")!,
    p1 = desks.find((d) => d.id === "P1")!;
  const fp = classroomDeskFootprint(desk),
    door = classroomDoors(r).find((d) => d.wall === "east")!;
  assert.equal(desk.kind, "braille");
  assert.ok(desk.width > p1.width + 0.5);
  assert.ok(
    Math.abs(Math.cos(desk.yaw)) < 0.09 && Math.sin(desk.yaw) > 0.995,
    "seated pupil faces +Z/south",
  );
  assert.ok(
    desk.z - CLASSROOM_CHAIR.seatOffset < desk.z,
    "chair is north of desk",
  );
  const c = classroomClearanceReport(r).chairs.find((c) => c.id === "B1")!;
  assert.equal(c.obstruction, "north-wall");
  assert.ok(c.remainingAfterPullbackMeters > 0.1);
  assert.ok(
    r.width - (desk.x + fp.w / 2) > 1.5,
    "east entry approach remains clear",
  );
  assert.ok(door.center + door.width / 2 < classroomBayAt(r, r.width));
  assert.equal(CLASSROOM_BRAILLER.keyPositions.length, 6);
  assert.ok(
    CLASSROOM_BRAILLER.width < desk.width - 0.2 &&
      CLASSROOM_BRAILLER.depth < desk.depth - 0.2,
  );
  assert.ok(
    CLASSROOM.desktopTop + 0.35 < classroomCeilingAt(r, desk.z, desk.x),
  );
});

test("evidence spans five intact sources and exported plan matches shared 3D coordinates", () => {
  const base = new URL("./fixtures/neighborhood/", import.meta.url);
  const inventory = JSON.parse(
    fs.readFileSync(new URL("classroom-footage-summary.json", base), "utf8"),
  );
  assert.equal(inventory.clips.length, 5);
  let samples = 0;
  for (const clip of inventory.clips) {
    assert.match(clip.sha256, /^[a-f0-9]{64}$/);
    for (const s of clip.samples) {
      assert.ok(s.seconds < clip.durationSeconds);
      assert.ok(s.bytes > 5000);
      assert.match(s.sha256, /^[a-f0-9]{64}$/);
      samples++;
    }
  }
  assert.equal(samples, 24);
  const plan = JSON.parse(
    fs.readFileSync(new URL("classroom-layout.json", base), "utf8"),
  );
  assert.equal(plan.registration.floor, r.floor);
  assert.deepEqual(plan.desks, classroomDesks(r));
  assert.deepEqual(plan.doors, classroomDoors(r));
  assert.deepEqual(plan.worldCorners[0], r.origin.toArray());
});
import {
  privateEvidenceAvailable,
  verifyPrivateEvidence,
} from "./privateEvidence.ts";
test(
  "private classroom frames match the anonymized evidence summary",
  { skip: !privateEvidenceAvailable("classroom") },
  () => verifyPrivateEvidence("classroom", "classroom-footage-summary.json"),
);
