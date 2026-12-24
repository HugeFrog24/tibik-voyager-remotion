import assert from "node:assert/strict";
import test from "node:test";
import { getTimes } from "suncalc";
import { formatMovieTime, movieTimeAtFrame, schoolDayStatus } from "../src/neighborhood/movieClock.ts";
import { SCHOOL_CALENDAR_2026 } from "../src/neighborhood/schoolCalendar2026.ts";
import { solarLighting } from "../src/neighborhood/solarLighting.ts";

test("movie time is seekable, independent of render order, and displays Berlin daylight-saving changes", () => {
  const clock = { start: "2026-05-13T11:20:00+02:00", timeScale: 1 };
  assert.equal(movieTimeAtFrame(clock, 1800, 30).toISOString(), "2026-05-13T09:21:00.000Z");
  for (const frame of [719, 0, 300, 30, 0, 719]) assert.ok(Math.abs(movieTimeAtFrame(clock, frame, 30).getTime() - Date.parse(clock.start) - frame / 30 * 1000) < 1);
  assert.match(formatMovieTime(movieTimeAtFrame({ start: "2026-03-29T01:59:30+01:00", timeScale: 1 }, 1800, 30)), /03:00:30/);
  assert.equal(movieTimeAtFrame({ ...clock, timeScale: 0 }, 300, 30).getTime(), Date.parse(clock.start));
  assert.equal(movieTimeAtFrame({ start: "2026-05-13T00:00:00+02:00", timeScale: 3600 }, 360, 30).toISOString(), "2026-05-13T10:00:00.000Z");
  assert.throws(() => movieTimeAtFrame({ ...clock, start: "2026-05-13T11:20:00" }, 0, 30));
});

test("school-day filtering uses local dates, inclusive state vacations, holiday dates and explicit school closures", () => {
  const status = (day: string) => schoolDayStatus(new Date(`${day}T08:00:00+02:00`), SCHOOL_CALENDAR_2026);
  assert.equal(status("2026-05-13"), "school-day");
  assert.equal(status("2026-05-14"), "holiday");
  assert.equal(status("2026-05-16"), "weekend");
  for (const day of ["2026-01-05", "2026-02-06", "2026-03-30", "2026-05-26", "2026-05-29", "2026-08-14", "2026-10-30", "2026-12-31"]) assert.equal(status(day), "school-break", day);
  assert.equal(status("2026-08-17"), "school-day");
  assert.equal(status("2027-01-04"), "unknown", "never assume an unresearched year's holiday calendar is empty");
  assert.equal(schoolDayStatus(new Date("2026-05-15T08:00:00+02:00"), { ...SCHOOL_CALENDAR_2026, schoolClosures: ["2026-05-15"] }), "school-closure");
  assert.equal(schoolDayStatus(new Date("2026-05-15T22:30:00Z"), SCHOOL_CALENDAR_2026), "weekend", "Berlin is already on Saturday");
});

test("the astronomical sun has the correct east/west orientation, follows sunrise/set, and switches off at night", () => {
  const lat = 51.474116, lon = 11.9173178, date = new Date("2026-05-13T11:20:00+02:00");
  const sun = solarLighting(date, lat, lon), times = getTimes(date, lat, lon, 0, 120);
  // Independent USNO one-day ephemeris for this coordinate/date, UTC+2:
  // https://aa.usno.navy.mil/api/rstt/oneday?date=2026-05-13&coords=51.474116,11.9173178&tz=2
  assert.ok(Math.abs(times.sunrise!.getTime() - Date.parse("2026-05-13T05:24:00+02:00")) < 90_000);
  assert.ok(Math.abs(times.sunset!.getTime() - Date.parse("2026-05-13T20:54:00+02:00")) < 90_000);
  assert.ok(sun.azimuth > 130 && sun.azimuth < 145 && sun.altitude > 48 && sun.altitude < 53);
  assert.ok(sun.direction[0] > 0 && sun.direction[1] > 0 && sun.direction[2] > 0, "11:20 sun is southeast and above ground");
  assert.ok(Math.abs(Math.hypot(...sun.direction) - 1) < 1e-10);
  const grid = solarLighting(date, lat, lon, 2.2826);
  const gridBearing = Math.atan2(grid.direction[0], -grid.direction[2]) * 180 / Math.PI;
  assert.ok(Math.abs(gridBearing - sun.azimuth + 2.2826) < 1e-9, "true north must be corrected to the retained UTM grid");
  const rise = solarLighting(times.sunrise!, lat, lon), set = solarLighting(times.sunset!, lat, lon);
  assert.ok(rise.direction[0] > 0 && set.direction[0] < 0, "rises east, sets west");
  assert.ok(Math.abs(rise.altitude) < 1 && Math.abs(set.altitude) < 1);
  const night = solarLighting(new Date("2026-05-13T00:00:00+02:00"), lat, lon);
  assert.equal(night.directIntensity, 0);
  assert.equal(night.daylight, 0);
  assert.throws(() => solarLighting(new Date("invalid"), lat, lon));
});
