import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SCHOOL_CALENDAR_2026 } from "../src/neighborhood/schoolCalendar2026.ts";
import { SCHOOL_BELL_DURATION_SECONDS, SCHOOL_LESSONS, schoolBellEvents } from "../src/neighborhood/schoolBellSchedule.ts";

test("the user's eight lessons produce exactly sixteen automatic start/end bells and none after 15:10", () => {
  const clock = { start: "2026-05-13T00:00:00+02:00", timeScale: 3600 };
  const events = schoolBellEvents(clock, 30, 720, SCHOOL_CALENDAR_2026);
  assert.equal(SCHOOL_LESSONS.length, 8);
  assert.equal(events.length, 16);
  assert.deepEqual(events.map(e => e.time), SCHOOL_LESSONS.flat());
  assert.equal(events.at(-1)!.time, "15:10");
  assert.ok(events.every(e => e.lesson <= 8));
  assert.ok(events.every(e => new Date(e.instant).toISOString().slice(0, 10) === "2026-05-13"));
  assert.equal(schoolBellEvents({ start: "2026-05-13T11:19:55+02:00", timeScale: 1 }, 30, 600, SCHOOL_CALENDAR_2026)[0].frame, 150);
  assert.equal(schoolBellEvents({ start: "2026-05-13T11:20:01+02:00", timeScale: 1 }, 30, 600, SCHOOL_CALENDAR_2026)[0].frame, -30, "a movie starting inside a ring keeps its audible tail");
  assert.equal(schoolBellEvents({ start: "2026-05-13T11:20:06+02:00", timeScale: 1 }, 30, 600, SCHOOL_CALENDAR_2026)[0].frame, -180, "the supplied recording's tail extends beyond the old placeholder duration");
});

test("the bell schedule skips weekends, statutory holidays, vacations, known school closures and unresearched years", () => {
  for (const day of ["2026-05-14", "2026-05-16", "2026-05-26", "2026-08-14", "2026-11-30", "2027-01-04"]) {
    assert.deepEqual(schoolBellEvents({ start: `${day}T00:00:00+02:00`, timeScale: 3600 }, 30, 690, SCHOOL_CALENDAR_2026), [], day);
  }
  const clock = { start: "2026-05-15T00:00:00+02:00", timeScale: 3600 };
  assert.deepEqual(schoolBellEvents(clock, 30, 720, { ...SCHOOL_CALENDAR_2026, schoolClosures: ["2026-05-15"] }), []);
  assert.deepEqual(schoolBellEvents({ ...clock, timeScale: 0 }, 30, 720, SCHOOL_CALENDAR_2026), []);
  // Winter UTC+1: 07:30 local is 06:30 UTC, independent of the host time zone.
  const winter = schoolBellEvents({ start: "2026-02-09T00:00:00+01:00", timeScale: 3600 }, 30, 720, SCHOOL_CALENDAR_2026);
  assert.equal(new Date(winter[0].instant).toISOString(), "2026-02-09T06:30:00.000Z");
});

test("the supplied bell is byte-identical, retains its normalized float samples, and fits the scheduled duration", () => {
  const wav = readFileSync(new URL("../public/neighborhood/halle-oebisfelder/school-bell.wav", import.meta.url));
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.equal(wav.toString("ascii", 8, 12), "WAVE");
  assert.equal(createHash("sha256").update(wav).digest("hex"), "db79d91b9e8055f9c0711112bfbd000d9a2e0556193ab4643852e8ae0f892b37");
  assert.equal(wav.readUInt16LE(20), 3, "IEEE float WAV preserved");
  assert.equal(wav.readUInt16LE(22), 2);
  assert.equal(wav.readUInt32LE(24), 44100);
  assert.equal(wav.readUInt16LE(34), 32);
  assert.equal(wav.readUInt32LE(40) / (44100 * 2 * 4), SCHOOL_BELL_DURATION_SECONDS);
  let peak = 0;
  for (let offset = 44; offset < wav.length; offset += 4) peak = Math.max(peak, Math.abs(wav.readFloatLE(offset)));
  assert.ok(Math.abs(20 * Math.log10(peak) + 0.1) < 0.02);
});
