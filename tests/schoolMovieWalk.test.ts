import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  Box3,
  BufferGeometry,
  CubicBezierCurve3,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Triangle,
  Vector3,
} from "three";
import {
  planPlushWalk,
  plushWalkPose,
  plushWalkRoot,
} from "../src/frog/plushWalk.ts";
import {
  plushFinGeometry,
  plushFootPoints,
} from "../src/frog/plushFinGeometry.ts";
import { FROG_ANATOMY, solveTwoBone } from "../src/frog/rigMath.ts";
import {
  arrivalWalkSettings,
  schoolArrivalCamera,
  schoolArrivalLayout,
  schoolEstablishCamera,
} from "../src/neighborhood/schoolArrivalLayout.ts";
import { SOCIAL_SAFE_FRAME } from "../src/socialSafeFrame.ts";
import { SCHOOL_BUILDING_ID } from "../src/neighborhood/schoolRoofLayout.ts";
import {
  ENTRANCE_PAVING,
  SCHOOL_NORTH,
  toSchoolNorthLocal,
} from "../src/neighborhood/schoolNorthLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import {
  pointInGroundPolygon,
  westPavingZones,
} from "../src/neighborhood/schoolWestGroundsLayout.ts";
import {
  aulaTerraceLayout,
  westPanelPoint,
  westPanels,
} from "../src/neighborhood/schoolWestLayout.ts";
import { fanBenchLayout } from "../src/neighborhood/fanBenchLayout.ts";
import {
  WEST_YARD_LANTERN,
  WEST_YARD_MANHOLE,
} from "../src/neighborhood/westYardFixtureLayout.ts";
import {
  TRANSIT_DIMENSIONS,
  TRANSIT_PARKING,
  transitPlacement,
} from "../src/neighborhood/fordTransitLayout.ts";
import { westLandscapeLayout } from "../src/neighborhood/westLandscapeLayout.ts";
import { approvedTreeAdditionsLayout } from "../src/neighborhood/approvedTreeAdditionsLayout.ts";
import { readPresetProps } from "./helpers/compositionPresets.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const layout = schoolArrivalLayout(data);
const settings = { frogScale: 0.27, craneHeight: 4.8, orbitDegrees: 60 };
const plan = planPlushWalk(
  layout.path,
  layout.ground,
  arrivalWalkSettings(settings.frogScale),
);
const sideNames = ["left", "right"] as const;
const pavingZones = westPavingZones();

test("arrival crane descends throughout the walk, always behind Tibik", () => {
  const roof = new Box3().setFromArray(
    data.buildings.find((b) => b.id === SCHOOL_BUILDING_ID)!.roofs,
  );
  assert.ok(schoolArrivalCamera(data, 0, settings).eye.y > roof.max.y + 100);
  assert.ok(
    schoolArrivalCamera(data, 0.8, settings).eye.y <
      schoolArrivalCamera(data, 0, settings).eye.y - 10,
  );
  for (let frame = 0; frame <= 300; frame++) {
    const seconds = frame / 30;
    const root = plushWalkRoot(
      layout.path,
      arrivalWalkSettings(settings.frogScale),
      seconds,
    );
    const view = schoolArrivalCamera(data, seconds, settings);
    const offset = view.eye.clone().sub(root.position).setY(0);
    const forward = new Vector3(Math.sin(root.yaw), 0, Math.cos(root.yaw));
    assert.ok(
      offset.dot(forward) < -5,
      "camera must remain behind the walking direction",
    );
    assert.ok(offset.length() >= 5.8 - 1e-10);
    if (seconds === 10) assert.ok(offset.length() <= 6.5 + 1e-10);
  }
});

test("the high aerial includes every source roof vertex inside the portrait reserves", () => {
  const camera = new PerspectiveCamera(54, 1080 / 1920, 0.025, 3000);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - SOCIAL_SAFE_FRAME.centerX) * 1080,
    (0.5 - SOCIAL_SAFE_FRAME.centerY) * 1920,
    1080,
    1920,
  );
  const roofs = data.buildings.find((b) => b.id === SCHOOL_BUILDING_ID)!.roofs;
  for (const time of [0, 0.4, 0.8]) {
    const view = schoolArrivalCamera(data, time, settings);
    camera.near = view.near;
    camera.updateProjectionMatrix();
    camera.position.copy(view.eye);
    camera.lookAt(view.target);
    camera.updateMatrixWorld();
    for (let i = 0; i < roofs.length; i += 3) {
      const p = new Vector3(...roofs.slice(i, i + 3)).project(camera);
      const x = (p.x + 1) / 2,
        y = (1 - p.y) / 2;
      assert.ok(
        x > SOCIAL_SAFE_FRAME.left &&
          x < SOCIAL_SAFE_FRAME.right &&
          y > SOCIAL_SAFE_FRAME.top &&
          y < SOCIAL_SAFE_FRAME.bottom,
        `roof clipped at aerial time ${time}`,
      );
    }
  }
});

test("aerial depth precision resolves paving and approach speed stays steady across the whole shot", () => {
  for (const time of [0, 0.8, 1.5, 2.5, 3.2, 10]) {
    const view = schoolArrivalCamera(data, time, settings);
    const depth = view.eye.distanceTo(view.target);
    const oneDepthUnit =
      (depth * depth * (3000 - view.near)) / (3000 * view.near * (2 ** 24 - 1));
    assert.ok(
      oneDepthUnit < 0.001,
      "24-bit depth quantization must stay below 1mm at the target",
    );
  }
  for (const time of [0.8, 3.2, 5, 7, 9.5]) {
    const h = 0.0001;
    const before = schoolArrivalCamera(data, time - h, settings),
      at = schoolArrivalCamera(data, time, settings),
      after = schoolArrivalCamera(data, time + h, settings);
    for (const key of ["eye", "target"] as const) {
      const a = at[key].clone().sub(before[key]).divideScalar(h);
      const b = after[key].clone().sub(at[key]).divideScalar(h);
      assert.ok(a.distanceTo(b) < 0.05, `camera velocity jump at ${time}`);
    }
  }
  for (let second = 0; second < 10; second++) {
    const a = schoolArrivalCamera(data, second, settings),
      b = schoolArrivalCamera(data, second + 1, settings);
    const ratio = b.eye.distanceTo(b.target) / a.eye.distanceTo(a.target);
    assert.ok(
      ratio > 0.6 && ratio < 0.85,
      `approach stalled or surged at ${second}s: ${ratio}`,
    );
    assert.ok(b.eye.y < a.eye.y, "descent must continue while he walks");
  }
});

test("arrival startup stays tiny in the aerial; the discernible approach keeps walking through the cut", () => {
  const duration = plan.settings.end - plan.settings.start,
    ramp = Math.min(1.15, duration / 5),
    cruiseAt = plan.settings.start + ramp,
    cruiseSpeed = plan.path.getLength() / (duration - ramp),
    camera = new PerspectiveCamera(54, 1080 / 1920, 0.15, 3000);
  assert.ok(
    cruiseAt <= 1.5,
    "acceleration must finish during the opening aerial",
  );
  let maximumStartupHeightAt180 = 0;
  for (let frame = 0; frame <= 300; frame++) {
    const time = frame / 30,
      pose = plushWalkPose(plan, time);
    if (time >= cruiseAt) {
      const speed =
        plushWalkRoot(
          plan.path,
          plan.settings,
          time + 0.0005,
        ).position.distanceTo(
          plushWalkRoot(plan.path, plan.settings, time).position,
        ) / 0.0005;
      assert.equal(
        pose.moving,
        1,
        `gait fades during the visible approach at ${time}s`,
      );
      assert.ok(
        Math.abs(speed - cruiseSpeed) < 0.001,
        `arrival slows at ${time}s`,
      );
      continue;
    }
    const view = schoolArrivalCamera(data, time, settings);
    camera.position.copy(view.eye);
    camera.near = view.near;
    camera.updateProjectionMatrix();
    camera.lookAt(view.target);
    camera.updateMatrixWorld();
    const projectedY: number[] = [];
    for (const x of [-1.85, 1.85])
      for (const y of [-2.35, 3.15])
        for (const z of [-1.2, 1.8])
          projectedY.push(
            new Vector3(x, y, z)
              .multiplyScalar(pose.scale)
              .applyQuaternion(pose.rotation)
              .add(pose.position)
              .project(camera).y,
          );
    const heightAt180 =
      ((Math.max(...projectedY) - Math.min(...projectedY)) * 320) / 2;
    maximumStartupHeightAt180 = Math.max(
      maximumStartupHeightAt180,
      heightAt180,
    );
    // This is a conservative silhouette-size budget, not a universal perception test.
    assert.ok(
      heightAt180 < 6,
      `startup exposed at ${heightAt180}px on a 180px-wide preview`,
    );
  }
  console.log(
    "Arrival startup maximum silhouette at180px:",
    maximumStartupHeightAt180,
  );
});

test("planted Voyager soles stay fixed in world space while IK hips travel past them — no sliding", () => {
  const previous = new Map<string, { points: Vector3[]; body: Vector3 }>();
  let compared = 0,
    travelled = 0;
  // Measure actual IK end + local mesh orientation, not just the requested target.
  const sole = plushFootPoints(1, 0);
  const neutralInverse = new Quaternion().setFromAxisAngle(
    new Vector3(1, 0, 0),
    Math.PI / 2,
  );
  for (let frame = 0; frame <= 10 * 60; frame++) {
    const pose = plushWalkPose(plan, frame / 60);
    assert.ok(
      pose.legReach < FROG_ANATOMY.leg.thigh + FROG_ANATOMY.leg.shin - 0.025,
      `IK clamp at ${frame}`,
    );
    for (const [index, name] of sideNames.entries()) {
      const foot = pose.feet[name];
      if (!foot.planted) continue;
      const sign = index === 0 ? -1 : 1;
      const local = pose.targets[name === "left" ? "leftAnkle" : "rightAnkle"];
      const ik = solveTwoBone([sign * 0.56, -0.63, 0.01], local, 0.88, 0.86, [
        sign * 1.46,
        -1.08,
        0.07,
      ]);
      const ankle = new Vector3(...ik.end)
        .multiplyScalar(pose.scale)
        .applyQuaternion(pose.rotation)
        .add(pose.position);
      assert.ok(
        ankle.distanceTo(foot.ankle) < 1e-10,
        "rendered ankle must reach the planned plant without clamping",
      );
      const orientation = pose.rotation
        .clone()
        .multiply(new Quaternion(...pose.footRotations[name]))
        .multiply(neutralInverse);
      const points = sole
        .filter((_, i) => i % 23 === 0)
        .map((p) =>
          p
            .clone()
            .multiplyScalar(pose.scale)
            .applyQuaternion(orientation)
            .add(ankle),
        );
      const key = `${name}-${foot.plant}`;
      const old = previous.get(key);
      if (old) {
        compared++;
        travelled = Math.max(travelled, old.body.distanceTo(pose.position));
        for (let i = 0; i < points.length; i++)
          assert.ok(
            points[i].distanceTo(old.points[i]) < 1e-9,
            `${key} sole slid at frame ${frame}`,
          );
      } else previous.set(key, { points, body: pose.position.clone() });
    }
  }
  assert.ok(
    compared > 650 && travelled > 0.25,
    "exercise moving stance phases, not a stationary frog",
  );
  assert.equal(
    previous.size,
    Object.values(plan.plants)
      .flat()
      .filter((p) => p.on <= 10).length,
    "all planted contacts visible before the cut are checked",
  );
});

test("arrival walking remains at steady speed through the very last frame, before any stop ramp", () => {
  for (let f = 270; f <= 300; f++) {
    const t = f / 30,
      a = plushWalkRoot(layout.path, plan.settings, t),
      b = plushWalkRoot(layout.path, plan.settings, t - 1 / 30);
    assert.ok(
      a.position.distanceTo(b.position) * 30 > 0.5,
      "Tibik slows or halts before the cut",
    );
    assert.ok(
      a.u < 1 && plushWalkPose(plan, t).moving > 0.999,
      "closing gait fades before the cut",
    );
    assert.ok(
      a.position.distanceTo(layout.entrance) > 2,
      "avoid reaching the sealed door",
    );
  }
});

test("both broad plush feet clear the actual triangular terrain and settle onto it", () => {
  let minClearance = Infinity,
    highestSwing = 0,
    doubleSupport = 0;
  for (let frame = 0; frame <= 10 * 30; frame += 3) {
    const pose = plushWalkPose(plan, frame / 30);
    if (pose.feet.left.planted && pose.feet.right.planted) doubleSupport++;
    for (const name of sideNames) {
      const foot = pose.feet[name];
      let minimum = Infinity;
      for (const p of plushFootPoints(pose.scale, foot.yaw, foot.pitch)) {
        const x = p.x + foot.ankle.x,
          z = p.z + foot.ankle.z;
        minimum = Math.min(minimum, p.y + foot.ankle.y - layout.ground(x, z));
        assert.ok(
          pavingZones.some((zone) => pointInGroundPolygon(x, z, zone.polygon)),
          "a toe left the existing paved apron",
        );
      }
      minClearance = Math.min(minClearance, minimum);
      assert.ok(minimum > -1e-9, `foot buried at ${frame}`);
      if (foot.planted) assert.ok(minimum < 1e-8, "planted sole floats");
      else highestSwing = Math.max(highestSwing, minimum);
      assert.ok(
        Math.hypot(
          foot.ankle.x - WEST_YARD_MANHOLE.center[0],
          foot.ankle.z - WEST_YARD_MANHOLE.center[1],
        ) > 0.52,
        "avoid raised lid tread",
      );
    }
  }
  assert.ok(minClearance > -1e-9);
  assert.ok(highestSwing > 0.07);
  // About 18% double support for a 59% stance gait, plus the initial stance.
  // The old final halt artificially inflated this count.
  assert.ok(doubleSupport > 15 && doubleSupport < 35);
});

test("free arms oppose the legs, hang below the waist and remain reachable; no belly hold", () => {
  let swing = 0;
  for (let t = 2; t < 9; t += 0.025) {
    const pose = plushWalkPose(plan, t);
    const left = pose.targets.leftHand,
      right = pose.targets.rightHand;
    assert.ok(
      left[1] < -0.09 && right[1] < -0.09 && left[0] < -1.25 && right[0] > 1.25,
    );
    assert.ok(
      Math.abs(left[2] + right[2] - 0.16) < 1e-12,
      "arms swing in opposition",
    );
    for (const [side, hand] of [
      [-1, left],
      [1, right],
    ] as const) {
      const reach = new Vector3(...hand).distanceTo(
        new Vector3(side * 0.73, 1.28, 0.02),
      );
      assert.ok(
        reach > 1.47 && reach < 1.589,
        "soft, mostly extended elbows without IK clamping",
      );
      // Hand/forearm end lies outside the lower torso's conservative ellipsoid.
      assert.ok(
        (hand[0] / 1.11) ** 2 +
          ((hand[1] - 0.19) / 1.29) ** 2 +
          ((hand[2] + 0.1) / 0.73) ** 2 >
          1.4,
      );
    }
    swing = Math.max(swing, Math.abs(left[2] - 0.08));
  }
  assert.ok(swing > 0.29);
});

test("walk poses have smooth liftoff/touchdown and are identical after random seeks, at 24/30/60fps", () => {
  for (const name of sideNames)
    for (const plant of plan.plants[name])
      for (const boundary of [plant.on, plant.off]) {
        if (!Number.isFinite(boundary)) continue;
        const before = plushWalkPose(plan, boundary - 0.0001).feet[name];
        const after = plushWalkPose(plan, boundary + 0.0001).feet[name];
        assert.ok(
          before.ankle.distanceTo(after.ankle) < 0.00001,
          "contact position/velocity pop",
        );
      }
  const snapshot = (seconds: number) =>
    JSON.stringify(plushWalkPose(plan, seconds));
  const zero = snapshot(0),
    eight = snapshot(8);
  for (const t of [9.9, 0.1, 8.2, 4, 7.4, 10, -5]) snapshot(t);
  assert.equal(snapshot(0), zero);
  for (const fps of [24, 30, 60])
    assert.equal(snapshot((8 * fps) / fps), eight);
  assert.notEqual(
    snapshot(10),
    snapshot(100),
    "the edit must cut before the full walk stops",
  );
  assert.equal(snapshot(plan.settings.end), snapshot(100));
  // A separate sloped/undulating ground fixture guards against flat-ground-only gait.
  const slope = (x: number, z: number) =>
    x * 0.035 + z * 0.018 + 0.008 * Math.sin(x * 2);
  const other = planPlushWalk(
    new CubicBezierCurve3(
      new Vector3(0, 0, 0),
      new Vector3(1, 0, 0),
      new Vector3(2, 0, 0.2),
      new Vector3(3, 0, 0.2),
    ),
    slope,
    { scale: 0.27, start: 0.5, end: 9, steps: 16 },
  );
  for (let t = 0; t < 9.5; t += 0.1)
    for (const foot of Object.values(plushWalkPose(other, t).feet)) {
      for (const p of plushFootPoints(0.27, foot.yaw, foot.pitch))
        assert.ok(
          p.y + foot.ankle.y >=
            slope(p.x + foot.ankle.x, p.z + foot.ankle.z) - 1e-9,
        );
    }
});

test("courtyard walk and aerial dive clear source walls, roofs, terrace, van, fixtures and trees", () => {
  const walls = data.buildings.flatMap((b) => [...b.walls, ...b.roofs]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(walls, 3));
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const mesh = new Mesh(geometry, material);
  mesh.updateMatrixWorld();
  const flightBounds = new Box3()
    .setFromPoints(
      Array.from(
        { length: 101 },
        (_, i) => schoolArrivalCamera(data, i / 10, settings).eye,
      ),
    )
    .expandByScalar(2);
  const triangles: Triangle[] = [];
  for (let i = 0; i < walls.length; i += 9) {
    const t = new Triangle(
      new Vector3(...walls.slice(i, i + 3)),
      new Vector3(...walls.slice(i + 3, i + 6)),
      new Vector3(...walls.slice(i + 6, i + 9)),
    );
    const b = new Box3().setFromPoints([t.a, t.b, t.c]);
    if (
      flightBounds.intersectsBox(b) ||
      (b.min.x < 0 && b.max.x > -24 && b.min.z < 24 && b.max.z > 3)
    )
      triangles.push(t);
  }
  const terrace = westPanels(data).find((p) => p.source.profile === "aula")!;
  const boxes = aulaTerraceLayout(terrace, data).boxes.map((b) => ({
    center: westPanelPoint(terrace, ...b.position).setY(b.position[1]),
    size: b.scale,
    panel: terrace,
  }));
  const fan = fanBenchLayout(data).boxes.map((b) => ({
    center: new Vector3(...b.position),
    size: b.scale,
    panel: null,
  }));
  const allBoxes = [...boxes, ...fan];
  const trees = [
    ...westLandscapeLayout(data).trees,
    ...approvedTreeAdditionsLayout(data),
    ...data.trees,
  ];
  const nearest = new Vector3();
  let minWall = Infinity,
    minCamera = Infinity;
  let previousEye: Vector3 | null = null;
  for (let frame = 0; frame <= 600; frame++) {
    const t = frame / 60;
    const pose = plushWalkPose(plan, t);
    const camera = schoolArrivalCamera(data, t, settings);
    if (previousEye) {
      const step = camera.eye.clone().sub(previousEye);
      assert.equal(
        new Raycaster(
          previousEye,
          step.clone().normalize(),
          0,
          step.length(),
        ).intersectObject(mesh).length,
        0,
        `camera crossed a source surface at ${t}`,
      );
    }
    previousEye = camera.eye;
    for (const [p, r] of [
      [pose.position.clone().add(new Vector3(0, 0.2, 0)), 0.46],
      [camera.eye, 0.18],
    ] as const) {
      for (const tri of triangles) {
        const gap = tri.closestPointToPoint(p, nearest).distanceTo(p) - r;
        assert.ok(gap > 0.05, `source wall collision at ${t}`);
        if (p === camera.eye) minCamera = Math.min(minCamera, gap);
        else minWall = Math.min(minWall, gap);
      }
      for (const b of allBoxes) {
        const delta = p.clone().sub(b.center);
        const q = b.panel
          ? new Vector3(
              delta.dot(b.panel.tangent),
              delta.y,
              delta.dot(b.panel.normal),
            )
          : delta;
        const gap =
          Math.hypot(
            ...q
              .toArray()
              .map((n, i) => Math.max(0, Math.abs(n) - b.size[i] / 2)),
          ) - r;
        assert.ok(gap > 0.025, `terrace or bench collision at ${t}`);
      }
      for (const tree of trees)
        if (p.y < tree.position[1] + tree.height)
          assert.ok(
            Math.hypot(p.x - tree.position[0], p.z - tree.position[2]) >
              r + 0.3,
            `tree trunk at ${t}`,
          );
      if (p === camera.eye)
        for (const tree of trees) {
          if (
            p.y > tree.position[1] + tree.height * 0.25 &&
            p.y < tree.position[1] + tree.height + 0.3
          )
            assert.ok(
              Math.hypot(p.x - tree.position[0], p.z - tree.position[2]) >
                tree.crownRadius + 0.5,
              `camera entered a conservative crown envelope at ${t}`,
            );
        }
      const lx = WEST_YARD_LANTERN.center[0],
        lz = WEST_YARD_LANTERN.center[1];
      if (p.y < terrainSurfaceHeight(data, lx, lz) + 4.5)
        assert.ok(Math.hypot(p.x - lx, p.z - lz) > r + 0.11);
      const van = TRANSIT_PARKING.center,
        base = transitPlacement(data).base;
      const gap =
        Math.hypot(
          Math.max(0, Math.abs(p.x - van[0]) - TRANSIT_DIMENSIONS.length / 2),
          Math.max(
            0,
            Math.abs(p.z - van[1]) - TRANSIT_DIMENSIONS.widthWithMirrors / 2,
          ),
          Math.max(
            0,
            Math.abs(p.y - base - TRANSIT_DIMENSIONS.height / 2) -
              TRANSIT_DIMENSIONS.height / 2,
          ),
        ) - r;
      assert.ok(gap > 0.05, `Ford van collision at ${t}`);
    }
    const ray = pose.position
      .clone()
      .add(new Vector3(0, 0.2, 0))
      .sub(camera.eye);
    assert.equal(
      new Raycaster(
        camera.eye,
        ray.clone().normalize(),
        0,
        ray.length() - 0.1,
      ).intersectObject(mesh).length,
      0,
      `source wall blocks frog at ${t}`,
    );
    assert.ok(camera.eye.y > layout.ground(camera.eye.x, camera.eye.z) + 1);
  }
  assert.ok(minWall > 0.7 && minCamera > 0.2);
  geometry.dispose();
  material.dispose();
});

test("new movie and connected opening shot are source-saveable; original fin geometry stays unchanged", () => {
  const root = readFileSync("src/Root.tsx", "utf8");
  assert.deepEqual(readPresetProps(root, "HalleSchoolMovie"), {
    showSafeArea: false,
  });
  assert.deepEqual(readPresetProps(root, "HalleSchoolArrivalShot"), {
    ...settings,
    showAttribution: true,
  });
  assert.deepEqual(readPresetProps(root, "HalleSchoolMovieSafeArea"), {
    showSafeArea: true,
  });
  const source = readFileSync(
    "src/neighborhood/SchoolMovieTimeline.tsx",
    "utf8",
  );
  assert.match(source, /<Track name="School film/);
  assert.match(source, /durationInFrames=\{10 \* fps\}/);
  assert.doesNotMatch(source, /ThemeMusic|theme\.mp3|FrogVoyagerTimeline/);
  const g = plushFinGeometry();
  g.computeBoundingBox();
  const hash = createHash("sha256");
  for (const name of ["position", "normal", "uv"])
    hash.update(Buffer.from(g.getAttribute(name).array.buffer));
  // Captured independently from the pre-change Voyager fin implementation.
  assert.equal(
    hash.digest("hex"),
    "41769a6ffa6df5e34eeaca66ff2866137397c2e5ecaded342e52cd2417d107f5",
  );
  assert.ok(
    Math.abs(g.boundingBox!.min.z + 0.21) < 1e-7 &&
      Math.abs(g.boundingBox!.max.z - 0.21) < 1e-7,
  );
  g.dispose();
  assert.ok(layout.path.getLength() > 5 && layout.path.getLength() < 7);
});

test("9:16 walk keeps the entire plush silhouette within the Voyager reaction-panel reserves", () => {
  const safe = SOCIAL_SAFE_FRAME;
  const camera = new PerspectiveCamera(54, 1080 / 1920, 0.025, 3000);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  for (let frame = 0; frame < 300; frame++) {
    const pose = plushWalkPose(plan, frame / 30),
      view = schoolArrivalCamera(data, frame / 30, settings);
    camera.near = view.near;
    camera.updateProjectionMatrix();
    camera.position.copy(view.eye);
    camera.lookAt(view.target);
    camera.updateMatrixWorld();
    // Conservative enclosing volume includes eyes, hanging fins, toe fans and fur.
    for (const x of [-1.85, 1.85])
      for (const y of [-2.35, 3.15])
        for (const z of [-1.2, 1.8]) {
          const p = new Vector3(x, y, z)
            .multiplyScalar(pose.scale)
            .applyQuaternion(pose.rotation)
            .add(pose.position)
            .project(camera);
          const sx = (p.x + 1) / 2,
            sy = (1 - p.y) / 2;
          assert.ok(
            sx >= safe.left &&
              sx <= safe.right &&
              sy >= safe.top &&
              sy <= safe.bottom,
            `reaction-panel collision at frame ${frame}`,
          );
        }
  }
  const source = readFileSync("src/Root.tsx", "utf8");
  for (const id of [
    "HalleSchoolMovie",
    "HalleSchoolMovieSafeArea",
    "HalleSchoolArrivalShot",
    "HalleSchoolEstablishShot",
  ])
    assert.match(
      source,
      new RegExp(`id="${id}"[^>]*width=\\{1080\\} height=\\{1920\\}`),
    );
  // North establishment has an independent camera, and contains no arrival actor.
  assert.ok(
    schoolEstablishCamera(data, 0).eye.distanceTo(
      schoolEstablishCamera(data, 6).eye,
    ) > 0.8,
  );
  const timeline = readFileSync(
    "src/neighborhood/SchoolMovieTimeline.tsx",
    "utf8",
  );
  const intro = timeline.slice(
    timeline.indexOf("const EstablishInner"),
    timeline.indexOf("export const SchoolEstablishShot"),
  );
  assert.doesNotMatch(intro, /arrivalShot/);
});

test("north establishment stays at pedestrian eye height on the sidewalk and faces southeast", () => {
  const camera = new PerspectiveCamera(62, 1080 / 1920, 0.025, 3000),
    safe = SOCIAL_SAFE_FRAME;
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
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  assert.ok(
    schoolEstablishCamera(data, 0).eye.distanceTo(
      schoolEstablishCamera(data, 44 / 30).eye,
    ) > 1.7,
    "walking perspective shift too small",
  );
  for (let frame = 0; frame < 45; frame++) {
    const view = schoolEstablishCamera(data, frame / 30),
      local = toSchoolNorthLocal(...view.eye.toArray());
    assert.ok(
      view.target.distanceTo(world(0, 12.9, SCHOOL_NORTH.stairTopZ - 1.2)) <
        1e-10,
      "walking hook changed the pointed-at entrance/stair location",
    );
    assert.ok(
      local[0] < -15 &&
        local[2] > ENTRANCE_PAVING.sidewalkFront &&
        local[2] < ENTRANCE_PAVING.sidewalkBack,
    );
    assert.ok(
      Math.abs(
        view.eye.y -
          terrainSurfaceHeight(data, view.eye.x, view.eye.z) -
          ENTRANCE_PAVING.surfaceHeight -
          1.65,
      ) < 1e-10,
    );
    const toward = view.target.clone().sub(view.eye);
    assert.ok(
      toSchoolNorthLocal(...view.target.toArray())[2] < 0,
      "aim at the projecting stair landing rather than the recessed wall",
    );
    assert.ok(
      toward.x > 15 && toward.z > 7,
      "look southeast, not square-on from across the road",
    );
    camera.position.copy(view.eye);
    camera.lookAt(view.target);
    camera.updateMatrixWorld();
    for (const x of [-SCHOOL_NORTH.stairWidth / 2, SCHOOL_NORTH.stairWidth / 2])
      for (const [z, height] of [
        [ENTRANCE_PAVING.stairFoot, 0],
        [SCHOOL_NORTH.stairTopZ, SCHOOL_NORTH.stairRise],
      ]) {
        const p = world(x, SCHOOL_NORTH.origin[1] + height, z).project(camera);
        assert.ok(
          (p.x + 1) / 2 > safe.left &&
            (p.x + 1) / 2 < safe.right &&
            (1 - p.y) / 2 > safe.top &&
            (1 - p.y) / 2 < safe.bottom,
          "full stair flight must stay inside the usable portrait frame",
        );
      }
    for (const x of [-3.25, 3.25])
      for (const y of [10.367, 12.897, 15.897]) {
        const p = world(x, y, 1.6).project(camera);
        const sx = (p.x + 1) / 2,
          sy = (1 - p.y) / 2;
        assert.ok(
          sx > safe.left &&
            sx < safe.right &&
            sy > safe.top &&
            sy < safe.bottom,
          "entrance/mural left the reaction-safe region",
        );
      }
  }
  const timeline = readFileSync(
    "src/neighborhood/SchoolMovieTimeline.tsx",
    "utf8",
  );
  assert.equal(
    (timeline.match(/showAttribution=\{false\}/g) ?? []).length,
    5,
    "all movie shots are free of attribution overlays",
  );
  assert.deepEqual(
    readPresetProps(
      readFileSync("src/Root.tsx", "utf8"),
      "HalleSchoolEstablishShot",
    ),
    { showAttribution: true },
    "standalone inspection keeps credits",
  );
});
