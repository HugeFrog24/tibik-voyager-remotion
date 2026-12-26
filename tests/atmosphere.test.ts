import assert from "node:assert/strict";
import test from "node:test";
import { atmosphereState } from "../src/neighborhood/atmosphereState.ts";
import {
  createAtmosphereSky,
  updateAtmosphereSky,
  disposeAtmosphereSky,
} from "../src/neighborhood/atmosphereSky.ts";
import { movieTimeAtFrame } from "../src/neighborhood/movieClock.ts";

const stateAt = (time: string) =>
  atmosphereState(
    new Date(`2026-05-13T${time}+02:00`),
    51.474116,
    11.9173178,
    2.2826,
  );

test("low sun is orange, high sun is neutral, and night has no direct solar energy", () => {
  for (const s of [stateAt("05:45:00"), stateAt("20:35:00")]) {
    assert.ok(s.altitude > 0 && s.altitude < 4);
    assert.ok(
      s.sunColor.r > s.sunColor.g * 3 && s.sunColor.g > s.sunColor.b * 3,
    );
    assert.ok(s.directIntensity > 0);
  }
  const noon = stateAt("13:08:42"),
    night = stateAt("00:00:00");
  assert.ok(noon.sunColor.b / noon.sunColor.r > 0.88);
  assert.ok(noon.directIntensity > stateAt("05:45:00").directIntensity * 3);
  assert.equal(night.directIntensity, 0);
  assert.equal(night.daylight, 0);
});

test("sky uniforms and lighting are independent of frame order, FPS and shot start", () => {
  const sky = createAtmosphereSky();
  const uniformsSnapshot = () =>
    JSON.stringify(
      Object.fromEntries(
        Object.entries(sky.material.uniforms).map(([k, u]) => [
          k,
          k === "cloudVolume" ? "fixed 128-cubed density" : u,
        ]),
      ),
    );
  const clock = { start: "2026-05-13T00:00:00+02:00", timeScale: 3600 };
  const snapshot = (frame: number) => {
    const s = atmosphereState(
      movieTimeAtFrame(clock, frame, 30),
      51.474116,
      11.9173178,
      2.2826,
    );
    updateAtmosphereSky(sky, s);
    return uniformsSnapshot();
  };
  const expected = new Map(
    [0, 172, 394, 617, 719].map((f) => [f, snapshot(f)]),
  );
  for (const f of [617, 0, 394, 719, 172, 617, 0])
    assert.equal(snapshot(f), expected.get(f));
  const sameDate = movieTimeAtFrame(clock, 172, 30);
  const frozen = atmosphereState(
    movieTimeAtFrame({ start: sameDate.toISOString(), timeScale: 0 }, 250, 60),
    51.474116,
    11.9173178,
    2.2826,
  );
  assert.deepEqual(
    frozen,
    atmosphereState(sameDate, 51.474116, 11.9173178, 2.2826),
  );
  const old = snapshot(0);
  updateAtmosphereSky(sky, stateAt("13:08:42"));
  assert.notEqual(
    uniformsSnapshot(),
    old,
    "a paused-frame date change refreshes the sky",
  );
  assert.ok(!sky.material.fragmentShader.includes("760.0 * sundisc"));
  assert.ok(sky.material.fragmentShader.includes("mix(atmosphereNight"));
  disposeAtmosphereSky(sky);
});
