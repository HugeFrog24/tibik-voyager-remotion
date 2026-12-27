import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { PerspectiveCamera, Vector3 } from "three";
import {
  clawdBounce,
  clawdBounceLegPoint,
  CLAWD_JUMP_AIRTIME,
} from "../src/characters/clawdBounce.ts";
import { clawdHopPose } from "../src/characters/clawdHop.ts";
import { CLAWD, clawdPose } from "../src/characters/clawdLayout.ts";
import { SCHOOL_DRUM_HITS } from "../src/schoolDrumBeats.ts";
import { schoolDrumLayout } from "../src/neighborhood/schoolDrumLayout.ts";
import {
  schoolGymClawdPose,
  schoolGymShotCamera,
} from "../src/neighborhood/schoolGymShotLayout.ts";
import { SOCIAL_SAFE_FRAME } from "../src/socialSafeFrame.ts";
import { gymRegistration } from "../src/neighborhood/schoolGymLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";

const schedules = [[0.25, 1.3, 2.32, 3.35, 4.4, 5.4], SCHOOL_DRUM_HITS];
test("landing, hold and wind-up share one compression without a second squeeze", () => {
  for (const beats of schedules) {
    for (let i = 0; i < beats.length; i++) {
      const end = beats[i + 1] ?? beats[i] + 1;
      for (let t = beats[i] + CLAWD_JUMP_AIRTIME; t <= end; t += 1 / 240)
        assert.ok(Math.abs(clawdBounce(t, beats).vertical - 0.78) < 1e-12);
      const samples = Array.from({ length: 241 }, (_, j) =>
        clawdBounce(beats[i] + (j * CLAWD_JUMP_AIRTIME) / 240, beats),
      );
      assert.ok(Math.max(...samples.map((s) => s.vertical)) >= 1.1999);
      for (let j = 1; j <= 120; j++)
        assert.ok(samples[j].vertical >= samples[j - 1].vertical - 1e-12);
      for (let j = 121; j <= 240; j++)
        assert.ok(samples[j].vertical <= samples[j - 1].vertical + 1e-12);
      for (const t of [beats[i], beats[i] + CLAWD_JUMP_AIRTIME]) {
        const a = clawdBounce(t - 1e-6, beats),
          b = clawdBounce(t + 1e-6, beats);
        assert.ok(Math.abs(a.vertical - b.vertical) < 1e-8);
        assert.ok(Math.abs(a.lift - b.lift) < 1e-8);
      }
    }
  }
});

test("the actual deformed yard feet clear the registered uneven terrain throughout every hop", () => {
  const data: NeighborhoodData = JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  );
  let minimum = Infinity;
  for (let frame = 0; frame < 960; frame++) {
    const p = schoolDrumLayout(data, frame / 240);
    for (const leg of clawdPose("standing").legs)
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          const local = clawdBounceLegPoint(
            [
              leg.foot[0] + (x * leg.footSize[0]) / 2,
              0,
              (z * leg.footSize[2]) / 2,
            ],
            p.clawdBounce,
          );
          const world = new Vector3(...local)
            .multiplyScalar(1.35)
            .applyAxisAngle(new Vector3(0, 1, 0), p.clawdYaw)
            .add(p.clawdPosition);
          const clearance =
            world.y - terrainSurfaceHeight(data, world.x, world.z);
          minimum = Math.min(minimum, clearance);
          assert.ok(
            clearance >= 0.003 - 1e-6,
            `elastic foot crossed actual paving at ${frame}/240 by ${clearance - 0.003}`,
          );
        }
  }
  console.log("Minimum deformed Clawd sole/yard clearance (m)", minimum);
});

test("elastic feet stay planted, the airborne silhouette clears the floor, and torso motion retains gravity", () => {
  for (const beats of schedules) {
    for (const scale of [1, 1.35, 1.65])
      for (let t = 0; t < beats.at(-1)! + 0.9; t += 1 / 240) {
        const p = clawdHopPose(t, beats, () => 0),
          s = p.bounce;
        assert.ok(Math.abs(s.horizontal ** 2 * s.vertical - 1) < 1e-12);
        for (const leg of clawdPose("standing").legs)
          for (const x of [-1, 1])
            for (const z of [-1, 1]) {
              const point: [number, number, number] = [
                leg.foot[0] + (x * leg.footSize[0]) / 2,
                leg.foot[1] - leg.footSize[1] / 2,
                leg.foot[2] + (z * leg.footSize[2]) / 2,
              ];
              const q = clawdBounceLegPoint(point, s);
              assert.ok(
                p.height + scale * q[1] >= -1e-9,
                `sole crossed floor at ${t}`,
              );
              if (!p.airborne)
                assert.deepEqual(
                  q,
                  point,
                  "grounded sole slides during the compression hold",
                );
            }
      }
    const centre = CLAWD.legLength + CLAWD.height / 2;
    for (const beat of beats)
      for (let dt = 0.03; dt < CLAWD_JUMP_AIRTIME - 0.03; dt += 0.01) {
        const y = (t: number) => {
          const p = clawdHopPose(t, beats, () => 0);
          return p.height + centre * p.bounce.vertical + p.bounce.lift;
        };
        const h = 0.001,
          t = beat + dt;
        assert.ok(
          Math.abs((y(t + h) - 2 * y(t) + y(t - h)) / h ** 2 + 9.81) < 1e-6,
        );
      }
    const expected = clawdBounce(0.52, beats);
    for (const t of [5, 0.7, 0.52, 1.2, 0.52]) {
      const a = clawdBounce(t, beats);
      if (t === 0.52)
        assert.deepEqual(a, expected, "seek history accumulated deformation");
    }
  }
});

test("the full 1.65-scale gym model never sinks through the floor after stretching", () => {
  const data: NeighborhoodData = JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  );
  const room = gymRegistration(data);
  let minimum = Infinity,
    peak = 0;
  for (let frame = 0; frame < 1440; frame++) {
    const p = schoolGymClawdPose(room, frame / 240);
    const sole = clawdBounceLegPoint([0, 0, 0], p.bounce);
    const height = p.position[1] + p.scale * sole[1];
    minimum = Math.min(minimum, height);
    peak = Math.max(peak, height);
    assert.ok(
      height >= 0.003 - 1e-8,
      `scaled elastic gym foot crossed floor at ${frame}/240: ${height}`,
    );
  }
  assert.ok(peak >= 0.17, `gym airborne clearance remains too small: ${peak}`);
  console.log("Scaled gym sole clearance (m)", { minimum, peak });
});

test("every gym and yard jump apex retains at least three pixels of sole clearance at 180px mobile width", () => {
  const data: NeighborhoodData = JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  );
  const room = gymRegistration(data);
  for (const [kind, beats] of schedules.entries())
    for (const beat of beats) {
      const t = beat + CLAWD_JUMP_AIRTIME / 2,
        gym = schoolGymClawdPose(room, t),
        drum = schoolDrumLayout(data, t),
        shot =
          kind === 0
            ? schoolGymShotCamera(room, t)
            : {
                eye: drum.eye.toArray(),
                target: drum.target.toArray(),
                fov: drum.fov,
              };
      const camera = new PerspectiveCamera(shot.fov, 180 / 320, 0.025, 1000);
      camera.setViewOffset(
        180,
        320,
        (0.5 - SOCIAL_SAFE_FRAME.centerX) * 180,
        (0.5 - SOCIAL_SAFE_FRAME.centerY) * 320,
        180,
        320,
      );
      camera.position.fromArray(shot.eye);
      camera.lookAt(new Vector3().fromArray(shot.target));
      camera.updateMatrixWorld();
      for (const leg of clawdPose("standing").legs)
        for (const x of [-1, 1])
          for (const z of [-1, 1]) {
            const point = clawdBounceLegPoint(
              [
                leg.foot[0] + (x * leg.footSize[0]) / 2,
                leg.foot[1] - leg.footSize[1] / 2,
                leg.foot[2] + (z * leg.footSize[2]) / 2,
              ],
              kind === 0 ? gym.bounce : drum.clawdBounce,
            );
            const world = new Vector3(...point)
              .multiplyScalar(kind === 0 ? gym.scale : 1.35)
              .applyAxisAngle(
                new Vector3(0, 1, 0),
                kind === 0 ? gym.yaw : drum.clawdYaw,
              )
              .add(
                kind === 0 ? new Vector3(...gym.position) : drum.clawdPosition,
              );
            const ground =
              kind === 0
                ? 0
                : terrainSurfaceHeight(data, world.x, world.z) + 0.003;
            const floor = new Vector3(world.x, ground, world.z);
            const pixels =
              (world.project(camera).y - floor.project(camera).y) * 160;
            assert.ok(
              pixels >= 3,
              `${kind === 0 ? "gym" : "yard"} apex ${t}: ${pixels}px`,
            );
          }
    }
});
