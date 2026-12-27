import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  Box3,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Frustum,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Vector3,
} from "three";
import {
  schoolDeparturePlan,
  schoolDepartureCamera,
} from "../src/neighborhood/schoolDepartureLayout.ts";
import { schoolKatharinenDeparturePlan } from "../src/neighborhood/schoolKatharinenCornerLayout.ts";
import { plushWalkPose, plushWalkRoot } from "../src/frog/plushWalk.ts";
import { schoolArrivalLayout } from "../src/neighborhood/schoolArrivalLayout.ts";
import { plushFootPoints } from "../src/frog/plushFinGeometry.ts";
import { FROG_ANATOMY, solveTwoBone } from "../src/frog/rigMath.ts";
import {
  westPavingZones,
  pointInGroundPolygon,
} from "../src/neighborhood/schoolWestGroundsLayout.ts";
import {
  markedFlowerBedLayout,
  westGardenPlanters,
} from "../src/neighborhood/schoolWestGardenLayout.ts";
import { perimeterFenceRoutes } from "../src/neighborhood/perimeterFenceLayout.ts";
import { katharinenLayout } from "../src/neighborhood/katharinenLayout.ts";
import {
  schoolFilmShot,
  schoolShotTime,
  schoolFilmBellEvents,
} from "../src/neighborhood/schoolFilmSchedule.ts";
import { solarLighting } from "../src/neighborhood/solarLighting.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
import { treeInventory } from "./helpers/treeInventory.ts";
import {
  TRANSIT_DIMENSIONS,
  TRANSIT_PARKING,
} from "../src/neighborhood/fordTransitLayout.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const plan = schoolDeparturePlan(data),
  sides = ["left", "right"] as const;
const arrivalPath = schoolArrivalLayout(data).path,
  departureCruiseSpeed =
    arrivalPath.getPointAt(1).distanceTo(arrivalPath.getPointAt(0.35)) /
    (5.55 - 1.11);
const world = (p: Vector3, pose: ReturnType<typeof plushWalkPose>) =>
  p
    .clone()
    .multiplyScalar(pose.scale)
    .applyQuaternion(pose.rotation)
    .add(pose.position);

test("the departure opens mid-stride at the same entrance position, with a visibly raised sole", () => {
  const pose = plushWalkPose(plan, 0),
    opening = schoolArrivalLayout(data).path.getPointAt(1),
    root = plushWalkRoot(plan.path, plan.settings, 0);
  assert.ok(root.position.distanceTo(opening) < 1e-10);
  assert.equal(pose.moving, 1, "no on-screen gait fade-in");
  assert.equal(
    Object.values(pose.feet).filter((foot) => foot.planted).length,
    1,
  );
  assert.ok(
    Math.abs(
      (plan.settings.end - plan.settings.start) / plan.settings.steps - 0.4625,
    ) < 1e-12,
  );
  const foot = Object.values(pose.feet).find((f) => !f.planted)!;
  const clearance = Math.min(
    ...plushFootPoints(pose.scale, foot.yaw, foot.pitch).map(
      (p) =>
        foot.ankle.y +
        p.y -
        plan.ground(foot.ankle.x + p.x, foot.ankle.z + p.z),
    ),
  );
  assert.ok(clearance > 0.05, `opening sole only ${clearance}m above paving`);
  const view = schoolDepartureCamera(data, 0),
    camera = new PerspectiveCamera(view.fov, 1080 / 1920, view.near, 3000);
  camera.position.copy(view.eye);
  camera.lookAt(view.target);
  camera.updateMatrixWorld();
  // Principal-point offsets cancel when measuring the relative vertical gap.
  const lifted = foot.ankle.clone().project(camera),
    onGround = foot.ankle
      .clone()
      .add(new Vector3(0, -clearance, 0))
      .project(camera);
  const pixels = (Math.abs(lifted.y - onGround.y) * 1920) / 2;
  assert.ok(pixels > 8, `opening lift reads as only ${pixels}px`);
  console.log("Departure opening stride:", { clearance, pixels });
});

for (const { plan, seconds, steps, label } of [
  {
    plan: schoolDeparturePlan(data),
    seconds: 6,
    steps: 12,
    label: "west entrance",
  },
  {
    plan: schoolKatharinenDeparturePlan(data),
    seconds: 5,
    steps: 10,
    label: "Zerbster frontage",
  },
])
  test(`${label} actual IK soles stay fixed through moving stance, at 60fps and after seeks`, () => {
    const previous = new Map<string, { points: Vector3[]; body: Vector3 }>(),
      sole = plushFootPoints(1, 0).filter((_, i) => i % 37 === 0);
    const neutralInverse = new Quaternion().setFromAxisAngle(
      new Vector3(1, 0, 0),
      Math.PI / 2,
    );
    let compared = 0,
      bodyTravel = 0,
      maxSlide = 0;
    for (let f = 0; f <= seconds * 60; f++) {
      const pose = plushWalkPose(plan, f / 60);
      assert.ok(
        pose.legReach < FROG_ANATOMY.leg.thigh + FROG_ANATOMY.leg.shin - 0.025,
        `unreachable leg at ${f}`,
      );
      for (const [i, name] of sides.entries()) {
        const foot = pose.feet[name],
          sign = i === 0 ? -1 : 1;
        const ik = solveTwoBone(
          [sign * 0.56, -0.63, 0.01],
          pose.targets[name === "left" ? "leftAnkle" : "rightAnkle"],
          0.88,
          0.86,
          [sign * 1.46, -1.08, 0.07],
        );
        const ankle = world(new Vector3(...ik.end), pose);
        assert.ok(
          ankle.distanceTo(foot.ankle) < 1e-10,
          "rendered IK end must reach its anchor",
        );
        if (!foot.planted) continue;
        const orientation = pose.rotation
          .clone()
          .multiply(new Quaternion(...pose.footRotations[name]))
          .multiply(neutralInverse);
        const points = sole.map((p) =>
          p
            .clone()
            .multiplyScalar(pose.scale)
            .applyQuaternion(orientation)
            .add(ankle),
        );
        const key = `${name}-${foot.plant}`,
          old = previous.get(key);
        if (old) {
          compared++;
          bodyTravel = Math.max(bodyTravel, old.body.distanceTo(pose.position));
          points.forEach((p, i) => {
            maxSlide = Math.max(maxSlide, p.distanceTo(old.points[i]));
          });
        } else previous.set(key, { points, body: pose.position.clone() });
      }
    }
    assert.ok(
      compared > seconds * 60 && bodyTravel > 0.15,
      "test advancing body during support, not a stationary frog",
    );
    assert.equal(
      previous.size,
      steps + 2,
      "every visible support interval must be measured",
    );
    assert.ok(maxSlide < 1e-9, `sole slip ${maxSlide}m`);
    const expected = JSON.stringify(plushWalkPose(plan, 2.4));
    for (const t of [5.9, 0.2, 4, 0, 6]) plushWalkPose(plan, t);
    assert.equal(JSON.stringify(plushWalkPose(plan, 2.4)), expected);
    for (const fps of [24, 30, 60])
      assert.equal(
        JSON.stringify(plushWalkPose(plan, (2.4 * fps) / fps)),
        expected,
      );
    console.log("Departure stance:", { compared, bodyTravel, maxSlide });
  });

test("the broad fins stay on the west entrance paving and settle onto its terrain", () => {
  // Broad-phase cull only; membership still tests the actual retained paving polygons.
  const zones = westPavingZones().filter(
    (z) =>
      Math.max(...z.polygon.map((p) => p[0])) > -8 &&
      Math.min(...z.polygon.map((p) => p[0])) < -1 &&
      Math.max(...z.polygon.map((p) => p[1])) > 10 &&
      Math.min(...z.polygon.map((p) => p[1])) < 16,
  );
  let minClearance = Infinity,
    maxSwing = 0,
    support = 0;
  for (let f = 0; f <= 180; f += 2) {
    const pose = plushWalkPose(plan, f / 30);
    for (const foot of Object.values(pose.feet)) {
      let minimum = Infinity;
      for (const p of plushFootPoints(pose.scale, foot.yaw, foot.pitch)) {
        const x = foot.ankle.x + p.x,
          z = foot.ankle.z + p.z;
        assert.ok(
          zones.some((zone) => pointInGroundPolygon(x, z, zone.polygon)),
          `toe left paving at frame ${f}`,
        );
        minimum = Math.min(minimum, foot.ankle.y + p.y - plan.ground(x, z));
      }
      minClearance = Math.min(minClearance, minimum);
      assert.ok(minimum >= -1e-9, `buried sole at ${f}`);
      if (foot.planted) {
        support++;
        assert.ok(minimum < 1e-8, "floating support foot");
      } else maxSwing = Math.max(maxSwing, minimum);
    }
  }
  const k = katharinenLayout(data),
    [x, z] = k.world(k.skip.u, k.skip.out),
    destination = new Vector3(x, 0, z);
  assert.ok(
    plan.path.getPointAt(1).distanceTo(destination) <
      plan.path.getPointAt(0).distanceTo(destination),
  );
  const visibleTravel = plushWalkRoot(
    plan.path,
    plan.settings,
    6,
  ).position.distanceTo(plushWalkRoot(plan.path, plan.settings, 0).position);
  assert.ok(Math.abs(visibleTravel - 6 * departureCruiseSpeed) < 1e-10);
  assert.ok(
    plan.path.getLength() > visibleTravel,
    "unseen continuation beyond cut",
  );
  assert.ok(maxSwing > 0.07 && support > 100);
  console.log("Departure foot clearance:", { minClearance, maxSwing, support });
});

test("departure and Katharinen stay at cruise speed from frame zero through their cuts", () => {
  for (const [p, first, last, expected] of [
    [plan, 0, 6, departureCruiseSpeed],
    [schoolKatharinenDeparturePlan(data), 0, 5, 1.7 / (2.85 - 0.57)],
  ] as const) {
    for (let f = Math.round(first * 60); f <= last * 60; f++) {
      const t = f / 60;
      const speed =
        plushWalkRoot(p.path, p.settings, t + 0.0005).position.distanceTo(
          plushWalkRoot(p.path, p.settings, t).position,
        ) / 0.0005;
      assert.ok(
        Math.abs(speed - expected) < 1e-8,
        `stopped/slowed at ${t}s: ${speed}`,
      );
      assert.equal(plushWalkPose(p, t).moving, 1, "gait must stay active");
    }
  }
});

test("walker and rising camera clear beds, source buildings, fences and all live tree producers", () => {
  const beds = westGardenPlanters(data),
    marked = markedFlowerBedLayout(data),
    trees = Object.values(treeInventory(data)).flat();
  // Whole-building AABBs incorrectly include the school courtyard/entrance recess.
  const buildingBounds = data.buildings.flatMap((b) => {
    const vertices = [...b.walls, ...b.roofs];
    return Array.from({ length: vertices.length / 9 }, (_, i) =>
      new Box3().setFromArray(vertices.slice(i * 9, i * 9 + 9)),
    );
  });
  const fences = perimeterFenceRoutes(data).routes.flatMap((r) =>
    r.points.slice(0, -1).map((a, i) => [a, r.points[i + 1]]),
  );
  const segmentDistance = (
    x: number,
    z: number,
    a: readonly number[],
    b: readonly number[],
  ) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      t = Math.max(
        0,
        Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)),
      );
    return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
  };
  let bedReserve = Infinity,
    cameraCrownReserve = Infinity,
    trunkReserve = Infinity;
  for (let f = 0; f <= 180; f++) {
    const pose = plushWalkPose(plan, f / 30),
      view = schoolDepartureCamera(data, f / 30);
    for (const b of beds) {
      const dx = pose.position.x - b.center[0],
        dz = pose.position.z - b.center[1],
        c = Math.cos(b.yaw),
        s = Math.sin(b.yaw);
      const gap =
        Math.hypot(
          Math.max(0, Math.abs(c * dx - s * dz) - b.length / 2 - 0.025),
          Math.max(0, Math.abs(s * dx + c * dz) - b.width / 2 - 0.025),
        ) - 0.44;
      bedReserve = Math.min(bedReserve, gap);
      assert.ok(gap > 0.05, `planter collision at ${f}`);
    }
    assert.equal(
      pointInGroundPolygon(pose.position.x, pose.position.z, marked.polygon),
      false,
    );
    for (const bounds of buildingBounds) {
      assert.ok(bounds.distanceToPoint(pose.position) > 0.5);
      assert.ok(bounds.distanceToPoint(view.eye) > 0.5);
    }
    for (const [a, b] of fences)
      assert.ok(segmentDistance(pose.position.x, pose.position.z, a, b) > 0.6);
    for (const tree of trees) {
      const distance =
        Math.hypot(
          pose.position.x - tree.position[0],
          pose.position.z - tree.position[2],
        ) -
        0.44 -
        0.3;
      trunkReserve = Math.min(trunkReserve, distance);
      assert.ok(distance > 0.1, `trunk ${tree.id} at ${f}`);
      if (
        view.eye.y > tree.position[1] + tree.height * 0.25 &&
        view.eye.y < tree.position[1] + tree.height + 0.3
      ) {
        const gap =
          Math.hypot(
            view.eye.x - tree.position[0],
            view.eye.z - tree.position[2],
          ) -
          tree.crownRadius -
          0.5;
        cameraCrownReserve = Math.min(cameraCrownReserve, gap);
        assert.ok(gap > 0.15, `camera in crown ${tree.id} at ${f}`);
      }
    }
    assert.ok(
      view.eye.y - terrainSurfaceHeight(data, view.eye.x, view.eye.z) > 1.6,
    );
  }
  console.log("Departure collision reserves:", {
    bedReserve,
    cameraCrownReserve,
    trunkReserve,
  });
});

test("the pullback rises smoothly, keeps Tibik reaction-safe and preserves an unobstructed view", () => {
  const camera = new PerspectiveCamera(64, 1080 / 1920, 0.15, 3000);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  const geometry = new BufferGeometry().setAttribute(
    "position",
    new Float32BufferAttribute(
      data.buildings.flatMap((b) => [...b.walls, ...b.roofs]),
      3,
    ),
  );
  const material = new MeshBasicMaterial({ side: DoubleSide }),
    mesh = new Mesh(geometry, material);
  mesh.updateMatrixWorld();
  let prior = schoolDepartureCamera(data, 0),
    minimumHeight = Infinity;
  try {
    for (let f = 0; f < 180; f++) {
      const view = schoolDepartureCamera(data, f / 30),
        pose = plushWalkPose(plan, f / 30),
        floor = plan.ground(pose.position.x, pose.position.z);
      camera.position.copy(view.eye);
      camera.near = view.near;
      camera.fov = view.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(view.target);
      camera.updateMatrixWorld();
      const projected = [];
      for (const x of [-0.65, 0.65])
        for (const z of [-0.65, 0.65])
          for (const y of [0, 1.55]) {
            const p = new Vector3(
                pose.position.x + x,
                floor + y,
                pose.position.z + z,
              ).project(camera),
              sx = (p.x + 1) / 2,
              sy = (1 - p.y) / 2;
            assert.ok(
              sx > safe.left &&
                sx < safe.right &&
                sy > safe.top &&
                sy < safe.bottom,
              `silhouette outside safe area at ${f}`,
            );
            projected.push(sy);
          }
      minimumHeight = Math.min(
        minimumHeight,
        (Math.max(...projected) - Math.min(...projected)) * 1920,
      );
      assert.ok(view.eye.y >= prior.eye.y - 1e-7, "crane must keep rising");
      if (f)
        assert.ok(view.eye.distanceTo(prior.eye) < 0.19, "camera position pop");
      const direction = pose.position.clone().sub(view.eye);
      assert.equal(
        new Raycaster(
          view.eye,
          direction.clone().normalize(),
          0,
          direction.length() - 0.1,
        ).intersectObject(mesh).length,
        0,
        "source building blocks Tibik",
      );
      const depth = view.eye.distanceTo(view.target),
        quantum =
          (depth * depth * (3000 - view.near)) /
          (3000 * view.near * (2 ** 24 - 1));
      assert.ok(
        quantum < 0.001,
        "paving depth precision must stay finer than 1mm",
      );
      prior = view;
    }
    assert.ok(minimumHeight > 110, `frog only ${minimumHeight}px tall`);
    const end = schoolDepartureCamera(data, 6),
      start = schoolDepartureCamera(data, 0);
    assert.ok(end.eye.y - start.eye.y > 7);
    assert.ok(
      end.eye.distanceTo(end.target) > start.eye.distanceTo(start.target) * 2.1,
    );
    console.log("Departure minimum projected silhouette:", minimumHeight, "px");
  } finally {
    geometry.dispose();
    material.dispose();
  }
});

test("the departure ends at 48 seconds, starts at 15:40 and adds no bell", () => {
  const shot = schoolFilmShot("departure"),
    sports = schoolFilmShot("sports");
  assert.equal(shot.at, sports.at + sports.seconds);
  assert.equal(shot.at, 42);
  assert.equal(shot.seconds, 6);
  assert.equal(
    schoolShotTime("departure", 0, 30).toISOString(),
    "2026-05-13T13:40:00.000Z",
  );
  assert.equal(
    schoolShotTime("departure", 180, 30).toISOString(),
    "2026-05-13T13:41:00.000Z",
  );
  assert.deepEqual(
    schoolFilmBellEvents(30, 1530, 2).map((e) => e.frame),
    [420],
  );
  const sun = [0, 90, 179].map((f) =>
    solarLighting(
      schoolShotTime("departure", f, 30),
      data.center.lat,
      data.center.lon,
      data.gridNorthConvergenceDegrees,
    ),
  );
  assert.ok(sun.every((s) => s.altitude > 20 && s.directIntensity > 0));
  assert.ok(
    new Vector3(...sun[0].direction).angleTo(new Vector3(...sun[2].direction)) <
      0.01,
  );
});

test("the revised departure excludes the marked bed and reveals the parked Transit", () => {
  const camera = new PerspectiveCamera(64, 1080 / 1920, 0.15, 3000);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  const bed = markedFlowerBedLayout(data);
  const bedBounds = new Box3().setFromPoints(
    bed.polygon.flatMap(([x, z]) => [
      new Vector3(x, bed.base, z),
      new Vector3(x, bed.top + 0.7, z),
    ]),
  );
  const [vx, vz] = TRANSIT_PARKING.center;
  let visibleVanFrames = 0;
  for (let f = 0; f < 180; f++) {
    const view = schoolDepartureCamera(data, f / 30),
      pose = plushWalkPose(plan, f / 30);
    camera.position.copy(view.eye);
    camera.near = view.near;
    camera.fov = view.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(view.target);
    camera.updateMatrixWorld();
    const frustum = new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    assert.equal(
      frustum.intersectsBox(bedBounds),
      false,
      `bed visible at ${f}`,
    );
    // The Transit is parked east-west; use its full body and mirror envelope.
    const bounds = new Box3(
      new Vector3(
        vx - TRANSIT_DIMENSIONS.length / 2,
        8,
        vz - TRANSIT_DIMENSIONS.widthWithMirrors / 2,
      ),
      new Vector3(
        vx + TRANSIT_DIMENSIONS.length / 2,
        11,
        vz + TRANSIT_DIMENSIONS.widthWithMirrors / 2,
      ),
    );
    assert.ok(
      bounds.distanceToPoint(pose.position) > 0.6,
      `walker/van collision at ${f}`,
    );
    const p = new Vector3(vx, 9.5, vz).project(camera);
    if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1) visibleVanFrames++;
  }
  assert.ok(
    visibleVanFrames > 120,
    "van must be visibly established before the cut",
  );
});
