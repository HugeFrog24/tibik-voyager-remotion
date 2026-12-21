import assert from "node:assert/strict";
import test from "node:test";
import { Euler, PerspectiveCamera, Vector3 } from "three";
import { ANTENNA_TIP, WING_ROWS, WING_SCALE, dishPosition, wingColumnX, wingSweep, type CraftVariant } from "../src/frog/craftLayout.ts";
import { cameraCollisionsAt } from "../src/frog/flightCollision.ts";
import { FLIGHT_DURATION, PASS_DURATION, PLANETS_BY_PASS, POV_PASS, WIDE_PASS, defaultCameraPosition, defaultCameraTarget, flightAttitude, flightPosition, passIndexAt } from "../src/frog/flightPath.ts";
import { portraitCameraPosition, portraitCameraTarget, portraitFovAt } from "../src/frog/portraitCamera.ts";
import type { Point3 } from "../src/frog/rigMath.ts";

const variants = ["balanced", "swept", "voyager"] as const;

test("the portrait camera avoids the craft, rig, planets, and rings throughout the film", () => {
  for (let frame = 0; frame < FLIGHT_DURATION * 30; frame++) {
    const seconds = frame / 30;
    const camera = portraitCameraPosition(seconds);
    for (const variant of variants) {
      assert.deepEqual(cameraCollisionsAt(camera, seconds, variant, PLANETS_BY_PASS, passIndexAt(seconds) === POV_PASS), []);
    }
  }
});

const worldPoint = (local: Point3, seconds: number) => new Vector3(...local)
  .applyEuler(new Euler(...flightAttitude(seconds)))
  .add(new Vector3(...flightPosition(seconds % PASS_DURATION)));

const craftOutline = (seconds: number, variant: CraftVariant) => {
  const points: Vector3[] = [
    worldPoint([0, 4.0, 0], seconds),
    worldPoint(ANTENNA_TIP, seconds),
    worldPoint(dishPosition(variant), seconds),
    worldPoint([-1.15, -3.4, 1], seconds),
    worldPoint([1.15, -3.4, 1], seconds),
  ];
  for (const side of [-1, 1] as const) {
    for (const row of WING_ROWS) {
      for (const column of [0, 2]) {
        const x = wingColumnX(variant, side, column) + side * .385;
        const y = row + Math.sign(row) * .51;
        const point = new Vector3(x * WING_SCALE[0], y * WING_SCALE[1], .36)
          .applyEuler(new Euler(0, 0, side * wingSweep(variant)))
          .add(new Vector3(side * 1.03, .20, -.39));
        points.push(worldPoint(point.toArray() as Point3, seconds));
      }
    }
  }
  return points;
};

test("the complete spacecraft remains inside the portrait frame during clear flyby views", () => {
  for (let frame = 0; frame < POV_PASS * PASS_DURATION * 30; frame += 3) {
    const seconds = frame / 30;
    // Both side-follow passes intentionally hide the frog behind a planet briefly.
    if ([3, 4].includes(passIndexAt(seconds)) && seconds % PASS_DURATION > 2.3 && seconds % PASS_DURATION < 3.8) continue;
    const camera = new PerspectiveCamera(portraitFovAt(seconds), 9 / 16, .1, 200);
    camera.position.set(...portraitCameraPosition(seconds));
    camera.lookAt(...portraitCameraTarget(seconds));
    camera.updateMatrixWorld();
    for (const variant of variants) {
      for (const point of craftOutline(seconds, variant)) {
        const projected = point.clone().project(camera);
        assert.ok(Math.abs(projected.x) < 1.02 && Math.abs(projected.y) < 1.02,
          `pass ${passIndexAt(seconds)} frame ${frame} ${variant}: ${projected.x.toFixed(2)}, ${projected.y.toFixed(2)}`);
      }
    }
  }
});

test("the portrait POV keeps the blue planet in the central area reserved by its HUD", () => {
  const planet = PLANETS_BY_PASS[POV_PASS][0];
  for (let frame = POV_PASS * PASS_DURATION * 30; frame < FLIGHT_DURATION * 30; frame += 3) {
    const seconds = frame / 30;
    const camera = new PerspectiveCamera(portraitFovAt(seconds), 9 / 16, .1, 200);
    camera.position.set(...portraitCameraPosition(seconds));
    camera.lookAt(...portraitCameraTarget(seconds));
    camera.updateMatrixWorld();
    const center = new Vector3(...planet.center).project(camera);
    assert.ok(Math.abs(center.x) < .20 && Math.abs(center.y) < .20);
  }
});

test("the frog's body stays clear of common vertical-video interface borders", () => {
  for (let frame = 0; frame < POV_PASS * PASS_DURATION * 30; frame += 3) {
    const seconds = frame / 30;
    const camera = new PerspectiveCamera(portraitFovAt(seconds), 9 / 16, .1, 200);
    camera.position.set(...portraitCameraPosition(seconds));
    camera.lookAt(...portraitCameraTarget(seconds));
    camera.updateMatrixWorld();
    const body = worldPoint([0, .1, 0], seconds).project(camera);
    const top = (1 - body.y) / 2;
    assert.ok(Math.abs(body.x) < .88 && top > .14 && top < .65,
      `body entered social UI at frame ${frame}: ${body.x.toFixed(2)}, ${top.toFixed(2)}`);
  }
});

test("the new wide pass crosses the open sky left to right in both formats", () => {
  for (const portrait of [true, false]) {
    const screenX = (t: number) => {
      const seconds = WIDE_PASS * PASS_DURATION + t;
      const camera = new PerspectiveCamera(portrait ? portraitFovAt(seconds) : 36, portrait ? 9 / 16 : 16 / 9, .1, 750);
      camera.position.set(...(portrait ? portraitCameraPosition(seconds) : defaultCameraPosition(seconds)));
      camera.lookAt(...(portrait ? portraitCameraTarget(seconds) : defaultCameraTarget(seconds)));
      camera.updateMatrixWorld();
      return worldPoint([0, .1, 0], seconds).project(camera).x;
    };
    assert.ok(screenX(0) < screenX(5.99) - .10);
  }
});
