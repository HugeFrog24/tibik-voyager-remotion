import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import {
  schoolKatharinenCornerCamera,
  schoolKatharinenDeparturePlan,
} from "../src/neighborhood/schoolKatharinenCornerLayout.ts";
import { plushWalkPose } from "../src/frog/plushWalk.ts";
import { plushFootPoints } from "../src/frog/plushFinGeometry.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { katharinenLayout } from "../src/neighborhood/katharinenLayout.ts";
import {
  schoolFilmShot,
  schoolFilmBellEvents,
  schoolShotTime,
} from "../src/neighborhood/schoolFilmSchedule.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
import { treeInventory } from "./helpers/treeInventory.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
test("the five-second corner cut follows departure continuously in story time without another bell", () => {
  const departure = schoolFilmShot("departure"),
    corner = schoolFilmShot("katharinen-corner");
  assert.equal(corner.at, departure.at + departure.seconds);
  assert.equal(corner.at + corner.seconds, 53);
  assert.equal(
    schoolShotTime("departure", 180, 30).getTime(),
    schoolShotTime("katharinen-corner", 0, 30).getTime(),
  );
  assert.equal(
    schoolShotTime("katharinen-corner", 150, 30).toISOString(),
    "2026-05-13T13:42:00.000Z",
  );
  assert.deepEqual(
    schoolFilmBellEvents(30, 1590, 2).map((e) => e.frame),
    [420],
  );
});

test("the frontage departure walks away along the footway, with reachable planted feet and clear fixtures", () => {
  const plan = schoolKatharinenDeparturePlan(data),
    k = katharinenLayout(data);
  const [sx, sz] = k.world(k.skip.u, k.skip.out);
  for (let f = 0; f <= 300; f++) {
    const pose = plushWalkPose(plan, f / 60),
      camera = schoolKatharinenCornerCamera(data, f / 60);
    const towardCamera = camera.eye
      .clone()
      .sub(pose.position)
      .setY(0)
      .normalize();
    assert.ok(
      new Vector3(0, 0, 1)
        .applyQuaternion(pose.rotation)
        .setY(0)
        .normalize()
        .dot(towardCamera) < -0.5,
      "his back must face the camera",
    );
    assert.ok(
      Math.hypot(pose.position.x - sx, pose.position.z - sz) > 3,
      "skip collision",
    );
    for (const cover of k.covers)
      assert.ok(
        Math.hypot(
          pose.position.x - cover.position[0],
          pose.position.z - cover.position[2],
        ) >
          cover.radius + 0.45,
      );
    for (const foot of Object.values(pose.feet)) {
      let minimum = Infinity;
      for (const p of plushFootPoints(pose.scale, foot.yaw, foot.pitch)) {
        const x = foot.ankle.x + p.x,
          z = foot.ankle.z + p.z;
        assert.ok(
          pointInGroundPolygon(x, z, k.apron),
          "fin leaves frontage sidewalk",
        );
        minimum = Math.min(minimum, foot.ankle.y + p.y - plan.ground(x, z));
      }
      assert.ok(minimum >= -1e-8, "sole clips terrain");
      if (foot.planted) assert.ok(minimum < 1e-8, "floating support foot");
    }
  }
});
test("all service doors and the container remain visible as the street-level corner camera eases", () => {
  const layout = katharinenLayout(data),
    trees = Object.values(treeInventory(data)).flat();
  const camera = new PerspectiveCamera(66, 1080 / 1920, 0.5, 3000);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  const subjects = layout.apertures
    .filter((a) => a.kind === "door")
    .flatMap((a) => {
      const [x, z] = layout.world(a.x, 0.1);
      return [-1, 1].flatMap((side) =>
        [-1, 1].map((vertical) =>
          new Vector3(x, a.y + (vertical * a.height) / 2, z).addScaledVector(
            layout.panel.tangent,
            (side * a.width) / 2,
          ),
        ),
      );
    });
  const [x, z] = layout.world(layout.skip.u, layout.skip.out);
  subjects.push(new Vector3(x, layout.skip.base + 0.75, z));
  let previous = schoolKatharinenCornerCamera(data, 0);
  for (let f = 0; f < 150; f++) {
    const view = schoolKatharinenCornerCamera(data, f / 30);
    camera.position.copy(view.eye);
    camera.lookAt(view.target);
    camera.updateMatrixWorld();
    for (const subject of subjects) {
      const p = subject.clone().project(camera),
        sx = (p.x + 1) / 2,
        sy = (1 - p.y) / 2;
      assert.ok(
        sx > safe.left &&
          sx < safe.right &&
          sy > safe.top &&
          sy < safe.bottom &&
          p.z < 1,
        `fixture outside safe region at ${f}`,
      );
    }
    assert.ok(
      view.eye.distanceTo(previous.eye) < 0.016,
      "street camera position pop",
    );
    assert.ok(
      Math.abs(
        view.eye.y - terrainSurfaceHeight(data, view.eye.x, view.eye.z) - 1.65,
      ) < 1e-8,
    );
    for (const tree of trees)
      assert.ok(
        Math.hypot(
          view.eye.x - tree.position[0],
          view.eye.z - tree.position[2],
        ) > 0.5,
        "camera enters a trunk",
      );
    previous = view;
  }
});
