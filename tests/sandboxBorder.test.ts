import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  Mesh,
  MeshStandardMaterial,
  Raycaster,
  Vector3,
  CylinderGeometry,
  Quaternion,
} from "three";
import { nestSandboxBorderGeometry } from "../src/neighborhood/nestSandboxBorderGeometry.ts";
import {
  NEST_SANDBOXES,
  nestSwingLayout,
} from "../src/neighborhood/nestSwingLayout.ts";
import { terrainSurfaceHeight as ground } from "../src/neighborhood/neighborhoodData.ts";
const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
test("solid timber closes the sand-level seam around both sandbox borders, including the surveyed ground dip", () => {
  const geometry = nestSandboxBorderGeometry(data),
    material = new MeshStandardMaterial(),
    mesh = new Mesh(geometry, material);
  mesh.updateMatrixWorld(true);
  try {
    for (const polygon of NEST_SANDBOXES)
      for (let i = 0; i < 4; i++) {
        const a = polygon[i],
          b = polygon[(i + 1) % 4],
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          length = Math.hypot(dx, dz),
          normal = new Vector3(-dz / length, 0, dx / length);
        for (let j = 1; j < 100; j++) {
          const t = j / 100,
            x = a[0] + dx * t,
            z = a[1] + dz * t,
            origin = new Vector3(
              x,
              ground(data, x, z) + 0.045,
              z,
            ).addScaledVector(normal, -0.18);
          const hit = new Raycaster(origin, normal, 0, 0.4).intersectObject(
            mesh,
          )[0];
          assert.ok(
            hit && hit.distance < 0.2,
            `sand visible below edge ${i} at ${t}`,
          );
        }
      }
    // Positive control: this location falls 11cm below the old straight log.
    const edge = nestSwingLayout(data).edging[1],
      a = new Vector3(...edge.a),
      b = new Vector3(...edge.b),
      delta = b.clone().sub(a),
      log = new Mesh(
        new CylinderGeometry(
          edge.radius * 0.94,
          edge.radius,
          delta.length(),
          14,
        ),
        material,
      );
    log.position.copy(a).add(b).multiplyScalar(0.5);
    log.quaternion.copy(
      new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        delta.normalize(),
      ),
    );
    log.updateMatrixWorld();
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y = ground(data, mid.x, mid.z) + 0.045;
    const direction = new Vector3(-1, 0, 0),
      ray = new Raycaster(
        mid.clone().addScaledVector(direction, -0.18),
        direction,
        0,
        0.4,
      );
    assert.equal(
      ray.intersectObject(log).length,
      0,
      "positive control no longer represents the reported gap",
    );
    assert.ok(ray.intersectObject(mesh).length > 0);
    log.geometry.dispose();
  } finally {
    geometry.dispose();
    material.dispose();
  }
});
