import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import {
  analogClockAngles,
  formatMovieTime,
} from "../src/neighborhood/movieClock.ts";
import {
  schoolFilmShot,
  schoolFilmBellEvents,
  schoolShotTime,
  schoolShotAnimationOffset,
} from "../src/neighborhood/schoolFilmSchedule.ts";
import {
  classroomSink,
  classroomWallClock,
} from "../src/neighborhood/classroomLayout.ts";

test("the authored opening has no bell; classroom begins on the first-lesson bell at 07:30", () => {
  assert.equal(schoolFilmShot("establish").seconds, 1.5);
  assert.equal(schoolShotAnimationOffset("aquarium"), 25, "shortening the hook changes approved fish phase");
  assert.match(formatMovieTime(schoolShotTime("establish", 0, 30)), /07:20:00/);
  assert.match(formatMovieTime(schoolShotTime("arrival", 0, 30)), /07:21:00/);
  assert.deepEqual(schoolFilmBellEvents(30, 435), []);
  const first = schoolFilmBellEvents(30, 1800)[0];
  assert.equal(first.frame, 14.5 * 30);
  assert.equal(first.time, "07:30");
  assert.equal(first.instant, schoolShotTime("classroom", 0, 30).getTime());
  assert.match(
    formatMovieTime(schoolShotTime("classroom", 4.5 * 30, 30)),
    /07:52:30/,
  );
});

test("story time progresses proportionally inside shots, jumps only at cuts and is seek-order independent", () => {
  let end = -Infinity,
    movieEnd = 0;
  let part = 1;
  for (const id of [
    "establish",
    "arrival",
    "door",
    "classroom",
    "aquarium",
    "afternoon-establish",
    "aula",
    "balcony",
    "gym",
    "swing",
    "drum",
    "courtyard",
    "sports",
    "departure",
    "katharinen-corner",
  ] as const) {
    const shot = schoolFilmShot(id);
    if (shot.part !== part) {
      assert.equal(movieEnd, 32.5);
      part = shot.part;
      movieEnd = 0;
    }
    assert.equal(shot.at, movieEnd);
    const begin = schoolShotTime(shot.id, 0, 30).getTime();
    const finish = schoolShotTime(shot.id, shot.seconds * 30, 30).getTime();
    assert.ok(begin >= end && finish >= begin);
    assert.equal(finish === begin, id === "afternoon-establish");
    for (const frame of [shot.seconds * 15, 0, shot.seconds * 30, 1, 0]) {
      assert.equal(
        schoolShotTime(shot.id, frame, 30).getTime(),
        Math.trunc(begin + ((finish - begin) * frame) / (shot.seconds * 30)),
      );
    }
    end = finish;
    movieEnd += shot.seconds;
  }
  assert.equal(movieEnd, 53);
  assert.equal(schoolFilmShot("afternoon-establish").seconds, 2);
  assert.equal(schoolFilmShot("aula").seconds, 8);
  assert.equal(schoolFilmShot("balcony").seconds, 4);
  assert.equal(schoolFilmShot("aquarium").seconds, 9);
  assert.ok(
    schoolFilmBellEvents(30, 1800).every((e) => e.time !== "08:25"),
    "skipping off-screen lessons must not emit their bells",
  );
});

test("each part has its own bell coordinates; the aquarium and lunch do not ring or duck the ambience", () => {
  assert.deepEqual(
    schoolFilmBellEvents(30, 1020),
    schoolFilmBellEvents(30, 1800, 1),
  );
  assert.deepEqual(
    schoolFilmBellEvents(30, 1020).map((e) => [e.frame, e.time]),
    [[435, "07:30"]],
  );
  assert.deepEqual(schoolFilmBellEvents(30, 420, 2), []);
  assert.deepEqual(
    schoolFilmBellEvents(30, 600, 2).map((e) => [e.frame, e.time]),
    [[420, "13:30"]],
  );
  assert.deepEqual(
    schoolFilmBellEvents(30, 1170, 2).map((e) => [e.frame, e.time]),
    [[420, "13:30"]],
  );
  const afternoon = schoolShotTime("afternoon-establish", 0, 30);
  assert.equal(
    schoolShotTime("afternoon-establish", 89, 30).getTime(),
    afternoon.getTime(),
  );
  assert.equal(schoolShotTime("aula", 0, 30).getTime(), afternoon.getTime());
  const hands = analogClockAngles(afternoon);
  assert.ok(Math.abs(hands.hour + Math.PI / 6) < 1e-10);
  assert.equal(Math.abs(hands.minute), 0);
});

test("clock hands point from a shared center, clockwise, with fractional hour and minute motion", () => {
  const tip = (angle: number) =>
    new Vector3(0, 1, 0).applyAxisAngle(new Vector3(0, 0, 1), angle);
  const a = analogClockAngles(new Date("2026-05-13T07:30:00+02:00"));
  assert.ok(tip(a.minute).distanceTo(new Vector3(0, -1, 0)) < 1e-10);
  assert.ok(
    tip(a.hour).distanceTo(new Vector3(-Math.SQRT1_2, -Math.SQRT1_2, 0)) <
      1e-10,
  );
  const b = analogClockAngles(new Date("2026-05-13T03:00:00+02:00"));
  assert.ok(tip(b.hour).distanceTo(new Vector3(1, 0, 0)) < 1e-10);
  const c = analogClockAngles(new Date("2026-05-13T12:15:30.500+02:00"));
  assert.ok(Math.abs(c.minute + ((15 + 30.5 / 60) * Math.PI) / 30) < 1e-10);
  const winter = analogClockAngles(new Date("2026-01-13T06:30:00Z"));
  assert.equal(
    winter.hour,
    a.hour,
    "Berlin winter offset is +1, summer +2; never use the host timezone",
  );
});

test("new classroom clock is centered over the mirror, with a clear gap and room-facing normal", () => {
  const sink = classroomSink(),
    clock = classroomWallClock();
  assert.equal(clock.center[2], sink.z);
  assert.ok(
    clock.center[1] - clock.diameter / 2 >
      sink.mirrorBottom + sink.mirrorHeight + 0.1,
  );
  const face = new Vector3(0, 0, 1).applyAxisAngle(
    new Vector3(0, 1, 0),
    clock.yaw,
  );
  assert.ok(face.x > 0.999 && Math.abs(face.z) < 1e-10);
});
