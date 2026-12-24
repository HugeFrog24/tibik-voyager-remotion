import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import {
  gymRegistration,
  gymWorldPoint,
  gymCeilingAt,
  gymCameras,
  gymDoors,
  gymFloorMarkings,
} from "../src/neighborhood/schoolGymLayout.ts";
import { SCHOOL_MAIN_FLOOR } from "../src/neighborhood/schoolInteriorDatum.ts";
import { aulaRegistration } from "../src/neighborhood/aulaLayout.ts";
import {
  eastPanels,
  eastEntrance,
} from "../src/neighborhood/schoolEastLayout.ts";

const data = JSON.parse(
  fs.readFileSync(
    new URL(
      "../public/neighborhood/halle-oebisfelder/scene.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const room = gymRegistration(data);

test("gym stays registered inside the east hall and on the existing entrance floor", () => {
  const east = eastPanels(data).find((p) => p.source.profile === "gym-hall")!;
  assert.equal(east.source.sourceWallIndex, 110);
  assert.equal(room.floor, eastEntrance(east, data).floor);
  assert.ok(
    room.width > 9 && room.width < 11 && room.length > 17 && room.length < 19,
  );
  assert.ok(Math.abs(room.east.dot(room.south)) < 1e-10);
  assert.ok(
    new Vector3()
      .crossVectors(room.east, new Vector3(0, 1, 0))
      .distanceTo(room.south) < 1e-10,
  );
  const surface = gymWorldPoint(room, [room.width + 0.18, 0, room.length / 2]);
  assert.ok(
    Math.abs(surface.clone().sub(east.origin).dot(east.normal)) < 0.035,
  );
  assert.equal(room.floor, SCHOOL_MAIN_FLOOR);
  assert.equal(room.floor, aulaRegistration(data).floor);
  assert.ok(room.windowBottom > 1.8);
  assert.ok(
    Math.abs(room.floor + room.windowBottom - (east.bounds.bottom + 4.22)) <
      1e-10,
    "exterior source glazing remains at its original elevation",
  );
  assert.ok(
    room.entranceHeight < room.windowBottom - 0.05,
    "raised entrance fits below unchanged window strip",
  );
  assert.ok(
    room.windowBottom + room.windowHeight < gymCeilingAt(room, room.width),
  );
});

test("inspection cameras, doors and all paint fit the clear room", () => {
  for (const view of ["north", "south", "wall"] as const) {
    const { eye } = gymCameras(room, view);
    assert.ok(eye[0] > 0.25 && eye[0] < room.width - 0.25);
    assert.ok(eye[2] > 0.25 && eye[2] < room.length - 0.25);
    assert.ok(eye[1] > 0.5 && eye[1] < gymCeilingAt(room, eye[0]) - 0.5);
  }
  for (const d of gymDoors(room)) {
    const span =
      d.wall === "north" || d.wall === "south" ? room.width : room.length;
    assert.ok(d.center - d.width / 2 > 0 && d.center + d.width / 2 < span);
  }
  for (const line of gymFloorMarkings(room).lines) {
    assert.ok(
      line.x - line.width / 2 > 0 && line.x + line.width / 2 < room.width,
    );
    assert.ok(
      line.z - line.depth / 2 > 0 && line.z + line.depth / 2 < room.length,
    );
  }
});

test("preserved evidence references actual clip timestamps and the map uses the shared registration", () => {
  const base = new URL("./fixtures/neighborhood/", import.meta.url);
  const evidence = JSON.parse(
    fs.readFileSync(new URL("gym-footage-summary.json", base), "utf8"),
  ) as {
    clips: {
      classification: string;
      durationSeconds: number;
      samples: { seconds: number; bytes: number; sha256: string }[];
    }[];
  };
  assert.equal(evidence.clips.length, 30);
  const gym = evidence.clips.filter((c) => c.classification === "gym interior");
  assert.equal(gym.length, 18);
  for (const clip of gym)
    for (const sample of clip.samples) {
      assert.ok(sample.seconds >= 0 && sample.seconds < clip.durationSeconds);
      assert.ok(sample.bytes > 5000);
      assert.match(sample.sha256, /^[a-f0-9]{64}$/);
    }
  const plan = JSON.parse(
    fs.readFileSync(new URL("gym-layout.json", base), "utf8"),
  );
  assert.equal(plan.registration.width, room.width);
  assert.equal(plan.registration.length, room.length);
  assert.deepEqual(plan.doors, gymDoors(room));
});
import {
  privateEvidenceAvailable,
  verifyPrivateEvidence,
} from "./privateEvidence.ts";
test(
  "private gym frames match the anonymized evidence summary",
  { skip: !privateEvidenceAvailable("turnhalle-20160315") },
  () => verifyPrivateEvidence("turnhalle-20160315", "gym-footage-summary.json"),
);
