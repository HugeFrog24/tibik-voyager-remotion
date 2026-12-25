import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import {
  signalHousingGeometry,
  signalVisorGeometry,
} from "../src/neighborhood/crossingSignalGeometry.ts";
import {
  crossingSignalsLayout,
  SIGNAL_HEAD_PROFILE,
} from "../src/neighborhood/zscherbenerSignalsLayout.ts";
import { streetLampsLayout } from "../src/neighborhood/zscherbenerStreetLayout.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);

test("opposing crossing masts contact the DGM at opposite curbs without entering roads, source buildings or existing lamps", () => {
  const masts = crossingSignalsLayout(data),
    road = data.paths.find((p) => p.id === 159845921)!.points;
  for (const m of masts) {
    const [x, y, z] = m.position;
    assert.equal(y, terrainSurfaceHeight(data, x, z));
    assert.ok(
      !data.buildings.some(
        (b) =>
          x > b.bounds[0] - 0.45 &&
          x < b.bounds[2] + 0.45 &&
          z > b.bounds[1] - 0.45 &&
          z < b.bounds[3] + 0.45,
      ),
    );
    const roadDistance = Math.min(
      ...road.slice(1).map((b, i) => {
        const a = road[i],
          dx = b[0] - a[0],
          dz = b[2] - a[2];
        const t = Math.max(
          0,
          Math.min(
            1,
            ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz),
          ),
        );
        return Math.hypot(x - a[0] - t * dx, z - a[2] - t * dz);
      }),
    );
    assert.ok(roadDistance > 4.4 && roadDistance < 4.5, m.id);
    for (const l of streetLampsLayout(data))
      assert.ok(
        Math.hypot(x - l.center[0], z - l.center[1]) > 1.5,
        `${m.id} / ${l.id}`,
      );
  }
  assert.ok(masts[0].center[1] < masts[1].center[1]);
  assert.ok(
    Math.hypot(...masts[0].center.map((p, i) => p - masts[1].center[i])) > 10,
  );
});

test("road heads face opposite approaches while pedestrian faces aim at the opposite waiting area and buttons face the pavement", () => {
  for (const mast of crossingSignalsLayout(data)) {
    assert.ok(
      Math.abs(Math.cos(mast.roadYaws[0] - mast.roadYaws[1]) + 1) < 1e-12,
    );
    const direction = new Vector3(
      mast.opposite[0] - mast.center[0],
      0,
      mast.opposite[1] - mast.center[1],
    ).normalize();
    const facing = new Vector3(
      Math.sin(mast.pedestrianYaw),
      0,
      Math.cos(mast.pedestrianYaw),
    );
    assert.ok(direction.dot(facing) > 0.99999);
    assert.ok(Math.cos(mast.buttonYaw - mast.pedestrianYaw) < -0.99999);
    assert.ok(
      Math.abs(Math.cos(mast.roadYaws[0])) < 0.08,
      "road heads follow the retained main-street tangent",
    );
  }
});

test("deep signal visors shade from above without capped ends hiding the lenses", () => {
  const material = new MeshBasicMaterial({ side: DoubleSide });
  for (const kind of ["road", "pedestrian"] as const) {
    const profile = SIGNAL_HEAD_PROFILE[kind],
      visor = signalVisorGeometry(profile.radius),
      housing = signalHousingGeometry(kind);
    const mesh = new Mesh(visor, material);
    mesh.updateMatrixWorld();
    for (const [x, y] of [
      [0, 0],
      [-0.7, 0],
      [0.7, 0],
      [0, 0.7],
      [0, -0.7],
    ]) {
      const ray = new Raycaster(
        new Vector3(x * profile.radius, y * profile.radius, 1),
        new Vector3(0, 0, -1),
        0,
        0.909,
      );
      assert.equal(
        ray.intersectObject(mesh).length,
        0,
        `${kind}: clear lens aperture`,
      );
    }
    assert.ok(
      new Raycaster(
        new Vector3(0, 0.5, 0.2),
        new Vector3(0, -1, 0),
      ).intersectObject(mesh).length > 0,
    );
    housing.computeBoundingBox();
    assert.ok(
      housing.boundingBox!.max.z < 0.09,
      "lens sits ahead of solid housing",
    );
    visor.dispose();
    housing.dispose();
  }
  material.dispose();
});

test("original street paint and lamp mesh stay unchanged except the explicitly corrected Am Gastronom root", () => {
  const f: { files: Record<string, string>; streetLampMeshSha256: string } =
    JSON.parse(
      readFileSync(
        "tests/fixtures/zscherbener-signals-preservation.json",
        "utf8",
      ),
    );
  for (const [path, hash] of Object.entries(f.files)) {
    const original = readFileSync(path, "utf8");
    // Narrow exception from the sign survey. Reconstruct only that former
    // literal/comment; every other byte and the old hash remain protected.
    const normalized = original
      .replace(
        "  // Return survey: the Am Gastronom lamp is on the northeast curb return,\n  // not in the newly completed junction mouth at the earlier x -64.7 estimate.\n",
        "",
      )
      .replace("[-179, -139, -104, -57.4]", "[-179, -139, -104, -64.7]");
    assert.equal(
      createHash("sha256").update(normalized).digest("hex"),
      hash,
      path,
    );
  }
  const source = readFileSync("src/neighborhood/ZscherbenerStreet.tsx", "utf8");
  const mesh = source
    .slice(
      source.indexOf("const StreetLamp ="),
      source.indexOf("/** Survey-generated"),
    )
    .replace(/\r\n/g, "\n");
  assert.equal(
    createHash("sha256").update(mesh).digest("hex"),
    f.streetLampMeshSha256,
  );
});
