import assert from "node:assert/strict";
import test from "node:test";
import { Euler, Quaternion, Vector3 } from "three";
import { PANEL_BANK_OFFSET, WING_ROWS, WING_SCALE, wingColumnX, wingSweep } from "../src/frog/craftLayout.ts";
import { cameraCollisionsAt, collisionsAt, courseClearanceAt, findFirstCameraCollision, findFirstCollision, findFirstCourseIntersection, findFirstHeadRigCollision, headRigClearanceAt, minimumPlanetClearanceAt } from "../src/frog/flightCollision.ts";
import { FLIGHT_DURATION, PASS_DURATION, PLANETS_BY_PASS, POV_PASS, STARS_BY_PASS, defaultCameraPosition, defaultCameraTarget, flightAttitude, flightDirection, flightPosition, onboardCameraPosition, onboardCameraTarget, oppositeSideCameraPosition, oppositeSideLookTarget, sideTrackCameraPosition, sideTrackLookTarget } from "../src/frog/flightPath.ts";
import { STUDIO_CAMERA_LENS_VIEW } from "../src/frog/studioCameraLayout.ts";
import type { Point3 } from "../src/frog/rigMath";

test("the frog, enlarged panels, dish, mast, and limbs clear every planet in every variant", () => {
  assert.equal(findFirstCollision(PLANETS_BY_PASS, 120), null);
  for (let frame = 0; frame < FLIGHT_DURATION * 30; frame++) {
    for (const variant of ["balanced", "swept", "voyager"] as const) {
      assert.deepEqual(collisionsAt(frame / 30, variant), []);
    }
  }
});

test("the separate rear panel bank participates in planet collision checks", () => {
  const side = 1;
  const local = new Vector3(wingColumnX("balanced", side, 2) * WING_SCALE[0], WING_ROWS[0] * WING_SCALE[1], -PANEL_BANK_OFFSET)
    .applyEuler(new Euler(0, 0, side * wingSweep("balanced")))
    .add(new Vector3(side * 1.03, 0.20, -0.39))
    .applyEuler(new Euler(...flightAttitude(0)))
    .add(new Vector3(...flightPosition(0)));
  const testPlanets = PLANETS_BY_PASS.map((pass) => [...pass]);
  testPlanets[0] = [{ kind: "rocky", center: [local.x, local.y, local.z], radius: 0.1 }];
  assert.ok(collisionsAt(0, "balanced", testPlanets).some((hit) => hit.component.includes("rear panel")));
});

test("the observing head clears the antenna and dish throughout every variant", () => {
  assert.equal(findFirstHeadRigCollision(), null);
  let minimum = Infinity;
  for (let frame = 0; frame < FLIGHT_DURATION * 30; frame++) {
    for (const variant of ["balanced", "swept", "voyager"] as const) {
      minimum = Math.min(minimum, headRigClearanceAt(frame / 30, variant));
    }
  }
  assert.ok(minimum > 0.05);
});

test("large planets stay well outside the whole spacecraft during every pass", () => {
  for (const planets of PLANETS_BY_PASS) {
    for (const planet of planets) assert.ok(planet.radius >= 8);
  }
  let closestSurface = Infinity;
  for (let frame = 0; frame < FLIGHT_DURATION * 30; frame++) {
    for (const variant of ["balanced", "swept", "voyager"] as const) {
      closestSurface = Math.min(closestSurface, minimumPlanetClearanceAt(frame / 30, variant));
    }
  }
  assert.ok(closestSurface > 6, `Closest spacecraft/planet gap was ${closestSurface.toFixed(2)}`);
});

test("featured stars remain distant point sources rather than nearby spherical obstacles", () => {
  for (const stars of STARS_BY_PASS) {
    for (const star of stars) {
      assert.ok(star.radius <= 0.5);
      assert.ok(star.haloSize > star.radius * 100);
      for (let second = 0; second <= PASS_DURATION; second++) {
        const frog = new Vector3(...flightPosition(second));
        const surfaceDistance = frog.distanceTo(new Vector3(...star.center)) - star.radius;
        assert.ok(surfaceDistance > 100, `${star.kind} came within ${surfaceDistance.toFixed(1)} scene units`);
      }
    }
  }
});

test("the forward and backward course beams never meet a planet", () => {
  assert.equal(findFirstCourseIntersection(PLANETS_BY_PASS, 120, 2), null);
  for (const planets of PLANETS_BY_PASS) {
    for (const planet of planets) {
      for (let sample = 0; sample <= PASS_DURATION * 120; sample++) {
        const passSeconds = Math.min(PASS_DURATION - 1e-6, sample / 120);
        for (const variant of ["balanced", "swept", "voyager"] as const) {
          assert.ok(courseClearanceAt(passSeconds, planet, variant, passSeconds).clearance >= 2);
        }
      }
    }
  }
});

test("the unbounded course rejects a planet in a wing's path beyond the filmed route", () => {
  const side = 1;
  const wing = new Vector3(wingColumnX("balanced", side, 2) * WING_SCALE[0], WING_ROWS[1] * WING_SCALE[1], PANEL_BANK_OFFSET)
    .applyEuler(new Euler(0, 0, side * wingSweep("balanced")))
    .add(new Vector3(side * 1.03, .20, -.39))
    .applyEuler(new Euler(...flightAttitude(0)))
    .add(new Vector3(...flightPosition(0)));
  const distant = wing.addScaledVector(new Vector3(...flightDirection(0)).normalize(), 300);
  const planet = { kind: "rocky" as const, center: distant.toArray() as Point3, radius: .5 };
  assert.ok(courseClearanceAt(0, planet).clearance > 2);
  const envelope = courseClearanceAt(0, planet, "balanced", 0);
  assert.ok(envelope.clearance < 0 && envelope.component.includes("panel"));
  const blocked = PLANETS_BY_PASS.map((pass) => [...pass]);
  blocked[0] = [planet];
  assert.ok(findFirstCourseIntersection(blocked, 120, 2));
});

test("the course beam detects planets beyond either end of the filmed route", () => {
  const ahead = PLANETS_BY_PASS.map((pass) => [...pass]);
  ahead[0] = [{ kind: "blue-gas", center: flightPosition(10), radius: 3 }];
  const forwardHit = findFirstCourseIntersection(ahead);
  assert.ok(forwardHit);
  assert.equal(forwardHit.direction, "ahead");

  const behind = PLANETS_BY_PASS.map((pass) => [...pass]);
  behind[0] = [{ kind: "blue-gas", center: flightPosition(-10), radius: 3 }];
  const backwardHit = findFirstCourseIntersection(behind);
  assert.ok(backwardHit);
  assert.equal(backwardHit.direction, "behind");
});

test("the moving camera clears the frog, rig, planets, and rings for the entire film", () => {
  assert.equal(findFirstCameraCollision(PLANETS_BY_PASS, 120), null);
  for (let frame = 0; frame < FLIGHT_DURATION * 30; frame++) {
    const seconds = frame / 30;
    const camera = defaultCameraPosition(seconds);
    for (const variant of ["balanced", "swept", "voyager"] as const) {
      assert.deepEqual(cameraCollisionsAt(camera, seconds, variant, PLANETS_BY_PASS, seconds >= POV_PASS * PASS_DURATION), []);
    }
  }
});

test("the final feed originates at the studio lens and only exempts its own housing", () => {
  assert.equal(PLANETS_BY_PASS.length, FLIGHT_DURATION / PASS_DURATION);
  assert.equal(STARS_BY_PASS.length, FLIGHT_DURATION / PASS_DURATION);
  const seconds = POV_PASS * PASS_DURATION + 2;
  const local = new Vector3(...onboardCameraPosition(seconds))
    .sub(new Vector3(...flightPosition(2)))
    .applyQuaternion(new Quaternion().setFromEuler(new Euler(...flightAttitude(seconds))).invert());
  assert.ok(local.distanceTo(new Vector3(...STUDIO_CAMERA_LENS_VIEW)) < 1e-8);
  const view = new Vector3(...onboardCameraTarget(seconds)).sub(new Vector3(...onboardCameraPosition(seconds))).normalize();
  assert.ok(view.dot(new Vector3(...flightDirection(2)).normalize()) > 0.98);
  assert.ok(cameraCollisionsAt(onboardCameraPosition(seconds), seconds, "balanced").some((hit) => hit.obstacle === "studio camera"));
  assert.deepEqual(cameraCollisionsAt(onboardCameraPosition(seconds), seconds, "balanced", PLANETS_BY_PASS, true), []);
});

test("camera clipping against both the craft and a planet is rejected", () => {
  const onFrog = cameraCollisionsAt(flightPosition(2), 2, "balanced");
  assert.ok(onFrog.some((hit) => hit.obstacle === "torso"));

  const blocked = PLANETS_BY_PASS.map((pass) => [...pass]);
  blocked[0] = [{ kind: "blue-gas", center: defaultCameraPosition(0), radius: 2 }];
  const collision = findFirstCameraCollision(blocked, 120);
  assert.ok(collision);
  assert.equal(collision.obstacle, "blue-gas");
});

test("a planet placed across the flight path is rejected", () => {
  const blocked = PLANETS_BY_PASS.map((pass) => [...pass]);
  blocked[1] = [{ kind: "blue-gas", center: flightPosition(2.5), radius: 3 }];
  const collision = findFirstCollision(blocked, 120);
  assert.ok(collision);
  assert.equal(collision.pass, 1);
  assert.ok(collisionsAt(PASS_DURATION + 2.5, "balanced", blocked).some((hit) => hit.clearance < 0));
});

test("a ring crossing a wing is rejected even when its planet sphere is distant", () => {
  const blocked = PLANETS_BY_PASS.map((pass) => [...pass]);
  blocked[0] = [{
    kind: "ringed-warm",
    center: [-1, -7, -30],
    radius: 1,
    ring: { innerRadius: 6.5, outerRadius: 8.5, rotation: [0, 0, 0] },
  }];
  const collision = findFirstCollision(blocked, 120);
  assert.ok(collision);
  assert.equal(collision.pass, 0);
  assert.equal(collision.planet, "ringed-warm");
});

test("the tilted ring's collision plane follows its planet's visible spin axis", () => {
  const planet = PLANETS_BY_PASS[0][0];
  assert.ok(planet.ring && planet.orientation);
  const ringPoint = new Vector3((planet.ring.innerRadius + planet.ring.outerRadius) / 2, 0, 0)
    .applyEuler(new Euler(...planet.ring.rotation))
    .applyEuler(new Euler(...planet.orientation))
    .add(new Vector3(...planet.center));
  assert.ok(cameraCollisionsAt(ringPoint.toArray() as Point3, 0, "balanced")
    .some((hit) => hit.obstacle === "ringed-warm" && hit.clearance < 0.001));
});

test("the 18-second cut changes the camera viewing angle decisively", () => {
  const viewDirection = (seconds: number) => new Vector3(...defaultCameraTarget(seconds))
    .sub(new Vector3(...defaultCameraPosition(seconds)))
    .normalize();
  const outgoing = viewDirection(3 * PASS_DURATION - 1 / 30);
  const incoming = viewDirection(3 * PASS_DURATION);
  assert.ok(outgoing.angleTo(incoming) > Math.PI / 3);
});

const lineOfSightGap = (passSeconds: number) => {
  const frog = new Vector3(...flightPosition(passSeconds));
  const camera = new Vector3(...sideTrackCameraPosition(frog.toArray() as Point3, passSeconds));
  const planet = new Vector3(...PLANETS_BY_PASS[3][0].center);
  const ray = frog.clone().sub(camera);
  const along = planet.clone().sub(camera).dot(ray) / ray.lengthSq();
  return { along, gap: planet.distanceTo(camera.clone().addScaledVector(ray, along)) };
};

test("side follow reads left to right and the planet only briefly occludes the frog", () => {
  const planetRadius = PLANETS_BY_PASS[3][0].radius;
  for (const t of [0, 1.5, 5, PASS_DURATION - 0.01]) {
    assert.ok(lineOfSightGap(t).gap > planetRadius);
  }
  const middle = lineOfSightGap(3);
  assert.ok(middle.along > 0 && middle.along < 1);
  assert.ok(middle.gap < planetRadius);

  const screenPosition = (t: number) => {
    const frog = new Vector3(...flightPosition(t));
    const camera = new Vector3(...sideTrackCameraPosition(frog.toArray() as Point3, t));
    const target = new Vector3(...sideTrackLookTarget(frog.toArray() as Point3, t));
    const right = target.clone().sub(camera).normalize().cross(new Vector3(0, 1, 0)).normalize();
    return frog.sub(target).dot(right);
  };
  assert.ok(screenPosition(0) < screenPosition(PASS_DURATION - 0.01));
  const viewAngle = (t: number) => {
    const frog = flightPosition(t);
    const camera = sideTrackCameraPosition(frog, t);
    return Math.atan2(camera[2] - frog[2], frog[0] - camera[0]);
  };
  assert.ok(Math.abs(viewAngle(0) - viewAngle(PASS_DURATION - 0.01)) > 0.9);
});

test("opposite-side orbit starts near the front and passes behind its planet without camera clipping", () => {
  const planet = PLANETS_BY_PASS[4][0];
  const sightline = (t: number) => {
    const frog = new Vector3(...flightPosition(t));
    const camera = new Vector3(...oppositeSideCameraPosition(frog.toArray() as Point3, t));
    const center = new Vector3(...planet.center);
    const ray = frog.clone().sub(camera);
    const along = center.clone().sub(camera).dot(ray) / ray.lengthSq();
    return { along, gap: center.distanceTo(camera.clone().addScaledVector(ray, along)) };
  };
  assert.ok(sightline(0).gap > planet.radius);
  assert.ok(sightline(3).along > 0 && sightline(3).along < 1);
  assert.ok(sightline(3).gap < 0.1);
  assert.ok(sightline(PASS_DURATION - 0.01).gap > planet.radius);

  let minimumCameraClearance = Infinity;
  for (let frame = 0; frame < PASS_DURATION * 120; frame++) {
    const t = frame / 120;
    const frog = flightPosition(t);
    const camera = new Vector3(...oppositeSideCameraPosition(frog, t));
    minimumCameraClearance = Math.min(minimumCameraClearance, camera.distanceTo(new Vector3(...planet.center)) - planet.radius);
  }
  assert.ok(minimumCameraClearance > 0.25);

  const orbitAngle = (t: number) => {
    const frog = flightPosition(t);
    const camera = oppositeSideCameraPosition(frog, t);
    return Math.atan2(camera[0] - frog[0], camera[2] - frog[2]);
  };
  assert.ok(orbitAngle(0) < 0.2);
  assert.ok(orbitAngle(PASS_DURATION - 0.01) > 1.6);
  assert.notDeepEqual(oppositeSideLookTarget(flightPosition(0), 0), oppositeSideLookTarget(flightPosition(PASS_DURATION - 0.01), PASS_DURATION - 0.01));
});
