import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import {
  aulaRegistration,
  aulaStageCenter,
  aulaDining,
  aulaAudience,
  aulaCeilingAt,
  AULA,
} from "../src/neighborhood/aulaLayout.ts";
import {
  schoolAulaShotCamera,
  schoolAulaBalconyCamera,
} from "../src/neighborhood/schoolAulaShotLayout.ts";
import { schoolEstablishCamera } from "../src/neighborhood/schoolArrivalLayout.ts";
import {
  SCHOOL_NORTH,
  ENTRANCE_PAVING,
  toSchoolNorthLocal,
} from "../src/neighborhood/schoolNorthLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import {
  schoolShotTime,
  schoolFilmBellEvents,
} from "../src/neighborhood/schoolFilmSchedule.ts";
import { solarLighting } from "../src/neighborhood/solarLighting.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
import {
  gymRegistration,
  gymCeilingAt,
} from "../src/neighborhood/schoolGymLayout.ts";
import { schoolGymShotCamera } from "../src/neighborhood/schoolGymShotLayout.ts";
const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const r = aulaRegistration(data);
const camera = () => {
  const c = new PerspectiveCamera(84, 1080 / 1920, 0.025, 200);
  c.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  return c;
};
const safePoint = (p: Vector3, c: PerspectiveCamera) => {
  const v = p.clone().project(c),
    x = (v.x + 1) / 2,
    y = (1 - v.y) / 2;
  return (
    v.z < 1 &&
    x > safe.left &&
    x < safe.right &&
    y > safe.top &&
    y < safe.bottom
  );
};
test("close Aula panorama clears furniture, surveys dining and keeps the stage visible with its performer in the safe region", () => {
  const c = camera(),
    seen = new Set<string>(),
    first = schoolAulaShotCamera(r, 0).eye;
  let last: Quaternion | undefined,
    maxStep = 0;
  const dining = aulaDining(r);
  for (let f = 0; f < 240; f++) {
    const p = schoolAulaShotCamera(r, f / 30);
    assert.deepEqual(p.eye, first);
    c.position.set(...p.eye);
    c.up.set(0, 1, 0);
    c.lookAt(new Vector3(...p.target));
    c.fov = p.fov;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    if (last) maxStep = Math.max(maxStep, last.angleTo(c.quaternion));
    last = c.quaternion.clone();
    assert.ok(
      p.eye[0] > 0.25 &&
        p.eye[0] < r.width - 0.25 &&
        p.eye[2] > 0.25 &&
        p.eye[2] < AULA.stageFront - 0.5,
    );
    // The operator leans the held lens beside Tibik, above the adjacent chair.
    // Test its3D clearance instead of treating a leaned camera as a floor disk.
    for (const seat of [...aulaAudience(r), ...dining.chairs])
      assert.ok(
        Math.hypot(
          p.eye[0] - seat.x,
          p.eye[2] - seat.z,
          Math.max(0, p.eye[1] - 0.85),
        ) > 0.45,
      );
    for (const t of dining.tables) {
      const dx = p.eye[0] - t.x,
        dz = p.eye[2] - t.z;
      assert.ok(
        p.eye[1] > 0.7685 + 0.5 ||
          Math.abs(dx * Math.cos(t.yaw) - dz * Math.sin(t.yaw)) >
            t.width / 2 + 0.25 ||
          Math.abs(dx * Math.sin(t.yaw) + dz * Math.cos(t.yaw)) >
            t.length / 2 + 0.25,
      );
      if (f < 120 && safePoint(new Vector3(t.x, 0.77, t.z), c)) seen.add(t.id);
    }
    if (f >= 200)
      for (const x of [-AULA.stageWidth / 2, AULA.stageWidth / 2])
        for (const y of [AULA.stageRise, AULA.stageRise + AULA.stageHeight]) {
          const v = new Vector3(aulaStageCenter(r) + x, y, 16.75).project(c);
          assert.ok(
            v.x > -1 && v.x < 1 && v.y > -1 && v.y < 1 && v.z < 1,
            `stage clipped at ${f}`,
          );
        }
    if (f >= 200)
      for (const x of [-0.6, 0.6])
        for (const y of [AULA.stageRise + 0.1, AULA.stageRise + 1.8])
          assert.ok(
            safePoint(new Vector3(aulaStageCenter(r) + x, y, 16.75), c),
            `performer outside reaction margins at ${f}`,
          );
  }
  assert.ok(seen.size >= 4, `only ${seen.size} dining tables surveyed`);
  assert.ok(maxStep < (Math.PI / 180) * 1.1);
  assert.deepEqual(schoolAulaShotCamera(r, 8), schoolAulaShotCamera(r, 80));
  const before = schoolAulaShotCamera(r, 2);
  schoolAulaShotCamera(r, 7);
  assert.deepEqual(before, schoolAulaShotCamera(r, 2));
});
test("afternoon establishment uses the opposite school-side sidewalk angle and afternoon solar time", () => {
  const c = camera();
  c.fov = 62;
  c.far = 3000;
  c.updateProjectionMatrix();
  const world = (x: number, y: number, z: number) =>
    new Vector3(
      SCHOOL_NORTH.origin[0] +
        Math.cos(SCHOOL_NORTH.yaw) * x +
        Math.sin(SCHOOL_NORTH.yaw) * z,
      y,
      SCHOOL_NORTH.origin[2] -
        Math.sin(SCHOOL_NORTH.yaw) * x +
        Math.cos(SCHOOL_NORTH.yaw) * z,
    );
  for (let f = 0; f < 90; f++) {
    const p = schoolEstablishCamera(data, f / 30, true),
      local = toSchoolNorthLocal(...p.eye.toArray());
    assert.ok(
      local[0] > 15 &&
        local[2] > ENTRANCE_PAVING.sidewalkFront &&
        local[2] < ENTRANCE_PAVING.sidewalkBack,
    );
    assert.ok(
      Math.abs(
        p.eye.y -
          terrainSurfaceHeight(data, p.eye.x, p.eye.z) -
          ENTRANCE_PAVING.surfaceHeight -
          1.65,
      ) < 1e-10,
    );
    c.position.copy(p.eye);
    c.lookAt(p.target);
    c.updateMatrixWorld();
    for (const x of [-SCHOOL_NORTH.stairWidth / 2, SCHOOL_NORTH.stairWidth / 2])
      for (const [z, y] of [
        [ENTRANCE_PAVING.stairFoot, 0],
        [SCHOOL_NORTH.stairTopZ, SCHOOL_NORTH.stairRise],
      ])
        assert.ok(
          safePoint(world(x, SCHOOL_NORTH.origin[1] + y, z), c),
          `stairs outside safe frame at ${f}`,
        );
  }
  const afternoon = solarLighting(
    schoolShotTime("aula", 0, 30),
    data.center.lat,
    data.center.lon,
    data.gridNorthConvergenceDegrees,
  );
  const exterior = solarLighting(
    schoolShotTime("afternoon-establish", 0, 30),
    data.center.lat,
    data.center.lon,
    data.gridNorthConvergenceDegrees,
  );
  assert.deepEqual(afternoon, exterior);
  assert.ok(afternoon.altitude > 50);
  assert.notDeepEqual(
    afternoon.direction,
    solarLighting(
      schoolShotTime("establish", 0, 30),
      data.center.lat,
      data.center.lon,
      data.gridNorthConvergenceDegrees,
    ).direction,
  );
});

test("balcony pan stays on the deck, clears the timber rail and roof, and keeps the full stage in the mobile safe frame", () => {
  const c = camera(),
    first = schoolAulaBalconyCamera(r, 0),
    directions: Quaternion[] = [];
  for (let frame = 0; frame < 120; frame++) {
    const p = schoolAulaBalconyCamera(r, frame / 30),
      [x, y, z] = p.eye;
    assert.deepEqual(p.eye, first.eye, "operator stays fixed on the balcony");
    assert.ok(x > 0.3 && x < r.width - 0.3);
    assert.ok(z > 0.3 && z < AULA.balconyDepth - 0.14 - 0.3);
    assert.ok(Math.abs(y - r.balcony - 1.62) < 1e-10);
    assert.ok(aulaCeilingAt(r, x) - y > 0.3);
    c.position.set(...p.eye);
    c.lookAt(new Vector3(...p.target));
    c.fov = p.fov;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    directions.push(c.quaternion.clone());
    for (const stageX of [-AULA.stageWidth / 2, AULA.stageWidth / 2])
      for (const stageY of [
        AULA.stageRise,
        AULA.stageRise + AULA.stageHeight,
      ]) {
        const corner = new Vector3(aulaStageCenter(r) + stageX, stageY, 16.75);
        assert.ok(safePoint(corner, c), `stage clipped at ${frame}`);
        // Check the whole 28cm-deep rail cap, not just its center plane.
        for (const railZ of [
          AULA.balconyDepth - 0.14,
          AULA.balconyDepth + 0.14,
        ]) {
          const rayY = y + ((corner.y - y) * (railZ - z)) / (corner.z - z);
          assert.ok(
            rayY > r.balcony + 1.09 + 0.15,
            `rail occludes stage at ${frame}`,
          );
        }
      }
  }
  assert.ok(directions[0].angleTo(directions.at(-1)!) > Math.PI / 60);
  for (let i = 1; i < directions.length; i++)
    assert.ok(directions[i - 1].angleTo(directions[i]) < Math.PI / 1800);
  assert.deepEqual(
    schoolAulaBalconyCamera(r, 4),
    schoolAulaBalconyCamera(r, 40),
  );
  const replay = schoolAulaBalconyCamera(r, 1.5);
  schoolAulaBalconyCamera(r, 3.9);
  assert.deepEqual(schoolAulaBalconyCamera(r, 1.5), replay);
});

test("balcony starts continuously after lunch at 13:20, ends at 13:25 and has no bell", () => {
  assert.equal(
    schoolShotTime("aula", 240, 30).getTime(),
    schoolShotTime("balcony", 0, 30).getTime(),
  );
  const start = schoolShotTime("balcony", 0, 30),
    end = schoolShotTime("balcony", 120, 30);
  assert.equal(start.toISOString(), "2026-05-13T11:20:00.000Z");
  assert.equal(end.toISOString(), "2026-05-13T11:25:00.000Z");
  assert.deepEqual(schoolFilmBellEvents(30, 420, 2), []);
});

test("Turnhalle pan clears fixtures, walls and roof while surveying basket, court and climbing ladder", () => {
  const gym = gymRegistration(data),
    c = camera(),
    first = schoolGymShotCamera(gym, 0),
    directions: Quaternion[] = [];
  let courtSeen = false;
  for (let frame = 0; frame < 180; frame++) {
    const p = schoolGymShotCamera(gym, frame / 30),
      [x, y, z] = p.eye;
    assert.deepEqual(p.eye, first.eye);
    assert.ok(x > 0.8 && x < gym.width - 0.6 && z > 1 && z < gym.length - 1);
    assert.ok(y > 1.5 && gymCeilingAt(gym, x) - y > 0.5);
    // Both baskets project at most 1.22m from the end wall; west equipment
    // is confined to the opposite side. The operator stays in clear floor space.
    assert.ok(z > 1.22 + 0.3 && z < gym.length - 1.22 - 0.3);
    assert.ok(x > 1.2);
    c.position.set(...p.eye);
    c.lookAt(new Vector3(...p.target));
    c.fov = p.fov;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    directions.push(c.quaternion.clone());
    courtSeen ||= safePoint(
      new Vector3(gym.width / 2, 0.01, gym.length / 2),
      c,
    );
    if (frame < 12)
      for (const dx of [-0.93, 0.93])
        for (const h of [3.025, 4.155])
          assert.ok(
            safePoint(new Vector3(gym.width / 2 + dx, h, 0.7), c),
            `basket at ${frame}`,
          );
    if (frame >= 165)
      for (const dz of [-1, 1])
        for (const h of [0.24, 6.03])
          assert.ok(
            safePoint(new Vector3(0.2, h, gym.length / 2 + dz), c),
            `ladder at ${frame}`,
          );
  }
  assert.ok(courtSeen);
  assert.ok(directions[0].angleTo(directions.at(-1)!) > Math.PI / 6);
  for (let i = 1; i < directions.length; i++)
    assert.ok(directions[i - 1].angleTo(directions[i]) < Math.PI / 300);
  assert.deepEqual(schoolGymShotCamera(gym, 6), schoolGymShotCamera(gym, 60));
  const replay = schoolGymShotCamera(gym, 2.5);
  schoolGymShotCamera(gym, 5.9);
  assert.deepEqual(schoolGymShotCamera(gym, 2.5), replay);
});

test("the gym cut begins at 13:30 with exactly one bell, and advances to 14:15", () => {
  assert.equal(
    schoolShotTime("gym", 0, 30).toISOString(),
    "2026-05-13T11:30:00.000Z",
  );
  assert.equal(
    schoolShotTime("gym", 90, 30).toISOString(),
    "2026-05-13T11:52:30.000Z",
  );
  assert.equal(
    schoolShotTime("gym", 180, 30).toISOString(),
    "2026-05-13T12:15:00.000Z",
  );
  const bells = schoolFilmBellEvents(30, 600, 2);
  assert.deepEqual(
    bells.map(({ frame, time }) => [frame, time]),
    [[420, "13:30"]],
  );
  assert.equal(bells[0].instant, schoolShotTime("gym", 0, 30).getTime());
  assert.equal(
    bells[0].frame - 14 * 30,
    0,
    "standalone bell starts at local frame zero",
  );
});
