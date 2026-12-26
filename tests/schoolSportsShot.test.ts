import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Vector3,
} from "three";
import { schoolSportsShotCamera } from "../src/neighborhood/schoolSportsShotLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import {
  sportsLayout,
  RED_GRAVEL_COURT,
} from "../src/neighborhood/schoolSportsLayout.ts";
import { runningTrackLayout } from "../src/neighborhood/runningTrackLayout.ts";
import { sportsGoalsLayout } from "../src/neighborhood/sportsGoalsLayout.ts";
import {
  schoolFilmShot,
  schoolShotTime,
  schoolFilmBellEvents,
} from "../src/neighborhood/schoolFilmSchedule.ts";
import { solarLighting } from "../src/neighborhood/solarLighting.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const ground = ([x, z]: number[], h = 0.01) =>
  new Vector3(x, terrainSurfaceHeight(data, x, z) + h, z);

test("the five-second Sportplatz pan stays fixed, smooth and independently seekable", () => {
  const first = schoolSportsShotCamera(data, 0);
  let prior = first.target.clone().sub(first.eye).normalize(),
    maximumStep = 0;
  for (let f = 0; f <= 150; f++) {
    const view = schoolSportsShotCamera(data, f / 30),
      direction = view.target.clone().sub(view.eye).normalize();
    assert.deepEqual(view.eye, first.eye);
    assert.equal(view.fov, first.fov);
    assert.ok(
      view.eye.y - terrainSurfaceHeight(data, view.eye.x, view.eye.z) >=
        32 - 1e-10,
    );
    assert.ok(direction.y < 0 && direction.x < 0 && direction.z < 0);
    maximumStep = Math.max(maximumStep, prior.angleTo(direction));
    prior = direction;
  }
  assert.ok(
    maximumStep < Math.PI / 180,
    `angular step ${(maximumStep * 180) / Math.PI} degrees`,
  );
  assert.ok(maximumStep > 0.001, "the camera must actually pan");
  const end = schoolSportsShotCamera(data, 5);
  assert.deepEqual(schoolSportsShotCamera(data, 10), end);
  schoolSportsShotCamera(data, 3.8);
  assert.deepEqual(schoolSportsShotCamera(data, 0), first);
  assert.deepEqual(schoolSportsShotCamera(data, -1), first);
});

test("real goal frames, table, courts and track receive sustained reaction-safe screen space", () => {
  const sports = sportsLayout(data),
    goals = sportsGoalsLayout(data),
    table = sports.table.boxes[0];
  const tableCorners = [-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) =>
      new Vector3(
        (sx * table.scale[0]) / 2,
        table.scale[1] / 2,
        (sz * table.scale[2]) / 2,
      )
        .applyAxisAngle(new Vector3(0, 1, 0), table.rotationY ?? 0)
        .add(new Vector3(...table.position)),
    ),
  );
  const subjects = [
    ...goals.map((g, i) => ({
      name: `goal ${i + 1}`,
      points: g.frame.flatMap((b) => [
        new Vector3(...b.a),
        new Vector3(...b.b),
      ]),
      minimum: 45,
      pixels: 70,
    })),
    { name: "table tennis", points: tableCorners, minimum: 100, pixels: 50 },
    {
      name: "basketball court",
      points: sports.court.map((p) => ground(p)),
      minimum: 45,
      pixels: 250,
    },
    {
      name: "gravel playing court",
      points: RED_GRAVEL_COURT.playing.map((p) => ground(p)),
      minimum: 60,
      pixels: 250,
    },
  ];
  const counts = subjects.map(() => 0),
    track = runningTrackLayout().centerline.map((p) => ground(p));
  const camera = new PerspectiveCamera(64, 1080 / 1920, 0.025, 3000);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  const project = (p: Vector3) => {
    const v = p.clone().project(camera);
    return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, z: v.z };
  };
  const inside = (p: ReturnType<typeof project>) =>
    p.x > safe.left &&
    p.x < safe.right &&
    p.y > safe.top &&
    p.y < safe.bottom &&
    p.z < 1;
  // Source walls/roofs must not obstruct the subjects which pass the framing check.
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
  let minimumTrackSamples = Infinity;
  try {
    for (let f = 0; f < 150; f++) {
      const view = schoolSportsShotCamera(data, f / 30);
      camera.fov = view.fov;
      camera.updateProjectionMatrix();
      camera.position.copy(view.eye);
      camera.lookAt(view.target);
      camera.updateMatrixWorld();
      minimumTrackSamples = Math.min(
        minimumTrackSamples,
        track.map(project).filter(inside).length,
      );
      subjects.forEach((s, i) => {
        const points = s.points.map(project);
        if (!points.every(inside)) return;
        const width =
          (Math.max(...points.map((p) => p.x)) -
            Math.min(...points.map((p) => p.x))) *
          1080;
        assert.ok(
          width >= s.pixels,
          `${s.name}: only ${width} native pixels wide`,
        );
        counts[i]++;
        for (const target of s.points) {
          const direction = target.clone().sub(view.eye),
            distance = direction.length();
          assert.equal(
            new Raycaster(
              view.eye,
              direction.normalize(),
              0,
              distance - 0.05,
            ).intersectObject(mesh).length,
            0,
            `${s.name}: source building occlusion at frame ${f}`,
          );
        }
      });
    }
    subjects.forEach((s, i) =>
      assert.ok(
        counts[i] >= s.minimum,
        `${s.name}: only ${counts[i]} complete safe frames`,
      ),
    );
    assert.ok(
      minimumTrackSamples >= 50,
      `only ${minimumTrackSamples} track samples in safe frame`,
    );
    console.log(
      "Sportplatz full-object safe exposure:",
      Object.fromEntries(subjects.map((s, i) => [s.name, counts[i]])),
      "minimum track samples:",
      minimumTrackSamples,
    );
  } finally {
    geometry.dispose();
    material.dispose();
  }
});

test("the Sportplatz follows the flyby at 15:30 with shared clock/sun and no extra bell", () => {
  const sports = schoolFilmShot("sports"),
    prior = schoolFilmShot("courtyard");
  assert.equal(sports.at, prior.at + prior.seconds);
  assert.equal(sports.at, 38);
  assert.equal(sports.seconds, 5);
  assert.equal(
    schoolShotTime("sports", 0, 30).toISOString(),
    "2026-05-13T13:30:00.000Z",
  );
  assert.equal(
    schoolShotTime("sports", 150, 30).toISOString(),
    "2026-05-13T13:35:00.000Z",
  );
  assert.deepEqual(
    schoolShotTime("sports", 0, 30),
    schoolShotTime("courtyard", 150, 30),
  );
  const lights = [0, 75, 149].map((f) =>
    solarLighting(
      schoolShotTime("sports", f, 30),
      data.center.lat,
      data.center.lon,
      data.gridNorthConvergenceDegrees,
    ),
  );
  assert.ok(lights.every((l) => l.altitude > 20 && l.directIntensity > 0));
  assert.ok(
    new Vector3(...lights[0].direction).angleTo(
      new Vector3(...lights[2].direction),
    ) < 0.03,
    "sun must advance smoothly over five story minutes",
  );
  assert.deepEqual(
    schoolFilmBellEvents(30, 1290, 2).map((e) => e.frame),
    [450],
  );
});
